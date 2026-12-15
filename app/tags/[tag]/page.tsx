import type { Metadata } from 'next'
import { SITE, siteUrl } from '@/lib/constants'
import { getAllTags, getPostsByTag } from '@/lib/posts'
import { decodeRouteParam } from '@/lib/route-param'
import { Breadcrumb } from '@/components/shell/breadcrumb'
import { PostList } from '@/components/post/post-list'
import { TagChip } from '@/components/post/tag-chip'

type PageParams = Promise<{ tag: string }>

export function generateStaticParams() {
  return getAllTags().map(({ tag }) => ({ tag }))
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { tag: raw } = await params
  const tag = decodeRouteParam(raw)
  const count = getPostsByTag(tag).length
  return {
    title: `${tag}`,
    description: `${SITE.title} 上关于"${tag}"的所有文章`,
    alternates: { canonical: siteUrl(`tags/${encodeURIComponent(tag)}`) },
    // 少于两篇的标签页是薄页：留给人看，不给搜索引擎。
    robots: count < 2 ? { index: false, follow: true } : { index: true, follow: true },
  }
}

export default async function TagPage({ params }: { params: PageParams }) {
  const { tag: raw } = await params
  // 参数到页面里仍是百分号编码的（「AI 编程」→ 「AI%20%E7%BC%96%E7%A8%8B」），不解码就一条都取不到。
  const tag = decodeRouteParam(raw)
  const posts = getPostsByTag(tag)
  const others = getAllTags().filter((t) => t.tag !== tag)

  return (
    <div className="font-sans">
      <Breadcrumb items={[{ label: '首页', href: '/' }, { label: '标签', href: '/tags' }, { label: tag }]} />

      <header className="mt-6">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">{tag}</h1>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{posts.length} 篇</p>
      </header>

      {others.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {others.slice(0, 8).map(({ tag: other }) => (
            <TagChip key={other} href={`/tags/${encodeURIComponent(other)}`} label={other} />
          ))}
        </div>
      )}

      <div className="mt-10">
        <PostList posts={posts} empty="这个标签下还没有文章。" />
      </div>
    </div>
  )
}
