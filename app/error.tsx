'use client'

import { IconRefresh, IconAlertTriangle } from '@tabler/icons-react'
import Link from 'next/link'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <p className="font-mono text-[12.5px] text-ds-ink-3">500</p>
        <h1 className="mt-2 text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">
          这一页没能渲染出来
        </h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          构建或渲染时抛出了异常。重试通常就够了；如果一直失败，请把下面的错误标识一起反馈给站点作者。
        </p>
      </header>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <button
          onClick={reset}
          className="inline-flex min-h-11 items-center gap-2 rounded-ds-1 bg-ds-accent px-4 text-[14px] font-medium text-ds-on-accent transition-transform duration-200 active:scale-[.98]"
        >
          <IconRefresh size={16} strokeWidth={1.5} />
          重试
        </button>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center rounded-ds-1 border border-ds-line px-4 text-[14px] text-ds-ink-2 transition-colors duration-200 hover:border-ds-line-strong"
        >
          回到首页
        </Link>
      </div>

      {error.digest && (
        <div className="mt-12 flex items-start gap-3 border-t border-ds-line pt-6">
          <IconAlertTriangle size={16} strokeWidth={1.5} className="mt-0.5 flex-none text-ds-ink-3" />
          <div>
            <p className="font-mono text-[12.5px] text-ds-ink-3">错误标识</p>
            <code className="font-mono text-[13px] text-ds-ink-2">{error.digest}</code>
          </div>
        </div>
      )}
    </div>
  )
}
