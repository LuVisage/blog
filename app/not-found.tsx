import Link from 'next/link'
import { basePathUrl } from '@/lib/constants'
import { getAllPosts } from '@/lib/posts'
import { COURSES, COURSE_IDS } from '@/lib/curriculum'
import { COURSE_NAMES } from '@/lib/courses'

/**
 * 404：给一条能走的路，而不是俏皮话。
 * 搜索框是普通 GET 表单，关掉 JS 也能用；提交后由 /search 读 q 参数。
 */
export default function NotFound() {
  const courses = COURSE_IDS.map((id) => ({ id, name: COURSE_NAMES[id], path: COURSES[id].path }))
  const recent = getAllPosts().slice(0, 3)

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <p className="font-mono text-[12.5px] text-ds-ink-3">404</p>
        <h1 className="mt-2 text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">
          这个地址没有内容
        </h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          页面可能改名了、删掉了，或者链接里有一个字符不对。
        </p>
      </header>

      {/* 站点是 trailingSlash: true，action 必须带尾斜杠，否则会落到一个不存在的 /search.html。 */}
      <form action={basePathUrl('/search/')} method="get" className="mt-8 flex items-center gap-3 border-b border-ds-line pb-3">
        <label htmlFor="notfound-search" className="sr-only">
          搜索全站内容
        </label>
        <input
          id="notfound-search"
          name="q"
          type="text"
          placeholder="搜课时、文章、标签"
          className="min-w-0 flex-1 bg-transparent text-[17px] text-ds-ink outline-none"
        />
        <button
          type="submit"
          className="inline-flex min-h-11 flex-none items-center rounded-ds-1 bg-ds-accent px-4 text-[14px] font-medium text-ds-on-accent transition-transform duration-200 active:scale-[.98]"
        >
          搜索
        </button>
      </form>

      <section className="mt-16">
        <h2 className="text-[19px] font-semibold text-ds-ink">你可能想找</h2>
        <ul className="mt-4 border-t border-ds-line">
          {courses.map((course) => (
            <li key={course.id} className="border-b border-ds-line">
              <Link
                href={course.path}
                className="flex min-h-11 items-center text-[15px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink"
              >
                {course.name}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {recent.length > 0 && (
        <section className="mt-16">
          <h2 className="text-[19px] font-semibold text-ds-ink">最近写的</h2>
          <ul className="mt-4 border-t border-ds-line">
            {recent.map((post) => (
              <li key={post.slug} className="border-b border-ds-line">
                <Link
                  href={`/posts/${post.slug}`}
                  className="flex min-h-11 items-center text-[15px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink"
                >
                  {post.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
