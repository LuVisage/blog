import type { Metadata } from 'next'
import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { SITE, siteUrl } from '@/lib/constants'
import { getArchiveTree, getAllPosts } from '@/lib/posts'
import { COURSES, COURSE_IDS, getCurriculumStats } from '@/lib/curriculum'
import { COURSE_NAMES } from '@/lib/courses'

export const metadata: Metadata = {
  title: '归档',
  description: `文章归档 - ${SITE.title}`,
  alternates: { canonical: siteUrl('archive') },
}

const MONTH_NAMES = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']

/**
 * 归档只收文章：课时没有发布日期（frontmatter 里只有 day / week），
 * 硬塞进时间线只能靠文件时间，那会随每次构建漂移。课程另起一块按入口列。
 */
export default function ArchivePage() {
  const archive = getArchiveTree()
  const allPosts = getAllPosts()
  const courses = COURSE_IDS.map((id) => ({ id, name: COURSE_NAMES[id], path: COURSES[id].path, stats: getCurriculumStats(id) }))

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">归档</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">按时间排下来的全部文章。</p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {allPosts.length} 篇 · {archive.length} 个年份
        </p>
      </header>

      {archive.length === 0 && <p className="mt-12 border-t border-ds-line pt-8 text-[14px] text-ds-ink-2">还没有文章。</p>}

      {archive.map(({ year, months }) => {
        const yearCount = months.reduce((sum, month) => sum + month.posts.length, 0)
        return (
          <section key={year} className="mt-12">
            {/* 年份是这一页的一级分组：原先和月份一样是 12.5px mono 灰字，年 / 月 / 条目
                三级全平，滚动时没有喘息点。年份提到 19px 墨色，计数留在 mono 小字里。 */}
            <h2 className="flex items-baseline gap-3 text-[19px] font-semibold text-ds-ink tabular-nums">
              {year}
              <span className="font-mono text-[12.5px] font-normal text-ds-ink-3">{yearCount} 篇</span>
            </h2>
            {months.map(({ month, posts }) => (
              <div key={month} className="mt-6">
                <p className="font-mono text-[12.5px] text-ds-ink-3">{MONTH_NAMES[month - 1]}</p>
                <ul className="mt-2 border-t border-ds-line">
                  {posts.map((post) => (
                    <li key={post.slug} className="border-b border-ds-line">
                      <Link href={`/posts/${post.slug}`} className="group flex items-baseline gap-4 py-3">
                        <time
                          dateTime={post.date}
                          className="w-12 flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums"
                        >
                          {format(parseISO(post.date), 'M/d')}
                        </time>
                        <span className="min-w-0 flex-1 text-[15px] text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                          {post.title}
                        </span>
                        <span className="flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                          {post.readingTime} 分钟
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </section>
        )
      })}

      <section className="mt-16 border-t border-ds-line pt-8">
        <h2 className="text-[19px] font-semibold text-ds-ink">课程</h2>
        <p className="mt-2 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">
          课时按天编号、不带发布日期，所以不进时间线；按课程入口去找。
        </p>
        <ul className="mt-4 border-t border-ds-line">
          {courses.map((course) => (
            <li key={course.id} className="border-b border-ds-line">
              <Link href={course.path} className="group flex items-baseline justify-between gap-4 py-3">
                <span className="text-[15px] text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                  {course.name}
                </span>
                <span className="flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                  {course.stats.lessons} 课 · {course.stats.weeks} 周
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
