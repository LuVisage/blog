import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE } from '@/lib/constants'
import { getAllCategories, getPostsByCategory } from '@/lib/posts'
import { decodeRouteParam } from '@/lib/route-param'
import { PostList } from '@/components/post-list'
import { PageMasthead } from '@/components/page-masthead'
import { IconArrowLeft } from '@tabler/icons-react'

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
  }
}

export default async function CategoryPage({ params }: { params: PageParams }) {
  const { category: raw } = await params
  // 参数到页面里仍是百分号编码的（「AI Agent」→ 「AI%20Agent」），不解码就一条都取不到。
  const category = decodeRouteParam(raw)
  const posts = getPostsByCategory(category)
  const others = getAllCategories().filter((c) => c.category !== category)

  // 零篇不再 notFound()：PostList 自带空态，给「这里还没有文章」的引导比 404 有用。
  return (
    <div>
      <PageMasthead
        breadcrumb={[
          { label: '首页', href: '/' },
          { label: '分类', href: '/categories' },
          { label: category },
        ]}
        eyebrow={`分类 / ${category}`}
        title={category}
        lead={`${SITE.title} 上「${category}」分类下的全部文章。`}
        counter={`${posts.length} 篇`}
      />

      <div className="flex flex-wrap items-center gap-2 mb-10 pb-5" style={{ borderBottom: '1px solid var(--line)' }}>
        <Link href="/categories" className="btn-ghost text-sm">
          <IconArrowLeft size={14} strokeWidth={2} />
          全部分类
        </Link>
        {others.length > 0 && (
          <div className="flex flex-wrap gap-1.5 ml-2">
            {others.slice(0, 5).map(({ category: other }) => (
              <Link
                key={other}
                href={`/categories/${encodeURIComponent(other)}`}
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
