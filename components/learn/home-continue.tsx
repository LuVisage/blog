'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { lessonHref, type CourseId } from '@/lib/courses'
import { readProgress, type ProgressMap } from '@/lib/learn-progress'

export interface ContinueCourse {
  id: CourseId
  name: string
  weeks: { week: number; title: string }[]
  lessons: { slug: string; day: number; week: number }[]
}

/** 没有任何进度时的默认入口：主线 Agent 课的第 0 天。 */
const DEFAULT_COURSE: CourseId = 'agent'

/**
 * 首页首屏的主行动。进度只在 localStorage，所以服务端与注水首帧一律渲染默认入口，
 * 挂载后才换成真实目标 —— 两边不会打架。
 *
 * 课时只传 slug / day / week，不传标题：268 条标题会让首页多背十几 KB，
 * 标题留给课时页自己说。
 */
export function HomeContinue({ courses }: { courses: ContinueCourse[] }) {
  const [maps, setMaps] = useState<Partial<Record<CourseId, ProgressMap>>>({})

  useEffect(() => {
    const next: Partial<Record<CourseId, ProgressMap>> = {}
    for (const course of courses) next[course.id] = readProgress(course.id)
    setMaps(next)
  }, [courses])

  const stats = courses.map((course) => {
    const map = maps[course.id] ?? {}
    const completed = course.lessons.filter((lesson) => map[lesson.slug]?.done).length
    const target = course.lessons.find((lesson) => !map[lesson.slug]?.done) ?? course.lessons[0]
    return { course, completed, target }
  })

  const started = stats.filter((s) => s.completed > 0).sort((a, b) => b.completed - a.completed)[0]
  const picked = started ?? stats.find((s) => s.course.id === DEFAULT_COURSE) ?? stats[0]
  if (!picked || !picked.target) return null

  const { course, completed, target } = picked
  const total = course.lessons.length
  const index = course.lessons.indexOf(target) + 1
  const weekTitle = course.weeks.find((w) => w.week === target.week)?.title ?? ''
  const allDone = completed === total
  const label = allDone ? '全部读完' : completed > 0 ? '继续学习' : '从第 0 天开始'

  return (
    /* 标题块 / 进度 / 主行动三块在 DOM 里按「先读完再动手」排：窄屏自然就是这个顺序。
       桌面端用显式网格位把按钮提到右上角，与标题并排 —— 通栏卡片里把按钮丢到进度条
       那一行的最右端，中间会空出一大块，重心塌到左下。 */
    <section
      className="mt-12 grid gap-4 rounded-ds-2 border border-ds-line bg-ds-surface p-5 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-start sm:gap-x-8 sm:gap-y-5 sm:p-6"
      aria-label="继续学习"
    >
      <div className="min-w-0 sm:col-start-1 sm:row-start-1">
        <p className="font-mono text-[12.5px] tracking-[.02em] text-ds-ink-3">{label}</p>
        <h2 className="mt-2 text-[20px] leading-[1.35] font-semibold text-ds-ink sm:text-[22px]">{course.name}</h2>
        {weekTitle && <p className="mt-1 text-[14px] text-ds-ink-2">{weekTitle}</p>}
      </div>
      <div className="sm:col-span-2 sm:row-start-2">
        <div className="ds-progress" aria-hidden="true">
          <span className="ds-progress__fill" style={{ transform: `scaleX(${total ? completed / total : 0})` }} />
        </div>
        <p className="mt-2 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          第 {index} 课 / 共 {total} 课{completed > 0 ? ` · 已读 ${completed}` : ''}
        </p>
      </div>
      <Link
        href={lessonHref(course.id, target.slug)}
        className="inline-flex min-h-11 items-center justify-center justify-self-start rounded-ds-1 bg-ds-accent px-5 text-[14px] font-medium text-ds-on-accent transition-transform duration-200 active:scale-[.98] sm:col-start-2 sm:row-start-1"
      >
        {completed > 0 ? '继续' : '开始'}
      </Link>
    </section>
  )
}
