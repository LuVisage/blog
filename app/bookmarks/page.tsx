import type { Metadata } from 'next'
import { BookmarksList } from '@/components/bookmarks-list'
import { getAllPosts } from '@/lib/posts'

export const metadata: Metadata = {
  title: '收藏夹',
  description: '保存在当前浏览器里的文章阅读清单。',
  robots: { index: false, follow: true },
}

/**
 * /bookmarks —— 本机阅读清单。
 *
 * 没有一个字节离开浏览器：页面只把公开的文章元数据传进客户端组件，
 * 真正的收藏列表由客户端从 localStorage 读取。所以它不进 sitemap，
 * 也标了 noindex —— 同一份 URL 在不同访客那里本来就不是同一份内容。
 */
export default function BookmarksPage() {
  const posts = getAllPosts()

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">收藏夹</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          把想再读一遍的文章留在这里。不需要账号，也不会同步到别的设备。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3">仅保存在当前浏览器</p>
      </header>

      <BookmarksList posts={posts} />
    </div>
  )
}
