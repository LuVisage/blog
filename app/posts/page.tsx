import type { Metadata } from 'next'
import { SITE, siteUrl } from '@/lib/constants'
import { getAllPosts, getPaginatedPosts } from '@/lib/posts'
import { PostList } from '@/components/post/post-list'
import { PostSidebar } from '@/components/post/post-sidebar'
import { Pagination } from '@/components/post/pagination'

export const metadata: Metadata = {
  title: '文章',
  description: `所有文章列表 - ${SITE.title}`,
  alternates: { canonical: siteUrl('posts') },
  openGraph: {
    title: `文章 | ${SITE.title}`,
    description: `浏览 ${SITE.title} 上的所有文章`,
  },
}

export default function PostsPage() {
  const all = getAllPosts()
  const { posts, totalPages } = getPaginatedPosts(1, SITE.postsPerPage)

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">文章</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          按发布时间倒序排列，翻页继续往下读。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {all.length} 篇 · 最近 {all[0]?.date.slice(0, 10) ?? '—'}
        </p>
      </header>

      <div className="mt-12 grid gap-12 lg:grid-cols-[minmax(0,1fr)_240px]">
        <div className="min-w-0">
          <PostList posts={posts} />
          <Pagination current={1} total={totalPages} />
        </div>
        <PostSidebar />
      </div>
    </div>
  )
}
