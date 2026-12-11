'use client'

import { useTheme } from 'next-themes'
import { useCallback, useEffect, useRef, useState } from 'react'
import { IconMoon, IconSun } from '@tabler/icons-react'

export function ThemeToggle() {
  // resolvedTheme 才是此刻真正画出来的那一套；theme 可能仍是 system，用它判断会把系统暗色误读成亮色。
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const btnRef = useRef<HTMLButtonElement>(null)
  const busyRef = useRef(false)

  useEffect(() => setMounted(true), [])

  const toggle = useCallback(() => {
    // 连点防护：两次点击会用同一个闭包里的 resolvedTheme 算出两个相同的 next，
    // 两片遮罩叠加净效果可能为零。
    if (busyRef.current) return
    const next = resolvedTheme === 'dark' ? 'light' : 'dark'
    // 圆形揭示靠 animationend 收尾，媒体查询不会自动关掉它，reduce 下直接换。
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTheme(next)
      return
    }
    // 不走 View Transition：它要在点击呈现窗里给整页拍快照，重页上实测越线；
    // 圆形揭示把唯一一次重样式藏在不透明遮罩之后——慢的那段读者看不见。
    const overlay = document.createElement('div')
    overlay.className = 'theme-transition-overlay'
    const rect = btnRef.current?.getBoundingClientRect()
    if (rect) {
      overlay.style.setProperty('--toggle-x', `${rect.left + rect.width / 2}px`)
      overlay.style.setProperty('--toggle-y', `${rect.top + rect.height / 2}px`)
    }
    document.body.appendChild(overlay)
    busyRef.current = true

    // 收尾只做一次：animationend 正常时走它；标签页切到后台、动画被摘掉时由超时兜底。
    // 没有兜底，遮罩会停在 scale(1) —— z-index 9999 的不透明画布盖满全屏，
    // 而 pointer-events:none 让点击穿透，用户看到一张白纸却点得到看不见的链接。
    let done = false
    let timer = 0
    // 连点防护要到遮罩真正退场才解除：在退场动画期间再点会叠第二片遮罩。
    const dismiss = () => {
      overlay.remove()
      busyRef.current = false
    }
    const finish = () => {
      if (done) return
      done = true
      window.clearTimeout(timer)
      setTheme(next)
      overlay.classList.add('reverse')
      // 退场动画同样可能不触发：再兜一次移除，别把遮罩留在页面上。
      window.setTimeout(dismiss, 1200)
    }
    overlay.addEventListener('animationend', (e) => {
      if (e.animationName === 'themeOverlayIn') finish()
      else if (e.animationName === 'themeOverlayOut') dismiss()
    })
    // --duration-slow 是 400ms，给 3 倍余量。
    timer = window.setTimeout(finish, 1200)
  }, [resolvedTheme, setTheme])

  // 水合前留同尺寸空壳：按下去没反应的按钮比空白更骗人；data-js-only 在无 JS 时整块摘除。
  if (!mounted) {
    return (
      <span
        data-js-only
        aria-hidden="true"
        className="theme-toggle w-10 h-10 sm:w-11 sm:h-11"
        style={{ borderRadius: 'var(--radius-xs)', display: 'inline-block' }}
      />
    )
  }

  const isDark = resolvedTheme === 'dark'
  return (
    <button
      ref={btnRef}
      onClick={toggle}
      data-js-only
      aria-label={isDark ? '切换到亮色模式' : '切换到暗色模式'}
      /* 常态不带边框（刊头里一个带框方块会像多出来的一个菜单项），悬停才浮出发丝线。 */
      className="theme-toggle pressable w-10 h-10 sm:w-11 sm:h-11 surface-hover flex items-center justify-center cursor-pointer"
      style={{ borderRadius: 'var(--radius-xs)' }}
    >
      {isDark ? (
        <IconSun size={16} strokeWidth={1.75} style={{ color: 'var(--accent-text)' }} />
      ) : (
        <IconMoon size={16} strokeWidth={1.75} style={{ color: 'var(--muted)' }} />
      )}
    </button>
  )
}
