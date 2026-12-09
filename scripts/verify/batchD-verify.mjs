// 批 D（P2-1、P2-3、P2-4、P2-7…P2-14 + 文档同步）实机验证：只读 + 运行时注入。
// 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
// 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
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
// 产物与源码根按脚本位置推导（scripts/verify → 仓库根），不再写死本机绝对路径。
const REPO = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const OUT = process.env.OUT_DIR || resolve(REPO, 'out')
const SRC = process.env.SRC_DIR || REPO

const fails = []
const ok = (label, cond, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${detail ? ' · ' + detail : ''}`)
  if (!cond) fails.push(label)
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] })

// ── 1. P2-1 首页 01 区块只放最新 3 篇 ────────────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const home = await page.evaluate(() => {
    const sec = document.querySelector('section[aria-labelledby="latest-title"]')
    return {
      rows: sec?.querySelectorAll('.h-row').length ?? -1,
      more: sec?.querySelector('.h-more')?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
    }
  })
  // §11.74 起首页区块头改用 .h-sec-head + .h-more（不再是 .smeta 的「最新 3 篇」文案）。
  ok('[P2-1] 首页最新文章区块只放最新 3 篇（此前 6 篇 = /posts 全量）',
    home.rows === 3 && /全部文章/.test(home.more), JSON.stringify(home))
  await ctx.close()
}

// ── 2. P2-3 抽屉遮罩不在 Tab 序列，Esc 仍能关 ─────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/posts/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  await page.click('header button[aria-label="打开菜单"]')
  await page.waitForTimeout(400)
  const overlay = await page.evaluate(() => {
    const el = document.querySelector('div.fixed.inset-0.z-40')
    if (!el) return null
    return {
      ariaHidden: el.getAttribute('aria-hidden'),
      role: el.getAttribute('role'),
      tabIndex: el.tabIndex,
      hasTabIndexAttr: el.hasAttribute('tabindex'),
      focusable: el.matches(':focus'),
    }
  })
  ok('[P2-3] 遮罩移出 Tab 序列（aria-hidden、无 role、tabIndex -1）',
    overlay?.ariaHidden === 'true' && overlay.role === null && overlay.tabIndex === -1 && !overlay.hasTabIndexAttr,
    JSON.stringify(overlay))

  // Tab 走一圈：焦点不许落到遮罩上
  const hit = []
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    const tag = await page.evaluate(() => {
      const a = document.activeElement
      const ov = document.querySelector('div.fixed.inset-0.z-40')
      return a === ov ? 'OVERLAY' : (a?.tagName ?? 'none')
    })
    if (tag === 'OVERLAY') hit.push(i)
  }
  ok('[P2-3] 连按 12 次 Tab 焦点从未落到遮罩上', hit.length === 0, `命中下标=${JSON.stringify(hit)}`)

  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  const closed = await page.evaluate(() => !document.querySelector('div.fixed.inset-0.z-40'))
  ok('[P2-3] Esc 仍能关掉抽屉', closed)
  await ctx.close()
}

// ── 3. P2-4 页脚栏目补 /categories + /bookmarks ──────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/archive/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const footer = await page.evaluate(() => {
    const want = ['/posts', '/learn', '/archive', '/categories', '/tags', '/series', '/bookmarks', '/about', '/subscribe']
    const hrefs = [...document.querySelectorAll('footer a')].map((a) => a.getAttribute('href') ?? '')
    return {
      present: want.filter((w) => hrefs.some((h) => h === w || h === `/blog${w}` || h === `/blog${w}/`)),
      missing: want.filter((w) => !hrefs.some((h) => h === w || h === `/blog${w}` || h === `/blog${w}/`)),
    }
  })
  ok('[P2-4] 页脚 9 个栏目齐（含分类与书签）', footer.missing.length === 0, JSON.stringify(footer))
  await ctx.close()
}

// ── 4. P2-7 索引页两栏走显式类 .index-grid，右栏 320px ───────────────────
{
  for (const w of [1440, 1023]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: 900 }, colorScheme: 'light' })
    const page = await ctx.newPage()
    await page.goto(O + '/tags/', { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(400)
    const g = await page.evaluate(() => {
      const el = document.querySelector('#main-content .index-grid')
      const cs = el ? getComputedStyle(el) : null
      return {
        cols: cs?.gridTemplateColumns ?? null,
        tracks: cs?.gridTemplateColumns.split(' ').length ?? 0,
        old: document.querySelectorAll('[class*="grid-cols-[minmax(0,1fr)_240px]"]').length,
        grids: document.querySelectorAll('.index-grid').length,
      }
    })
    if (w >= 1024) {
      const second = g.cols?.split(' ')[1]
      ok(`[P2-7] ${w}px 右栏 320px（--layout-side），旧 240px 类名 0 命中`,
        second === '320px' && g.old === 0 && g.grids >= 1, JSON.stringify(g))
    } else {
      ok(`[P2-7] ${w}px 退回单列（旧类名 0 命中）`, g.tracks === 1 && g.old === 0, JSON.stringify(g))
    }
    await ctx.close()
  }
}

// ── 5. P2-8 日历 hover 放大 125% 且不压邻格 ──────────────────────────────
{
  for (const [w, h] of [[1440, 900], [390, 780]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'light' })
    const page = await ctx.newPage()
    await page.goto(O + '/archive/', { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(400)
    const cell = page.locator('[class*="hover:scale-125"]').first()
    const before = await cell.boundingBox()
    const gap = await cell.evaluate((e) => {
      const next = e.nextElementSibling
      return next ? next.getBoundingClientRect().left - e.getBoundingClientRect().right : null
    })
    await cell.hover()
    await page.waitForTimeout(300)
    const after = await cell.boundingBox()
    const transform = await cell.evaluate((e) => getComputedStyle(e).transform)
    const overflow = ((after?.width ?? 0) - (before?.width ?? 0)) / 2
    ok(`[P2-8] ${w}px hover 放大 1.25 且单侧溢出 ${overflow.toFixed(2)}px < 间隙 ${gap?.toFixed(2)}px`,
      /matrix\(1\.25,/.test(transform) && gap !== null && overflow < gap,
      `transform=${transform} 格宽=${before?.width} 溢出=${overflow.toFixed(2)} 间隙=${gap?.toFixed(2)}`)
    await ctx.close()
  }
}

// ── 6. P2-9 ledger-row 断词 + 行内系列链接 overflow-wrap ─────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/tags/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const t = await page.evaluate(() => {
    const title = document.querySelector('.row-title.heading-3')
    const desc = document.querySelector('.body-sm.line-clamp-2')
    return {
      titleWrap: title ? getComputedStyle(title).overflowWrap : null,
      descWrap: desc ? getComputedStyle(desc).overflowWrap : null,
    }
  })
  ok('[P2-9] ledger-row 标题与描述都有 break-words',
    t.titleWrap === 'break-word' && (t.descWrap === 'break-word' || t.descWrap === null), JSON.stringify(t))

  await page.goto(O + '/posts/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const s = await page.evaluate(() => {
    const ser = document.querySelector('a.h-row-cat[href*="/series/"]')
    return {
      wrap: ser ? getComputedStyle(ser).overflowWrap : null,
      count: document.querySelectorAll('a.h-row-cat[href*="/series/"]').length,
    }
  })
  // §11.75 起系列链接与分类同用 .h-row-cat，overflow-wrap 落在该类上。
  ok('[P2-9] 行内系列链接补 overflow-wrap: anywhere', s.count > 0 && s.wrap === 'anywhere', JSON.stringify(s))
  await ctx.close()
}

// ── 7. P2-10 .heading-1 断词 + 320px 下长标签不溢出 ──────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 320, height: 700 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/tags/DeepSeek%20Harness/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const h1 = await page.evaluate(() => {
    const el = document.querySelector('h1.heading-1')
    if (!el) return null
    const cs = getComputedStyle(el)
    return {
      wrap: cs.overflowWrap,
      text: el.textContent?.trim(),
      sw: el.scrollWidth,
      cw: el.clientWidth,
      docOverflow: document.documentElement.scrollWidth > window.innerWidth,
    }
  })
  ok('[P2-10] .heading-1 补 overflow-wrap: anywhere，320px 下 #DeepSeek Harness 不溢出',
    h1?.wrap === 'anywhere' && h1.sw <= h1.cw + 1 && !h1.docOverflow, JSON.stringify(h1))
  await ctx.close()
}

// ── 8. P2-11 归档月份列 92px 令牌 + 吸顶 top 走 --nav-h ──────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/archive/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const m = await page.evaluate(() => {
    const els = [...document.querySelectorAll('div.eyebrow')].filter((e) => getComputedStyle(e).position === 'sticky')
    const first = els[0]
    if (!first) return null
    const root = getComputedStyle(document.documentElement)
    const navH = parseFloat(root.getPropertyValue('--nav-h'))
    const navRule = parseFloat(root.getPropertyValue('--nav-rule'))
    return {
      count: els.length,
      top: getComputedStyle(first).top,
      cols: getComputedStyle(first.parentElement).gridTemplateColumns,
      navH,
      navRule,
      // 期望值从令牌推出来，不写死：§11.74 把 --nav-rule 从 3px 收到 1px，
      // 写死 90px 的旧断言会在那次改动后假红。
      wantTop: `${navH + navRule + 23}px`,
    }
  })
  ok('[P2-11] 月份列 92px（--archive-month-col）+ 吸顶 top = --nav-h + --nav-rule + 23',
    m?.count > 0 && m.top === m.wantTop && m.cols?.startsWith('92px'), JSON.stringify(m))
  await ctx.close()
}

// ── 9. P2-12 零文章守卫：只能源码走查（方案禁止为此动 content/）──────────
{
  const src = readFileSync(join(SRC, 'app/archive/page.tsx'), 'utf8')
  ok('[P2-12] 归档日历 section 有 allPosts.length > 0 守卫（零文章分支仅源码走查，未运行时验证）',
    src.includes('{allPosts.length > 0 && ('), 'app/archive/page.tsx 含守卫')
}

// ── 10. P2-13 空态标题渲染 h2（/bookmarks 空收藏夹是真运行时路径）────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/bookmarks/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(1500)
  const hs = await page.evaluate(() => {
    const order = [...document.querySelectorAll('h1,h2,h3')].map((e) => e.tagName)
    const empty = document.querySelector('h2.heading-2, h3.heading-2')
    return { order, emptyTag: empty?.tagName ?? null, text: empty?.textContent?.trim() ?? null }
  })
  ok('[P2-13] 空态标题是 h2（不再 h1 直接跳 h3）',
    hs.emptyTag === 'H2' && !hs.order.includes('H3'), JSON.stringify(hs))
  await ctx.close()
}

// ── 11. P2-14 面包屑：结构 + 全站覆盖 + pagefind 不索引 ─────────────────
{
  // (a) 产物级全量扫描：凡带 PageMasthead 的页面都必须有面包屑
  const files = []
  const walk = (d) => {
    for (const n of readdirSync(d)) {
      const p = join(d, n)
      if (statSync(p).isDirectory()) walk(p)
      else if (n.endsWith('.html')) files.push(p)
    }
  }
  walk(OUT)
  let mast = 0
  let crumb = 0
  const missing = []
  for (const f of files) {
    const h = readFileSync(f, 'utf8')
    const m = h.includes('mb-10 sm:mb-12')
    const c = h.includes('aria-label="面包屑"')
    if (m) mast++
    if (c) crumb++
    if (m && !c) missing.push(f.replace(OUT, ''))
  }
  ok('[P2-14] 产物里凡带 PageMasthead 的页面都有面包屑', missing.length === 0 && mast > 0,
    `html=${files.length} 带masthead=${mast} 带面包屑=${crumb} 缺=${JSON.stringify(missing.slice(0, 8))}`)

  // (b) 结构：层级、末项 aria-current、位于规线条之上
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  for (const [path, expectItems, expectMid] of [
    ['/archive/', 2, null],
    ['/categories/AI%20Agent/', 3, '/blog/categories/'],
    ['/posts/page/2/', 3, '/blog/posts/'],
  ]) {
    await page.goto(O + path, { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(350)
    const b = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="面包屑"]')
      if (!nav) return null
      const items = [...nav.querySelectorAll('li')]
      const rule = document.querySelector('header.mb-10 > div')
      return {
        ignore: nav.hasAttribute('data-pagefind-ignore'),
        items: items.length,
        labels: items.map((li) => li.textContent?.replace(/\s+/g, ' ').trim()),
        hrefs: items.map((li) => li.querySelector('a')?.getAttribute('href') ?? null),
        current: nav.querySelector('[aria-current="page"]')?.textContent?.trim() ?? null,
        above: rule ? nav.getBoundingClientRect().bottom <= rule.getBoundingClientRect().top + 1 : null,
      }
    })
    const midOk = expectMid === null || b?.hrefs[1] === expectMid
    ok(`[P2-14] ${path} 面包屑 ${expectItems} 级、末项 aria-current、位于规线条之上`,
      b?.ignore === true && b.items === expectItems && b.current !== null && b.above === true && midOk,
      JSON.stringify(b))
  }

  // (c) pagefind 索引范围：面包屑文本不得进索引。
  // 不用「全站搜『首页』= 0」做判据 —— /404 与 /404.html 的正文里本来就有「回到首页」，
  // 那是页面自己的内容，不是面包屑。改为逐页取 pagefind 索引正文，确认里面没有面包屑标签。
  await page.goto(O + '/archive/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const pf = await page.evaluate(async () => {
    const mod = await import('/blog/pagefind/pagefind.js')
    if (mod.init) await mod.init()
    const probe = async (term, wantUrl) => {
      const r = await mod.search(term)
      const want = wantUrl.replace(/\/$/, '')
      for (const hit of r.results) {
        const d = await hit.data()
        const url = decodeURIComponent(d.url || '').replace(/\/$/, '')
        if (url === want) return { found: true, len: (d.content || '').length, content: d.content || '' }
      }
      return { found: false }
    }
    return {
      archive: await probe('归档', '/blog/archive/'),
      cat: await probe('AI Agent', '/blog/categories/AI Agent/'),
      page2: await probe('全部文章', '/blog/posts/page/2/'),
      realHits: (await mod.search('Agent')).results.length,
    }
  })
  const noCrumb = (p) => p.found && p.len > 100 && !p.content.includes('首页')
  ok('[P2-14] 三张带面包屑的页面，pagefind 索引正文里都没有面包屑标签「首页」',
    noCrumb(pf.archive) && noCrumb(pf.cat) && noCrumb(pf.page2) && pf.realHits > 0,
    `archive=${pf.archive.found ? pf.archive.len + '字/含首页=' + pf.archive.content.includes('首页') : '未命中'} ` +
    `cat=${pf.cat.found ? pf.cat.len + '字/含首页=' + pf.cat.content.includes('首页') : '未命中'} ` +
    `page2=${pf.page2.found ? pf.page2.len + '字/含首页=' + pf.page2.content.includes('首页') : '未命中'} ` +
    `搜Agent命中=${pf.realHits}`)
  await ctx.close()
}

  await browser.close()
  await stop()

  console.log('')
  if (fails.length) {
    console.log(`FAIL  批 D 实机验证：${fails.length} 条`)
  for (const f of fails) console.log(`  · ${f}`)
  process.exit(1)
}
console.log('PASS  批 D 实机验证全部通过')
