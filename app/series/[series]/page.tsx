import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE } from '@/lib/constants'
import { getAllSeries, getPostsBySeries } from '@/lib/posts'
import { decodeRouteParam } from '@/lib/route-param'
import { PostList } from '@/components/post-list'
import { PageMasthead } from '@/components/page-masthead'
import { IconArrowLeft } from '@tabler/icons-react'
import { format, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'

type PageParams = Promise<{ series: string }>

export function generateStaticParams(): Array<{ series: string }> {
  return getAllSeries().map(({ series }) => ({ series }))
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { series: raw } = await params
  const series = decodeRouteParam(raw)
  return {
    title: `系列：${series}`,
    description: `${SITE.title} 上"${series}"系列的所有文章`,
  }
}

export default async function SeriesDetailPage({ params }: { params: PageParams }) {
  const { series: raw } = await params
  // 参数到页面里仍是百分号编码的（「博客搭建」→ 「%E5%8D%9A%E5%AE%A2%E6%90%AD%E5%BB%BA」），
  // 不解码就一条都取不到。
  const series = decodeRouteParam(raw)
  const posts = getPostsBySeries(series)
  const others = getAllSeries().filter((s) => s.series !== series)

  // 零篇不再 notFound()：PostList 自带空态。注意 last 必须跟着空数组走，
  // 否则「最近更新」会去读 undefined.date 直接抛错。
  const totalMinutes = posts.reduce((sum, p) => sum + p.readingTime, 0)
  const last = posts[posts.length - 1]

  return (
    <div>
      <PageMasthead
        breadcrumb={[
          { label: '首页', href: '/' },
          { label: '系列', href: '/series' },
          { label: series },
        ]}
        eyebrow={`系列 / ${series}`}
        title={series}
        lead={`${SITE.title} 上「${series}」系列的全部文章，下面的编号即推荐阅读顺序。`}
        counter={`${posts.length} 篇 · 约 ${totalMinutes} 分钟`}
      />

      <div className="flex flex-wrap items-center gap-2 mb-10 pb-5" style={{ borderBottom: '1px solid var(--line)' }}>
        <Link href="/series" className="btn-ghost text-sm">
          <IconArrowLeft size={14} strokeWidth={2} />
          全部系列
        </Link>
        {last && (
          <span className="meta ml-auto">最近更新 {format(parseISO(last.date), 'yyyy.MM.dd', { locale: zhCN })}</span>
        )}
      </div>

      {others.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-10">
          <span className="eyebrow self-center mr-1">其他系列</span>
          {others.slice(0, 6).map(({ series: other }) => (
            <Link
              key={other}
              href={`/series/${encodeURIComponent(other)}`}
              className="chip px-2.5 py-1 text-xs transition-colors hover:border-[var(--accent-line)] tint-muted"
            >
              {other}
            </Link>
          ))}
        </div>
      )}

      <div className="page-list-narrow">
        {/* 站在系列页上时行内的系列链接会整页链回自己，摘掉。 */}
        <PostList posts={posts} hideSeries />
      </div>
    </div>
  )
}
