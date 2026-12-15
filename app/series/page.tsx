import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE, siteUrl } from '@/lib/constants'
import { getAllSeries, getAllPosts } from '@/lib/posts'

export const metadata: Metadata = {
  title: '系列',
  description: `系列文章 - ${SITE.title}`,
  alternates: { canonical: siteUrl('series') },
}

export default function SeriesPage() {
  const series = getAllSeries()
  const allPosts = getAllPosts()

  const startBySeries = new Map<string, string>()
  allPosts.forEach((post) => {
    if (post.series && !startBySeries.has(post.series)) {
      startBySeries.set(post.series, post.title)
    }
  })

  const total = series.reduce((sum, s) => sum + s.count, 0)

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">系列</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          把同一个主题拆成多篇文章写完整，按顺序读效果最好。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {series.length} 个系列 · {total} 篇文章
        </p>
      </header>

      {series.length === 0 ? (
        <p className="mt-12 border-t border-ds-line pt-8 text-[14px] text-ds-ink-2">
          还没有系列文章。在文章 frontmatter 里加 series 与 seriesOrder 就会出现在这里。
        </p>
      ) : (
        <ul className="mt-12 border-t border-ds-line">
          {series.map(({ series: name, count }) => (
            <li key={name} className="border-b border-ds-line">
              <Link href={`/series/${name}`} className="group block py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <span className="text-[17px] font-medium text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                    {name}
                  </span>
                  <span className="flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{count} 篇</span>
                </div>
                {startBySeries.get(name) && (
                  <p className="mt-1 text-[14px] text-ds-ink-2">始于 {startBySeries.get(name)}</p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
