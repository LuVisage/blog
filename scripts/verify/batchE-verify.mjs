// 课时页面包屑（批 E）实机验证：只读 + 运行时注入。
// 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
// 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
import { pathToFileURL } from 'node:url'
import { ensureOrigin } from './serve-out.mjs'

// Playwright 不在 package.json 里（静态站不需要浏览器依赖）：默认按包名解析，
// 解析不到时用 PLAYWRIGHT_CORE 指向本机装好的 playwright-core 入口（可写绝对路径）。
// Chromium 同理：PLAYWRIGHT_EXE 留空时交给 playwright 自己找已装的浏览器。
const pwSpec = process.env.PLAYWRIGHT_CORE || 'playwright-core'
const pwTarget = /^[A-Za-z]:[\\/]/.test(pwSpec) || pwSpec.startsWith('/') ? pathToFileURL(pwSpec).href : pwSpec
let chromium
try {
  const mod = await import(pwTarget)
  chromium = mod.chromium
} catch {
  console.error(`无法加载 playwright-core（${pwSpec}）。`)
  console.error('请先 npm i -g playwright-core，或用 PLAYWRIGHT_CORE 指向它的 index.mjs。')
  process.exit(1)
}

const EXE = process.env.PLAYWRIGHT_EXE || undefined
const { origin: O, stop } = await ensureOrigin()

const fails = []
const ok = (label, cond, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${detail ? ' · ' + detail : ''}`)
  if (!cond) fails.push(label)
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] })
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
const page = await ctx.newPage()

const readCrumb = () =>
  page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="面包屑"]')
    if (!nav) return null
    const items = [...nav.querySelectorAll('li')]
    // 面包屑之下的规线条（教程目录那一行）
    const rule = nav.nextElementSibling
    return {
      ignore: nav.hasAttribute('data-pagefind-ignore'),
      items: items.length,
      // 标签只取链接或当前项的文字：li 里还有一枚 aria-hidden 的「/」分隔符，
      // 直接读 textContent 会把标签变成「/教程」「/Day 46」。
      labels: items.map((li) => {
        const a = li.querySelector('a')
        if (a) return a.textContent?.trim() ?? ''
        return li.querySelector('[aria-current="page"]')?.textContent?.trim() ?? ''
      }),
      hrefs: items.map((li) => li.querySelector('a')?.getAttribute('href') ?? null),
      current: nav.querySelector('[aria-current="page"]')?.textContent?.trim() ?? null,
      above: rule ? nav.getBoundingClientRect().bottom <= rule.getBoundingClientRect().top + 1 : null,
      ruleText: rule?.textContent?.replace(/\s+/g, ' ').trim() ?? null,
    }
  })

// ── 1. 顺序课时页：首页 / 教程 / 课程名 / Day N ──────────────────────────
{
  await page.goto(O + '/learn/devtool/day-46/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const b = await readCrumb()
  ok('[课时页] 4 级：首页 / 教程 / 课程名 / Day 46，末项 aria-current，位于规线条之上',
    b?.ignore === true && b.items === 4 &&
      b.labels[0] === '首页' && b.labels[1] === '教程' &&
      b.labels[2] === '工具箱 · 开发工具链' && b.labels[3] === 'Day 46' &&
      b.hrefs[0] === '/blog/' && b.hrefs[1] === '/blog/learn/' && b.hrefs[2] === '/blog/learn/devtool/' &&
      b.hrefs[3] === null && b.current === 'Day 46' && b.above === true,
    JSON.stringify(b))
}

// ── 2. 随查手册页：没有天编号，末项如实写「随查手册」────────────────────
{
  await page.goto(O + '/learn/devtool/path/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const b = await readCrumb()
  ok('[课时页] 随查手册末项是「随查手册」（不编天编号）',
    b?.items === 4 && b.labels[3] === '随查手册' && b.current === '随查手册', JSON.stringify(b))
}

// ── 3. 五门课各取一课，第三级都是该课的名字 ─────────────────────────────
{
  const expect = {
    devtool: '工具箱 · 开发工具链',
    ml: '机器学习与深度学习 17 周',
    backend: 'Python 工程化与后端实战',
    agent: '从零到生产级 Agent',
    csp: 'CSP 认证 20 天冲刺',
  }
  for (const [course, name] of Object.entries(expect)) {
    await page.goto(`${O}/learn/${course}/`, { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(300)
    const href = await page.evaluate((c) => {
      const re = new RegExp(`^/blog/learn/${c}/[^/]+/?$`)
      const a = [...document.querySelectorAll('a[href]')].find((x) => re.test(x.getAttribute('href') ?? ''))
      return a?.getAttribute('href') ?? null
    }, course)
    if (!href) {
      ok(`[课时页] ${course} 找到一课`, false, '课程页上没有课时链接')
      continue
    }
    await page.goto(new URL(href, O).href, { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(300)
    const b = await readCrumb()
    ok(`[课时页] ${course} 第三级是「${name}」，且链到该课目录`,
      b?.labels[2] === name && b.hrefs[2] === `/blog/learn/${course}/` && b.hrefs[1] === '/blog/learn/',
      JSON.stringify({ href, labels: b?.labels, hrefs: b?.hrefs }))
  }
}

// ── 4. pagefind 索引范围：课时页的索引正文里没有面包屑标签 ───────────────
{
  await page.goto(O + '/learn/devtool/day-46/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const pf = await page.evaluate(async () => {
    const mod = await import('/blog/pagefind/pagefind.js')
    if (mod.init) await mod.init()
    const r = await mod.search('Day 46')
    const want = '/blog/learn/devtool/day-46'
    for (const hit of r.results) {
      const d = await hit.data()
      if ((d.url || '').replace(/\/$/, '') === want) {
        const c = d.content || ''
        return { found: true, len: c.length, hasHome: c.includes('首页'), hasCourse: c.includes('工具箱 · 开发工具链') }
      }
    }
    return { found: false }
  })
  ok('[课时页] pagefind 索引正文里没有面包屑标签（首页 / 课程名）',
    pf.found && pf.len > 100 && !pf.hasHome && !pf.hasCourse, JSON.stringify(pf))
}

await ctx.close()
await browser.close()
await stop()

console.log('')
if (fails.length) {
  console.log(`FAIL  课时页面包屑验证：${fails.length} 条`)
  for (const f of fails) console.log(`  · ${f}`)
  process.exit(1)
}
console.log('PASS  课时页面包屑验证全部通过')
