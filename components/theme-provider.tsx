'use client'

import { ThemeProvider as NextThemesProvider } from 'next-themes'
import type { ReactNode } from 'react'

export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    // storageKey 带站名前缀：next-themes 默认写 localStorage['theme']，那是通用键，
    // GitHub Pages 项目站共用同一 origin（luvisage.github.io），会和同域其它项目串味。
    // 代价：存量用户下次访问丢一次已选主题，需要重新点一次（一次性、可见）。
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem storageKey="luvisage-theme">
      {children}
    </NextThemesProvider>
  )
}
