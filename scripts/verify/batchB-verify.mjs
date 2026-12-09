// 批 B（P1 前 7 项 + 详情页参数解码修复）实机验证：只读 + 运行时注入，不改源文件。
// 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
// 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
import { pathToFileURL } from 'node:url'
import { ensureOrigin } from './serve-out.mjs'

// Playwright 不在 package.json 里：默认按包名解析，解析不到时用 PLAYWRIGHT_CORE 指向本机入口；
// Chromium 同理，PLAYWRIGHT_EXE 留空时交给 playwright 自己找已装浏览器。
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
const POST = '/posts/agent-roadmap-40-days/'

const fails = []
const ok = (label, cond, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${detail ? ' · ' + detail : ''}`)
  if (!cond) fails.push(label)
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] })

// ── 1. 搜索：摘录 / 竞态守卫 / 零计数禁用 / 补齐的路由（P1-1 · P1-2 · P1-3）────
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' })
  // 拦掉真索引：否则内联模块会把 window.__pagefind 覆盖成真实现，受控的慢/快查询就测不成。
  await ctx.route('**/pagefind/pagefind.js', (route) => route.abort())
  // 用受控的假 pagefind 顶掉真索引：慢查询（a，900ms）后返回，快查询（ab，50ms）先返回。
  await ctx.addInitScript(() => {
    const table = {
      a: [{ url: '/blog/posts/slow-a/', meta: { title: '慢结果 A' } }],
      ab: [{ url: '/blog/posts/fast-ab/', meta: { title: '快结果 AB' } }],
      shoucang: [{ url: '/blog/bookmarks/', meta: { title: '收藏夹' } }, { url: '/blog/learn/ml/', meta: { title: '机器学习课程' } }],
    }
    window.__pagefind = {
      search: (term) =>
        new Promise((resolve) => {
          const slow = term === 'a'
          setTimeout(
            () =>
              resolve({
                results: (table[term] ?? []).map((r) => ({
                  // 摘录故意写长：短摘录量不出两行截断有没有真的生效。
                  data: async () => ({ ...r, excerpt: `${'摘录上下文。'.repeat(30)} <mark>${term}</mark> 命中上下文` }),
                })),
              }),
            slow ? 900 : 50,
          )
        }),
    }
  })
  const page = await ctx.newPage()
  await page.goto(O + '/search/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForSelector('input[aria-label="搜索全站内容"]', { timeout: 20000 })

  // 竞态：先发起的慢查询后返回，不能盖掉后发起的快查询
  await page.fill('input[aria-label="搜索全站内容"]', 'a')
  await page.waitForTimeout(380)
  await page.fill('input[aria-label="搜索全站内容"]', 'ab')
  await page.waitForTimeout(1800)
  const race = await page.evaluate(() => ({
    titles: [...document.querySelectorAll('.row-title')].map((e) => e.textContent.trim()),
    loading: !!document.querySelector('.field-rule .meta')?.textContent?.includes('检索中'),
  }))
  ok('[P1-2] 慢查询不覆盖快查询', race.titles.length === 1 && race.titles[0] === '快结果 AB' && !race.loading, JSON.stringify(race))

  // 摘录：结果行有第二行，且高亮走站内 <mark class="apple-mark">，没有 innerHTML 注入
  const ex = await page.evaluate(() => {
    const row = document.querySelector('.row-title')?.parentElement
    const excerpt = row?.querySelector('.body-sm')
    const cs = excerpt ? getComputedStyle(excerpt) : null
    const rect = excerpt?.getBoundingClientRect()
    return {
      has: !!excerpt,
      text: excerpt?.textContent.trim().slice(0, 24) ?? '',
      marks: excerpt ? excerpt.querySelectorAll('mark.apple-mark').length : -1,
      // 未剥干净的字面标签会以文本形式出现，innerHTML 里就是 &lt;mark
      rawTagLeak: excerpt ? /&lt;mark/.test(excerpt.innerHTML) : false,
      clamp: cs?.webkitLineClamp ?? '',
      lines: cs && rect ? Math.round(rect.height / parseFloat(cs.lineHeight)) : -1,
      clipped: excerpt ? excerpt.scrollHeight > Math.round(rect.height) : false,
    }
  })
  ok('[P1-1] 结果行带摘录、高亮安全且两行截断真的生效',
    ex.has && ex.marks >= 1 && !ex.rawTagLeak && ex.clamp === '2' && ex.lines === 2 && ex.clipped,
    JSON.stringify(ex))

  // 零计数档位禁用
  const filters = await page.evaluate(() =>
    [...document.querySelectorAll('.apple-filter')].map((b) => ({ t: b.textContent.trim(), disabled: b.disabled })),
  )
  // 判据：计数为 0 的档位必须禁用，计数 > 0 的必须可点（「全部」不带计数，永远可点）
  const judged = filters.map((f) => {
    const m = f.t.match(/(\d+)$/)
    if (!m) return { ...f, ok: !f.disabled }
    const count = Number(m[1])
    return { ...f, count, ok: count === 0 ? f.disabled : !f.disabled }
  })
  ok('[P1-3] 零命中档位禁用、有命中的可点', judged.every((f) => f.ok), JSON.stringify(judged))

  // 补齐的路由：/bookmarks 与 /learn/{course}/ 落地页不再被静默丢弃
  await page.fill('input[aria-label="搜索全站内容"]', 'shoucang')
  await page.waitForTimeout(900)
  const kinds = await page.evaluate(() => [...document.querySelectorAll('.row-title')].map((e) => e.textContent.trim()))
  const kinds2 = await page.evaluate(() => [...document.querySelectorAll('a.pressable .caption')].map((e) => e.textContent.trim()))
  ok('[P1-3] /bookmarks 与课程落地页进结果', kinds.includes('收藏夹') && kinds.includes('机器学习课程') && kinds2.every((k) => k === '栏目'), `标题=${JSON.stringify(kinds)} 类型=${JSON.stringify(kinds2)}`)
  await ctx.close()
}

// ── 2. 详情页：参数解码修复 + 回退条统一 + 窄屏不再是死胡同（P1-4 · P1-5）────
{
  for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, colorScheme: 'light' })
    const page = await ctx.newPage()
    for (const route of ['/categories/AI%20Agent/', '/tags/AI%20%E7%BC%96%E7%A8%8B/', '/series/%E5%8D%9A%E5%AE%A2%E6%90%AD%E5%BB%BA/']) {
      const resp = await page.goto(O + route, { waitUntil: 'load', timeout: 60000 })
      await page.waitForTimeout(400)
      const r = await page.evaluate(() => {
        const h1 = document.querySelector('h1.heading-1')?.textContent?.trim() ?? ''
        const rows = document.querySelectorAll('.h-row').length
        const empty = !!document.body.textContent?.includes('还没有文章')
        const chips = [...document.querySelectorAll('.chip')].filter((c) => c.getBoundingClientRect().width > 0).length
        const bar = document.querySelector('.btn-ghost')?.parentElement
        const barStyle = bar ? getComputedStyle(bar) : null
        return {
          h1,
          rows,
          empty,
          chips,
          barBottom: barStyle ? barStyle.borderBottomWidth : null,
          barPad: barStyle ? barStyle.paddingBottom : null,
          notFound: document.title.trim() === 'LuVisage' && !!document.body.textContent?.includes('404'),
        }
      })
      ok(`[${w}x${h}] ${route} 渲染真实文章而非 404/空态`,
        resp.status() === 200 && r.rows > 0 && !r.empty && !r.notFound && !/%[0-9A-F]{2}/.test(r.h1),
        `h1="${r.h1}" 行数=${r.rows} chips可见=${r.chips} 回退条底边=${r.barBottom} 底距=${r.barPad}`)
      if (w === 390) {
        ok(`[390] ${route} 兄弟 chips 在窄屏可见`, r.chips > 0, `可见 chips=${r.chips}`)
      }
    }
    await ctx.close()
  }
}

// ── 3. 代码块：语言标签无 JS / 打印可见，复制按钮尺寸与触屏常显（P1-6）────────
{
  // 无 JS：标签必须已经在 HTML 里
  const noJs = await browser.newContext({ viewport: { width: 1280, height: 900 }, javaScriptEnabled: false, colorScheme: 'light' })
  const p1 = await noJs.newPage()
  await p1.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  const noJsR = await p1.evaluate(() => {
    const labels = [...document.querySelectorAll('.code-lang')].map((e) => e.textContent.trim())
    const first = document.querySelector('figure[data-rehype-pretty-code-figure]')
    const pre = first?.querySelector('pre')
    const copy = first?.querySelector('.code-copy')
    return {
      labels: labels.slice(0, 3),
      count: labels.length,
      prePadTop: pre ? getComputedStyle(pre).paddingTop : null,
      copyBtn: !!copy,
    }
  })
  ok('[P1-6] 无 JS 时语言标签已在 HTML 里、48px 顶带不再空',
    noJsR.count > 0 && noJsR.labels[0].length > 0 && noJsR.prePadTop === '48px' && !noJsR.copyBtn,
    JSON.stringify(noJsR))
  await noJs.close()

  // 有 JS：复制按钮尺寸 + 触屏常显 + 打印仍带标签
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' })
  const p2 = await ctx.newPage()
  await p2.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await p2.waitForTimeout(800)
  const jsR = await p2.evaluate(() => {
    const btn = document.querySelector('.code-copy')
    const r = btn?.getBoundingClientRect()
    const labels = document.querySelectorAll('.code-lang').length
    const dup = document.querySelectorAll('figure[data-rehype-pretty-code-figure] > span').length
    return { w: r ? Math.round(r.width) : 0, h: r ? Math.round(r.height) : 0, labels, injectedSpans: dup, opacity: btn ? getComputedStyle(btn).opacity : null }
  })
  ok('[P1-6] 复制按钮放大到约 34px 且不再重复注入标签',
    jsR.w >= 32 && jsR.h >= 32 && jsR.labels > 0 && jsR.injectedSpans === 0,
    JSON.stringify(jsR))
  await p2.emulateMedia({ media: 'print' })
  const printR = await p2.evaluate(() => ({
    labels: document.querySelectorAll('.code-lang').length,
    copy: getComputedStyle(document.querySelector('.code-copy')).display,
  }))
  ok('[P1-6] 打印时语言标签仍在、复制按钮不印', printR.labels > 0 && printR.copy === 'none', JSON.stringify(printR))
  await ctx.close()

  const touch = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, colorScheme: 'light' })
  const p3 = await touch.newPage()
  await p3.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await p3.waitForTimeout(800)
  const touchR = await p3.evaluate(() => getComputedStyle(document.querySelector('.code-copy')).opacity)
  ok('[P1-6] 触屏下复制按钮常显', touchR === '1', `opacity=${touchR}`)
  await touch.close()
}

// ── 4. 收藏与分享反馈闭环（P1-7）──────────────────────────────────────────
{
  // 4a 存储不可用：/bookmarks 不能继续撒谎，文章页按钮退成禁用态
  const blocked = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' })
  await blocked.addInitScript(() => {
    Storage.prototype.setItem = function () {
      throw new DOMException('denied', 'SecurityError')
    }
  })
  const pb = await blocked.newPage()
  await pb.goto(O + '/bookmarks/', { waitUntil: 'load', timeout: 60000 })
  await pb.waitForTimeout(800)
  const bText = await pb.evaluate(() => document.body.textContent ?? '')
  ok('[P1-7] 存储不可用时 /bookmarks 不再撒谎',
    bText.includes('收藏夹不可用') && !bText.includes('会把文章存进当前浏览器'),
    `含「收藏夹不可用」=${bText.includes('收藏夹不可用')}`)
  await pb.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await pb.waitForTimeout(800)
  const btnText = await pb.evaluate(() => [...document.querySelectorAll('.chip')].map((c) => c.textContent.trim()).join(' | '))
  ok('[P1-7] 存储不可用时文章页按钮退成禁用态', btnText.includes('收藏不可用'), btnText)
  await blocked.close()

  // 4b 收藏播报双向
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' })
  const p = await ctx.newPage()
  await p.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await p.waitForSelector('button[aria-pressed]', { timeout: 20000 })
  const read = () => p.evaluate(() => document.querySelector('span[role="status"][aria-live="polite"]')?.textContent?.trim() ?? '')
  await p.click('button[aria-pressed]')
  await p.waitForTimeout(300)
  const add = await read()
  await p.click('button[aria-pressed]')
  await p.waitForTimeout(300)
  const remove = await read()
  ok('[P1-7] 收藏播报双向', add === '已加入收藏夹' && remove === '已从收藏夹移除', `加=${add} 删=${remove}`)

  // 4c 分享失败要有反馈（此前彻底静默）
  const fail = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light' })
  await fail.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    })
    document.execCommand = () => false
  })
  const pf = await fail.newPage()
  await pf.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await pf.waitForSelector('.share-tool', { timeout: 20000 })
  await pf.click('.share-tool')
  await pf.waitForTimeout(500)
  const share = await pf.evaluate(() => ({
    label: document.querySelector('.share-tool')?.textContent?.trim(),
    live: document.querySelector('p[role="status"][aria-live="polite"]')?.textContent?.trim(),
    toast: document.body.textContent?.includes('复制失败'),
  }))
  ok('[P1-7] 分享失败有按钮文案 + 读屏播报 + Toast',
    share.label === '复制失败' && !!share.live?.includes('复制失败') && share.toast,
    JSON.stringify(share))
  await fail.close()
  await ctx.close()
}

  await browser.close()
  await stop()

  if (fails.length) {
    console.log(`\nFAIL  批 B 实机验证：${fails.length} 条`)
  for (const f of fails) console.log('  · ' + f)
  process.exit(1)
}
console.log('\nPASS  批 B 实机验证全部通过')
