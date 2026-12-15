'use client'

import { useEffect, useState } from 'react'
import type { CourseId } from '@/lib/courses'
import { readProgress } from '@/lib/learn-progress'

/** 课程进度：一条 1px 线 + 「已完成 x/y」。服务端渲染为「未开始」，挂载后换成真实值。 */
export function CourseProgressLine({ course, total }: { course: CourseId; total: number }) {
  const [done, setDone] = useState(0)

  useEffect(() => {
    const map = readProgress(course)
    setDone(Math.min(total, Object.values(map).filter((entry) => entry.done).length))
  }, [course, total])

  return (
    <div>
      <div className="ds-progress" aria-hidden="true">
        <span className="ds-progress__fill" style={{ transform: `scaleX(${total ? done / total : 0})` }} />
      </div>
      <p className="mt-2 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
        {done > 0 ? `已完成 ${done}/${total}` : '未开始'}
      </p>
    </div>
  )
}
