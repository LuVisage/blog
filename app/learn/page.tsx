import type { Metadata } from 'next'
import Link from 'next/link'
import { siteUrl } from '@/lib/constants'
import { COURSES, COURSE_IDS, getCurriculumStats } from '@/lib/curriculum'
import { COURSE_NAMES, COURSE_TAGLINES } from '@/lib/courses'
import { CourseProgressLine } from '@/components/learn/course-progress-line'

export const metadata: Metadata = {
  title: '课程',
  description:
    '五门成体系的教程：开发工具链、机器学习与深度学习 17 周、Python 工程化与后端实战、从零到生产级 Agent，以及 CCF CSP 认证冲刺。课次、周次与进度都在页面上，进度只存在你自己的浏览器里。',
  alternates: { canonical: siteUrl('learn') },
}

/**
 * Shelf order is the recommended learning path: tools first, then the model
 * theory, then turning models into services, then the Agent capstone. CSP is
 * the independent exam track and rides at the end.
 *
 * 名称与简介读 lib/courses 的 COURSE_NAMES / COURSE_TAGLINES —— 首页卡片用的是同一份，
 * 两处各写一份会漂移。
 */
const PATH_STEPS: { course: (typeof COURSE_IDS)[number]; note: string }[] = [
  { course: 'devtool', note: '只有「新机起步」几篇是所有课程的前置，其余按需查。' },
  { course: 'ml', note: '补齐模型原理。' },
  { course: 'backend', note: '把模型装进服务。' },
  { course: 'agent', note: '把前两块拼成生产级项目。' },
  { course: 'csp', note: '独立的备考线，随时可以插进来。' },
]

export default function LearnPage() {
  const courses = COURSE_IDS.map((id) => ({
    course: id,
    name: COURSE_NAMES[id],
    tagline: COURSE_TAGLINES[id],
    stats: getCurriculumStats(id),
  }))
  const totalLessons = courses.reduce((sum, c) => sum + c.stats.lessons, 0)
  const totalMinutes = courses.reduce((sum, c) => sum + c.stats.minutes, 0)

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">课程</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          这里放的是我自己按天推进过的学习计划，改成了可以打卡的网页版：一课一天，读完做勾选，进度留在你自己的浏览器里。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {courses.length} 门课 · {totalLessons} 课时 · {totalMinutes} 分钟
        </p>
      </header>

      <section className="mt-12" aria-labelledby="learn-path">
        <h2 id="learn-path" className="text-[19px] font-semibold text-ds-ink">
          推荐学习路径
        </h2>
        <p className="mt-3 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">
          想走「AI 应用工程师」这条路，按下面的顺序推进，知识点是一条线接一条线的。
        </p>
        {/* 早先这里是一段六百字的密排段落，加粗词埋在句子里没人读；改成编号步骤，
            顺序本身就是这一节要传达的信息。 */}
        {/* 列表用整幅宽度而不是 measure：measure 只有 680px，扣掉编号与课程名两列后
            说明只剩三百多字宽、五行里三行要折行，行高参差。 */}
        <ol className="mt-5 border-b border-ds-line">
          {PATH_STEPS.map((step, i) => (
            <li
              key={step.course}
              className="flex flex-col gap-1 border-t border-ds-line py-3 sm:flex-row sm:items-baseline sm:gap-6"
            >
              <span className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums sm:w-8 sm:flex-none">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="font-medium text-ds-ink sm:w-56 sm:flex-none">{COURSE_NAMES[step.course]}</span>
              <span className="text-[14px] leading-[1.7] text-ds-ink-2">{step.note}</span>
            </li>
          ))}
        </ol>
        <p className="mt-4 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">
          跨课程的统一术语见{' '}
          <Link href="/learn/ml/glossary" className="text-ds-accent-text underline underline-offset-[3px]">
            术语表
          </Link>
          。
        </p>
      </section>

      {/* 5 门课用纵向行而不是栅格：条目少的时候，行更利于横向比较。 */}
      <ul className="mt-12 divide-y divide-ds-line border-t border-ds-line">
        {courses.map((course) => (
          <li key={course.course} className="py-8">
            <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_240px]">
              <div>
                <h2 className="text-[19px] font-semibold">
                  <Link
                    href={COURSES[course.course].path}
                    className="text-ds-ink transition-colors duration-200 hover:text-ds-accent-text"
                  >
                    {course.name}
                  </Link>
                </h2>
                <p className="mt-2 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">{course.tagline}</p>
              </div>
              <div>
                <p className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                  {course.stats.weeks} 周 · {course.stats.lessons} 课 · {course.stats.minutes} 分钟
                </p>
                <div className="mt-3">
                  <CourseProgressLine course={course.course} total={course.stats.lessons} />
                </div>
                <Link
                  href={COURSES[course.course].path}
                  className="mt-4 inline-flex min-h-11 items-center text-[14px] text-ds-accent-text"
                >
                  进入课程
                </Link>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <section className="mt-16 grid gap-10 border-t border-ds-line pt-8 md:grid-cols-2">
        <div>
          <h2 className="text-[19px] font-semibold text-ds-ink">进度是怎么存的</h2>
          <ul className="mt-3 space-y-3 text-[14px] leading-[1.7] text-ds-ink-2">
            <li>勾选、完成标记全部写在这台设备的浏览器里，各门课各存各的，互不覆盖；不上传，也不需要账号。</li>
            <li>换设备或清缓存会归零。</li>
          </ul>
        </div>
        <div>
          <h2 className="text-[19px] font-semibold text-ds-ink">还有一件事</h2>
          <ul className="mt-3 space-y-3 text-[14px] leading-[1.7] text-ds-ink-2">
            <li>教程正文里的实验台全部在浏览器里算，标注「演示数据」的是为了讲清机制制造的样例，不是实测结果。</li>
            <li>需要花真钱的部分只有 Agent 课的「真实调用」，那要用你自己的 Key、你自己的额度。</li>
          </ul>
        </div>
      </section>
    </div>
  )
}
