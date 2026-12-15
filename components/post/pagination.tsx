import Link from 'next/link'

const href = (page: number) => (page === 1 ? '/posts' : `/posts/page/${page}`)

/** 分页：第 1 页是 /posts，静态导出只补第 2 页往后。 */
export function Pagination({ current, total }: { current: number; total: number }) {
  if (total <= 1) return null

  const pages = Array.from({ length: total }, (_, i) => i + 1)

  return (
    <nav aria-label="分页" className="mt-12 flex items-center justify-between gap-4 font-mono text-[12.5px]">
      {current > 1 ? (
        <Link href={href(current - 1)} className="inline-flex min-h-11 items-center text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink">
          上一页
        </Link>
      ) : (
        <span className="min-h-11" />
      )}

      <ol className="flex items-center gap-1">
        {pages.map((page) => (
          <li key={page}>
            <Link
              href={href(page)}
              aria-current={page === current ? 'page' : undefined}
              className={`inline-flex min-h-11 min-w-11 items-center justify-center tabular-nums transition-colors duration-200 ${
                page === current ? 'text-ds-accent-text' : 'text-ds-ink-3 hover:text-ds-ink'
              }`}
            >
              {page}
            </Link>
          </li>
        ))}
      </ol>

      {current < total ? (
        <Link href={href(current + 1)} className="inline-flex min-h-11 items-center text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink">
          下一页
        </Link>
      ) : (
        <span className="min-h-11" />
      )}
    </nav>
  )
}
