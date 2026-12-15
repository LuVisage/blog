import type { ReactNode } from 'react'
import { getAllLessons, getReferencePages, getWeeks, type CourseId } from '@/lib/curriculum'
import { Breadcrumb } from '@/components/shell/breadcrumb'
import { CourseContinue } from './course-continue'
import { CourseProgressLine } from './course-progress-line'
import { CourseLessonList } from './course-lesson-list'

interface CourseOverviewProps {
  course: CourseId
  title: string
  lead: string
  counter: string
  /** 收尾说明：两条并排最好读，一条独占整行。 */
  notes: { heading: string; items: ReactNode[] }[]
}

/**
 * 课程页：标题区（继续按钮 + 进度线）→ 按周的时间轴 → 随查 → 说明。
 * 所有课程同一形状，第二门课只花文案。
 */
export function CourseOverview({ course, title, lead, counter, notes }: CourseOverviewProps) {
  const lessons = getAllLessons(course)
  const references = getReferencePages(course)
  const weeks = getWeeks(course)

  return (
    <div className="font-sans">
      <Breadcrumb items={[{ label: '首页', href: '/' }, { label: '课程', href: '/learn' }, { label: title }]} />

      <header className="mt-6">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">{title}</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">{lead}</p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{counter}</p>
        <div className="mt-6 flex flex-wrap items-start gap-x-8 gap-y-4">
          <CourseContinue course={course} lessons={lessons.map((l) => ({ slug: l.slug, day: l.day, title: l.title }))} />
          <div className="w-full max-w-[240px]">
            <CourseProgressLine course={course} total={lessons.length} />
          </div>
        </div>
      </header>

      <CourseLessonList
        course={course}
        weeks={weeks.map((week) => ({
          week: week.week,
          title: week.title,
          blurb: week.blurb,
          lessons: week.lessons.map((lesson) => ({
            slug: lesson.slug,
            day: lesson.day,
            title: lesson.title,
            lead: lesson.lead,
            readingTime: lesson.readingTime,
          })),
        }))}
        references={references.map((page) => ({
          slug: page.slug,
          title: page.title,
          lead: page.lead,
          readingTime: page.readingTime,
        }))}
      />

      {notes.length > 0 && (
        <section className="mt-16 grid gap-10 border-t border-ds-line pt-8 md:grid-cols-2">
          {notes.map((note) => (
            <div key={note.heading}>
              <h2 className="text-[19px] font-semibold text-ds-ink">{note.heading}</h2>
              <ul className="mt-3 space-y-3 text-[14px] leading-[1.7] text-ds-ink-2">
                {note.items.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
      )}
    </div>
  )
}
