// 批 A（P0 九项）实机验证：只读 + 运行时注入，不改源文件。
// 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
// 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
import { dirname, resolve } from 'node:path'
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
const POST = '/posts/agent-roadmap-40-days/'
// 截图落在本脚本所在目录（scripts/verify/*.png 已被 .gitignore 忽略），
// 不再用 process.cwd()：从仓库根跑时会把 PNG 写进仓库根，git add -A 会误吞。
const HERE = dirname(fileURLToPath(import.meta.url))
const SHOT = (name) => resolve(process.env.SHOTS_OUT || HERE, name)

const fails = []
const notes = []
const ok = (label, cond, detail = '') => {
  console.log(`${cond ? 'ok  ' : 'FAIL'} ${label}${detail ? ' · ' + detail : ''}`)
  if (!cond) fails.push(label)
}

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] })

const settle = async (page) => {
  let last = -1
  for (let i = 0; i < 40; i++) {
    const y = await page.evaluate(() => Math.round(window.scrollY))
    if (y === last) return y
    last = y
    await page.waitForTimeout(120)
  }
  return last
}

// ── 1. 进度条可见性 / 账本行边框 / 阅读轴（P0-1 · P0-2 · P0-3）────────────
for (const [w, h, dpr, mobile] of [[1440, 900, 1, false], [1280, 800, 1, false], [1024, 768, 1, false], [390, 844, 2, true]]) {
  for (const scheme of ['light', 'dark']) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, isMobile: mobile, colorScheme: scheme })
    const page = await ctx.newPage()
    await page.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(1200)
    // 命中测试要能点到进度条本身：它默认 pointer-events:none，探针期间临时打开。
    await page.addStyleTag({ content: '.reading-progress { pointer-events: auto !important; }' })

    const r = await page.evaluate(() => {
      const header = document.querySelector('header#top') || document.querySelector('header')
      const bar = document.querySelector('.reading-progress')
      const hr = header.getBoundingClientRect()
      const br = bar.getBoundingClientRect()
      const cs = getComputedStyle(bar)
      const leftOf = (el) => (el ? Math.round(el.getBoundingClientRect().left) : null)
      const related = [...document.querySelectorAll('.pwrap section')].find((s) => s.querySelector('h2.section-title'))
      const allSections = [...document.querySelectorAll('.pwrap section')]
      const giscus = allSections[allSections.length - 1]
      const toc = document.querySelector('.pwrap .toc')
      const cb = document.querySelector('.chapter-bar')
      const items = [...document.querySelectorAll('.post-nav__item')].map((e) => {
        const s = getComputedStyle(e)
        return { tw: s.borderTopWidth, tc: s.borderTopColor, bw: s.borderBottomWidth, bc: s.borderBottomColor }
      })
      const hit = [200, Math.round(window.innerWidth / 2), window.innerWidth - 200].map((x) => {
        const stack = document.elementsFromPoint(x, br.top + 1).slice(0, 3)
        return stack.map((e) => e.className || e.tagName).join(' > ')
      })
      return {
        headerBottom: +hr.bottom.toFixed(1),
        barTop: +br.top.toFixed(1),
        barH: +br.height.toFixed(1),
        barW: Math.round(br.width),
        vis: cs.visibility,
        disp: cs.display,
        hit,
        proseLeft: leftOf(document.querySelector('.prose')),
        postNavLeft: leftOf(document.querySelector('.post-nav')),
        relatedLeft: leftOf(related),
        giscusLeft: leftOf(giscus),
        tocShown: toc ? getComputedStyle(toc).display !== 'none' : false,
        chapterBar: cb ? { top: +cb.getBoundingClientRect().top.toFixed(1), bottom: +cb.getBoundingClientRect().bottom.toFixed(1) } : null,
        items,
      }
    })

    const tag = `[${w}x${h} ${scheme}]`
    ok(`${tag} 进度条落在页头底边之下且未被遮挡`,
      r.barTop >= r.headerBottom - 0.5 && r.barH > 0 && r.vis === 'visible' && r.disp !== 'none' && r.hit.every((s) => s.includes('reading-progress')),
      `页头底=${r.headerBottom} 进度条顶=${r.barTop} 高=${r.barH} 宽=${r.barW} 命中栈=${r.hit[0]}`)

    const axis = [r.proseLeft, r.postNavLeft, r.relatedLeft, r.giscusLeft].filter((v) => v !== null)
    ok(`${tag} 文末三块与正文同轴`,
      axis.length >= 3 && Math.max(...axis) - Math.min(...axis) <= 1,
      `prose=${r.proseLeft} post-nav=${r.postNavLeft} 相关文章=${r.relatedLeft} 评论=${r.giscusLeft} 左目录显示=${r.tocShown}`)

    ok(`${tag} 上下篇账本行上下边框有宽度`,
      r.items.length > 0 && r.items.every((i) => parseFloat(i.tw) > 0 && parseFloat(i.bw) > 0),
      JSON.stringify(r.items[0]))

    if (r.chapterBar) {
      notes.push(`${tag} 章节条 ${r.chapterBar.top}–${r.chapterBar.bottom}；进度条 ${r.barTop}–${(r.barTop + r.barH).toFixed(1)} 画在它顶边（z61 > z30）`)
    }

    if (scheme === 'light' || w === 1440) {
      await page.evaluate(() => window.scrollTo({ top: Math.round((document.documentElement.scrollHeight - window.innerHeight) * 0.45), behavior: 'instant' }))
      await page.waitForTimeout(500)
      await page.screenshot({ path: SHOT(`batchA-post-${w}-${scheme}.png`) })
    }
    await ctx.close()
  }
}

// ── 2. 章节锚点不被吸顶件压住 + 当前章节跟随（P0-4）──────────────────────
for (const [w, h, mobile] of [[1024, 768, false], [390, 844, true], [1440, 900, false]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(1200)

  const barEl = await page.$('.chapter-bar')
  const bar = barEl ? await barEl.isVisible() : false
  if (bar) {
    await page.click('.chapter-bar button')
    await page.waitForSelector('#chapter-panel', { timeout: 10000 })
  } else {
    await page.waitForSelector('.pwrap .toc a[href^="#"]', { timeout: 10000 })
  }
  const sel = bar ? '#chapter-panel a[href^="#"]' : '.pwrap .toc a[href^="#"]'
  const links = await page.$$eval(sel, (as) => as.map((a) => ({ href: a.getAttribute('href'), text: a.textContent.trim() })))
  const target = links[Math.min(2, links.length - 1)]
  await page.click(`${sel}[href="${target.href}"]`)
  await settle(page)
  await page.waitForTimeout(400)

  const m = await page.evaluate((id) => {
    const el = document.getElementById(id)
    const header = document.querySelector('header#top') || document.querySelector('header')
    const cb = document.querySelector('.chapter-bar')
    const cover = cb && getComputedStyle(cb).display !== 'none' ? cb.getBoundingClientRect().bottom : header.getBoundingClientRect().bottom
    const active = document.querySelector('.chapter-bar .truncate')
    return {
      top: +el.getBoundingClientRect().top.toFixed(1),
      cover: +cover.toFixed(1),
      active: active ? active.textContent.trim() : null,
      sp: getComputedStyle(document.documentElement).scrollPaddingTop,
    }
  }, target.href.slice(1))

  ok(`[${w}x${h}] 点目录跳转后标题不被吸顶件压住`, m.top >= m.cover - 1, `标题顶=${m.top} 吸顶件底=${m.cover} scroll-padding-top=${m.sp}`)
  if (m.active !== null) {
    // 目录项文字带序号前缀（如「03① …」），章节条只显示标题本身，比对前剥掉序号。
    const want = target.text.replace(/^\d+/, '')
    ok(`[${w}x${h}] 跳转后当前章节高亮跟随`, m.active === want, `期望「${want}」实得「${m.active}」`)
  }
  await ctx.close()
}

// ── 3. 列表行分类维度可点（P0-5）+ /categories 计数（P0-6）────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  for (const route of ['/posts/', '/posts/page/2/']) {
    await page.goto(O + route, { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(600)
    const r = await page.evaluate(() => {
      const links = [...document.querySelectorAll('.h-row-tax a.h-row-cat[href*="/categories/"]')]
      const spans = [...document.querySelectorAll('.h-row-tax span.h-row-cat')]
      return {
        links: links.map((a) => ({ text: a.textContent.trim(), href: a.getAttribute('href'), color: getComputedStyle(a).color })),
        spans: spans.map((s) => ({ text: s.textContent.trim(), color: getComputedStyle(s).color, weight: getComputedStyle(s).fontWeight })),
      }
    })
    ok(`[${route}] 分类维度可点且已编码`, r.links.length > 0 && r.links.every((l) => l.href.includes('/categories/') && !/\s/.test(l.href)), JSON.stringify(r.links[0]))
    if (route === '/posts/page/2/') {
      // §11.75 起分类与「未归类」同为 muted（极简行不再用墨色粗体区分），区分点只剩「不可点」。
      ok(`[${route}] 无分类时渲染「未归类」且不可点（span 而非 a）`,
        r.spans.length > 0 && r.spans.every((s) => s.text === '未归类'),
        JSON.stringify(r.spans[0]))
    }
  }

  await page.goto(O + '/categories/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(600)
  const c = await page.evaluate(() => {
    const text = document.body.innerText
    const m = text.match(/(\d+)\s*个分类\s*·\s*覆盖\s*(\d+)\s*\/\s*(\d+)\s*篇/)
    const counts = [...document.querySelectorAll('*')].map((e) => e.childElementCount === 0 ? e.textContent.trim() : '').filter((t) => /^\d+\s*篇$/.test(t))
    return { m: m ? m.slice(1).map(Number) : null, counts: counts.map((t) => parseInt(t, 10)) }
  })
  const sum = c.counts.reduce((a, b) => a + b, 0)
  ok('[/categories] 计数与各分类 meta 合计自洽', c.m !== null && sum === c.m[1], `counter=${JSON.stringify(c.m)} 各分类=${JSON.stringify(c.counts)} 合计=${sum}`)
  await ctx.close()
}

// ── 4. animate-* 落站内档位（P0-7）──────────────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(800)
  const r = await page.evaluate(() => {
    const probe = document.createElement('div')
    probe.className = 'animate-spin'
    document.body.appendChild(probe)
    const cs = getComputedStyle(probe)
    const out = { name: cs.animationName, duration: cs.animationDuration, ease: cs.animationTimingFunction, iter: cs.animationIterationCount }
    probe.remove()
    const rules = []
    for (const ss of document.styleSheets) {
      for (const rule of ss.cssRules) if (rule.selectorText === '.animate-spin') rules.push(rule.style.animation)
    }
    return { out, rules, pulse: document.querySelectorAll('[class*="animate-pulse"]').length }
  })
  ok('[P0-7] animate-spin 落站内档位（1200ms + --ease），非 Tailwind 默认 1s linear',
    r.out.duration === '1.2s' && r.out.ease === 'ease' && r.out.name === 'rotate',
    `computed=${JSON.stringify(r.out)} 层叠候选=${JSON.stringify(r.rules)}`)
  ok('[P0-7] 页面内无 animate-pulse 残留', r.pulse === 0, `命中 ${r.pulse}`)
  await ctx.close()
}

// ── 5. 主题切换兜底（P0-8）──────────────────────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await page.waitForSelector('button[aria-label="切换到暗色模式"]', { timeout: 20000 })

  // 正常路径：圆形揭示两段动画走完
  await page.click('button[aria-label="切换到暗色模式"]')
  await page.waitForTimeout(1800)
  const normal = await page.evaluate(() => ({ cls: document.documentElement.className, overlays: document.querySelectorAll('.theme-transition-overlay').length }))
  ok('[P0-8] 正常路径：换到暗色且遮罩清干净', /dark/.test(normal.cls) && normal.overlays === 0, `html="${normal.cls}" 残留=${normal.overlays}`)

  // 兜底路径：把全站 animation 摘掉，animationend 永不触发
  await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; }' })
  await page.click('button[aria-label="切换到亮色模式"]')
  await page.waitForTimeout(3000)
  const fallback = await page.evaluate(() => ({ cls: document.documentElement.className, overlays: document.querySelectorAll('.theme-transition-overlay').length }))
  ok('[P0-8] 兜底路径（动画被摘掉）：仍换主题且不留遮罩', /light/.test(fallback.cls) && fallback.overlays === 0, `html="${fallback.cls}" 残留=${fallback.overlays}`)
  await ctx.close()
}

// ── 6. 打印（P0-9）─────────────────────────────────────────────────────
{
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + POST, { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(800)
  await page.evaluate(() => window.scrollTo({ top: 2000, behavior: 'instant' }))
  await page.waitForTimeout(400)
  await page.emulateMedia({ media: 'print' })
  const r = await page.evaluate(() => {
    const pick = (sel) => { const e = document.querySelector(sel); return e ? getComputedStyle(e).display : '(缺失)' }
    return { back: pick('.back-to-top'), progress: pick('.reading-progress'), header: pick('header#top') }
  })
  ok('[P0-9] 打印时回到顶部按钮与进度条都被隐藏', r.back === 'none' && r.progress === 'none', JSON.stringify(r))
  await page.screenshot({ path: SHOT('batchA-print.png'), fullPage: false })
  await ctx.close()
}

  await browser.close()
  await stop()

  for (const n of notes) console.log('NOTE  ' + n)
if (fails.length) {
  console.log(`\nFAIL  批 A 实机验证：${fails.length} 条`)
  for (const f of fails) console.log('  · ' + f)
  process.exit(1)
}
console.log('\nPASS  批 A 实机验证全部通过')
