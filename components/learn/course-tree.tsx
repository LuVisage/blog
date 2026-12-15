import Link from 'next/link'
import { getReferencePages, getWeeks, lessonHref, type CourseId } from '@/lib/curriculum'

const pad = (n: number) => String(n).padStart(2, '0')

/**
 * 课程树：服务端静态渲染，不带 'use client'。
 * 268 个课时页的导航必须出现在构建产物里，爬虫与关掉 JS 的人都要能走完整个课程。
 * 客户端只负责进度与搜索，不负责导航。
 */
export function CourseTree({ course, currentSlug }: { course: CourseId; currentSlug: string }) {
  const weeks = getWeeks(course)
  const references = getReferencePages(course)

  const row = (slug: string, label: string | null, title: string) => {
    const active = slug === currentSlug
    return (
      <li>
        <Link
          href={lessonHref(course, slug)}
          aria-current={active ? 'page' : undefined}
          className={`-ml-px block border-l-2 py-2 pl-4 leading-[1.5] transition-colors duration-200 ${
            active ? 'border-ds-accent text-ds-accent-text' : 'border-transparent text-ds-ink-2 hover:text-ds-ink'
          }`}
        >
          {label && <span className="mr-2 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{label}</span>}
          {title}
        </Link>
      </li>
    )
  }

  return (
    <nav aria-label="课程目录" className="text-[14px]">
      <ol className="space-y-6">
        {weeks.map((week) => (
          <li key={week.week}>
            <p className="font-mono text-[12.5px] text-ds-ink-3">
              W{pad(week.week)} · {week.title}
            </p>
            <ul className="mt-2 border-l border-ds-line">
              {week.lessons.map((lesson) => row(lesson.slug, `D${pad(lesson.day)}`, lesson.title))}
            </ul>
          </li>
        ))}
        {references.length > 0 && (
          <li>
            <p className="font-mono text-[12.5px] text-ds-ink-3">随查</p>
            <ul className="mt-2 border-l border-ds-line">
              {references.map((page) => row(page.slug, null, page.title))}
            </ul>
          </li>
        )}
      </ol>
    </nav>
  )
}
