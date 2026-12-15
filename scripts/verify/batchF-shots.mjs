// 新版目检截图：首页 / 课程 / 课时 / 文章 / 列表 / 归档 / 标签 / 搜索 / 关于 / 订阅 / 书签 / 404，
// 亮色 1440、暗色 1440，另加几页 390 窄屏。
// 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
// 截图默认落在本脚本所在目录，用 SHOTS_OUT 覆盖。
// 拍完逐像素比对 scripts/verify/baseline/ 下的基线并判回归（判据见文件末尾）。
// 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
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
const OUT = process.env.SHOTS_OUT || dirname(fileURLToPath(import.meta.url))

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] })

const shots = [
  ['home', '/'],
  ['learn', '/learn/'],
  ['course', '/learn/agent/'],
  ['lesson', '/learn/agent/day-00/'],
  ['posts', '/posts/'],
  ['post', '/posts/agent-roadmap-40-days/'],
  ['archive', '/archive/'],
  ['tags', '/tags/'],
  ['search', '/search/?q=Agent'],
  ['about', '/about/'],
  ['subscribe', '/subscribe/'],
  ['bookmarks', '/bookmarks/'],
  ['privacy', '/privacy/'],
  ['terms', '/terms/'],
  ['uilab', '/ui-lab/'],
  ['notfound', '/404.html'],
]

// 搜索页要等检索结果落地再拍，否则拍到的是骨架屏。
const settle = async (page, name) => {
  if (name === 'search') {
    await page.waitForSelector('a:has(span.line-clamp-2)', { timeout: 20000 }).catch(() => {})
  }
  await page.waitForTimeout(600)
}

const captured = []

for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme })
  const page = await ctx.newPage()
  for (const [name, path] of shots) {
    await page.goto(O + path, { waitUntil: 'load', timeout: 60000 })
    await settle(page, name)
    const file = `batchF-${name}-${scheme}.png`
    await page.screenshot({ path: `${OUT}/${file}`, fullPage: false })
    captured.push(file)
  }
  await ctx.close()
}

// 窄屏：只拍最容易被挤坏的三页。
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, colorScheme: 'light' })
  const page = await ctx.newPage()
  for (const [name, path] of [['home', '/'], ['lesson', '/learn/agent/day-00/'], ['post', '/posts/agent-roadmap-40-days/']]) {
    await page.goto(O + path, { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(700)
    const file = `batchF-${name}-mobile.png`
    await page.screenshot({ path: `${OUT}/${file}`, fullPage: false })
    captured.push(file)
  }
  await ctx.close()
}

// 首屏密度：首页 900px 内能看到几门课、几篇文章。
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(600)
  const m = await page.evaluate(() => {
    const top = (el) => (el ? Math.round(el.getBoundingClientRect().top) : null)
    const cards = [...document.querySelectorAll('main a[href^="/blog/learn/"]')]
    const rows = [...document.querySelectorAll('main a[href*="/posts/"]')]
    return {
      h1Top: top(document.querySelector('h1')),
      courseCards: cards.length,
      courseCardsInFirstScreen: cards.filter((c) => c.getBoundingClientRect().top < 900).length,
      postRows: rows.length,
      postRowsInFirstScreen: rows.filter((r) => r.getBoundingClientRect().top < 900).length,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
    }
  })
  console.log('首页首屏:', JSON.stringify(m))
  await ctx.close()
}

// ── 回归比对 ─────────────────────────────────────────────────────────────
// 拍完逐像素比对 scripts/verify/baseline/ 下的基线（路径写死，不再靠环境变量）。
// 整图哈希会把页头图标那类抗锯齿抖动判成回归（§11.101 / §11.104 实测 138~159 px、
// maxDelta 43），所以这里分两档判：弱差异（单像素 RGB 差之和 ≤ WEAK_MAX）算抖动，
// 容忍到 WEAK_RATIO_MAX；强差异（> WEAK_MAX）必须为 0 —— 元素出现 / 消失、改色
// 这类真回归都是大面积强差异，抖动只会留下零星弱差异。有强差异或弱差异超限时退出码 1。
const WEAK_MAX = 90
const WEAK_RATIO_MAX = 0.002
const BASELINE = resolve(dirname(fileURLToPath(import.meta.url)), 'baseline')
let regressionFailed = 0

if (!existsSync(BASELINE)) {
  console.log(`基线目录不存在，跳过回归比对：${BASELINE}`)
} else {
  const ctx = await browser.newContext()
  const page = await ctx.newPage()
  await page.goto('about:blank')
  const baseNames = new Set(readdirSync(BASELINE))
  const rows = []

  for (const name of captured) {
    if (!baseNames.has(name)) {
      rows.push({ name, kind: '新增', detail: '基线里没有这张' })
      continue
    }
    const stats = await page.evaluate(
      async ([a, b, weakMax]) => {
        const load = (b64) =>
          new Promise((res, rej) => {
            const img = new Image()
            img.onload = () => res(img)
            img.onerror = () => rej(new Error('decode failed'))
            img.src = `data:image/png;base64,${b64}`
          })
        const [ia, ib] = await Promise.all([load(a), load(b)])
        if (ia.width !== ib.width || ia.height !== ib.height) {
          return { sizeMismatch: `${ia.width}x${ia.height} → ${ib.width}x${ib.height}` }
        }
        const grab = (img) => {
          const c = document.createElement('canvas')
          c.width = img.width
          c.height = img.height
          const g = c.getContext('2d', { willReadFrequently: true })
          g.drawImage(img, 0, 0)
          return g.getImageData(0, 0, img.width, img.height)
        }
        const da = grab(ia)
        const db = grab(ib)
        const total = ia.width * ia.height
        let weak = 0
        let strong = 0
        let maxDelta = 0
        let minX = Infinity
        let minY = Infinity
        let maxX = -1
        let maxY = -1
        for (let y = 0; y < ia.height; y++) {
          for (let x = 0; x < ia.width; x++) {
            const i = (y * ia.width + x) * 4
            const d =
              Math.abs(da.data[i] - db.data[i]) +
              Math.abs(da.data[i + 1] - db.data[i + 1]) +
              Math.abs(da.data[i + 2] - db.data[i + 2])
            if (d === 0) continue
            if (d > maxDelta) maxDelta = d
            if (d > weakMax) {
              strong++
              if (x < minX) minX = x
              if (x > maxX) maxX = x
              if (y < minY) minY = y
              if (y > maxY) maxY = y
            } else {
              weak++
            }
          }
        }
        return {
          total,
          weak,
          strong,
          maxDelta,
          weakRatio: weak / total,
          strongBox: strong ? `${minX},${minY}–${maxX},${maxY}` : null,
        }
      },
      [readFileSync(`${BASELINE}/${name}`).toString('base64'), readFileSync(`${OUT}/${name}`).toString('base64'), WEAK_MAX],
    )

    if (stats.sizeMismatch) {
      rows.push({ name, kind: '失败', detail: `尺寸变了 ${stats.sizeMismatch}` })
    } else if (stats.strong > 0) {
      rows.push({ name, kind: '失败', detail: `强差异 ${stats.strong} px（包围盒 ${stats.strongBox}）· 弱差异 ${stats.weak} px` })
    } else if (stats.weakRatio > WEAK_RATIO_MAX) {
      rows.push({
        name,
        kind: '失败',
        detail: `弱差异 ${stats.weak} px = ${(stats.weakRatio * 100).toFixed(3)}%，超过容忍上限 ${(WEAK_RATIO_MAX * 100).toFixed(1)}%`,
      })
    } else if (stats.weak === 0) {
      rows.push({ name, kind: '一致', detail: '' })
    } else {
      rows.push({
        name,
        kind: '容忍',
        detail: `弱差异 ${stats.weak} px（${(stats.weakRatio * 100).toFixed(3)}%）maxDelta ${stats.maxDelta}`,
      })
    }
  }

  // 基线里有、这一轮没拍到的。
  for (const name of baseNames) {
    if (name.startsWith('batchF-') && name.endsWith('.png') && !captured.includes(name)) {
      rows.push({ name, kind: '失败', detail: '基线里有、这一轮没拍到' })
    }
  }
  await ctx.close()

  const count = (kind) => rows.filter((r) => r.kind === kind).length
  console.log(
    `回归比对（基线 ${BASELINE}）：${rows.length} 张 · 一致 ${count('一致')} · 容忍 ${count('容忍')} · 失败 ${count('失败')} · 新增 ${count('新增')}`,
  )
  for (const r of rows) {
    if (r.kind === '一致') continue
    console.log(`  ${r.kind === '失败' ? 'FAIL' : r.kind === '容忍' ? 'ok  ' : 'new '} ${r.name}${r.detail ? ' · ' + r.detail : ''}`)
  }
  regressionFailed = count('失败')
}

await browser.close()
await stop()
console.log('截图完成')
if (regressionFailed > 0) {
  console.log(`回归比对失败 ${regressionFailed} 张`)
  process.exitCode = 1
}
