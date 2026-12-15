import type { Metadata } from 'next'
import { SITE, siteUrl } from '@/lib/constants'
import { getAllCategories, getPostsByCategory } from '@/lib/posts'
import { decodeRouteParam } from '@/lib/route-param'
import { Breadcrumb } from '@/components/shell/breadcrumb'
import { PostList } from '@/components/post/post-list'
import { TagChip } from '@/components/post/tag-chip'

type PageParams = Promise<{ category: string }>

export function generateStaticParams(): Array<{ category: string }> {
  const categories = getAllCategories()
  return categories.map(({ category }) => ({ category }))
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { category: raw } = await params
  const category = decodeRouteParam(raw)
  return {
    title: `${category}`,
    description: `${SITE.title} 上"${category}"分类下的所有文章`,
    alternates: { canonical: siteUrl(`categories/${encodeURIComponent(category)}`) },
  }
}

export default async function CategoryPage({ params }: { params: PageParams }) {
  const { category: raw } = await params
  // 参数到页面里仍是百分号编码的（「AI Agent」→ 「AI%20Agent」），不解码就一条都取不到。
  const category = decodeRouteParam(raw)
  const posts = getPostsByCategory(category)
  const others = getAllCategories().filter((c) => c.category !== category)

  return (
    <div className="font-sans">
      <Breadcrumb items={[{ label: '首页', href: '/' }, { label: '分类', href: '/categories' }, { label: category }]} />

      <header className="mt-6">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">{category}</h1>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{posts.length} 篇</p>
      </header>

      {others.length > 0 && (
        <div className="mt-6 flex flex-wrap gap-2">
          {others.slice(0, 5).map(({ category: other }) => (
            <TagChip key={other} href={`/categories/${encodeURIComponent(other)}`} label={other} />
          ))}
        </div>
      )}

      <div className="mt-10">
        <PostList posts={posts} empty="这个分类下还没有文章。" />
      </div>
    </div>
  )
}
