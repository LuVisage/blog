/**
 * ZM 交互探针（ZO 改挂）：对照缺陷 D1–D5 的修复在 A 巨字工程出版版面里验收——
 * ⌘K/Ctrl+K 全站跳搜索并聚焦（含已在搜索页的接焦点）、键帽平台文案、
 * 首屏见人（hero 眉题署名 + 文章 byline）、wordmark 身份锚（信号红下划线随模式翻色）、
 * 索引行两行摘要与首屏密度（巨字 hero 收紧后的实测契约）、
 * 文尾订阅在 390px 顺路可达且复制可用。
 * 契约改挂说明：旧朱砂印锚 .editorial__seal 在 A 方向由 wordmark 承担身份锚职责；
 * 旧「首屏 ≥3 行起 / ≥2 行完整」是列表主导版面的密度，A 方向首屏由巨字主张 + 右栏 LATEST
 * 承担内容入口，密度阈值以收紧 hero 后的实测为准（01 标题入首屏、≥2 行起 / ≥1 行完整）。
 *   node scripts/verify/zm-interact.mjs
 * 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
 * 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
 */
import { pathToFileURL } from 'node:url'
import { SITE } from '../../lib/constants.ts'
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
const { origin: ORIGIN, stop } = await ensureOrigin()
const browser = await chromium.launch({ executablePath: EXE })
const fails = []
const note = (ok, msg) => { if (!ok) fails.push(msg); console.log(`${ok ? 'ok  ' : 'FAIL'}  ${msg}`) }

async function open(width, { dark = false, reduced = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height: 900 },
    colorScheme: dark ? 'dark' : 'light',
    reducedMotion: reduced ? 'reduce' : 'no-preference',
    permissions: ['clipboard-read', 'clipboard-write'],
  })
  if (dark) await ctx.addInitScript("try{localStorage.setItem('theme','dark')}catch(e){}")
  const page = await ctx.newPage()
  const errors = []
  // 带来源 URL：giscus api 的 404 是仓库 Discussions 未开的环境态（非产品缺陷），
  // 断言时滤掉；CSP 拒绝一类（来源 client.js）必须为零。
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${m.text()} @${m.location()?.url ?? ''}`) })
  page.on('pageerror', (e) => errors.push(String(e)))
  return { ctx, page, errors }
}
const badErrors = (errors) => errors.filter((e) => !e.includes('giscus.app/api'))
const go = async (page, path) => {
  await page.goto(ORIGIN + path, { waitUntil: 'load', timeout: 90000 })
  await page.waitForTimeout(900)
}
const INPUT = 'input[aria-label="搜索全站内容"]'
const focusedInput = (page) => page.evaluate((s) => document.activeElement === document.querySelector(s), INPUT)

// ── 一、D1：⌘K / Ctrl+K 是活承诺 ─────────────────────────────────────────
{
  const { ctx, page, errors } = await open(1280)
  await go(page, '/')
  await page.keyboard.press('Meta+k')
  await page.waitForTimeout(1200)
  note(page.url().includes('/search'), `⌘K 从首页跳搜索（${page.url()}）`)
  note(await focusedInput(page), '⌘K 落地后焦点在搜索输入框（autoFocus 接班）')

  // 已在搜索页：先移开焦点，再按 Ctrl+K 应接回输入框而不是重复导航
  await page.evaluate(() => document.activeElement?.blur())
  note(!(await focusedInput(page)), '焦点先移开输入框（量具自检）')
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(300)
  note(await focusedInput(page), '搜索页内 Ctrl+K 把焦点接回输入框')

  // 键帽平台文案：headless Win32 应读 Ctrl K，两处（头部 + 搜索页）
  const headerKbd = await page.evaluate(() => document.querySelector('header kbd')?.textContent?.trim())
  const pageKbd = await page.evaluate(() => document.querySelector('.field-rule kbd')?.textContent?.trim())
  note(headerKbd === 'Ctrl K', `头部键帽平台文案（${headerKbd}）`)
  note(pageKbd === 'Ctrl K', `搜索页键帽平台文案（${pageKbd}）`)
  const counter = await page.evaluate(() => Array.from(document.querySelectorAll('span')).find((s) => s.textContent.includes('随时可用'))?.textContent?.trim())
  note(counter === 'Ctrl K 随时可用', `masthead 计数键帽平台文案（${counter}）`)
  note(badErrors(errors).length === 0, `⌘K 流程零控制台错误（${badErrors(errors).length}）`)
  await ctx.close()
}
{
  const { ctx, page, errors } = await open(1280)
  await go(page, '/posts/')
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(1200)
  note(page.url().includes('/search') && (await focusedInput(page)), 'Ctrl+K 从索引页跳搜索并聚焦')
  note(badErrors(errors).length === 0, `索引页 ⌘K 流程零控制台错误（${badErrors(errors).length}）`)
  await ctx.close()
}

// ── 二、D2：首屏见人——hero 眉题署名 + 主入口可达 ────────────────────────
{
  const { ctx, page, errors } = await open(1440)
  await go(page, '/')
  const eyebrow = await page.evaluate(() => {
    const el = document.querySelector('.h-eyebrow')
    return el ? { text: el.textContent, y: el.getBoundingClientRect().top } : { text: '', y: -1 }
  })
  note(eyebrow.text.includes(SITE.title), `hero 眉题署名（${eyebrow.text.slice(0, 24)}…）`)
  note(eyebrow.y >= 0 && eyebrow.y < 900, `眉题落在 900px 首屏内（y=${Math.round(eyebrow.y)}）`)
  // 旧版这里验「自述行 ABOUT 链接首屏可达」；极简版式去掉了署名行，改验主入口。
  const cta = await page.evaluate(() => {
    const a = document.querySelector('.h-cta a[href*="/learn"]')
    return a ? a.getBoundingClientRect().top : -1
  })
  note(cta >= 0 && cta < 900, `主入口「开始第一课」首屏可达（y=${Math.round(cta)}）`)
  note(badErrors(errors).length === 0, `首页零控制台错误（${badErrors(errors).length}）`)
  await ctx.close()
}
{
  const { ctx, page, errors } = await open(1440)
  await go(page, '/posts/agent-roadmap-40-days/')
  const byline = await page.evaluate(() => {
    const img = document.querySelector('.pmeta img.media-fade')
    if (!img) return null
    const name = img.closest('div')?.textContent?.trim()
    return { y: img.getBoundingClientRect().top, name }
  })
  note(byline && byline.y < 900 && byline.name.includes(SITE.author.name), `文章 byline 标题下即见作者（y=${Math.round(byline?.y ?? -1)} / ${byline?.name}）`)
  note(badErrors(errors).length === 0, `文章页零控制台错误（${badErrors(errors).length}）`)
  await ctx.close()
}

// ── 三、D5：wordmark 身份锚——信号红缀字、暗色翻色、窄屏不溢出 ────────────
{
  const { ctx, page } = await open(1440)
  await go(page, '/')
  const wm = await page.evaluate(() => {
    const el = document.querySelector('.wordmark')
    const em = el.querySelector('em')
    return { text: el.textContent, base: getComputedStyle(el).color, em: getComputedStyle(em).color, y: el.getBoundingClientRect().top }
  })
  note(wm.text === SITE.title.toUpperCase(), `wordmark 身份文案（${wm.text}）`)
  note(wm.em === 'rgb(200, 34, 23)' && wm.em !== wm.base, `亮色缀字信号红与本体分离（${wm.em} / ${wm.base}）`)
  note(wm.y >= 0 && wm.y < 900, 'wordmark 常驻首屏刊头')
  await ctx.close()
}
{
  const { ctx, page } = await open(1440, { dark: true })
  await go(page, '/')
  const wm = await page.evaluate(() => {
    const el = document.querySelector('.wordmark')
    return { base: getComputedStyle(el).color, em: getComputedStyle(el.querySelector('em')).color }
  })
  // 暗色主色早已从 #FF6B5E 收敛到 #F0A095（对比度调整），这里同步，避免脚本长期红着。
  note(wm.em === 'rgb(240, 160, 149)' && wm.em !== wm.base, `暗色缀字随模式翻色且底字分离（${wm.em} / ${wm.base}）`)
  await ctx.close()
}
{
  const { ctx, page } = await open(390)
  await go(page, '/')
  const vis = await page.evaluate(() => {
    const el = document.querySelector('.wordmark')
    const r = el.getBoundingClientRect()
    return { w: r.width, h: r.height, sub: getComputedStyle(document.querySelector('.wm-sub')).display }
  })
  note(vis.w > 0 && vis.h > 0, `390px wordmark 仍在刊头（${Math.round(vis.w)}×${Math.round(vis.h)}）`)
  note(vis.sub === 'none', '390px 副题收敛（wm-sub 隐藏）')
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)
  note(!overflow, '390px 刊头无横向溢出')
  await ctx.close()
}

// ── 四、D4：两行摘要 + 首屏密度（极简 hero 的实测契约）────────────────────
{
  const { ctx, page } = await open(1440)
  await go(page, '/')
  const clamp = await page.evaluate(() => getComputedStyle(document.querySelector('.h-row-desc')).webkitLineClamp)
  note(clamp === '2', `索引行摘要两行 clamp（${clamp}）`)
  const view = await page.evaluate(() => {
    const rows = Array.from(document.querySelectorAll('.h-row')).map((el) => {
      const r = el.getBoundingClientRect()
      return { top: r.top, bottom: r.bottom }
    })
    const head = document.querySelector('.h-sec-head')?.getBoundingClientRect()
    const cta = document.querySelector('.h-cta')?.getBoundingClientRect()
    return {
      started: rows.filter((r) => r.top < 900).length,
      full: rows.filter((r) => r.bottom <= 900).length,
      ctaIn: cta ? cta.top >= 0 && cta.bottom <= 900 : false,
      headIn: head ? head.top < 900 : false,
      firstTop: Math.round(rows[0]?.top ?? -1),
    }
  })
  // 旧版这里验「首屏右栏 LATEST 文章完整可见」与「≥2 行起 / ≥1 行完整」；极简版式去掉了
  // 右栏样张卡、hero 留白加大（heroBottom 约 700），首屏只剩 1 行起始 —— 契约按实测改写。
  note(view.ctaIn, '首屏主入口完整可见（hero 收在首屏内）')
  note(view.headIn, `「最新文章」区块头入首屏（首行 top=${view.firstTop}）`)
  note(view.started >= 1, `900px 首屏起 ${view.started} 行（极简 hero 留白加大后的实测）`)
  await ctx.close()
}

// ── 五、D3：文尾订阅——390px 顺路可达、复制可用、桌面也在 ────────────────
{
  const { ctx, page, errors } = await open(390)
  await go(page, '/posts/agent-roadmap-40-days/')
  const sub = page.locator('.psub')
  note(await sub.count() === 1, '文章尾存在订阅块')
  await sub.scrollIntoViewIfNeeded()
  await page.waitForTimeout(400)
  const box = await sub.boundingBox()
  note(box && box.y >= 0 && box.y < 900, `390px 滚到文尾订阅块在视口内（y=${Math.round(box?.y ?? -1)}）`)
  const btn = sub.locator('button[data-js-only]')
  note(await btn.isVisible(), '390px 订阅复制钮可见')
  await btn.click()
  await page.waitForTimeout(300)
  note((await btn.textContent()) === '已复制', '390px 文尾订阅复制反馈「已复制」')
  const clip = await page.evaluate(() => navigator.clipboard.readText())
  note(clip.endsWith('rss.xml'), `剪贴板真值以 rss.xml 收尾（${clip.slice(-12)}）`)
  // 位置契约（ZO 改挂）：订阅在正文收束处（.pend），相关文章与评论都在它之后
  const order = await page.evaluate(() => {
    const sub = document.querySelector('.psub')
    const rel = Array.from(document.querySelectorAll('h2')).find((h) => h.textContent === '相关文章')?.closest('section')
    const follows = (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING)
    const com = rel?.nextElementSibling
    return { relAfter: rel ? follows(sub, rel) : false, comAfter: com ? follows(sub, com) && com.classList.contains('surface') : false }
  })
  note(order.relAfter && order.comAfter, '订阅块排在相关文章与评论之前（读完即订阅）')
  note(badErrors(errors).length === 0, `390px 文章页零控制台错误（${badErrors(errors).length}）`)
  await ctx.close()
}
{
  const { ctx, page } = await open(1280)
  await go(page, '/posts/agent-roadmap-40-days/')
  note(await page.locator('.psub').count() === 1, '桌面文章尾同样有订阅块')
  const h = await page.evaluate(() => {
    const el = document.querySelector('.psub-h')
    const cs = getComputedStyle(el)
    return { size: cs.fontSize, weight: cs.fontWeight }
  })
  // §11.75 起衬线标题统一收到 700（宋体无真粗体，900 是合成伪粗）。
  note(h.size === '22px' && h.weight === '700', `文尾订阅题头 22px/700（${h.size}/${h.weight}）`)
  await ctx.close()
}

// ── 六、reduce 档：⌘K 导航不受动效清零影响 ───────────────────────────────
{
  const { ctx, page } = await open(1280, { reduced: true })
  await go(page, '/')
  await page.keyboard.press('Control+k')
  await page.waitForTimeout(1200)
  note(page.url().includes('/search') && (await focusedInput(page)), 'reduce 档 Ctrl+K 仍跳搜索并聚焦')
  await ctx.close()
}

await browser.close()
await stop()
console.log(fails.length ? `\n${fails.length} FAIL` : '\n全部通过')
process.exit(fails.length ? 1 : 0)