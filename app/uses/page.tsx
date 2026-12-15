import type { Metadata } from 'next'
import { Moved } from '@/components/shell/moved'

export const metadata: Metadata = {
  title: '工具',
  description: '这个站点用什么搭建、怎样发布与订阅。',
  alternates: { canonical: '/about/' },
  robots: { index: false, follow: true },
}

/** 深链页：内容并入 /about#uses。 */
export default function UsesPage() {
  return <Moved anchor="uses" label="用什么做的" />
}
