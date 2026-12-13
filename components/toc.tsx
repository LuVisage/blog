'use client'

import { useEffect, useRef } from 'react'
import { useTocJump, useTocSpy, type TocItem } from '@/components/use-toc-spy'

/** 隐藏滚动条但保留滚动能力——目录自己滚，不动页面。 */
const SCROLLBAR_HIDDEN = '[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'

interface TocListProps {
  /** 列表容器的最大高度；桌面侧栏由外层 flex 约束，浮层用视口单位。 */
  maxHeight?: string
  onNavigate?: () => void
}

/**
 * 目录列表本体。桌面侧栏、移动端折叠、常驻章节条浮层三处共用同一份标记，
 * 标题与高亮都来自单例扫描器（use-toc-spy）。
 */
export function TocList({ maxHeight, onNavigate }: TocListProps) {
  const { headings, activeId } = useTocSpy()
  const jump = useTocJump()
  const listRef = useRef<HTMLUListElement>(null)

  // 跟随：当前章节变化时把目录内滚动调到高亮项居中，只滚目录自己，绝不牵动页面。
  useEffect(() => {
    if (!activeId) return
    const list = listRef.current
    if (!list) return
    // 焦点在列表里、而且是键盘走过来的（:focus-visible 画出了环）时不跟随：
    // Tab 进目录的那一刻浏览器会把列表滚到被聚焦的那一项，紧接着页面位移又让 spy 换了
    // activeId —— 此时若把列表拽回去居中高亮项，焦点就落在一个刚被推出可视区的项上
    //（WCAG 2.4.7 焦点可见 / 2.4.11 不被遮挡）。
    // 判据用 :focus-visible 而不是「焦点在不在列表里」：鼠标点目录会把焦点留在那条链接上
    // 却根本不画环，此时不跟随只会让高亮项跟着滚丢 —— 只有真看得见环的那位才需要让位。
    const focused = document.activeElement
    if (focused && list.contains(focused) && focused.matches(':focus-visible')) return

    const item = list.querySelector<HTMLElement>(`[data-toc-id="${activeId}"]`)
    if (!item) return

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const target = item.offsetTop - list.clientHeight / 2 + item.offsetHeight / 2
    const max = Math.max(0, list.scrollHeight - list.clientHeight)
    list.scrollTo({ top: Math.max(0, Math.min(target, max)), behavior: reduce ? 'auto' : 'smooth' })
  }, [activeId, headings])

  return (
    <ul
      ref={listRef}
      className={`relative flex-1 min-h-0 overflow-y-auto pr-1 ${SCROLLBAR_HIDDEN}`}
      style={maxHeight ? { maxHeight } : undefined}
    >
      {headings.map(({ id, text, level }: TocItem) => {
        const active = activeId === id
        return (
          <li key={id}>
            <a
              data-toc-id={id}
              href={`#${id}`}
              onClick={(e) => {
                e.preventDefault()
                jump(id)
                onNavigate?.()
              }}
              title={text}
              aria-current={active ? 'true' : undefined}
              className={`toc-link pressable relative flex items-baseline gap-2 text-sm py-1.5 transition-colors${active ? ' is-active' : ''}`}
              style={{
                borderLeft: `1px solid ${active ? 'var(--line-strong)' : 'var(--line)'}`,
                paddingLeft: level === 3 ? 24 : 12,
                transitionDuration: 'var(--duration-fast)',
              }}
            >
              {/* 激活项靠字色 + 字重区分，不再挂一条红色短标（§11.75）。 */}
              <span className="truncate">{text}</span>
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/** 阅读比例尺：1px 发丝线上盖一条强调色 scaleX 填充；滚动链接，不过渡。 */
export function ReadRule() {
  const { progress } = useTocSpy()
  return (
    <>
      <span className="read-rule" aria-hidden="true">
        <span className="read-rule__fill" style={{ '--p': progress } as React.CSSProperties} />
      </span>
      <span className="meta tabular-nums flex-shrink-0">{Math.round(progress * 100)}%</span>
    </>
  )
}

/**
 * 文章 / 课时目录：xl 侧栏（带阅读比例尺）。
 *
 * 窄屏的定位交给常驻吸顶的 ChapterBar —— 它复用同一个 TocList，状态来自同一个
 * 单例扫描器，所以这不是第二份目录。这里原先还带一个页首折叠面板（`mobile-inline`
 * / `both` 两种 variant），但两个调用方（文章页与课时页）都只用侧栏，那段标记从来
 * 没有渲染过，已整体删除。
 */
export function TableOfContents() {
  const { headings } = useTocSpy()

  if (headings.length < 2) return null

  return (
    <nav aria-label="文章目录" className="hidden xl:flex xl:flex-col flex-1 min-h-0">
      <div className="flex items-baseline gap-3 mb-4">
        <h4 className="toc-k flex-shrink-0" style={{ marginBottom: 0 }}>INDEX · {headings.length} 节</h4>
        <ReadRule />
      </div>
      {/* 高度由使用方的外层 flex 容器约束，列表自己滚 */}
      <div className="flex-1 min-h-0 flex flex-col">
        <TocList />
      </div>
    </nav>
  )
}
