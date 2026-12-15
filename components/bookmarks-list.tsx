'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { IconBookmark, IconX } from '@tabler/icons-react'
import { isStorageAvailable, readBookmarks, removeBookmark, subscribeBookmarks } from '@/lib/bookmarks'
import type { PostMeta } from '@/lib/posts'

export function BookmarksList({ posts }: { posts: PostMeta[] }) {
  // 收藏只存在本机 localStorage：SSR 首帧不能假装知道内容，先渲染读取态，
  // 挂载后同步一次，此后同页事件与跨标签页 storage 事件都走同一入口。
  const [ready, setReady] = useState(false)
  const [available, setAvailable] = useState(true)
  const [items, setItems] = useState<PostMeta[]>([])
  const listRef = useRef<HTMLUListElement>(null)
  const emptyRef = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<string | 'empty' | null>(null)

  useEffect(() => {
    // 与文章页的收藏按钮共用同一个判据：存储不可用时本页不能继续讲
    // 「按钮会把文章存进当前浏览器」——那句话在这种情况下是假的。
    const works = isStorageAvailable()
    setAvailable(works)
    if (!works) {
      setReady(true)
      return
    }

    const sync = () => {
      const bySlug = new Map(posts.map((post) => [post.slug, post]))
      setItems(
        readBookmarks()
          .map((slug) => bySlug.get(slug))
          .filter((post): post is PostMeta => Boolean(post)),
      )
      setReady(true)
    }
    sync()
    return subscribeBookmarks(sync)
  }, [posts])

  useEffect(() => {
    if (!pendingFocus.current) return
    const target = pendingFocus.current
    pendingFocus.current = null

    // 目标必须等 React 提交完新列表后才会存在，所以放到 effect 里而不是事件里。
    // 移走最后一条时列表会整体换成空态，就把焦点交给「去读文章」。
    const next =
      target === 'empty'
        ? emptyRef.current?.querySelector<HTMLElement>('a, button')
        : listRef.current?.querySelector<HTMLAnchorElement>(`[data-bookmark-link="${target}"]`)
    next?.focus()
  }, [items])

  const handleRemove = (slug: string) => {
    const index = items.findIndex((post) => post.slug === slug)
    const nextSlug = items[index + 1]?.slug ?? items[index - 1]?.slug
    // 被移除的按钮会随行一起卸载；先记下焦点该去哪儿，等列表重渲染后再还回去，
    // 否则键盘用户按完删除键，焦点会掉回 BODY 从头开始 Tab。
    pendingFocus.current = nextSlug ?? 'empty'
    removeBookmark(slug)
  }

  // 读取前后各有一句话要念给读屏听。live region 必须一直在 DOM 里、只在文本变化时播报，
  // 所以它不能塞进下面任何一个分支 —— 分支是互斥的，容器会随分支一起卸载重建。
  const statusText = !ready
    ? '正在读取本机收藏'
    : !available
      ? '收藏夹不可用：当前浏览器禁用了本地存储'
      : items.length === 0
        ? '收藏夹是空的'
        : `已读取 ${items.length} 篇收藏`

  let body: ReactNode

  if (!ready) {
    body = (
      <>
        <p className="text-[14px] text-ds-ink-3" data-js-only>
          正在读取本机收藏…
        </p>
        <ul className="mt-4 border-t border-ds-line" data-js-only aria-hidden="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="border-b border-ds-line py-5">
              <div className="h-3 w-40 bg-ds-surface-2" />
              <div className="mt-3 h-4 w-3/5 bg-ds-surface-2" />
              <div className="mt-2 h-3 w-4/5 bg-ds-surface-2" />
            </li>
          ))}
        </ul>
        <noscript>
          <p className="text-[14px] text-ds-ink-3">
            收藏夹保存在当前浏览器里，读取它需要启用 JavaScript；这份清单不会上传到任何服务器。
          </p>
        </noscript>
      </>
    )
  } else if (!available) {
    body = (
      <div ref={emptyRef}>
        <p className="mt-8 border-t border-ds-line pt-8 text-[15px] leading-[1.8] text-ds-ink-2">
          收藏夹不可用：当前浏览器禁用了本地存储，收藏读不出来；文章页的「收藏」按钮也会显示为不可用。
        </p>
      </div>
    )
  } else if (items.length === 0) {
    body = (
      <div ref={emptyRef}>
        {/* 空状态原先只有一段字 + 一条下划线链接，而且那段字把页头副题「不需要账号、
            不会同步到别的设备」又说了一遍。给一枚图标、一句不重复的话、一个按钮级入口。 */}
        <div className="mt-8 border-t border-ds-line pt-8">
          <IconBookmark size={24} strokeWidth={1.5} aria-hidden="true" className="text-ds-ink-3" />
          <p className="mt-3 text-[15px] leading-[1.8] text-ds-ink-2">还没有收藏。在文章页点「收藏」，文章就会出现在这里。</p>
          <Link
            href="/posts"
            className="mt-5 inline-flex min-h-11 items-center rounded-ds-1 border border-ds-line-strong bg-ds-surface px-4 text-[14px] text-ds-ink transition-colors duration-200 hover:border-ds-ink-3"
          >
            去读文章
          </Link>
        </div>
      </div>
    )
  } else {
    body = (
      <section aria-labelledby="bookmarks-list-title" className="mt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="bookmarks-list-title" className="font-mono text-[12.5px] text-ds-ink-3">
            已收藏 · {items.length} 篇
          </h2>
          <span className="font-mono text-[12.5px] text-ds-ink-3">仅保存在此浏览器</span>
        </div>

        <ul ref={listRef} className="mt-4 border-t border-ds-line" tabIndex={-1} aria-label="收藏的文章">
          {items.map((post) => (
            <li key={post.slug} className="flex items-start gap-4 border-b border-ds-line py-5">
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                  {post.category ? `${post.category} · ` : ''}
                  {format(parseISO(post.date), 'yyyy.MM.dd')} · {post.readingTime} 分钟
                </p>
                <Link
                  href={`/posts/${post.slug}`}
                  data-bookmark-link={post.slug}
                  className="mt-1 block text-[17px] font-medium text-ds-ink transition-colors duration-200 hover:text-ds-accent-text"
                >
                  {post.title}
                </Link>
                {post.description && (
                  <p className="mt-1 line-clamp-2 text-[14px] leading-[1.6] text-ds-ink-2">{post.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => handleRemove(post.slug)}
                className="inline-flex h-11 w-11 flex-none items-center justify-center rounded-ds-1 border border-ds-line text-ds-ink-2 transition-colors duration-200 hover:border-ds-line-strong hover:text-ds-ink"
                aria-label={`从收藏夹移除《${post.title}》`}
                title="移出收藏"
              >
                <IconX size={16} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
      </section>
    )
  }

  return (
    <>
      <p className="sr-only" role="status">
        {statusText}
      </p>
      {body}
    </>
  )
}
