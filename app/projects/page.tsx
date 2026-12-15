import type { Metadata } from 'next'
import { Moved } from '@/components/shell/moved'

export const metadata: Metadata = {
  title: '项目',
  description: '项目作品。',
  alternates: { canonical: '/about/' },
  robots: { index: false, follow: true },
}

/** 深链页：内容并入 /about#projects。 */
export default function ProjectsPage() {
  return <Moved anchor="projects" label="项目" />
}
