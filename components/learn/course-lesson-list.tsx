'use client'

import Link from 'next/link'
import { lessonHref, type CourseId } from '@/lib/courses'
import { plainInline } from '@/components/inline-md'
import { useLearnProgress } from './use-progress'

export interface TimelineLesson {
  slug: string
  day: number
  title: string
  lead: string
  readingTime: number
}

export interface TimelineWeek {
  week: number
  title: string
  blurb: string
  lessons: TimelineLesson[]
}

export interface TimelineReference {
  slug: string
  title: string
  lead: string
  readingTime: number
}

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * 课程页的周时间轴。整份列表是一个客户端组件：它照常参与服务端渲染（链接全在产物里），
 * 挂载后只把状态点从「未开始」换成真实进度。
 *
 * 状态三态：未开始（灰点）、进行中（朱红空心点）、已完成（朱红实心点）。
 * 状态不靠颜色单独表达 —— 每个点都带 aria-label。
 */
export function CourseLessonList({
  course,
  weeks,
  references,
}: {
  course: CourseId
  weeks: TimelineWeek[]
  references: TimelineReference[]
}) {
  const { map } = useLearnProgress(course)

  const status = (slug: string) => {
    const entry = map[slug]
    if (entry?.done) return 'done' as const
    if (entry && (entry.quiz.length > 0 || Object.values(entry.lists).some((list) => list.length > 0))) {
      return 'started' as const
    }
    return 'idle' as const
  }

  const dot = (slug: string) => {
    const state = status(slug)
    const label = state === 'done' ? '已完成' : state === 'started' ? '进行中' : '未开始'
    return (
      <span
        role="img"
        aria-label={label}
        title={label}
        className={`mt-2 h-2 w-2 flex-none rounded-full border ${
          state === 'done'
            ? 'border-ds-accent bg-ds-accent'
            : state === 'started'
              ? 'border-ds-accent'
              : 'border-ds-line-strong'
        }`}
      />
    )
  }

  return (
    <div>
      {weeks.map((week) => (
        <section key={week.week} className="mt-12">
          <p className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
            W{pad(week.week)} · {week.title} · {week.lessons.length} 课
          </p>
          {week.blurb && <p className="mt-2 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">{week.blurb}</p>}
          <ul className="mt-4 border-t border-ds-line">
            {week.lessons.map((lesson) => (
              <li key={lesson.slug} className="border-b border-ds-line">
                <Link href={lessonHref(course, lesson.slug)} className="group flex items-start gap-4 py-4">
                  <span className="mt-1 w-10 flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                    D{pad(lesson.day)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-medium text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                      {lesson.title}
                    </span>
                    {lesson.lead && (
                      <span className="mt-1 line-clamp-1 text-[14px] leading-[1.6] text-ds-ink-2">
                        {plainInline(lesson.lead)}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 w-16 flex-none text-right font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                    {lesson.readingTime} 分钟
                  </span>
                  {dot(lesson.slug)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {references.length > 0 && (
        <section className="mt-12">
          <p className="font-mono text-[12.5px] text-ds-ink-3">随查 · {references.length} 页</p>
          <p className="mt-2 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">
            不按天排，做题做到卡壳时直接翻这一页。
          </p>
          <ul className="mt-4 border-t border-ds-line">
            {references.map((page) => (
              <li key={page.slug} className="border-b border-ds-line">
                <Link href={lessonHref(course, page.slug)} className="group flex items-start gap-4 py-4">
                  <span className="mt-1 w-10 flex-none font-mono text-[12.5px] text-ds-ink-3">随查</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[17px] font-medium text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                      {page.title}
                    </span>
                    {page.lead && (
                      <span className="mt-1 line-clamp-1 text-[14px] leading-[1.6] text-ds-ink-2">
                        {plainInline(page.lead)}
                      </span>
                    )}
                  </span>
                  <span className="mt-1 w-16 flex-none text-right font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                    {page.readingTime} 分钟
                  </span>
                  {dot(page.slug)}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
