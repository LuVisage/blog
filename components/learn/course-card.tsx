'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { CourseId } from '@/lib/courses'
import { readProgress } from '@/lib/learn-progress'

export interface CourseCardProps {
  id: CourseId
  name: string
  path: string
  weeks: number
  lessons: number
  minutes: number
}

/** 课程卡：静态信息由服务端算好，进度这一格挂载后从 localStorage 读。 */
export function CourseCard({ id, name, path, weeks, lessons, minutes }: CourseCardProps) {
  const [done, setDone] = useState(0)

  useEffect(() => {
    const map = readProgress(id)
    setDone(Math.min(lessons, Object.values(map).filter((p) => p.done).length))
  }, [id, lessons])

  return (
    <li>
      <Link
        href={path}
        className="block h-full rounded-ds-2 border border-ds-line p-5 transition-colors duration-200 hover:border-ds-line-strong"
      >
        <h3 className="text-[17px] font-semibold text-ds-ink">{name}</h3>
        <p className="mt-2 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {weeks} 周 · {lessons} 课 · {minutes} 分钟
        </p>
        <div className="ds-progress mt-4" aria-hidden="true">
          <span className="ds-progress__fill" style={{ transform: `scaleX(${lessons ? done / lessons : 0})` }} />
        </div>
        <p className="mt-3 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {done > 0 ? `已完成 ${done}/${lessons}` : '未开始'}
        </p>
      </Link>
    </li>
  )
}
