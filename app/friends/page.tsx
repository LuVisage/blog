import type { Metadata } from 'next'
import { Moved } from '@/components/shell/moved'

export const metadata: Metadata = {
  title: '友链',
  description: '友情链接。',
  alternates: { canonical: '/about/' },
  robots: { index: false, follow: true },
}

/** 深链页：内容并入 /about#friends。 */
export default function FriendsPage() {
  return <Moved anchor="friends" label="友链" />
}
