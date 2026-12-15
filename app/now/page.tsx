import type { Metadata } from 'next'
import { Moved } from '@/components/shell/moved'

export const metadata: Metadata = {
  title: '现在',
  description: '最近在写什么、在关注什么，以及这个站点此刻的状态。',
  alternates: { canonical: '/about/' },
  robots: { index: false, follow: true },
}

/** 深链页：内容并入 /about#now。 */
export default function NowPage() {
  return <Moved anchor="now" label="现在" />
}
