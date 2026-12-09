// 批 C（P1-8…P1-14 + 已放行的三项 + ledger-row 截断修复）实机验证：只读 + 运行时注入。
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

const fails = []
const ok = (label, cond, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${detail ? ' · ' + detail : ''}`)
  if (!cond) fails.push(label)
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] })

// ── 1. P1-8 行内标签 6 个全出 + P1-9 系列详情页不自链 ─────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/posts/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const list = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.h-row')].map((row) => ({
      title: row.querySelector('.h-row-title')?.textContent?.trim() ?? '',
      tags: row.querySelectorAll('.h-row-tags a').length,
      series: row.querySelectorAll('a.h-row-cat[href*="/series/"]').length,
    }))
    return rows
  })
  const maxTags = Math.max(...list.map((r) => r.tags))
  ok('[P1-8] 6 个标签的文章在列表里 6 个全出（此前截到 4）', maxTags === 6, `各行标签数=${JSON.stringify(list.map((r) => r.tags))}`)
  ok('[P1-9] /posts 行内系列链接仍在', list.some((r) => r.series > 0), JSON.stringify(list.map((r) => r.series)))

  await page.goto(O + '/series/%E5%8D%9A%E5%AE%A2%E6%90%AD%E5%BB%BA/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const series = await page.evaluate(() => ({
    selfLinks: document.querySelectorAll('a.h-row-cat[href*="/series/"]').length,
    rows: document.querySelectorAll('.h-row').length,
    catLinks: document.querySelectorAll('a.h-row-cat[href*="/categories/"]').length,
  }))
  ok('[P1-9] 系列详情页行内不再链回自己', series.rows > 0 && series.selfLinks === 0, JSON.stringify(series))
  await ctx.close()
}

// ── 2. P1-10 分页：当前页归 CSS 墨底 + 44px ─────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/posts/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const p = await page.evaluate(() => {
    const cur = document.querySelector('.apple-pagination__item[aria-current="page"]')
    const other = [...document.querySelectorAll('.apple-pagination__item')].find((e) => !e.hasAttribute('aria-current') && !e.hasAttribute('aria-disabled'))
    const cs = cur ? getComputedStyle(cur) : null
    const r = cur?.getBoundingClientRect()
    const ro = other?.getBoundingClientRect()
    return {
      curBg: cs?.backgroundColor,
      curBorder: cs?.borderTopColor,
      curColor: cs?.color,
      curCursor: cs?.cursor,
      w: r ? Math.round(r.width) : 0,
      h: r ? Math.round(r.height) : 0,
      otherH: ro ? Math.round(ro.height) : 0,
    }
  })
  // --ink 亮色是 #101010 → rgb(16, 16, 16)；此前内联 style 压成信号红 rgb(200, 34, 23)
  ok('[P1-10] 当前页配色归 CSS（墨底，不是信号红）', p.curBg === 'rgb(16, 16, 16)' && p.curCursor === 'default', JSON.stringify(p))
  ok('[P1-10] 分页控件 44px', p.h === 44 && p.w >= 44 && p.otherH === 44, `当前页 ${p.w}x${p.h} 其它 ${p.otherH}`)
  await ctx.close()
}

// ── 3. P1-11 归档行令牌化 / P1-12 /tags 栏头 / ledger-row 两行截断 ─────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()

  await page.goto(O + '/archive/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const a = await page.evaluate(() => {
    const t = document.querySelector('.row-title')
    const cs = t ? getComputedStyle(t) : null
    return { fontSize: cs?.fontSize, wrap: cs?.overflowWrap, text: t?.textContent?.trim().slice(0, 20) }
  })
  ok('[P1-11] 归档行标题走令牌（17px = --text-h4）且有 break-words', a.fontSize === '17px' && a.wrap === 'break-word', JSON.stringify(a))

  await page.goto(O + '/tags/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(400)
  const t = await page.evaluate(() => {
    const shead = document.querySelector('.shead')
    return {
      hasShead: !!shead,
      snum: shead?.querySelector('.snum')?.textContent?.trim() ?? null,
      h2: shead?.querySelector('h2')?.textContent?.trim(),
      smeta: shead?.querySelector('.smeta')?.textContent?.trim(),
      oldEyebrow: !!document.querySelector('.min-w-0 > .eyebrow'),
    }
  })
  // §11.75 起栏头不再挂编号：断言从「编号为 01」翻成「没有编号」。
  ok('[P1-12] /tags 栏头与 /categories、/series 同款：h2 不与 h1 同名，且已去掉编号',
    t.hasShead && t.snum === null && t.h2 === '标签索引' && !t.oldEyebrow, JSON.stringify(t))

  // ledger-row 描述行两行截断：真实数据里 desc 都不够长，量不出截断，
  // 所以往第一条 desc 里注入长文本再量（只读页面，不改源文件）。
  const clamp = await page.evaluate(() => {
    const els = [...document.querySelectorAll('.body-sm.line-clamp-2')]
    const el = els[0]
    if (!el) return { missing: true }
    el.textContent = '这是一段用来验证两行截断是否真的生效的长描述文本。'.repeat(10)
    const cs = getComputedStyle(el)
    const r = el.getBoundingClientRect()
    return {
      clamp: cs.webkitLineClamp,
      lines: Math.round(r.height / parseFloat(cs.lineHeight)),
      clipped: el.scrollHeight > Math.round(r.height),
      display: cs.display,
    }
  })
  ok('[ledger-row] 描述行两行截断真的生效（不再被 block 覆盖）', !clamp.missing && clamp.clamp === '2' && clamp.lines === 2 && clamp.clipped, JSON.stringify(clamp))

  // P2-6 决胜：/tags 的顺序必须满足「计数降序，同计数按 localeCompare」
  // 只量左栏清单：右栏 IndexRail 的行也带 .row-line，混进来会量出空名字的假行。
  const order = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.min-w-0 .row-line')].map((r) => ({
      name: r.querySelector('.heading-3')?.textContent?.trim() ?? '',
      count: parseInt(r.querySelector('.meta')?.textContent?.trim() ?? '0', 10),
    }))
    return rows
  })
  const sorted = [...order].sort((x, y) => y.count - x.count || x.name.localeCompare(y.name, 'zh-Hans-CN'))
  const firstDiff = order.findIndex((r, i) => r.name !== sorted[i]?.name || r.count !== sorted[i]?.count)
  ok('[P2-6] /tags 顺序满足计数降序 + localeCompare 决胜', firstDiff === -1,
    `行数=${order.length} 首个不一致下标=${firstDiff} 实际=${JSON.stringify(order.slice(0, 8))} 期望=${JSON.stringify(sorted.slice(0, 8))}`)
  await ctx.close()
}

// ── 4. P1-13 详情页 eyebrow 区分层级 ─────────────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  for (const [route, want] of [
    ['/categories/AI%20Agent/', '分类 / AI Agent'],
    ['/tags/AI%20%E7%BC%96%E7%A8%8B/', '标签 / AI 编程'],
    ['/series/%E5%8D%9A%E5%AE%A2%E6%90%AD%E5%BB%BA/', '系列 / 博客搭建'],
  ]) {
    await page.goto(O + route, { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(300)
    // 批 D（P2-14）给详情页加的面包屑复用了 .eyebrow 类，且排在栏头 eyebrow 之前，
    // 直接 querySelector('header .eyebrow') 会先撞上面包屑（首页/分类/AI Agent）。
    // 这里排除 nav 里的那个与 eyebrow-accent 计数，只取真正的栏头 eyebrow。
    const got = await page.evaluate(
      () =>
        [...document.querySelectorAll('header .eyebrow')]
          .find((el) => !el.closest('nav') && !el.classList.contains('eyebrow-accent'))
          ?.textContent?.trim() ?? '',
    )
    ok(`[P1-13] ${route} eyebrow 区分层级`, got === want, `实得「${got}」`)
  }
  await ctx.close()
}

// ── 5. P1-14 主题存储键 + 预置脚本同键 ───────────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/posts/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForSelector('button[aria-label="切换到暗色模式"]', { timeout: 20000 })
  await page.click('button[aria-label="切换到暗色模式"]')
  await page.waitForTimeout(1800)
  const keys = await page.evaluate(() => ({ new: localStorage.getItem('luvisage-theme'), old: localStorage.getItem('theme'), cls: document.documentElement.className }))
  ok('[P1-14] 写入的是带站名前缀的键，旧通用键不再被写', keys.new === 'dark' && keys.old === null && /dark/.test(keys.cls), JSON.stringify(keys))
  await ctx.close()

  // 预置脚本必须读同一个键：先写键再加载，首帧就该是 dark（不闪亮色）
  const ctx2 = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' })
  await ctx2.addInitScript(() => {
    try { localStorage.setItem('luvisage-theme', 'dark') } catch {}
  })
  const p2 = await ctx2.newPage()
  await p2.goto(O + '/posts/', { waitUntil: 'domcontentloaded', timeout: 60000 })
  const first = await p2.evaluate(() => document.documentElement.className)
  ok('[P1-14] 预置脚本读同一个键，首帧即 dark', /dark/.test(first), `首帧 class="${first}"`)
  await ctx2.close()
}

// ── 6. P2-2 顶导航补 /series 且不换行、不被裁 ─────────────────────────────
{
  for (const [w, h] of [[1440, 900], [1024, 768], [896, 768]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'light' })
    const page = await ctx.newPage()
    await page.goto(O + '/posts/', { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(400)
    const nav = await page.evaluate(() => {
      const navEl = document.querySelector('header nav.idx')
      const links = [...document.querySelectorAll('header nav.idx a')]
      const tops = links.map((a) => Math.round(a.getBoundingClientRect().top))
      const rights = links.map((a) => Math.round(a.getBoundingClientRect().right))
      // 右侧控件被 overflow-x: clip 静默裁掉时，documentElement.scrollWidth 不会变大，
      // 所以必须直接量它们的右边缘是否还在视口内。
      const controls = [...document.querySelectorAll('header a[aria-label="搜索"], header button[aria-label*="切换到"]')]
        .map((e) => Math.round(e.getBoundingClientRect().right))
      return {
        navDisplay: navEl ? getComputedStyle(navEl).display : '(无)',
        labels: links.map((a) => a.textContent?.replace(/^\d+/, '').trim()),
        hrefs: links.map((a) => a.getAttribute('href')),
        wrapped: new Set(tops).size > 1,
        maxLinkRight: rights.length ? Math.max(...rights) : 0,
        maxControlRight: controls.length ? Math.max(...controls) : 0,
        vw: window.innerWidth,
      }
    })
    const visible = nav.navDisplay !== 'none'
    if (visible) {
      ok(`[P2-2] ${w}px 顶导航 8 项含「系列」、不换行且右侧控件未被裁`,
        nav.labels.length === 8 && nav.labels.includes('系列') && nav.hrefs.some((x) => x?.replace(/\/$/, '').endsWith('/series')) &&
          !nav.wrapped && nav.maxLinkRight <= nav.vw && nav.maxControlRight <= nav.vw,
        `labels=${JSON.stringify(nav.labels)} 换行=${nav.wrapped} 链接最右=${nav.maxLinkRight} 控件最右=${nav.maxControlRight} 视口=${nav.vw}`)
    } else {
      // <1024px 桌面导航整条隐藏（走抽屉），此时没有溢出风险，只需确认它确实没显示出来。
      ok(`[P2-2] ${w}px 桌面导航已隐藏（走抽屉），无溢出风险`, nav.navDisplay === 'none' && nav.maxControlRight <= nav.vw,
        `nav display=${nav.navDisplay} 控件最右=${nav.maxControlRight} 视口=${nav.vw}`)
    }
    await ctx.close()
  }
}

  await browser.close()
  await stop()

  if (fails.length) {
    console.log(`\nFAIL  批 C 实机验证：${fails.length} 条`)
  for (const f of fails) console.log('  · ' + f)
  process.exit(1)
}
console.log('\nPASS  批 C 实机验证全部通过')
