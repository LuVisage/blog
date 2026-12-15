'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import type { CourseId } from '@/lib/courses'
import { readProgress } from '@/lib/learn-progress'

export interface CourseCardProps {
  id: CourseId
  name: string
  path: string
  tagline: string
  weeks: number
  lessons: number
  minutes: number
}

/**
 * 课程卡：静态信息由服务端算好，进度这一格挂载后从 localStorage 读。
 *
 * 层级自上而下：课程名 > 简介 > 进度条 + 「周 / 课 / 分钟」与「已读 n/m」。
 * 早先状态位写的是「未开始」三个字、字号与元数据一模一样，结果它成了整张卡里
 * 最显眼的落款；现在状态并进进度数字 —— 读者一眼看到的是「这门课有多少东西、
 * 我读到哪」，没开始就是 0/m，不用再单独喊一声。
 */
export function CourseCard({ id, name, path, tagline, weeks, lessons, minutes }: CourseCardProps) {
  const [done, setDone] = useState(0)

  useEffect(() => {
    const map = readProgress(id)
    setDone(Math.min(lessons, Object.values(map).filter((p) => p.done).length))
  }, [id, lessons])

  return (
    <li>
      <Link
        href={path}
        className="flex h-full flex-col rounded-ds-2 border border-ds-line bg-ds-surface p-5 transition-colors duration-200 hover:border-ds-line-strong"
      >
        <h3 className="text-[17px] font-semibold text-ds-ink">{name}</h3>
        {/* 简介固定占三行（14px × 1.65 × 3 ≈ 69px）：三张卡的正文高度一样，
            底部那行元信息才能落在同一条基线上，网格不会看着歪。 */}
        <p className="mt-2 line-clamp-3 min-h-[69px] text-[14px] leading-[1.65] text-ds-ink-2">{tagline}</p>
        <div className="mt-auto pt-5">
          {/* 进度标签与进度条绑在一起：早先「0/83」和「13 周 · 83 课」挤在同一行，
              读者分不清哪个是进度。现在标签在条上、统计在条右上，各归各位。 */}
          <p className="flex items-baseline justify-between gap-3 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
            <span className={done > 0 ? 'text-ds-accent-text' : undefined}>
              已读 {done}/{lessons}
            </span>
            <span>
              {weeks} 周 · {minutes} 分钟
            </span>
          </p>
          <div className="ds-progress mt-2" aria-hidden="true">
            <span className="ds-progress__fill" style={{ transform: `scaleX(${lessons ? done / lessons : 0})` }} />
          </div>
        </div>
      </Link>
    </li>
  )
}
