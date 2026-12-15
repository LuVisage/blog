'use client'

import { useEffect, useRef, useState } from 'react'
import { IconCheck, IconCopy } from '@tabler/icons-react'
import { useToast } from '@/components/ui/toast'

// 只留「复制本文链接」一枚安静按钮；复制失败要说出来，不谎报成功；无 JS 时 data-js-only 整块摘除。
export function SocialShare({ url }: { url: string }) {
  const [copied, setCopied] = useState(false)
  const [failed, setFailed] = useState(false)
  const toast = useToast()
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    },
    [],
  )

  const handleCopy = async () => {
    let ok = false
    try {
      await navigator.clipboard.writeText(url)
      ok = true
    } catch {
      // 非安全上下文没有 clipboard API：退到 execCommand。
      const input = document.createElement('input')
      input.value = url
      // 不隐藏会在页面底部闪现并造成布局抖动；Safari / Firefox 上还需要焦点才肯复制。
      input.style.position = 'fixed'
      input.style.opacity = '0'
      input.style.pointerEvents = 'none'
      document.body.appendChild(input)
      input.focus()
      input.select()
      try {
        ok = document.execCommand('copy')
      } catch {
        ok = false
      }
      document.body.removeChild(input)
    }

    if (timerRef.current) clearTimeout(timerRef.current)

    if (!ok) {
      // 此前失败是彻底静默的（if (!ok) return）：按钮不变色、读屏零反馈。
      setCopied(false)
      setFailed(true)
      toast?.({
        label: '复制链接',
        title: '复制失败',
        description: '浏览器拒绝了剪贴板写入，请手动复制地址栏里的链接。',
      })
      timerRef.current = setTimeout(() => setFailed(false), 2000)
      return
    }

    setFailed(false)
    setCopied(true)
    timerRef.current = setTimeout(() => setCopied(false), 2000)
  }

  const label = copied ? '已复制' : failed ? '复制失败' : '复制链接'
  const aria = copied ? '链接已复制' : failed ? '复制失败' : '复制本文链接'

  return (
    <>
      <button
        onClick={handleCopy}
        data-js-only
        className={`inline-flex min-h-11 items-center gap-2 rounded-ds-1 border px-3 text-[14px] transition-colors duration-200 ${
          copied
            ? 'border-ds-accent bg-ds-accent-soft text-ds-accent-text'
            : 'border-ds-line-strong bg-ds-surface text-ds-ink hover:border-ds-ink-3'
        }`}
        aria-label={aria}
        title={aria}
      >
        {copied ? <IconCheck size={16} strokeWidth={2} aria-hidden="true" /> : <IconCopy size={16} strokeWidth={1.5} />}
        <span>{label}</span>
      </button>
      <p className="sr-only" role="status" aria-live="polite">
        {copied ? '本文链接已复制' : failed ? '复制失败，请手动复制地址栏里的链接' : ''}
      </p>
    </>
  )
}
