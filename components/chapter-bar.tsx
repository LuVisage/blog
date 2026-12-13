'use client'

import { useEffect, useRef, useState } from 'react'
import { IconChevronDown } from '@tabler/icons-react'
import { TocList } from '@/components/toc'
import { useTocSpy } from '@/components/use-toc-spy'

/**
 * ChapterBar —— 窄屏（<xl）常驻的阅读定位条。
 * xl 侧栏要到 1280px 才出现，页首折叠块滚过第一段就再也回不去，
 * 中间整段阅读需要一条始终看得见的「我在第几节、还剩多少」提示。
 * 这不是第二份目录：面板复用同一个 TocList，状态来自单例扫描器（use-toc-spy），
 * 吸顶常驻只是把已有的那份目录搬到看得见的位置。
 */
export function ChapterBar() {
  const { headings, activeId, progress } = useTocSpy()
  const [isOpen, setIsOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!isOpen) return
    // Esc 是键盘路径：面板整块卸载，焦点必须交还触发器，否则掉回 BODY，
    // 下一跳 Tab 得从页首重来（§11.84）。
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setIsOpen(false)
      triggerRef.current?.focus({ preventScroll: true })
    }
    // 点面板外是指针路径：焦点跟着指针走，不抢回触发器 —— 两条路径分开处理。
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current?.contains(e.target as Node)) return
      setIsOpen(false)
    }
    window.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [isOpen])

  // 判定线还没越过第一节时，显示第一节比留空更有指引；不冒充「已进入」。
  const active = headings.find((h) => h.id === activeId) ?? headings[0]

  if (headings.length < 2) return null

  return (
    <nav
      ref={navRef}
      aria-label="阅读位置"
      className="chapter-bar xl:hidden"
      style={{ '--p': progress } as React.CSSProperties}
    >
        <div className="flex items-center gap-3 py-2.5">
          {/* 「我在第几节」由下面的章节标题承担，「还剩多少」由百分比承担：
              不再另挂一枚红色 01/13 序号（§11.75）。 */}
          <div className="min-w-0 flex-1">
          <span
            className="block truncate text-sm"
            style={{ color: 'var(--ink)', fontWeight: 600 }}
          >
            {active?.text}
          </span>
        </div>

        <span className="meta tabular-nums flex-shrink-0">{Math.round(progress * 100)}%</span>

        <button
          ref={triggerRef}
          type="button"
          onClick={() => setIsOpen(!isOpen)}
          aria-expanded={isOpen}
          aria-controls="chapter-panel"
          className={`pressable chip flex-shrink-0 px-2.5 py-1 cursor-pointer ${isOpen ? 'tint-accent' : 'tint-muted'}`}
        >
          <span className="eyebrow" style={{ color: 'inherit' }}>
            目录
          </span>
          <IconChevronDown
            size={13}
            strokeWidth={1.5}
            className={`transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* 底边比例尺：压在 sticky 条自身的下发丝线上 */}
      <span className="absolute inset-x-0 -bottom-px flex" aria-hidden="true">
        <span className="read-rule">
          <span className="read-rule__fill" />
        </span>
      </span>

      {isOpen && (
        <div
          id="chapter-panel"
          className="chapter-panel absolute inset-x-0 top-full border-t-0 surface p-3 overflow-hidden"
          style={{ borderRadius: '0 0 var(--radius-xs) var(--radius-xs)', boxShadow: 'var(--shadow-pop)' }}
        >
          <TocList maxHeight="55vh" onNavigate={() => setIsOpen(false)} />
        </div>
      )}
    </nav>
  )
}
