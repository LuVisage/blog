import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { SITE } from '@/lib/constants'
import { getAllPosts, getPaginatedPosts } from '@/lib/posts'
import { PostList } from '@/components/post/post-list'
import { PostSidebar } from '@/components/post/post-sidebar'
import { Pagination } from '@/components/post/pagination'

type PageParams = Promise<{ page: string }>

/** 第 1 页是 /posts/，静态导出只补第 2 页往后。 */
export function generateStaticParams() {
  const totalPages = Math.ceil(getAllPosts().length / SITE.postsPerPage)
  return Array.from({ length: Math.max(0, totalPages - 1) }, (_, i) => ({ page: String(i + 2) }))
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { page } = await params
  return {
    title: `文章 · 第 ${page} 页`,
    description: `${SITE.title} 的文章列表，第 ${page} 页`,
  }
}

export default async function PostsPagedPage({ params }: { params: PageParams }) {
  const { page } = await params
  const current = Number(page)
  if (!Number.isInteger(current) || current < 2) notFound()

  const all = getAllPosts()
  const { posts, totalPages } = getPaginatedPosts(current, SITE.postsPerPage)
  if (current > totalPages || posts.length === 0) notFound()

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">
          文章 · 第 {current} 页
        </h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          按发布时间倒序排列，翻页继续往下读。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {all.length} 篇 · 第 {current} / {totalPages} 页
        </p>
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0">
          <PostList posts={posts} />
          <Pagination current={current} total={totalPages} />
        </div>
        <PostSidebar />
      </div>
    </div>
  )
}
