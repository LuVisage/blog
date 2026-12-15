/**
 * ZM 交互探针（新版）：重构后全站外壳与关键交互的实机验收。
 * 覆盖：⌘K 全站跳搜索并聚焦（含已在搜索页时只接焦点）、页头键帽随平台切（非 Mac = Ctrl K / Mac = 内联 SVG 的 ⌘ + K，且不水合也成立）、搜索页两处 ⌘K 同样随平台切、
 * wordmark 只染一个字母、首页「继续学习」在无进度 / 有进度两种状态下的目标与文案、
 * 订阅页复制 RSS 地址、文章页 390px 下文尾各块不重叠且不横向溢出、复制本文链接成功态。
 *
 * 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
 * 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
 */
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

const focusedLabel = (page) =>
  page.evaluate(() => {
    const el = document.activeElement
    return { tag: el?.tagName ?? null, label: el?.getAttribute('aria-label') ?? null }
  })

// 页头键帽：两套都渲染，靠 html.is-mac（layout 预置脚本，首帧前写上）+ CSS 选面。
const readKbd = (page) =>
  page.evaluate(() => {
    const kbd = document.querySelector('header#top kbd')
    if (!kbd) return null
    const shown = (sel) => {
      const el = kbd.querySelector(sel)
      return el ? getComputedStyle(el).display !== 'none' : null
    }
    return {
      platform: navigator.platform,
      isMacClass: document.documentElement.classList.contains('is-mac'),
      macVisible: shown('.kbd-mac'),
      otherVisible: shown('.kbd-other'),
      svg: kbd.querySelectorAll('.kbd-mac svg').length,
      hasGlyph: (kbd.textContent ?? '').includes('⌘'),
    }
  })

// 搜索页两处 ⌘K（说明行 + 输入行键帽）：同一套 html.is-mac + CSS 选面，⌘ 也是内联 SVG。
// 根节点是搜索页自己的 data-pagefind-ignore 容器，页头键帽不在里面。
const readSearch = (page) =>
  page.evaluate(() => {
    const root = document.querySelector('div[data-pagefind-ignore]')
    if (!root) return null
    const read = (scope) => {
      if (!scope) return null
      const mac = scope.querySelector('.kbd-mac')
      const other = scope.querySelector('.kbd-other')
      const vis = (el) => (el ? getComputedStyle(el).display !== 'none' : null)
      return {
        macVisible: vis(mac),
        otherVisible: vis(other),
        macText: mac?.textContent?.trim() ?? null,
        otherText: other?.textContent?.trim() ?? null,
        macSvg: mac ? mac.querySelectorAll('svg').length : 0,
      }
    }
    return {
      isMacClass: document.documentElement.classList.contains('is-mac'),
      hasGlyph: (root.textContent ?? '').includes('⌘'),
      hint: read(root.querySelector('header > p.font-mono')),
      kbd: read(root.querySelector('kbd')),
    }
  })

try {
  // ── 1. ⌘K：从任意页跳搜索并聚焦输入框 ────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/`, { waitUntil: 'load' })
    await page.waitForTimeout(600)
    await page.keyboard.press('Meta+k')
    await page.waitForURL(/\/search\//, { timeout: 15000 })
    await page.waitForTimeout(500)
    const f = await focusedLabel(page)
    ok('[⌘K] 从首页跳到 /search 并把焦点交给输入框', /\/search\//.test(page.url()) && f.label === '搜索全站内容', JSON.stringify({ url: page.url(), ...f }))

    // ── 2. 已在搜索页：只接焦点，不重复跳转 ───────────────────────────
    await page.evaluate(() => document.activeElement?.blur())
    const before = page.url()
    await page.keyboard.press('Meta+k')
    await page.waitForTimeout(400)
    const f2 = await focusedLabel(page)
    ok('[⌘K] 已在搜索页时只接焦点，地址不变', page.url() === before && f2.label === '搜索全站内容', JSON.stringify({ url: page.url(), ...f2 }))

    // ── 3. 键帽：随平台切，本机（非 Mac）应露出 Ctrl K ───────────────
    const kbd = await readKbd(page)
    ok(
      '[键帽] 非 Mac 平台露出 Ctrl K（⌘K 那一套隐藏、无 ⌘ 字形）',
      kbd !== null && !kbd.isMacClass && kbd.macVisible === false && kbd.otherVisible === true && !kbd.hasGlyph,
      JSON.stringify(kbd),
    )

    // ── 4. wordmark：站名只染一个字母 ─────────────────────────────────
    const wm = await page.evaluate(() => {
      const link = document.querySelector('header a[aria-label]')
      const accent = link?.querySelector('span')
      return {
        text: link?.textContent?.trim() ?? null,
        accent: accent?.textContent ?? null,
        accentLen: accent?.textContent?.length ?? null,
        color: accent ? getComputedStyle(accent).color : null,
      }
    })
    ok('[wordmark] 站名只染一个字母（朱红）', wm.accentLen === 1 && wm.color === 'rgb(184, 48, 26)', JSON.stringify(wm))
    await ctx.close()
  }

  // ── 4b. 键帽：模拟 Mac 平台，并掐掉 React chunk —— 永不水合 ──────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await ctx.addInitScript(() => {
      Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel', configurable: true })
    })
    const page = await ctx.newPage()
    // 掐掉 chunk 后 React 永远不水合：键帽若还正确，就证明选面只靠 head 里的预置脚本 + CSS。
    await page.route('**/_next/static/chunks/**', (route) => route.abort())
    await page.goto(`${O}/`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(700)
    const kbd = await readKbd(page)
    ok(
      '[键帽] Mac 平台在未水合时就已经是 ⌘K（预置脚本 + CSS 选面，不依赖 React）',
      kbd !== null &&
        kbd.isMacClass &&
        kbd.macVisible === true &&
        kbd.otherVisible === false &&
        kbd.svg === 1 &&
        !kbd.hasGlyph,
      JSON.stringify(kbd),
    )
    await ctx.close()
  }

  // ── 4c. 搜索页两处 ⌘K：非 Mac ──────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/search/`, { waitUntil: 'load' })
    await page.waitForTimeout(700)
    const s = await readSearch(page)
    ok(
      '[搜索页键帽] 非 Mac：说明行与输入行键帽都露出 Ctrl K 一套（⌘ 一支是内联 SVG）',
      s !== null &&
        !s.isMacClass &&
        !s.hasGlyph &&
        s.hint?.otherVisible === true &&
        s.hint?.macVisible === false &&
        s.hint?.otherText === 'Ctrl K 随时可用' &&
        s.hint?.macSvg === 1 &&
        s.kbd?.otherVisible === true &&
        s.kbd?.macVisible === false &&
        s.kbd?.otherText === 'Ctrl K' &&
        s.kbd?.macSvg === 1,
      JSON.stringify(s),
    )
    await ctx.close()
  }

  // ── 4d. 搜索页两处 ⌘K：模拟 Mac，并掐掉 chunk —— 永不水合 ───────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await ctx.addInitScript(() => {
      Object.defineProperty(navigator, 'platform', { get: () => 'MacIntel', configurable: true })
    })
    const page = await ctx.newPage()
    await page.route('**/_next/static/chunks/**', (route) => route.abort())
    await page.goto(`${O}/search/`, { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(700)
    const s = await readSearch(page)
    ok(
      '[搜索页键帽] Mac 且未水合：说明行与输入行键帽都露出 ⌘K 一套（⌘ 为内联 SVG、无字面量）',
      s !== null &&
        s.isMacClass &&
        !s.hasGlyph &&
        s.hint?.macVisible === true &&
        s.hint?.otherVisible === false &&
        s.hint?.macText === 'K 随时可用' &&
        s.hint?.macSvg === 1 &&
        s.kbd?.macVisible === true &&
        s.kbd?.otherVisible === false &&
        s.kbd?.macText === 'K' &&
        s.kbd?.macSvg === 1,
      JSON.stringify(s),
    )
    await ctx.close()
  }

  // ── 5. 首页「继续学习」：无进度 / 有进度两种状态 ─────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/`, { waitUntil: 'load' })
    await page.waitForTimeout(700)
    const read = () =>
      page.evaluate(() => {
        const sec = document.querySelector('section[aria-label="继续学习"]')
        if (!sec) return null
        return {
          label: sec.querySelector('p')?.textContent?.trim() ?? null,
          cta: sec.querySelector('a')?.textContent?.trim() ?? null,
          href: sec.querySelector('a')?.getAttribute('href') ?? null,
        }
      })
    const idle = await read()
    ok(
      '[继续学习] 无进度时指向 Agent 第 0 天，文案「从第 0 天开始」',
      !!idle && idle.label === '从第 0 天开始' && idle.cta === '开始' && idle.href === '/blog/learn/agent/day-00/',
      JSON.stringify(idle),
    )
    await ctx.close()
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem(
          'learn.agent.progress.v1',
          JSON.stringify({ 'day-00': { quiz: [], lists: {}, done: true } }),
        )
      } catch {}
    })
    const page = await ctx.newPage()
    await page.goto(`${O}/`, { waitUntil: 'load' })
    await page.waitForTimeout(700)
    const r = await page.evaluate(() => {
      const sec = document.querySelector('section[aria-label="继续学习"]')
      if (!sec) return null
      return {
        label: sec.querySelector('p')?.textContent?.trim() ?? null,
        cta: sec.querySelector('a')?.textContent?.trim() ?? null,
        href: sec.querySelector('a')?.getAttribute('href') ?? null,
      }
    })
    ok(
      '[继续学习] 有进度时指向下一课，文案「继续学习」',
      !!r && r.label === '继续学习' && r.cta === '继续' && r.href === '/blog/learn/agent/day-01/',
      JSON.stringify(r),
    )
    await ctx.close()
  }

  // ── 6. 订阅页：复制 RSS 地址的成功态与失败态 ───────────────────────────
  // 按钮的 aria-label 会随状态变（复制 RSS 订阅地址 → 订阅地址已复制 / 复制失败），
  // 所以定位用结构而不是文案：订阅页正文里只有这一枚按钮。
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
    const page = await ctx.newPage()
    await page.goto(`${O}/subscribe/`, { waitUntil: 'load' })
    const btn = page.locator('main button')
    await btn.waitFor({ timeout: 15000 })
    await btn.click()
    await page.waitForTimeout(300)
    const r = await page.evaluate(() => {
      const b = document.querySelector('main button')
      return {
        text: b?.textContent?.trim() ?? null,
        aria: b?.getAttribute('aria-label') ?? null,
        status: [...document.querySelectorAll('[role="status"]')].map((n) => n.textContent?.trim()).join(' | '),
      }
    })
    ok(
      '[订阅] 复制成功后文案、aria-label 与播报都换成已复制',
      r.text === '已复制' && r.aria === '订阅地址已复制' && /订阅地址已复制到剪贴板/.test(r.status),
      JSON.stringify(r),
    )
    await ctx.close()
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await ctx.addInitScript(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('denied')) },
      })
    })
    const page = await ctx.newPage()
    await page.goto(`${O}/subscribe/`, { waitUntil: 'load' })
    const btn = page.locator('main button')
    await btn.waitFor({ timeout: 15000 })
    await btn.click()
    await page.waitForTimeout(300)
    const r = await page.evaluate(() => {
      const b = document.querySelector('main button')
      return {
        text: b?.textContent?.trim() ?? null,
        aria: b?.getAttribute('aria-label') ?? null,
        status: [...document.querySelectorAll('[role="status"]')].map((n) => n.textContent?.trim()).join(' | '),
      }
    })
    ok(
      '[订阅] 复制失败时有文案、aria-label 与播报，不静默',
      r.text === '复制失败' && /复制失败/.test(r.aria ?? '') && /复制失败，请手动选中上面的订阅地址复制/.test(r.status),
      JSON.stringify(r),
    )
    await ctx.close()
  }

  // ── 7. 文章页 390px：文尾各块依次排开，不重叠、不横向溢出 ─────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    await page.goto(`${O}/posts/agent-roadmap-40-days/`, { waitUntil: 'load' })
    await page.waitForTimeout(800)
    const r = await page.evaluate(() => {
      const top = (el) => (el ? Math.round(el.getBoundingClientRect().top + window.scrollY) : null)
      const sections = [...document.querySelectorAll('article section')]
      return {
        // 文章页的上下篇导航叫「系列位置」；文末最后一块是评论区。
        tops: [top(document.querySelector('nav[aria-label="系列位置"]')), top(sections[sections.length - 1]), top(document.querySelector('footer'))],
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      }
    })
    ok('[文章页 390] 文尾各块自上而下排开且不横向溢出', r.tops.every((t) => t !== null) && r.tops[0] < r.tops[1] && r.tops[1] < r.tops[2] && r.overflowX <= 0, JSON.stringify(r))
    await ctx.close()
  }

  // ── 8. 复制本文链接：成功态 ───────────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
    const page = await ctx.newPage()
    await page.goto(`${O}/posts/agent-roadmap-40-days/`, { waitUntil: 'load' })
    const btn = page.locator('button[aria-label="复制本文链接"]')
    await btn.waitFor({ timeout: 15000 })
    await btn.click()
    await page.waitForTimeout(300)
    const r = await page.evaluate(() => ({
      label: document.querySelector('button[aria-label*="复制"], button[aria-label*="已复制"]')?.getAttribute('aria-label') ?? null,
      status: [...document.querySelectorAll('[role="status"]')].map((n) => n.textContent?.trim()).join(' | '),
    }))
    ok('[复制链接] 成功后 aria-label 与播报都换成已复制', r.label === '链接已复制' && /本文链接已复制/.test(r.status), JSON.stringify(r))
    await ctx.close()
  }
} finally {
  await browser.close()
  await stop()
}

console.log(fails.length ? `\n${fails.length} 项失败` : '\n全部通过')
process.exit(fails.length ? 1 : 0)
