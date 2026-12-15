import Link from 'next/link'
import { COURSES, COURSE_IDS, getAllLessons, getCurriculumStats, getWeeks } from '@/lib/curriculum'
import { COURSE_NAMES, COURSE_TAGLINES } from '@/lib/courses'
import { getAllPosts } from '@/lib/posts'
import { ABOUT, basePathUrl } from '@/lib/constants'
import { HomeContinue } from '@/components/learn/home-continue'
import { CourseCard } from '@/components/learn/course-card'
import { PostRow } from '@/components/post/post-row'

/**
 * 首页是学习入口，不是文章流：268 课时对 6 篇文章，首屏主行动是「继续上次那一课」。
 * 内容优先级：继续学习 > 课程 > 文章 > 订阅。所有计数从 content/ 与 lib/ 现算，不写死。
 */

/** 把一句文案里的关键词染成朱红；关键词由 ABOUT.bioAccent 给出，找不到时原样返回整句。 */
function withAccent(text: string, token: string) {
  const at = token ? text.indexOf(token) : -1
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <span className="text-ds-accent-text">{token}</span>
      {text.slice(at + token.length)}
    </>
  )
}

export default function HomePage() {
  const allPosts = getAllPosts()
  const latestPosts = allPosts.slice(0, 3)

  const courses = COURSE_IDS.map((id) => ({
    id,
    name: COURSE_NAMES[id],
    path: COURSES[id].path,
    tagline: COURSE_TAGLINES[id],
    ...getCurriculumStats(id),
  }))
  const totalLessons = courses.reduce((sum, course) => sum + course.lessons, 0)

  const continueCourses = COURSE_IDS.map((id) => ({
    id,
    name: COURSE_NAMES[id],
    weeks: getWeeks(id).map((week) => ({ week: week.week, title: week.title })),
    lessons: getAllLessons(id).map((lesson) => ({ slug: lesson.slug, day: lesson.day, week: lesson.week })),
  }))

  return (
    <div className="font-sans">
      <section className="pt-4 sm:pt-8" aria-label="站点简介">
        <h1 className="max-w-[18em] text-balance text-[30px] leading-[1.2] font-semibold tracking-tight text-ds-ink sm:text-[40px] sm:leading-[1.15]">
          {withAccent(ABOUT.bio, ABOUT.bioAccent)}
        </h1>
        <p className="mt-4 font-mono text-[12.5px] tracking-[.02em] text-ds-ink-3 tabular-nums">
          {courses.length} 门课 · {totalLessons} 课时 · {allPosts.length} 篇文章
        </p>
      </section>

      <HomeContinue courses={continueCourses} />

      <section className="mt-16" aria-labelledby="home-courses">
        <h2 id="home-courses" className="text-[19px] font-semibold text-ds-ink">
          课程
        </h2>
        <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} {...course} />
          ))}
          {/* 5 门课填 3 列会剩一个空位。补一张去目录页的卡把格子填满，
              质感与课程卡一致（同边同底），差别只在没有进度条。 */}
          <li>
            <Link
              href="/learn"
              className="flex h-full flex-col rounded-ds-2 border border-ds-line bg-ds-surface p-5 transition-colors duration-200 hover:border-ds-line-strong"
            >
              <h3 className="text-[17px] font-semibold text-ds-ink">全部课程</h3>
              <p className="mt-2 min-h-[69px] text-[14px] leading-[1.65] text-ds-ink-2">
                五门课的完整目录、推荐学习路径，以及进度是怎么存的。
              </p>
              <p className="mt-auto pt-5 font-mono text-[12.5px] text-ds-accent-text">看目录 →</p>
            </Link>
          </li>
        </ul>
      </section>

      <section className="mt-16" aria-labelledby="home-posts">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="home-posts" className="text-[19px] font-semibold text-ds-ink">
            最近写的
          </h2>
          <Link href="/posts" className="text-[14px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink">
            全部文章
          </Link>
        </div>
        <ul className="mt-6 divide-y divide-ds-line border-t border-ds-line">
          {latestPosts.map((post) => (
            <PostRow key={post.slug} post={post} />
          ))}
        </ul>
      </section>

      <section className="mt-16 border-t border-ds-line pt-8" aria-labelledby="home-subscribe">
        <h2 id="home-subscribe" className="text-[19px] font-semibold text-ds-ink">
          订阅
        </h2>
        <p className="mt-2 text-[14px] text-ds-ink-2">没有邮件列表，也不收集地址。把订阅源加进任意阅读器即可。</p>
        <p className="mt-2 font-mono text-[12.5px]">
          <a href={basePathUrl('/rss.xml')} className="text-ds-accent-text underline underline-offset-[3px]">
            rss.xml
          </a>
        </p>
      </section>
    </div>
  )
}
