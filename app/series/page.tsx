import type { Metadata } from 'next'
import { SITE } from '@/lib/constants'
import { getAllSeries, getAllPosts } from '@/lib/posts'
import { PageMasthead } from '@/components/page-masthead'
import { LedgerRow, Ledger } from '@/components/ledger-row'
import { IndexRail } from '@/components/index-rail'
import { EmptyState } from '@/components/ui/empty-state'
import { IconBooks } from '@tabler/icons-react'

export const metadata: Metadata = {
  title: '系列',
  description: `系列文章 - ${SITE.title}`,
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
  const max = series[0]?.count ?? 1

  return (
    <div>
      <PageMasthead
        breadcrumb={[{ label: '首页', href: '/' }, { label: '系列' }]}
        eyebrow="系列 — Series"
        title="系列"
        lead="把同一个主题拆成多篇文章写完整，按顺序读效果最好。"
        counter={`${series.length} 个系列 · ${total} 篇文章`}
      />

      <div className="grid grid-cols-1 index-grid gap-12 lg:gap-16 items-start">
        <div className="min-w-0">
          {series.length > 0 ? (
            <div>
              <div>
                <div className="shead" style={{ flexWrap: 'wrap' }}>
                  <span className="snum" aria-hidden="true">01</span>
                  <h2>系列索引</h2>
                  <span className="smeta">SERIES · {series.length} 个 · {total} 篇</span>
                </div>
                <Ledger>
                  {series.map(({ series: name, count }, i) => (
                    <LedgerRow
                      key={name}
                      ordinal={i + 1}
                      href={`/series/${name}`}
                      title={name}
                      label={startBySeries.get(name) ? `始于 ${startBySeries.get(name)}` : undefined}
                      meta={`${count} 篇`}
                      ratio={count / max}
                    />
                  ))}
                </Ledger>
              </div>
            </div>
          ) : (
            <EmptyState
              icon={<IconBooks size={30} strokeWidth={1.25} />}
              title="还没有系列文章"
              description="在文章 frontmatter 中添加 series 和 seriesOrder 字段"
            />
          )}
        </div>

        <IndexRail hide={['series']} />
      </div>
    </div>
  )
}
