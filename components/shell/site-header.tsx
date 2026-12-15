'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { IconCommand } from '@tabler/icons-react'
import { SITE } from '@/lib/constants'
import { ThemeToggle } from '@/components/theme-toggle'

/**
 * 页头固定 5 项，课程内的层级交给课程树，不在这里展开二级菜单。
 * 搜索入口暂时仍跳 /search；命令面板（⌘K 原地出结果）等搜索页迁移时再接。
 */
const NAV = [
  { href: '/learn', label: '课程' },
  { href: '/posts', label: '文章' },
  { href: '/archive', label: '归档' },
  { href: '/about', label: '关于' },
  { href: '/subscribe', label: '订阅' },
] as const

// 站名只染一个字母：朱红全站只用来标「你在哪 / 完成了什么 / 什么可交互」。
const [WM_HEAD, WM_TAIL = ''] = SITE.title.split(/(?=[A-Z])/)

export function SiteHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const burgerRef = useRef<HTMLButtonElement>(null)

  // ⌘K / Ctrl+K 全站跳搜索；已在搜索页时只把焦点交给输入框。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.key.toLowerCase() !== 'k') return
      e.preventDefault()
      if (pathname.startsWith('/search')) {
        document.querySelector<HTMLInputElement>('input[aria-label="搜索全站内容"]')?.focus()
      } else {
        router.push('/search')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pathname, router])

  // Esc 挂 window：抽屉打开时焦点可能在抽屉里，也可能还停在汉堡上。
  // 关闭后把焦点交还汉堡 —— 抽屉整片卸载，不接就掉回 body。
  useEffect(() => {
    if (!open) return
    const trigger = burgerRef.current
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      trigger?.focus()
    }
  }, [open])

  // 抽屉打开时把抽屉之外的内容整块 inert：Tab 循环只锁住链接，读屏的虚拟光标不吃这一套。
  useEffect(() => {
    if (!open) return
    const targets = [
      document.getElementById('main-content'),
      document.querySelector('footer'),
      document.getElementById('skip-link'),
    ].filter((el) => el !== null)
    for (const el of targets) el.setAttribute('inert', '')
    return () => {
      for (const el of targets) el.removeAttribute('inert')
    }
  }, [open])

  const isActive = (href: string) => pathname.startsWith(href)

  return (
    <header id="top" className="sticky top-0 z-50 w-full border-b border-ds-line bg-ds-canvas font-sans">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-5 sm:px-6">
        <Link href="/" className="text-[15px] font-semibold tracking-tight text-ds-ink" aria-label={SITE.title}>
          {WM_HEAD}
          <span className="text-ds-accent-text">{WM_TAIL.slice(0, 1)}</span>
          {WM_TAIL.slice(1)}
        </Link>

        <nav aria-label="主导航" className="hidden lg:flex lg:items-center lg:gap-6">
          {NAV.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={`inline-flex min-h-11 items-center text-[14px] transition-colors duration-200 ${
                isActive(link.href) ? 'text-ds-accent-text' : 'text-ds-ink-2 hover:text-ds-ink'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1">
          <Link
            href="/search"
            className="inline-flex min-h-11 items-center gap-2 px-3 text-[14px] text-ds-ink-3 transition-colors duration-200 hover:text-ds-ink"
            aria-label="搜索"
          >
            搜索
            {/* 键帽随平台切：Mac 是 ⌘K，其它平台是 Ctrl K。两套都渲染，由 globals.css 的
                .kbd-mac / .kbd-other 按 html.is-mac 选面 —— 该类名由 app/layout.tsx 的预置脚本
                在首帧前写上，所以不依赖水合（§11.100）。⌘ 用内联 SVG 画：Cascadia Code 这类
                Windows 等宽字体没有 U+2318，写字面量会退到 Cambria Math（§11.98）。 */}
            <kbd className="hidden items-center gap-1 font-mono text-[12.5px] text-ds-ink-3 md:inline-flex">
              <span className="kbd-mac items-center gap-1">
                <IconCommand size={12} strokeWidth={1.75} aria-hidden="true" />
                K
              </span>
              <span className="kbd-other">Ctrl K</span>
            </kbd>
          </Link>
          <ThemeToggle />
          <button
            ref={burgerRef}
            type="button"
            data-js-only
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="ds-mobile-nav"
            aria-label={open ? '关闭菜单' : '打开菜单'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-ds-1 border border-ds-line text-ds-ink transition-colors duration-200 hover:border-ds-line-strong lg:hidden"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {open ? (
                <>
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </>
              ) : (
                <>
                  <line x1="3" y1="7" x2="21" y2="7" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="17" x2="21" y2="17" />
                </>
              )}
            </svg>
          </button>
        </div>
      </div>

      {open && (
        <>
          {/* 遮罩不进 Tab 序列：它没有可见文字也没有 affordance。关闭走 Esc 与点遮罩。 */}
          <div
            className="fixed inset-0 top-16 z-40 bg-ds-scrim lg:hidden"
            aria-hidden="true"
            onClick={() => setOpen(false)}
          />
          <nav
            id="ds-mobile-nav"
            aria-label="移动端导航"
            className="relative z-50 border-b border-ds-line bg-ds-canvas lg:hidden"
            onKeyDown={(e) => {
              // 抽屉链接首尾相接成环：Tab 走出去会落到遮罩背后看不见的正文上。
              if (e.key !== 'Tab') return
              const links = Array.from(e.currentTarget.querySelectorAll<HTMLAnchorElement>('a[href]'))
              const i = links.indexOf(document.activeElement as HTMLAnchorElement)
              if (i === -1 || !links.length) return
              e.preventDefault()
              links[(i + (e.shiftKey ? -1 : 1) + links.length) % links.length].focus()
            }}
          >
            {NAV.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                aria-current={isActive(link.href) ? 'page' : undefined}
                className={`flex min-h-12 items-center border-t border-ds-line px-5 text-[15px] transition-colors duration-200 ${
                  isActive(link.href) ? 'text-ds-accent-text' : 'text-ds-ink-2'
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </>
      )}
    </header>
  )
}
