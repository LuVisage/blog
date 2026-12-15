'use client'

import { useCallback, useEffect, useState } from 'react'
import { IconBookmark, IconBookmarkFilled } from '@tabler/icons-react'
import { isBookmarked, isStorageAvailable, subscribeBookmarks, toggleBookmark } from '@/lib/bookmarks'
import { useToast } from '@/components/ui/toast'

/**
 * 收藏按钮只做一件事：把 slug 写进本机 localStorage。
 * 未挂载时保留同尺寸占位，避免文章头在 hydration 前后跳一下；无 JS 时整块由
 * layout 的 [data-js-only] 规则摘除 —— 不留一枚按下去不会动的按钮。
 */
export function BookmarkButton({ slug }: { slug: string }) {
  const [mounted, setMounted] = useState(false)
  const [available, setAvailable] = useState(true)
  const [saved, setSaved] = useState(false)
  // 播报只在状态真的翻转后才有内容：挂载时不能播「已从收藏夹移除」。
  const [announce, setAnnounce] = useState('')
  const toast = useToast()

  useEffect(() => {
    // Safari 无痕 / 企业策略会让 localStorage 直接抛异常：探针确认不能用就整体退成禁用态，
    // 而不是让按钮按下去静默失败。判据与 /bookmarks 共用 lib/bookmarks 的 isStorageAvailable。
    const storageWorks = isStorageAvailable()
    setAvailable(storageWorks)
    setSaved(storageWorks && isBookmarked(slug))
    setMounted(true)

    if (!storageWorks) return
    return subscribeBookmarks(() => setSaved(isBookmarked(slug)))
  }, [slug])

  const toggle = useCallback(() => {
    const next = toggleBookmark(slug)
    // 写入可能在挂载后失效（存储被清空、配额满、策略变严）。返回值只是「打算写成什么」，
    // 回读一次本机存储确认真的落盘，否则退回禁用态，不留一个刷新后就消失的「已收藏」。
    if (isBookmarked(slug) !== next) {
      setAvailable(false)
      toast?.({
        label: '收藏',
        title: '收藏失败',
        description: '浏览器拒绝写入本地存储，收藏夹暂时不可用。',
      })
      return
    }
    setSaved(next)
    // 双向播报：此前只有「已加入收藏夹」，取消收藏时读屏零反馈。
    setAnnounce(next ? '已加入收藏夹' : '已从收藏夹移除')
  }, [slug, toast])

  if (!mounted) {
    return (
      <span
        data-js-only
        aria-hidden="true"
        className="inline-block h-11 w-[84px]"
      />
    )
  }

  if (!available) {
    return (
      <span
        className="inline-flex min-h-11 items-center rounded-ds-1 border border-ds-line px-3 text-[14px] text-ds-ink-3"
        title="浏览器禁用了本地存储，收藏夹暂时不可用"
      >
        收藏不可用
      </span>
    )
  }

  return (
    <>
      <button
        type="button"
        data-js-only
        onClick={toggle}
        aria-pressed={saved}
        aria-label={saved ? '从收藏夹移除这篇文章' : '收藏这篇文章'}
        className={`inline-flex min-h-11 items-center gap-2 rounded-ds-1 border px-3 text-[14px] transition-colors duration-200 ${
          saved
            ? 'border-ds-accent bg-ds-accent-soft text-ds-accent-text'
            : 'border-ds-line-strong bg-ds-surface text-ds-ink hover:border-ds-ink-3'
        }`}
      >
        {saved ? (
          <IconBookmarkFilled size={16} strokeWidth={1.75} aria-hidden="true" />
        ) : (
          <IconBookmark size={16} strokeWidth={1.75} aria-hidden="true" />
        )}
        {saved ? '已收藏' : '收藏'}
      </button>
      <span className="sr-only" role="status" aria-live="polite">
        {announce}
      </span>
    </>
  )
}
