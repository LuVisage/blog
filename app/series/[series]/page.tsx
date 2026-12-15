import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE, siteUrl } from '@/lib/constants'
import { getAllSeries, getPostsBySeries } from '@/lib/posts'
import { decodeRouteParam } from '@/lib/route-param'
import { Breadcrumb } from '@/components/shell/breadcrumb'
import { TagChip } from '@/components/post/tag-chip'

type PageParams = Promise<{ series: string }>

const pad = (n: number) => String(n).padStart(2, '0')

export function generateStaticParams(): Array<{ series: string }> {
  return getAllSeries().map(({ series }) => ({ series }))
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { series: raw } = await params
  const series = decodeRouteParam(raw)
  return {
    title: `系列：${series}`,
    description: `${SITE.title} 上"${series}"系列的所有文章`,
    alternates: { canonical: siteUrl(`series/${encodeURIComponent(series)}`) },
  }
}

export default async function SeriesDetailPage({ params }: { params: PageParams }) {
  const { series: raw } = await params
  // 参数到页面里仍是百分号编码的（「博客搭建」→ 「%E5%8D%9A%E5%AE%A2%E6%90%AD%E5%BB%BA」），
  // 不解码就一条都取不到。
  const series = decodeRouteParam(raw)
  const posts = getPostsBySeries(series)
  const others = getAllSeries().filter((s) => s.series !== series)
  const totalMinutes = posts.reduce((sum, post) => sum + post.readingTime, 0)

  return (
    <div className="font-sans">
      <Breadcrumb items={[{ label: '首页', href: '/' }, { label: '系列', href: '/series' }, { label: series }]} />

      <header className="mt-6">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">{series}</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          下面的编号即推荐阅读顺序。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {posts.length} 篇 · 约 {totalMinutes} 分钟
        </p>
      </header>

      {others.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {others.slice(0, 6).map(({ series: other }) => (
            <TagChip key={other} href={`/series/${encodeURIComponent(other)}`} label={other} />
          ))}
        </div>
      )}

      {posts.length === 0 ? (
        <p className="mt-10 border-t border-ds-line pt-8 text-[14px] text-ds-ink-2">这个系列下还没有文章。</p>
      ) : (
        <ol className="mt-10 border-t border-ds-line">
          {posts.map((post, index) => (
            <li key={post.slug} className="border-b border-ds-line">
              <Link href={`/posts/${post.slug}`} className="group flex items-start gap-4 py-5">
                <span className="mt-1 w-10 flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                  {pad(index + 1)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-medium text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                    {post.title}
                  </span>
                  {post.description && (
                    <span className="mt-1 line-clamp-1 text-[14px] leading-[1.6] text-ds-ink-2">{post.description}</span>
                  )}
                </span>
                <span className="mt-1 w-16 flex-none text-right font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                  {post.readingTime} 分钟
                </span>
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
