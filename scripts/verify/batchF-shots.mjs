// 去 AI 味（批 F）目检截图：首页 / 关于 / 订阅 / 404，亮色 1440 与暗色 1440。
// 不需要另起服务：没有 ORIGIN 且默认地址无响应时，会自己用 serve-out.mjs 把 out/ 起起来。
// 截图默认落在本脚本所在目录，用 SHOTS_OUT 覆盖。
// 前置条件只有两条：仓库根跑过 npm run build（out/ 存在）、本机有 playwright-core。
import { dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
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
const { origin: O, stop } = await ensureOrigin()
const OUT = process.env.SHOTS_OUT || dirname(fileURLToPath(import.meta.url))

const browser = await chromium.launch({ executablePath: EXE, args: ['--no-sandbox'] })

const shots = [
  ['home', '/'],
  ['about', '/about/'],
  ['subscribe', '/subscribe/'],
  ['notfound', '/404/'],
]

for (const scheme of ['light', 'dark']) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: scheme })
  const page = await ctx.newPage()
  for (const [name, path] of shots) {
    await page.goto(O + path, { waitUntil: 'load', timeout: 60000 })
    await page.waitForTimeout(500)
    await page.screenshot({ path: `${OUT}/batchF-${name}-${scheme}.png`, fullPage: false })
  }
  await ctx.close()
}

// 首屏密度：首页 900px 内能看到几行文章
{
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, colorScheme: 'light' })
  const page = await ctx.newPage()
  await page.goto(O + '/', { waitUntil: 'load', timeout: 60000 })
  await page.waitForTimeout(500)
  const m = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('.h-row')].map((r) => Math.round(r.getBoundingClientRect().top))
    const hero = document.querySelector('.h-hero')
    const h1 = document.querySelector('.h-statement')
    return {
      heroBottom: hero ? Math.round(hero.getBoundingClientRect().bottom) : null,
      h1Top: h1 ? Math.round(h1.getBoundingClientRect().top) : null,
      rowTops: rows,
      rowsInFirstScreen: rows.filter((t) => t < 900).length,
      sections: document.querySelectorAll('.h-sec').length,
      courses: document.querySelectorAll('.h-course').length,
      series: document.querySelectorAll('.h-serie').length,
    }
  })
  console.log('首页首屏:', JSON.stringify(m))
  await ctx.close()
}

await browser.close()
await stop()
console.log('截图完成')
