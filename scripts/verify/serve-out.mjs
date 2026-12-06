// 零安装静态服务器：把 next export 的 out/ 起在本机端口上，供 scripts/verify 的三个探针使用。
// 用法：node scripts/verify/serve-out.mjs [--root=<out 目录>] [--port=8126] [--strip=blog] [--no-strip]
// 默认值刻意与探针的默认 ORIGIN 对齐（127.0.0.1:8126 + /blog 前缀），所以探针在没有外部服务时
// 可以直接 import { ensureOrigin } 自己把服务起起来 —— clone 之后不必另开终端。
import { createServer } from 'node:http'
import { existsSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { dirname, extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const REPO = resolve(HERE, '../..')
const DEFAULT_ROOT = resolve(REPO, 'out')
const DEFAULT_PORT = 8126
const DEFAULT_STRIP = 'blog'

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.ico': 'image/x-icon',
}

const prefix = (strip) => (strip ? `/${String(strip).replace(/^\/+|\/+$/g, '')}` : '')

/** 起一个只监听 127.0.0.1 的静态服务，listen 完成后 resolve。 */
export function startServer({ root = DEFAULT_ROOT, port = DEFAULT_PORT, strip = DEFAULT_STRIP } = {}) {
  const ROOT = resolve(root)
  // 站点按 .env.production 里的 NEXT_PUBLIC_BASE_PATH=/blog 导出，但 out/ 的目录树不带这一层，
  // 所以本地服务要把这个 URL 前缀剥掉才能寻到址。
  const STRIP = prefix(strip)
  const server = createServer(async (req, res) => {
    const raw = decodeURIComponent(new URL(req.url, 'http://x').pathname)
    const path =
      STRIP && (raw === STRIP || raw.startsWith(`${STRIP}/`)) ? raw.slice(STRIP.length) || '/' : raw
    // 只在 ROOT 之内寻址，避免 ../ 越界
    let target = normalize(join(ROOT, path))
    if (!target.startsWith(ROOT)) {
      res.writeHead(403).end()
      return
    }
    if (path.endsWith('/')) target = join(target, 'index.html')
    else if (!extname(target)) target += '.html'

    try {
      const body = await readFile(target)
      res.writeHead(200, { 'content-type': TYPES[extname(target)] || 'application/octet-stream' })
      res.end(body)
    } catch {
      res.writeHead(404, { 'content-type': 'text/html; charset=utf-8' })
      res.end('<h1>404</h1>')
    }
  })
  return new Promise((ok, bad) => {
    server.once('error', bad)
    server.listen(port, '127.0.0.1', () => ok(server))
  })
}

async function reachable(url) {
  try {
    await fetch(url, { signal: AbortSignal.timeout(2000) })
    return true
  } catch {
    return false
  }
}

/**
 * 探针入口：拿到一个可用的 ORIGIN，结束前调用 stop() 收尾。
 * 1) 环境变量 ORIGIN 给出 → 用它，不起服务（外部服务由调用方负责）
 * 2) 默认地址已有服务 → 直接用（手动起过 serve-out.mjs 的情况）
 * 3) 都没有 → 自己起一个；out/ 不存在时提示先 npm run build
 */
export async function ensureOrigin({ root = DEFAULT_ROOT, port = DEFAULT_PORT, strip = DEFAULT_STRIP } = {}) {
  if (process.env.ORIGIN) return { origin: process.env.ORIGIN, stop: async () => {} }
  const origin = `http://127.0.0.1:${port}${prefix(strip)}`
  if (await reachable(`${origin}/`)) return { origin, stop: async () => {} }
  if (!existsSync(join(resolve(root), 'index.html'))) {
    console.error(`找不到 ${resolve(root)}/index.html —— 先在仓库根跑 npm run build。`)
    process.exit(1)
  }
  const server = await startServer({ root, port, strip })
  return {
    origin,
    stop: () =>
      new Promise((ok) => {
        server.closeAllConnections?.()
        server.close(() => ok())
      }),
  }
}

if (import.meta.main) {
  const args = {}
  for (const a of process.argv.slice(2)) {
    if (!a.startsWith('--')) continue
    const eq = a.indexOf('=')
    if (eq === -1) args[a.slice(2)] = true
    else args[a.slice(2, eq)] = decodeURIComponent(a.slice(eq + 1))
  }
  const root = typeof args.root === 'string' ? args.root : DEFAULT_ROOT
  const port = +(args.port || DEFAULT_PORT)
  let strip = DEFAULT_STRIP
  if (args['no-strip']) strip = ''
  else if (typeof args.strip === 'string') strip = args.strip
  await startServer({ root, port, strip })
  console.log(`serving ${resolve(root)} on http://127.0.0.1:${port}${prefix(strip)}`)
}
