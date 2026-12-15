'use client'

import { useTocSpy, useTocJump } from '@/components/use-toc-spy'

function TocLinks() {
  const { headings, activeId } = useTocSpy()
  const jump = useTocJump()

  return (
    <ul className="border-l border-ds-line">
      {headings.map((heading) => {
        const active = heading.id === activeId
        return (
          <li key={heading.id}>
            <a
              href={`#${heading.id}`}
              aria-current={active ? 'location' : undefined}
              onClick={(e) => {
                e.preventDefault()
                jump(heading.id)
              }}
              className={`-ml-px block border-l-2 py-1.5 text-[13px] leading-[1.5] transition-colors duration-200 ${
                active
                  ? 'border-ds-accent bg-ds-accent-soft font-medium text-ds-accent-text'
                  : heading.level === 2
                    ? 'border-transparent font-medium text-ds-ink hover:text-ds-accent-text'
                    : 'border-transparent text-ds-ink-2 hover:text-ds-ink'
              }`}
              style={{ paddingLeft: heading.level === 3 ? 24 : 12 }}
            >
              {heading.text}
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/**
 * 本页目录。标题与高亮来自 use-toc-spy 的单例扫描器（它扫 .prose 或 article），
 * 桌面右栏与移动端折叠面板共用这一份，不是两份目录。
 */
export function TocRail() {
  const { headings } = useTocSpy()
  if (headings.length < 2) return null

  return (
    <nav aria-label="本页目录">
      <p className="font-mono text-[12.5px] text-ds-ink-3">本页目录 · {headings.length} 节</p>
      <div className="mt-3">
        <TocLinks />
      </div>
    </nav>
  )
}

/** 窄屏的目录折叠条：不到两节就整块不渲染，不留一个点开是空的开关。 */
export function MobileToc() {
  const { headings } = useTocSpy()
  if (headings.length < 2) return null

  return (
    <details className="mt-8 rounded-ds-2 border border-ds-line p-4 xl:hidden">
      <summary className="cursor-pointer font-mono text-[12.5px] text-ds-ink-3">本页目录 · {headings.length} 节</summary>
      <div className="mt-3">
        <TocLinks />
      </div>
    </details>
  )
}
