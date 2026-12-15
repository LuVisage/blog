// 批 E（课时页：课程树、本页目录、上下课、标记完成与进度联动、随查页）实机验证。
// 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
// 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
import { pathToFileURL } from 'node:url'
import { ensureOrigin } from './serve-out.mjs'

const pwSpec = process.env.PLAYWRIGHT_CORE || 'playwright-core'
const pwTarget = /^[A-Za-z]:[\\/]/.test(pwSpec) || pwSpec.startsWith('/') ? pathToFileURL(pwSpec).href : pwSpec
let chromium
try {
  chromium = (await import(pwTarget)).chromium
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

try {
  // ── 1. 课程树：整棵在产物里，当前课时只有一处 aria-current="page" ─────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/learn/agent/day-00/`, { waitUntil: 'load' })
    const r = await page.evaluate(() => {
      const tree = document.querySelector('aside nav[aria-label="课程目录"]')
      const links = [...(tree?.querySelectorAll('a[href]') ?? [])]
      const current = links.filter((a) => a.getAttribute('aria-current') === 'page')
      return {
        links: links.length,
        currentCount: current.length,
        currentHref: current[0]?.getAttribute('href') ?? null,
        here: location.pathname,
      }
    })
    ok(
      '[课程树] 整棵树在产物里，且只有当前课时标 aria-current="page"',
      r.links >= 30 && r.currentCount === 1 && r.currentHref === r.here,
      JSON.stringify(r),
    )

    // ── 2. 本页目录：每个锚点都真的落在正文里 ─────────────────────────
    // 目录由 use-toc-spy 挂载后扫描正文生成，等它出现再量。
    await page.waitForSelector('nav[aria-label="本页目录"] a[href^="#"]', { timeout: 15000 })
    const toc = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="本页目录"]')
      const links = [...(nav?.querySelectorAll('a[href^="#"]') ?? [])]
      const missing = links.filter((a) => !document.getElementById(decodeURIComponent(a.getAttribute('href').slice(1))))
      return { items: links.length, missing: missing.length, h2: document.querySelectorAll('.ds-prose h2').length }
    })
    ok('[本页目录] 目录项的锚点全部命中正文标题', toc.items > 0 && toc.missing === 0, JSON.stringify(toc))

    // ── 3. 上下课导航：首课只有下一课，末课只有上一课 ─────────────────
    const hop = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="上下课导航"]')
      return [...(nav?.querySelectorAll('a[href]') ?? [])].map((a) => ({ text: a.textContent?.trim(), href: a.getAttribute('href') }))
    })
    ok(
      '[上下课] Day 0 只有「下一课」并指向 day-01',
      hop.length === 1 && /下一课/.test(hop[0].text ?? '') && hop[0].href === '/blog/learn/agent/day-01/',
      JSON.stringify(hop),
    )
    await page.goto(`${O}/learn/agent/day-40/`, { waitUntil: 'load' })
    const lastHop = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="上下课导航"]')
      return [...(nav?.querySelectorAll('a[href]') ?? [])].map((a) => ({ text: a.textContent?.trim(), href: a.getAttribute('href') }))
    })
    ok(
      '[上下课] 末课只有「上一课」',
      lastHop.length === 1 && /上一课/.test(lastHop[0].text ?? '') && /day-39/.test(lastHop[0].href ?? ''),
      JSON.stringify(lastHop),
    )

    // ── 4. 标记完成：状态、文案、落盘三处一致；再点一次能撤销 ─────────
    await page.goto(`${O}/learn/agent/day-00/`, { waitUntil: 'load' })
    await page.waitForSelector('button[aria-pressed]', { timeout: 15000 })
    const read = () =>
      page.evaluate(() => {
        const btn = document.querySelector('button[aria-pressed]')
        const raw = localStorage.getItem('learn.agent.progress.v1')
        const parsed = raw ? JSON.parse(raw) : null
        return {
          pressed: btn?.getAttribute('aria-pressed') ?? null,
          text: btn?.textContent?.trim() ?? null,
          done: parsed?.['day-00']?.done ?? null,
        }
      })
    const before = await read()
    await page.click('button[aria-pressed]')
    await page.waitForTimeout(300)
    const after = await read()
    await page.click('button[aria-pressed]')
    await page.waitForTimeout(300)
    const reverted = await read()
    ok(
      '[标记完成] 点击后 aria-pressed、文案、localStorage 三处一致',
      before.pressed === 'false' && after.pressed === 'true' && after.text === '已完成' && after.done === true,
      JSON.stringify({ before, after }),
    )
    ok('[标记完成] 再点一次能撤销，不留假状态', reverted.pressed === 'false' && reverted.done === false, JSON.stringify(reverted))

    // ── 5. 进度联动：课时页标记完成后，课程页的状态点跟着变 ───────────
    await page.click('button[aria-pressed]')
    await page.waitForTimeout(300)
    await page.goto(`${O}/learn/agent/`, { waitUntil: 'load' })
    await page.waitForTimeout(600)
    const dot = await page.evaluate(() => {
      const row = [...document.querySelectorAll('a[href="/blog/learn/agent/day-00/"]')][0]
      return row?.querySelector('span[role="img"]')?.getAttribute('aria-label') ?? null
    })
    ok('[进度联动] 课程页 day-00 的状态点变成「已完成」', dot === '已完成', `aria-label=${dot}`)
    await ctx.close()
  }

  // ── 6. 随查页：面包屑末项是「随查」，不编天编号 ───────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/learn/ml/glossary/`, { waitUntil: 'load' })
    const r = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="面包屑"]')
      const items = [...(nav?.querySelectorAll('li') ?? [])].map((li) => li.textContent?.trim())
      const last = nav?.querySelector('li:last-child [aria-current="page"]')
      return { items, last: last?.textContent?.trim() ?? null, h1: document.querySelector('h1')?.textContent?.trim() ?? null }
    })
    ok(
      '[随查页] 面包屑末项是「随查」而不是编出来的天编号',
      r.last === '随查' && !/Day\s*\d/.test(r.items.join(' ')),
      JSON.stringify(r),
    )
    await ctx.close()
  }

  // ── 7. 移动端：课程目录默认收起，点开才出树 ───────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    await page.goto(`${O}/learn/agent/day-00/`, { waitUntil: 'load' })
    await page.waitForTimeout(500)
    // 收起状态的 details 子树仍能量出包围盒（w/h 都不为 0），只有 checkVisibility() 说真话。
    const treeState = () =>
      page.evaluate(() => {
        const details = [...document.querySelectorAll('details')].find((d) => d.querySelector('summary')?.textContent?.includes('课程目录'))
        // 移动端的树在 details 里；桌面那份在 hidden lg:block 的 aside 里，窄屏量不到。
        const tree = details?.querySelector('nav[aria-label="课程目录"]')
        return {
          open: details?.open ?? null,
          visible: tree ? tree.checkVisibility() : null,
          links: tree?.querySelectorAll('a[href]').length ?? 0,
        }
      })
    const closed = await treeState()
    ok('[移动端] 课程目录默认收起', closed.open === false && closed.visible === false, JSON.stringify(closed))
    await page.click('details summary:has-text("课程目录")')
    await page.waitForTimeout(300)
    const opened = await treeState()
    ok('[移动端] 点开后整棵树可见可点', opened.open === true && opened.visible === true && opened.links >= 30, JSON.stringify(opened))
    await ctx.close()
  }
} finally {
  await browser.close()
  await stop()
}

console.log(fails.length ? `\n${fails.length} 项失败` : '\n全部通过')
process.exit(fails.length ? 1 : 0)
