import Link from 'next/link'
import { getAdjacentLessons, lessonHref, type CourseId } from '@/lib/curriculum'
import { MarkDone } from './mark-done'

interface DayCompleteProps {
  course: CourseId
  slug: string
  day: number
  recap: string
}

/** 每课收尾：「Day N 完成」+ 标记按钮 + 指向下一课。not-prose：不吃正文排版。 */
export function DayComplete({ course, slug, day, recap }: DayCompleteProps) {
  const { next } = getAdjacentLessons(course, slug)

  return (
    <section className="not-prose mt-12 border-t border-ds-line pt-8">
      <p className="font-mono text-[12.5px] text-ds-ink-3">Day {day} 完成</p>
      <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink">{recap}</p>

      <div className="mt-6">
        <MarkDone course={course} slug={slug} label="标记本课完成" />
      </div>

      {next && (
        <Link
          href={lessonHref(course, next.slug)}
          className="mt-6 flex items-baseline gap-3 border-t border-ds-line py-4 text-[14px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink"
        >
          <span className="flex-none font-mono text-[12.5px] text-ds-ink-3">下一课</span>
          <span className="flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">Day {next.day}</span>
          <span className="min-w-0 flex-1 truncate">{next.title}</span>
        </Link>
      )}
    </section>
  )
}
