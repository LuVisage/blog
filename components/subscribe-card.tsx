'use client'

import { useEffect, useRef, useState } from 'react'
import { siteUrl, basePathUrl } from '@/lib/constants'
import { useToast } from '@/components/ui/toast'

// 纯静态站没有邮件后端：给可直接投喂任意阅读器的三种 Feed 地址 + 一键复制。
// 无 JS 时复制按钮摘除，地址仍是可点的普通链接。
export function SubscribeCard({ bare = false }: { bare?: boolean }) {
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const toast = useToast()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const feedUrl = siteUrl('rss.xml')

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const copy = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(feedUrl)
      ok = true
    } catch {
      ok = false
    }

    // 连点时先清掉上一枚复位定时器，保证「最后一次操作后两秒复位」。
    if (timerRef.current) clearTimeout(timerRef.current)

    if (!ok) {
      // 此前失败是彻底静默的：按钮不变、读屏零反馈，访客只会以为地址已经到手。
      setCopied(false)
      setFailed(true)
      toast?.({
        label: '复制地址',
        title: '复制失败',
        description: '浏览器拒绝了剪贴板写入，请手动选中上面的订阅地址复制。',
      })
      timerRef.current = setTimeout(() => setFailed(false), 2000)
      return
    }

    setFailed(false)
    setCopied(true)
    timerRef.current = setTimeout(() => setCopied(false), 2000)
  }

  const label = copied ? '已复制' : failed ? '复制失败' : '复制地址'
  const aria = copied ? '订阅地址已复制' : failed ? '复制失败，请手动选中上面的订阅地址' : '复制 RSS 订阅地址'

  return (
    <div>
      {/* bare：订阅页自带同名标题，嵌进去时摘掉，避免一页两个「订阅更新」。 */}
      {!bare && (
        <>
          <h2 className="text-[19px] font-semibold text-ds-ink">订阅更新</h2>
          <p className="mt-2 text-[14px] leading-[1.7] text-ds-ink-2">
            本站没有邮件列表，也不会收集你的地址。把订阅源加进任意阅读器，更新会自己来找你；想退订，删掉它就好。
          </p>
        </>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <a href={feedUrl} className="font-mono text-[13px] break-all text-ds-ink-2">
          {feedUrl}
        </a>
        <button
          type="button"
          onClick={copy}
          data-js-only
          className={`inline-flex min-h-11 items-center rounded-ds-1 border px-3 text-[14px] transition-colors duration-200 ${
            copied ? 'border-ds-accent text-ds-accent-text' : 'border-ds-line text-ds-ink-2 hover:border-ds-line-strong'
          }`}
          aria-label={aria}
          title={aria}
        >
          {label}
        </button>
      </div>

      {/* bare：订阅页下面已经有「三个地址」一节列出三个完整 URL，这里的三条同名链接
          就是同一件事说两遍 —— 嵌进页里时摘掉，只留「复制 RSS 地址」这一个动作。 */}
      {!bare && (
        <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
          <a href={basePathUrl('/rss.xml')} className="text-ds-accent-text underline underline-offset-[3px]">
            RSS
          </a>
          <a href={basePathUrl('/atom.xml')} className="text-ds-accent-text underline underline-offset-[3px]">
            Atom
          </a>
          <a href={basePathUrl('/feed.json')} className="text-ds-accent-text underline underline-offset-[3px]">
            JSON Feed
          </a>
        </div>
      )}

      {/* 容器常驻 DOM、只在文本变化时播报；成功与失败都要念出来。 */}
      <p className="sr-only" role="status" aria-live="polite">
        {copied ? '订阅地址已复制到剪贴板' : failed ? '复制失败，请手动选中上面的订阅地址复制' : ''}
      </p>
    </div>
  )
}
