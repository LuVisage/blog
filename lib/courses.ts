/**
 * Course identity and URL building — the part of the curriculum a client bundle
 * is allowed to import. `lib/curriculum.ts` reads lesson files off disk, so
 * pulling `lessonHref` from there drags `fs` into the browser.
 */
export const COURSES = {
  devtool: { directory: 'devtool', path: '/learn/devtool' },
  ml: { directory: 'ml', path: '/learn/ml' },
  backend: { directory: 'backend', path: '/learn/backend' },
  agent: { directory: 'agent', path: '/learn/agent' },
  csp: { directory: 'csp', path: '/learn/csp' },
} as const

export type CourseId = keyof typeof COURSES

export const COURSE_IDS = Object.keys(COURSES) as CourseId[]

/**
 * 课程显示名。出处是 `/learn` 的 CARDS（那一页自述为名称来源）；课时页面包屑只读这一份。
 * `app/page.tsx` 与 `app/categories/page.tsx` 仍各有本地副本且已互相漂移
 * （ml / backend / csp 三处写法不同），未在本轮合并。
 */
export const COURSE_NAMES: Record<CourseId, string> = {
  devtool: '工具箱 · 开发工具链',
  ml: '机器学习与深度学习 17 周',
  backend: 'Python 工程化与后端实战',
  agent: '从零到生产级 Agent',
  csp: 'CSP 认证 20 天冲刺',
}

/**
 * 课程一句话简介。首页卡片与 `/learn` 共用这一份 —— 两处各写一份会漂移
 * （`COURSE_NAMES` 的注释记着同一种病）。
 */
export const COURSE_TAGLINES: Record<CourseId, string> = {
  devtool:
    '按需查阅的工具手册：只有「新机起步」5 篇（Git、Python 环境、VSCode、终端）建议顺序读，其余遇到什么查什么。',
  ml: '零基础到 Transformer 与大语言模型的完整主线：Week00 补编程与数学直觉，Week01–06 传统机器学习，Week07 起手写神经网络，一路到 CV 实战与生成模型。',
  backend:
    '把模型变成服务的那段路：类型注解与测试、FastAPI 与 SSE 流式输出、PostgreSQL 与 Redis、Docker 部署，最后是向量检索与 RAG 工程化。',
  agent:
    '一份跟着敲过的学习笔记搬上网页：LangChain 组件、RAG 与向量库、LangGraph 图编程、MCP 与多智能体，最后到带界面的毕业项目。',
  csp: '写给自己的工作备考计划：第一周找回手感把 T1/T2/T3 焊死，第二周补图论、DP 与数据结构，第三周攻真题加两套全真模拟。',
}

/** `day` entries are the sequenced lessons; `reference` entries stand beside them. */
export type PageKind = 'day' | 'reference'

export function lessonHref(course: CourseId, slug: string): string {
  return `${COURSES[course].path}/${slug}`
}
