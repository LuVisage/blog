import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import type { PostMeta } from '@/lib/posts'

// 极简文章行：日期 / 标题摘要 / 分类标签 三栏。首页与所有列表页共用这一套（§11.75），
// 不再有编号栏，也不再显示「N 分钟」——层级只靠字号、留白与单条发丝线。
// 标题是主 Link（整行 hover 由 .h-row:hover 驱动），标签留在 .h-row-tax 里各自可点，
// 避免行级 Link 嵌套标签 Link 的非法结构。compact 摘掉摘要与右栏。
// hideSeries：站在系列详情页上时，行内的系列链接会整页链回自己，摘掉它；首页也不显示
// 系列（下方已有系列区块，重复出现是噪声）。
export function EditorialList({
  posts,
  compact = false,
  hideSeries = false,
}: {
  posts: PostMeta[]
  compact?: boolean
  hideSeries?: boolean
}) {
  if (!posts.length) return null

  return (
    <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {posts.map((post) => (
        <li key={post.slug} className="h-row">
          <p className="h-row-date">
            <time dateTime={post.date}>{format(parseISO(post.date), 'yyyy.MM.dd', { locale: zhCN })}</time>
          </p>

          <div className="h-row-main">
            <Link href={`/posts/${post.slug}`} className="h-row-title no-underline">
              {post.title}
            </Link>
            {!compact && post.description && <p className="h-row-desc">{post.description}</p>}
          </div>

          {!compact && (
            <div className="h-row-tax">
              {post.category ? (
                <Link href={`/categories/${encodeURIComponent(post.category)}`} className="h-row-cat no-underline">
                  {post.category}
                </Link>
              ) : (
                <span className="h-row-cat">未归类</span>
              )}
              {post.series && !hideSeries && (
                <Link href={`/series/${encodeURIComponent(post.series)}`} className="h-row-cat no-underline">
                  系列 · {post.series}
                </Link>
              )}
              {post.tags.length > 0 && (
                <span className="h-row-tags">
                  {/* 6 是当前语料下的最大值：截到 4 会让第 5、6 个标签只能从 /tags 或文章页找到。 */}
                  {post.tags.slice(0, 6).map((tag, j) => (
                    <span key={tag}>
                      {/* 斜杠前用不换行空格：6 个标签在 236px 栏里必然折行，普通空格会让行首出现「/ 」。 */}
                      {j > 0 && '\u00A0/ '}
                      <Link href={`/tags/${encodeURIComponent(tag)}`} className="no-underline">{tag}</Link>
                    </span>
                  ))}
                </span>
              )}
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}
