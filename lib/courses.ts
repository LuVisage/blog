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

/** `day` entries are the sequenced lessons; `reference` entries stand beside them. */
export type PageKind = 'day' | 'reference'

export function lessonHref(course: CourseId, slug: string): string {
  return `${COURSES[course].path}/${slug}`
}
