// 批 B（搜索、代码块、收藏与分享）实机验证：只读 + 运行时注入，不改源文件。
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
  // ── 1. 搜索：?q= 预填、结果行摘录与高亮、两行截断 ─────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/search/?q=Agent`, { waitUntil: 'load' })
    await page.waitForSelector('a:has(span.line-clamp-2)', { timeout: 20000 })
    await page.waitForTimeout(500)

    const prefill = await page.inputValue('input[aria-label="搜索全站内容"]')
    ok('[搜索] ?q= 预填到输入框', prefill === 'Agent', `value=${prefill}`)

    const r = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('a')].filter((a) => a.querySelector('span.line-clamp-2'))
      const first = rows[0]
      const excerpt = first?.querySelector('span.line-clamp-2')
      const cs = excerpt ? getComputedStyle(excerpt) : null
      const lh = cs ? parseFloat(cs.lineHeight) : 0
      return {
        rows: rows.length,
        hasExcerpt: !!excerpt,
        marks: excerpt?.querySelectorAll('mark.ds-mark').length ?? 0,
        clamp: cs?.webkitLineClamp ?? null,
        display: cs?.display ?? null,
        lines: excerpt && lh ? Math.round(excerpt.getBoundingClientRect().height / lh) : null,
      }
    })
    ok('[搜索] 结果行带摘录且有 <mark class="ds-mark"> 高亮', r.rows > 0 && r.hasExcerpt && r.marks > 0, JSON.stringify(r))
    ok('[搜索] 摘录两行截断真的生效', r.clamp === '2' && r.lines !== null && r.lines <= 2, `clamp=${r.clamp} 实际行数=${r.lines}`)

    // 筛选档位：零命中的必须 disabled，有命中的必须可点。
    const readFilters = () =>
      page.evaluate(() => {
        const group = document.querySelector('div[role="group"][aria-label="按类型筛选结果"]')
        return [...(group?.querySelectorAll('button') ?? [])].map((b) => {
          const count = b.querySelector('span')?.textContent?.trim()
          return { text: b.textContent?.trim(), count: count === undefined ? null : Number(count), disabled: b.disabled }
        })
      })
    const filters = await readFilters()
    ok(
      '[搜索] 类型筛选档：计数为 0 的禁用、有命中的可点',
      filters.length > 0 && filters.every((f) => (f.count === 0 ? f.disabled : !f.disabled)),
      JSON.stringify(filters),
    )

    const courseCount = await page.locator('div[role="group"][aria-label="按课程筛选结果"]').count()
    ok('[搜索] 课程筛选组存在', courseCount === 1, `命中 ${courseCount}`)

    // 「Agent」这个词每种类型都有命中，零命中禁用这条分支在上面是空跑的。
    // 换几个词找一个真的有零命中档位的查询，把这条断言落到实处。
    let zeroSeen = null
    for (const term of ['LangGraph', '面试', 'PyTorch', '向量']) {
      await page.goto(`${O}/search/?q=${encodeURIComponent(term)}`, { waitUntil: 'load' })
      // 结果是水合后异步检索出来的：等筛选组出现，没有结果就换下一个词。
      const appeared = await page
        .waitForSelector('div[role="group"][aria-label="按类型筛选结果"]', { timeout: 8000 })
        .then(() => true)
        .catch(() => false)
      if (!appeared) continue
      const f = await readFilters()
      const zero = f.filter((x) => x.count === 0)
      if (zero.length > 0) {
        zeroSeen = { term, zero, allConsistent: f.every((x) => (x.count === 0 ? x.disabled : !x.disabled)) }
        break
      }
    }
    ok(
      '[搜索] 存在零命中档位时它确实被禁用',
      !!zeroSeen && zeroSeen.allConsistent && zeroSeen.zero.every((x) => x.disabled),
      JSON.stringify(zeroSeen),
    )
    await ctx.close()
  }

  // ── 2. 搜索：清空回到建议词；零命中给课程入口而不是白屏 ───────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/search/?q=Agent`, { waitUntil: 'load' })
    await page.waitForSelector('button[aria-label="清空搜索"]', { timeout: 20000 })
    await page.click('button[aria-label="清空搜索"]')
    await page.waitForTimeout(400)
    const cleared = await page.evaluate(() => ({
      value: document.querySelector('input[aria-label="搜索全站内容"]')?.value ?? null,
      suggestions: document.querySelectorAll('nav[aria-label="检索之外的入口"] button').length,
    }))
    ok('[搜索] 清空后输入框清空并回到建议词', cleared.value === '' && cleared.suggestions > 0, JSON.stringify(cleared))

    await page.goto(`${O}/search/?q=zzz-no-such-term-zzz`, { waitUntil: 'load' })
    await page.waitForTimeout(1500)
    const empty = await page.evaluate(() => ({
      status: document.querySelector('p[role="status"]')?.textContent?.trim() ?? null,
      courseLinks: [...document.querySelectorAll('a[href*="/learn/"]')].length,
    }))
    ok(
      '[搜索] 零命中播报「没有匹配的内容」且仍给课程入口',
      empty.status === '没有匹配的内容' && empty.courseLinks > 0,
      JSON.stringify(empty),
    )
    await ctx.close()
  }

  // ── 3. 代码块：语言标签在静态 HTML 里；复制按钮注入且状态可读 ─────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] })
    const page = await ctx.newPage()
    const res = await page.request.get(`${O}/learn/agent/day-00/`)
    const html = await res.text()
    ok('[代码块] 语言标签 .code-lang 写在静态 HTML 里（无 JS / 打印都在）', /class="[^"]*code-lang/.test(html), `命中 ${(html.match(/code-lang/g) ?? []).length} 处`)

    await page.goto(`${O}/learn/agent/day-00/`, { waitUntil: 'load' })
    await page.waitForSelector('.code-copy', { timeout: 15000 })
    const before = await page.getAttribute('.code-copy', 'aria-label')
    await page.click('.code-copy')
    await page.waitForTimeout(300)
    const after = await page.getAttribute('.code-copy', 'aria-label')
    ok('[代码块] 复制按钮 aria-label 从「复制代码」翻到「已复制」', before === '复制代码' && after === '已复制', `${before} → ${after}`)

    await page.emulateMedia({ media: 'print' })
    const printR = await page.evaluate(() => ({
      copy: getComputedStyle(document.querySelector('.code-copy')).display,
      lang: getComputedStyle(document.querySelector('.code-lang')).display,
    }))
    ok('[代码块] 打印时复制按钮不印、语言标签仍在', printR.copy === 'none' && printR.lang !== 'none', JSON.stringify(printR))
    await ctx.close()
  }

  // ── 4. 收藏：双向播报；存储不可用时退成禁用态 ─────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    const page = await ctx.newPage()
    await page.goto(`${O}/posts/agent-roadmap-40-days/`, { waitUntil: 'load' })
    await page.waitForSelector('button[aria-label*="收藏"]', { timeout: 15000 })
    const status = () => page.evaluate(() => document.querySelector('span[role="status"][aria-live="polite"]')?.textContent?.trim() ?? '')
    await page.click('button[aria-label*="收藏"]')
    await page.waitForTimeout(300)
    const add = await status()
    await page.click('button[aria-label*="收藏"]')
    await page.waitForTimeout(300)
    const remove = await status()
    ok('[收藏] 播报双向', add === '已加入收藏夹' && remove === '已从收藏夹移除', `加=${add} 删=${remove}`)
    await ctx.close()
  }
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await ctx.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error('storage disabled')
      }
    })
    const page = await ctx.newPage()
    await page.goto(`${O}/posts/agent-roadmap-40-days/`, { waitUntil: 'load' })
    await page.waitForTimeout(800)
    const r = await page.evaluate(() => ({
      text: document.querySelector('span[title*="本地存储"]')?.textContent?.trim() ?? null,
      button: document.querySelector('button[aria-label*="收藏"]') !== null,
    }))
    ok(
      '[收藏] 存储不可用时退成「收藏不可用」而不是一枚假装成功的按钮',
      r.text === '收藏不可用' && r.button === false,
      JSON.stringify(r),
    )
    await ctx.close()
  }

  // ── 5. 分享：剪贴板失败时有文案 + 读屏播报 ────────────────────────────
  {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
    await ctx.addInitScript(() => {
      // 异步剪贴板与 execCommand 兜底都断掉，模拟非安全上下文 / 策略拒绝。
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText: () => Promise.reject(new Error('denied')) },
      })
      document.execCommand = () => false
    })
    const page = await ctx.newPage()
    await page.goto(`${O}/posts/agent-roadmap-40-days/`, { waitUntil: 'load' })
    const share = page.locator('button[aria-label*="复制"]').first()
    await share.waitFor({ timeout: 15000 })
    await share.click()
    await page.waitForTimeout(400)
    const r = await page.evaluate(() => ({
      label: document.querySelector('button[aria-label*="复制"]')?.getAttribute('aria-label') ?? null,
      status: [...document.querySelectorAll('[role="status"]')].map((n) => n.textContent?.trim()).join(' | '),
    }))
    ok('[分享] 复制失败有文案与播报，不静默', r.label === '复制失败' && /复制失败/.test(r.status), JSON.stringify(r))
    await ctx.close()
  }
} finally {
  await browser.close()
  await stop()
}

console.log(fails.length ? `\n${fails.length} 项失败` : '\n全部通过')
process.exit(fails.length ? 1 : 0)
