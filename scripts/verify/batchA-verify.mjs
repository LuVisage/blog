// 批 A（布局与外壳）实机验证：只读 + 运行时注入，不改源文件。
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
  // ── 1. 页头：5 项导航 + 搜索 + 主题切换 ────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/`, { waitUntil: 'load' })
    // 主题切换在水合前渲染的是占位 span，等挂载完再断言。
    await page.waitForTimeout(600)
    const r = await page.evaluate(() => {
      const header = document.querySelector('header#top')
      const nav = header?.querySelector('nav[aria-label="主导航"]')
      const links = [...(nav?.querySelectorAll('a') ?? [])].map((a) => a.textContent?.trim())
      return {
        links,
        // 站点是 trailingSlash: true，搜索入口的 href 带尾斜杠。
        hasSearch: !!header?.querySelector('a[href$="/search/"]'),
        hasTheme: !!header?.querySelector('button[aria-label*="模式"]'),
        headerH: header ? Math.round(header.getBoundingClientRect().height) : null,
        mainW: Math.round(document.querySelector('main')?.getBoundingClientRect().width ?? 0),
        h1: getComputedStyle(document.querySelector('h1')).fontSize,
      }
    })
    ok('[页头] 主导航 5 项：课程 / 文章 / 归档 / 关于 / 订阅', JSON.stringify(r.links) === JSON.stringify(['课程', '文章', '归档', '关于', '订阅']), JSON.stringify(r.links))
    ok('[页头] 搜索入口与主题切换都在', r.hasSearch && r.hasTheme, JSON.stringify({ search: r.hasSearch, theme: r.hasTheme }))
    ok('[布局] main 宽 1200（1440 视口）', r.mainW === 1200, `main=${r.mainW}`)
    ok('[首页] h1 字号 40px', r.h1 === '40px', r.h1)
    await ctx.close()
  }

  // ── 2. 课时页三栏：≥1280 树 + 目录；1024 只有树；390 两者都在折叠面板里 ──
  for (const [w, h, expect] of [
    [1440, 900, { tree: true, toc: true, details: false }],
    [1024, 768, { tree: true, toc: false, details: false }],
    [390, 844, { tree: false, toc: false, details: true }],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h } })
    const page = await ctx.newPage()
    await page.goto(`${O}/learn/agent/day-00/`, { waitUntil: 'load' })
    await page.waitForTimeout(800)
    const r = await page.evaluate(() => {
      const visible = (el) => !!el && el.getBoundingClientRect().width > 0
      const tree = document.querySelector('aside nav[aria-label="课程目录"]')
      const toc = document.querySelector('aside nav[aria-label="本页目录"]')
      const details = [...document.querySelectorAll('details summary')].map((s) => s.textContent?.trim())
      return { tree: visible(tree), toc: visible(toc), details }
    })
    ok(
      `[课时页 ${w}] 三栏断点正确`,
      r.tree === expect.tree && r.toc === expect.toc && (expect.details ? r.details.some((d) => d?.includes('课程目录')) : true),
      JSON.stringify(r),
    )
    await ctx.close()
  }

  // ── 3. 阅读进度条：落在页头底边之下、可见；打印时隐藏 ──────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/posts/agent-roadmap-40-days/`, { waitUntil: 'load' })
    await page.waitForTimeout(600)
    const r = await page.evaluate(() => {
      const header = document.querySelector('header#top')
      const bar = document.querySelector('.reading-progress')
      if (!header || !bar) return null
      const hr = header.getBoundingClientRect()
      const br = bar.getBoundingClientRect()
      const cs = getComputedStyle(bar)
      return { headerBottom: Math.round(hr.bottom), barTop: Math.round(br.top), h: Math.round(br.height), vis: cs.visibility, disp: cs.display }
    })
    ok(
      '[进度条] 落在页头底边之下且可见',
      !!r && r.barTop >= r.headerBottom - 1 && r.h > 0 && r.vis === 'visible' && r.disp !== 'none',
      JSON.stringify(r),
    )
    await page.emulateMedia({ media: 'print' })
    const printDisp = await page.evaluate(() => getComputedStyle(document.querySelector('.reading-progress')).display)
    ok('[进度条] 打印时隐藏', printDisp === 'none', printDisp)
    await ctx.close()
  }

  // ── 4. 阅读栏宽度不超过 680px ─────────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/learn/agent/day-00/`, { waitUntil: 'load' })
    const w = await page.evaluate(() => Math.round(document.querySelector('.ds-prose').getBoundingClientRect().width))
    ok('[正文] 阅读栏宽 ≤ 680px', w <= 680 && w > 400, `${w}px`)
    await ctx.close()
  }
} finally {
  await browser.close()
  await stop()
}

console.log(fails.length ? `\n${fails.length} 项失败` : '\n全部通过')
process.exit(fails.length ? 1 : 0)
