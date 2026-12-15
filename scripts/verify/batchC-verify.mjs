// 批 C（列表、分页、分类 / 标签 / 系列、归档、主题）实机验证：只读 + 运行时注入。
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

// 文章行统一口径：正文区里指向单篇文章的链接。
const countPostLinks = () =>
  page.evaluate(() => [...document.querySelectorAll('main a[href]')].filter((a) => /\/posts\/[^/]+\/$/.test(a.getAttribute('href') ?? '')).length)

let page
try {
  // ── 1. 文章列表行结构 ─────────────────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    page = await ctx.newPage()
    await page.goto(`${O}/posts/`, { waitUntil: 'load' })
    const r = await page.evaluate(() => {
      const row = document.querySelector('main li a[href*="/posts/"]')
      if (!row) return null
      const time = row.querySelector('time')
      const title = row.querySelector('h3')
      const excerpt = row.querySelector('p.line-clamp-2')
      return {
        dateW: time ? Math.round(time.getBoundingClientRect().width) : null,
        titleSize: title ? getComputedStyle(title).fontSize : null,
        clamp: excerpt ? getComputedStyle(excerpt).webkitLineClamp : null,
        meta: row.querySelector('p:last-child')?.textContent?.trim() ?? null,
        rows: document.querySelectorAll('main li a[href*="/posts/"]').length,
      }
    })
    ok(
      '[列表] 行结构：日期列 96px、标题 17px、摘要两行截断、元信息带分钟数',
      !!r && r.dateW === 96 && r.titleSize === '17px' && r.clamp === '2' && /分钟/.test(r.meta ?? ''),
      JSON.stringify(r),
    )
    const page1 = await countPostLinks()
    await page.goto(`${O}/posts/page/2/`, { waitUntil: 'load' })
    const page2 = await countPostLinks()
    ok('[列表] 6 篇文章按 4 篇一页分两页', page1 === 4 && page2 === 2, `第 1 页=${page1} 第 2 页=${page2}`)

    // ── 2. 分页控件 ───────────────────────────────────────────────────
    const p = await page.evaluate(() => {
      const nav = document.querySelector('nav[aria-label="分页"]')
      if (!nav) return null
      const links = [...nav.querySelectorAll('ol a')]
      const cur = nav.querySelector('a[aria-current="page"]')
      const other = links.find((a) => a !== cur)
      return {
        hrefs: links.map((a) => a.getAttribute('href')),
        curHref: cur?.getAttribute('href') ?? null,
        curClass: cur?.className ?? null,
        curH: cur ? Math.round(cur.getBoundingClientRect().height) : null,
        otherH: other ? Math.round(other.getBoundingClientRect().height) : null,
        curColor: cur ? getComputedStyle(cur).color : null,
        otherColor: other ? getComputedStyle(other).color : null,
      }
    })
    ok('[分页] 控件 44px（触控目标不缩水）', !!p && p.curH === 44 && p.otherH === 44, JSON.stringify({ cur: p?.curH, other: p?.otherH }))
    ok(
      '[分页] 当前页标 aria-current 且走朱红令牌，其它页是墨色',
      !!p && p.curClass?.includes('text-ds-accent-text') && p.curColor !== p.otherColor,
      JSON.stringify({ cur: p?.curColor, other: p?.otherColor, cls: p?.curClass }),
    )
    ok(
      '[分页] 第 1 页是 /posts、第 2 页是 /posts/page/2（尾斜杠）',
      !!p && p.hrefs.includes('/blog/posts/') && p.hrefs.includes('/blog/posts/page/2/'),
      JSON.stringify(p?.hrefs),
    )
    await ctx.close()
  }

  // ── 3. 分类：列表计数与详情页行数自洽 ─────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    page = await ctx.newPage()
    await page.goto(`${O}/categories/`, { waitUntil: 'load' })
    const cats = await page.evaluate(() =>
      [...document.querySelectorAll('main li a[href*="/categories/"]')].map((a) => ({
        href: a.getAttribute('href'),
        name: a.querySelector('span')?.textContent?.trim() ?? null,
        count: Number((a.textContent?.match(/(\d+)\s*篇/) ?? [])[1] ?? NaN),
      })),
    )
    const detail = []
    for (const c of cats) {
      await page.goto(`${O}${c.href.replace(/^\/blog/, '')}`, { waitUntil: 'load' })
      detail.push({ name: c.name, listed: c.count, rows: await countPostLinks() })
    }
    ok(
      '[分类] 列表计数与各分类详情页行数一致',
      cats.length > 0 && detail.every((d) => d.listed === d.rows),
      JSON.stringify(detail),
    )
    await ctx.close()
  }

  // ── 4. 标签：计数自洽 + 薄标签 noindex ────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    page = await ctx.newPage()
    await page.goto(`${O}/tags/`, { waitUntil: 'load' })
    const tags = await page.evaluate(() =>
      [...document.querySelectorAll('main a[href*="/tags/"]')].map((a) => ({
        href: a.getAttribute('href'),
        name: a.querySelector('span')?.textContent?.trim() ?? null,
        count: Number(a.querySelector('span:last-child')?.textContent?.trim() ?? NaN),
      })),
    )
    const thin = tags.filter((t) => t.count === 1).slice(0, 3)
    const detail = []
    for (const t of thin) {
      await page.goto(`${O}${t.href.replace(/^\/blog/, '')}`, { waitUntil: 'load' })
      const r = await page.evaluate(() => ({
        robots: document.querySelector('meta[name="robots"]')?.getAttribute('content') ?? null,
        rows: [...document.querySelectorAll('main a[href]')].filter((a) => /\/posts\/[^/]+\/$/.test(a.getAttribute('href') ?? '')).length,
      }))
      detail.push({ name: t.name, listed: t.count, ...r })
    }
    ok(
      '[标签] 薄标签（1 篇）页 noindex 且行数与计数一致',
      thin.length > 0 && detail.every((d) => /noindex/.test(d.robots ?? '') && d.rows === d.listed),
      JSON.stringify(detail),
    )
    await ctx.close()
  }

  // ── 5. 系列：详情页不链回自己 ─────────────────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    page = await ctx.newPage()
    await page.goto(`${O}/series/`, { waitUntil: 'load' })
    const first = await page.evaluate(() => document.querySelector('main a[href*="/series/"]')?.getAttribute('href') ?? null)
    if (first) {
      await page.goto(`${O}${first.replace(/^\/blog/, '')}`, { waitUntil: 'load' })
      const self = await page.evaluate(() => {
        const here = location.pathname
        const links = [...document.querySelectorAll('main a[href]')].map((a) => a.getAttribute('href'))
        return { here, selfLinks: links.filter((h) => h === here).length, rows: links.filter((h) => /\/posts\/[^/]+\/$/.test(h ?? '')).length }
      })
      ok('[系列] 详情页不再链回自己', self.selfLinks === 0 && self.rows > 0, JSON.stringify(self))
    } else {
      ok('[系列] 详情页不再链回自己', false, '系列列表里没有链接')
    }
    await ctx.close()
  }

  // ── 6. 归档：年份分组 + 行日期列 48px + 行数 = 文章总数 ───────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    page = await ctx.newPage()
    await page.goto(`${O}/archive/`, { waitUntil: 'load' })
    const r = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('main li a[href*="/posts/"]')]
      const time = rows[0]?.querySelector('time')
      return {
        years: [...document.querySelectorAll('main section h2')].map((h) => h.textContent?.trim()),
        dateW: time ? Math.round(time.getBoundingClientRect().width) : null,
        rows: rows.length,
      }
    })
    // 归档要覆盖全部文章：总数按分页两页的链接数加起来算（/posts 单页只有 4 篇）。
    const total = await page.evaluate(async () => {
      const count = async (path) => {
        const html = await (await fetch(path)).text()
        return (html.match(/href="\/blog\/posts\/[^/]+\/"/g) ?? []).length
      }
      return (await count('/blog/posts/')) + (await count('/blog/posts/page/2/'))
    })
    ok(
      '[归档] 按年份分组、行日期列 48px',
      r.years.length > 0 && r.dateW === 48,
      JSON.stringify(r),
    )
    ok('[归档] 行数覆盖全部文章', r.rows === total && total === 6, `归档行=${r.rows} 全站文章=${total}`)
    await ctx.close()
  }

  // ── 7. 主题：切换写 luvisage-theme；预置脚本首帧即 dark ──────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
    page = await ctx.newPage()
    await page.goto(`${O}/`, { waitUntil: 'load' })
    await page.waitForSelector('header button[aria-label*="模式"]', { timeout: 15000 })
    await page.click('header button[aria-label*="模式"]')
    // 不等固定时长：点击后的写入是异步的，机器一忙 500ms 就不够（曾因此偶发失败）。
    // 两个条件一起等：只等 localStorage 会在 class 还没落时读走，判成 light
    // （§11.103 首轮实测到一次 {"cls":"light","key":"dark"}）。
    await page
      .waitForFunction(
        () => localStorage.getItem('luvisage-theme') === 'dark' && /dark/.test(document.documentElement.className),
        { timeout: 8000 },
      )
      .catch(() => {})
    const after = await page.evaluate(() => ({
      cls: document.documentElement.className,
      key: localStorage.getItem('luvisage-theme'),
      old: localStorage.getItem('theme'),
    }))
    ok('[主题] 切换后写入 luvisage-theme 并给 html 加 .dark', after.key === 'dark' && /dark/.test(after.cls), JSON.stringify(after))
    await ctx.close()
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
    await ctx.addInitScript(() => {
      try {
        localStorage.setItem('luvisage-theme', 'dark')
      } catch {}
    })
    page = await ctx.newPage()
    await page.goto(`${O}/`, { waitUntil: 'domcontentloaded' })
    const first = await page.evaluate(() => document.documentElement.className)
    ok('[主题] 预置脚本首帧即 dark（不闪亮色画布）', /dark/.test(first), `首帧 class="${first}"`)
    await ctx.close()
  }
} finally {
  await browser.close()
  await stop()
}

console.log(fails.length ? `\n${fails.length} 项失败` : '\n全部通过')
process.exit(fails.length ? 1 : 0)
