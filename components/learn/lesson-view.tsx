import Link from 'next/link'
import { Suspense } from 'react'
import type { MDXComponents } from 'mdx/types'
import { getAdjacentLessons, lessonHref, type CourseId, type Lesson, type LessonMeta } from '@/lib/curriculum'
import { getSimSpecs } from '@/lib/sim/registry'
import { COURSE_NAMES } from '@/lib/courses'
import { Breadcrumb } from '@/components/shell/breadcrumb'
import { MDXContent } from '@/components/mdx-content'
import { InlineMd } from '@/components/inline-md'
import { CodeBlockEnhancer } from '@/components/code-block-enhancer'
import { ReadingProgress } from '@/components/ui/reading-progress'
import { CourseTree } from './course-tree'
import { MobileToc, TocRail } from './toc-rail'
import { Quiz } from './quiz'
import { Checklist } from './checklist'
import { GotchaTable } from './gotcha-table'
import { DayComplete } from './day-complete'
import { MarkDone } from './mark-done'
import { SimulatorClient } from './simulator-client'

/**
 * 所有课程共用的课时正文。课程归属写在 lesson 自身，这里不会猜错目录。
 *
 * 三栏：左 240px 静态课程树 / 中 680px 正文 / 右 200px 本页目录（≥1280px）。
 * 课程树是服务端组件，不进客户端包。
 */

// 115/268 课的 lead 与正文开篇逐字相同或为其前缀（写作层遗留）：渲染期去重，content/ 不动。
// 比前 3 段、含/不含引用块两路都比：lead 可能复读首段，也可能是开篇 callout 的前缀。
function leadRepeatsBody(lead: string, content: string): boolean {
  const norm = (t: string) =>
    t.replace(/\]\([^)]*\)/g, '').replace(/[*`#[\]]/g, '').replace(/\s+/g, '')
  const openings = (keepQuote: boolean) =>
    content
      .split(/\r?\n/)
      .filter((l) => !/^(---|#+\s|<)/.test(l.trim()))
      .filter((l) => keepQuote || !/^>/.test(l.trim()))
      .map((l) => l.replace(/^>\s?/, ''))
      .join('\n')
      .trim()
      .split(/\r?\n\r?\n/)
      .slice(0, 3)
      .map(norm)
  const n = norm(lead)
  return [...openings(true), ...openings(false)].some((o) => o === n || o.startsWith(n))
}

/** 实验台的 Suspense 兜底：next/dynamic + ssr:false 不参与服务端渲染，边界必须自己能画出东西。 */
function LabSkeleton({ count }: { count: number }) {
  return (
    <>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="mt-6 border-t border-ds-line pt-6">
          <div className="h-3 w-40 bg-ds-surface-2" />
          <div className="mt-3 h-3 w-2/3 bg-ds-surface-2" />
        </div>
      ))}
    </>
  )
}

function LessonHop({ course, lesson, direction }: { course: CourseId; lesson: LessonMeta; direction: 'prev' | 'next' }) {
  return (
    <Link
      href={lessonHref(course, lesson.slug)}
      className={`block rounded-ds-2 border border-ds-line p-4 transition-colors duration-200 hover:border-ds-line-strong ${
        direction === 'next' ? 'sm:text-right' : ''
      }`}
    >
      <span className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
        {direction === 'prev' ? '上一课' : '下一课'} · Day {lesson.day}
      </span>
      <div className="mt-1 line-clamp-2 text-[15px] font-medium text-ds-ink">{lesson.title}</div>
    </Link>
  )
}

export function LessonView({ lesson }: { lesson: Lesson }) {
  const course = lesson.course
  /** 随查手册不在序列里：没有周次，也没有天编号。 */
  const reference = lesson.kind === 'reference'
  const { prev, next } = getAdjacentLessons(course, lesson.slug)
  const specs = getSimSpecs(course, lesson.slug)
  const hasDayComplete = lesson.content.includes('<DayComplete')

  const breadcrumbItems = [
    { label: '首页', href: '/' },
    { label: '课程', href: '/learn' },
    { label: COURSE_NAMES[course], href: `/learn/${course}` },
    { label: reference ? '随查' : `Day ${lesson.day}` },
  ]

  const components: MDXComponents = {
    Quiz: (props) => <Quiz course={course} slug={lesson.slug} {...props} />,
    Checklist: (props) => <Checklist course={course} slug={lesson.slug} {...props} />,
    GotchaTable,
    DayComplete: (props) => <DayComplete course={course} slug={lesson.slug} {...props} />,
  }

  return (
    <div className="font-sans">
      <ReadingProgress />

      <div className="grid gap-12 lg:grid-cols-[240px_minmax(0,680px)] xl:grid-cols-[240px_minmax(0,680px)_200px]">
        <aside className="hidden lg:block">
          <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto pr-2">
            <CourseTree course={course} currentSlug={lesson.slug} />
          </div>
        </aside>

        <article className="min-w-0">
          <Breadcrumb items={breadcrumbItems} />

          <h1 className="mt-4 text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">
            {lesson.title}
          </h1>

          {lesson.lead && !leadRepeatsBody(lesson.lead, lesson.content) && (
            <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
              <InlineMd text={lesson.lead} />
            </p>
          )}

          <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
            {reference ? '随查' : `Day ${lesson.day}`} · 约 {lesson.readingTime} 分钟
          </p>

          {lesson.examples.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <span className="font-mono text-[12.5px] text-ds-ink-3">配套案例</span>
              {lesson.examples.map((file) => (
                <span
                  key={file}
                  className="rounded-ds-1 border border-ds-line px-2 py-1 font-mono text-[12.5px] text-ds-ink-2"
                >
                  {file.replace(/^examples\//, '')}
                </span>
              ))}
            </div>
          )}

          {specs.length > 0 && (
            <p className="mt-4">
              <a href="#labs" className="font-mono text-[12.5px] text-ds-accent-text">
                本课 {specs.length} 个可动手实验台 · 在正文末尾
              </a>
            </p>
          )}

          {/* 窄屏的课程树：原生 details，不写抽屉 —— 静态 HTML、无 JS、键盘可达。 */}
          <details className="mt-6 rounded-ds-2 border border-ds-line p-4 lg:hidden">
            <summary className="cursor-pointer font-mono text-[12.5px] text-ds-ink-3">课程目录</summary>
            <div className="mt-3 max-h-[60vh] overflow-y-auto">
              <CourseTree course={course} currentSlug={lesson.slug} />
            </div>
          </details>

          <MobileToc />

          {/* 行长由 .ds-prose 的 --ds-measure 决定，这里不再叠宽度类。 */}
          <div className="prose ds-prose mt-10">
            <CodeBlockEnhancer>
              <MDXContent source={lesson.content} components={components} />
            </CodeBlockEnhancer>
          </div>

          {/* tabIndex=-1：页内跳转「本课 N 个实验台」要有可聚焦落点，焦点才真的交过来。 */}
          {specs.length > 0 && (
            <section id="labs" tabIndex={-1} className="mt-14 scroll-mt-24" aria-label="本课实验台">
              <p className="font-mono text-[12.5px] text-ds-ink-3">本课实验台 · {specs.length} 个</p>
              <Suspense fallback={<LabSkeleton count={specs.length} />}>
                <SimulatorClient specs={specs} />
              </Suspense>
            </section>
          )}

          {(prev || next) && (
            <nav aria-label="上下课导航" className="mt-14 grid gap-4 sm:grid-cols-2">
              {prev ? <LessonHop course={course} lesson={prev} direction="prev" /> : <span />}
              {next && <LessonHop course={course} lesson={next} direction="next" />}
            </nav>
          )}

          {/* 正文里已经带了 DayComplete 就不重复放一个按钮。 */}
          {!hasDayComplete && (
            <div className="mt-8">
              <MarkDone course={course} slug={lesson.slug} />
            </div>
          )}

          {/* 窄屏的常驻操作条：sticky 而不是 fixed —— 文章滚完它跟着走，不压页脚。 */}
          <div className="sticky bottom-0 z-30 mt-8 flex items-center gap-2 border-t border-ds-line bg-ds-canvas py-2 lg:hidden">
            {prev ? (
              <Link
                href={lessonHref(course, prev.slug)}
                className="inline-flex min-h-11 items-center rounded-ds-1 border border-ds-line px-3 text-[14px] text-ds-ink-2"
              >
                上一课
              </Link>
            ) : (
              <span className="flex-1" />
            )}
            <span className="flex-1" />
            <MarkDone course={course} slug={lesson.slug} label="标记完成" />
            {next && (
              <Link
                href={lessonHref(course, next.slug)}
                className="inline-flex min-h-11 items-center rounded-ds-1 border border-ds-line px-3 text-[14px] text-ds-ink-2"
              >
                下一课
              </Link>
            )}
          </div>
        </article>

        <aside className="hidden xl:block">
          <div className="sticky top-24">
            <TocRail />
          </div>
        </aside>
      </div>
    </div>
  )
}
