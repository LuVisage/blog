import type { Metadata } from 'next'
import Link from 'next/link'
import { siteUrl } from '@/lib/constants'
import { COURSES, getCurriculumStats, type CourseId } from '@/lib/curriculum'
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
 */
const CARDS: { course: CourseId; name: string; tagline: string }[] = [
  {
    course: 'devtool',
    name: '工具箱 · 开发工具链',
    tagline: '按需查阅的工具手册：只有「新机起步」5 篇（Git、Python 环境、VSCode、终端）建议顺序读，其余遇到什么查什么。Docker、pytest、数据库工具等与三门课程互为手册与实战。',
  },
  {
    course: 'ml',
    name: '机器学习与深度学习 17 周',
    tagline: '零基础到 Transformer 与大语言模型的完整主线：Week00 补编程与数学直觉，Week01–06 传统机器学习，Week07 起手写神经网络，一路到 CV 实战与生成模型。',
  },
  {
    course: 'backend',
    name: 'Python 工程化与后端实战',
    tagline: '把模型变成服务的那段路：类型注解与测试、FastAPI 与 SSE 流式输出、PostgreSQL 与 Redis、Docker 部署，最后是向量检索与 RAG 工程化。',
  },
  {
    course: 'agent',
    name: '从零到生产级 Agent',
    tagline: '一份跟着敲过的学习笔记搬上网页：LangChain 组件、RAG 与向量库、LangGraph 图编程、MCP 与多智能体，最后到带界面的毕业项目。',
  },
  {
    course: 'csp',
    name: 'CSP 认证 20 天冲刺',
    tagline: '写给自己的工作备考计划：第一周找回手感把 T1/T2/T3 焊死，第二周补图论、DP 与数据结构，第三周攻真题加两套全真模拟。',
  },
]

export default function LearnPage() {
  const courses = CARDS.map((card) => ({ ...card, stats: getCurriculumStats(card.course) }))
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
          想走「AI 应用工程师」这条路，按下面的顺序推进，知识点是一条线接一条线的：<strong>工具箱</strong>
          里只有「新机起步」几篇是所有课程的前置，其余按需查；<strong>机器学习与深度学习 17 周</strong>
          补齐模型原理；<strong>Python 工程化与后端实战</strong>把模型装进服务；最后<strong>Agent 课</strong>
          把前两块拼成生产级项目。<strong>CSP 冲刺</strong>是独立的备考线，随时可以插进来。跨课程的统一术语见{' '}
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
