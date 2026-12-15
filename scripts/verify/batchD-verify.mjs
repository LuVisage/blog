// 批 D（抽屉、页脚、面包屑、索引卫生、无 JS、跳转页、404）实机验证：只读 + 运行时注入。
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
  // ── 1. 移动端抽屉：inert、Tab 成环、Esc 关闭并归还焦点、遮罩不进序列 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
    const page = await ctx.newPage()
    await page.goto(`${O}/`, { waitUntil: 'load' })
    await page.waitForTimeout(600)
    await page.click('header button[aria-label="打开菜单"]')
    await page.waitForTimeout(300)

    const inert = await page.evaluate(() => ({
      main: document.getElementById('main-content')?.hasAttribute('inert') ?? false,
      footer: document.querySelector('footer')?.hasAttribute('inert') ?? false,
      skip: document.getElementById('skip-link')?.hasAttribute('inert') ?? false,
      scrim: (() => {
        const el = document.querySelector('header > div[aria-hidden="true"]')
        if (!el) return null
        return { ariaHidden: el.getAttribute('aria-hidden'), role: el.getAttribute('role'), tabindex: el.getAttribute('tabindex') }
      })(),
    }))
    ok('[抽屉] 打开时正文 / 页脚 / 跳转链接整块 inert', inert.main && inert.footer && inert.skip, JSON.stringify(inert))
    ok(
      '[抽屉] 遮罩不进 Tab 序列（aria-hidden、无 role、无 tabindex）',
      !!inert.scrim && inert.scrim.ariaHidden === 'true' && inert.scrim.role === null && inert.scrim.tabindex === null,
      JSON.stringify(inert.scrim),
    )

    // 焦点先落进抽屉，再连按 12 次 Tab：必须一直在抽屉链接里打转。
    await page.focus('#ds-mobile-nav a[href]')
    const hits = []
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press('Tab')
      hits.push(
        await page.evaluate(() => {
          const el = document.activeElement
          return { inDrawer: !!el?.closest('#ds-mobile-nav'), tag: el?.tagName ?? null }
        }),
      )
    }
    ok('[抽屉] 连按 12 次 Tab 焦点从未离开抽屉', hits.every((h) => h.inDrawer), JSON.stringify(hits.filter((h) => !h.inDrawer)))

    await page.keyboard.press('Escape')
    await page.waitForTimeout(300)
    const after = await page.evaluate(() => ({
      drawer: document.getElementById('ds-mobile-nav') !== null,
      focus: document.activeElement?.getAttribute('aria-label') ?? null,
      mainInert: document.getElementById('main-content')?.hasAttribute('inert') ?? null,
    }))
    ok(
      '[抽屉] Esc 关闭、焦点回到汉堡、inert 撤掉',
      after.drawer === false && after.focus === '打开菜单' && after.mainInert === false,
      JSON.stringify(after),
    )
    await ctx.close()
  }

  // ── 2. 页脚栏目 ───────────────────────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/`, { waitUntil: 'load' })
    const labels = await page.evaluate(() =>
      [...document.querySelectorAll('footer nav[aria-label="站点目录"] a')].map((a) => a.textContent?.trim()),
    )
    const want = ['文章', '教程', '归档', '分类', '标签', '系列', '书签', '关于', '订阅']
    ok('[页脚] 站点目录 9 个栏目齐', JSON.stringify(labels) === JSON.stringify(want), JSON.stringify(labels))
    await ctx.close()
  }

  // ── 3. 面包屑：只在深层页出现，末项 aria-current="page" ──────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    const deep = ['/learn/agent/day-00/', '/posts/agent-roadmap-40-days/', '/learn/agent/', '/series/Agent%20学习笔记/']
    const shallow = ['/', '/posts/', '/archive/', '/tags/']
    const read = async (path) => {
      await page.goto(`${O}${path}`, { waitUntil: 'load' })
      return page.evaluate(() => {
        const nav = document.querySelector('nav[aria-label="面包屑"]')
        if (!nav) return null
        const here = location.pathname
        const links = [...nav.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'))
        const last = nav.querySelector('li:last-child')
        return {
          items: [...nav.querySelectorAll('li')].map((li) => li.textContent?.trim()),
          selfLinks: links.filter((h) => h === here).length,
          lastIsLink: !!last?.querySelector('a'),
          lastCurrent: !!last?.querySelector('[aria-current="page"]'),
        }
      })
    }
    const deepR = []
    for (const p of deep) deepR.push({ path: p, ...(await read(p)) })
    ok(
      '[面包屑] 深层页有面包屑，且从不链回当前页',
      deepR.every((r) => r.items && r.items.length >= 2 && r.selfLinks === 0),
      JSON.stringify(deepR),
    )
    // 末项两种合法形态：就是当前页（标 aria-current），或是指向父级的链接（文章页把标题留给 h1）。
    ok(
      '[面包屑] 末项要么标 aria-current="page"，要么是父级链接',
      deepR.every((r) => (r.lastIsLink ? r.lastCurrent === false : r.lastCurrent === true)),
      JSON.stringify(deepR.map((r) => ({ path: r.path, lastIsLink: r.lastIsLink, lastCurrent: r.lastCurrent }))),
    )
    const shallowR = []
    for (const p of shallow) shallowR.push({ path: p, has: (await read(p)) !== null })
    ok('[面包屑] 首页与列表页不出现', shallowR.every((r) => r.has === false), JSON.stringify(shallowR))
    await ctx.close()
  }

  // ── 4. 索引卫生：面包屑与课程树都是 <nav>，pagefind 不索引 nav 内文本 ──
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/search/`, { waitUntil: 'load' })
    await page.waitForTimeout(1200)
    const r = await page.evaluate(async () => {
      const pf = await import('/blog/pagefind/pagefind.js')
      const search = async (term) => {
        const s = await pf.search(term)
        const data = await Promise.all(s.results.map((x) => x.data()))
        return { total: s.results.length, urls: data.map((d) => d.url) }
      }
      return { crumb: await search('面包屑'), tree: await search('D39') }
    })
    // 判据用面包屑 nav 的 aria-label：全站 313 个页面带它，一旦 nav 文本进索引，这个数会直接顶到 313。
    // 不能用「首页」：pagefind 的 zh-cn 检索按字匹配（「页首」命中 12 页 > 「首页」9 页），
    // 正文里同时有「首」「页」两字的课时页会假命中，那是检索策略不是索引泄漏。
    ok(
      '[索引] 面包屑 nav 的文本不进索引',
      r.crumb.total < 50,
      `搜「面包屑」命中 ${r.crumb.total} 页（带面包屑的页面 313）· ${JSON.stringify(r.crumb.urls)}`,
    )
    ok(
      '[索引] 课程树文本不进索引（搜「D39」不命中课时页）',
      r.tree.urls.every((u) => !/\/learn\/[^/]+\/day-/.test(u)),
      JSON.stringify(r.tree.urls),
    )
    await ctx.close()
  }

  // ── 5. 无 JS：课程树是静态 HTML；纯 chrome 控件整块摘除 ───────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false })
    const page = await ctx.newPage()
    await page.goto(`${O}/learn/agent/day-00/`, { waitUntil: 'load' })
    const r = await page.evaluate(() => {
      const tree = document.querySelector('aside nav[aria-label="课程目录"]')
      const links = tree ? tree.querySelectorAll('a[href]').length : 0
      const chrome = [...document.querySelectorAll('[data-js-only]')].map((el) => getComputedStyle(el).display)
      const article = document.querySelector('.ds-prose')
      return { links, chromeHidden: chrome.length > 0 && chrome.every((d) => d === 'none'), proseChars: article?.textContent?.length ?? 0 }
    })
    ok('[无 JS] 课程树仍是静态 HTML 且可点', r.links >= 30, `树链接=${r.links}`)
    ok('[无 JS] 纯 chrome 控件整块摘除，不留死按钮', r.chromeHidden === true, `chrome 元素 ${r.links ? '已隐藏' : '未找到'}`)
    ok('[无 JS] 课时正文照常可读', r.proseChars > 500, `正文字数=${r.proseChars}`)
    await ctx.close()
  }

  // ── 6. 跳转页：meta refresh + noindex + 可见链接 + 不进索引 ───────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    const res = await page.request.get(`${O}/now/`)
    const html = await res.text()
    const r = {
      refresh: /<meta[^>]*http-equiv="refresh"[^>]*content="0; url=\/blog\/about\/#now"/.test(html),
      robots: /<meta[^>]*name="robots"[^>]*content="noindex/.test(html),
      link: /href="\/blog\/about\/#now"/.test(html),
      ignore: /data-pagefind-ignore/.test(html),
    }
    ok('[跳转页] /now/ 有 meta refresh、noindex、可见兜底链接且不进索引', Object.values(r).every(Boolean), JSON.stringify(r))
    await ctx.close()
  }

  // ── 7. 404：普通 GET 表单，关掉 JS 也能用 ─────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false })
    const page = await ctx.newPage()
    await page.goto(`${O}/404.html`, { waitUntil: 'load' })
    const form = await page.evaluate(() => {
      const f = document.querySelector('form[method="get"]')
      return f ? { action: f.getAttribute('action'), name: f.querySelector('input')?.getAttribute('name') } : null
    })
    ok('[404] 表单是 GET 到 /search/ 且参数名是 q', !!form && form.action === '/blog/search/' && form.name === 'q', JSON.stringify(form))
    await page.fill('#notfound-search', 'LangGraph')
    await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.press('#notfound-search', 'Enter')])
    ok('[404] 提交后落到 /search/?q=LangGraph', /\/search\/\?q=LangGraph$/.test(page.url()), page.url())
    await ctx.close()
  }
} finally {
  await browser.close()
  await stop()
}

console.log(fails.length ? `\n${fails.length} 项失败` : '\n全部通过')
process.exit(fails.length ? 1 : 0)
