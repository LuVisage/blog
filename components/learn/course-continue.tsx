'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { lessonHref, type CourseId } from '@/lib/courses'
import { readProgress, touched, type ProgressMap } from '@/lib/learn-progress'

interface CourseContinueProps {
  course: CourseId
  lessons: { slug: string; day: number; title: string }[]
}

/**
 * 课程页主行动：优先回到勾了一半的那一课，其次是第一课没完成的，全部读完指回开头。
 * 进度只在 localStorage，所以注水首帧一律渲染「从第 0 天开始」，挂载后才换成真实目标。
 */
export function CourseContinue({ course, lessons }: CourseContinueProps) {
  const [map, setMap] = useState<ProgressMap>({})

  useEffect(() => setMap(readProgress(course)), [course])

  if (lessons.length === 0) return null

  const isDone = (lesson: { slug: string }) => Boolean(map[lesson.slug]?.done)
  const completed = lessons.filter(isDone).length
  const allDone = completed === lessons.length
  const started = lessons.find((lesson) => !isDone(lesson) && touched(map[lesson.slug]))
  const target = allDone ? lessons[0] : (started ?? lessons.find((lesson) => !isDone(lesson)) ?? lessons[0])

  const label = completed === 0 ? '从第 0 天开始' : allDone ? '从头再走一遍' : started ? '接着上次' : '继续下一课'

  return (
    <Link
      href={lessonHref(course, target.slug)}
      className="inline-flex min-h-11 items-center rounded-ds-1 bg-ds-accent px-4 text-[14px] font-medium text-ds-on-accent transition-transform duration-200 active:scale-[.98]"
    >
      {label}
    </Link>
  )
}
