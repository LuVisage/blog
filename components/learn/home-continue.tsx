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
    <section className="mt-12 rounded-ds-2 border border-ds-line p-5 sm:p-6" aria-label="继续学习">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <p className="text-[17px] font-semibold text-ds-ink">{label}</p>
        <p className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          第 {index} 课 / 共 {total} 课
        </p>
      </div>
      <p className="mt-1 text-[14px] text-ds-ink-2">
        {course.name}
        {weekTitle ? ` · ${weekTitle}` : ''}
      </p>
      <div className="ds-progress mt-4" aria-hidden="true">
        <span className="ds-progress__fill" style={{ transform: `scaleX(${total ? completed / total : 0})` }} />
      </div>
      <Link
        href={lessonHref(course.id, target.slug)}
        className="mt-5 inline-flex min-h-11 items-center rounded-ds-1 bg-ds-accent px-4 text-[14px] font-medium text-ds-on-accent transition-transform duration-200 active:scale-[.98]"
      >
        {completed > 0 ? '继续' : '开始'}
      </Link>
    </section>
  )
}
