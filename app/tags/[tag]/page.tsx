import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE } from '@/lib/constants'
import { getAllTags, getPostsByTag } from '@/lib/posts'
import { decodeRouteParam } from '@/lib/route-param'
import { PostList } from '@/components/post-list'
import { PageMasthead } from '@/components/page-masthead'
import { IconArrowLeft } from '@tabler/icons-react'

type PageParams = Promise<{ tag: string }>

export function generateStaticParams() {
  return getAllTags().map(({ tag }) => ({ tag }))
}

export async function generateMetadata({
  params,
}: {
  params: PageParams
}): Promise<Metadata> {
  const { tag: raw } = await params
  const tag = decodeRouteParam(raw)
  return {
    title: `${tag}`,
    description: `${SITE.title} 上关于"${tag}"的所有文章`,
  }
}

export default async function TagPage({ params }: { params: PageParams }) {
  const { tag: raw } = await params
  // 参数到页面里仍是百分号编码的（「AI 编程」→ 「AI%20%E7%BC%96%E7%A8%8B」），不解码就一条都取不到。
  const tag = decodeRouteParam(raw)
  const posts = getPostsByTag(tag)
  const allTags = getAllTags()

  // 零篇不再 notFound()：PostList 自带空态，给引导比 404 有用。
  return (
    <div>
      <PageMasthead
        breadcrumb={[
          { label: '首页', href: '/' },
          { label: '标签', href: '/tags' },
          { label: tag },
        ]}
        eyebrow={`标签 / ${tag}`}
        title={`#${tag}`}
        lead={`${SITE.title} 上关于「${tag}」的全部文章。`}
        counter={`${posts.length} 篇`}
      />

      <div className="flex flex-wrap items-center gap-2 mb-10 pb-5" style={{ borderBottom: '1px solid var(--line)' }}>
        <Link href="/tags" className="btn-ghost text-sm">
          <IconArrowLeft size={14} strokeWidth={2} />
          全部标签
        </Link>
        {allTags.length > 1 && (
          <div className="flex flex-wrap gap-1.5 sm:ml-2">
            {allTags.filter((t) => t.tag !== tag).slice(0, 8).map(({ tag: other }) => (
              <Link
                key={other}
                href={`/tags/${encodeURIComponent(other)}`}
                className="chip px-2.5 py-1 text-xs transition-colors hover:border-[var(--accent-line)] tint-muted"
              >
                {other}
              </Link>
            ))}
          </div>
        )}
      </div>

      <div className="page-list-narrow">
        <PostList posts={posts} />
      </div>
    </div>
  )
}
