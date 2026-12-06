import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import type { PostMeta } from '@/lib/posts'

// A 方向规则线文章行：编号 / 日期 / 标题摘要 / 分类标签 四栏。
// 标题是主 Link（整行 hover 由 .arow:hover 驱动），标签留在 a-tax 里各自可点，
// 避免行级 Link 嵌套标签 Link 的非法结构。compact 摘掉摘要与右栏。
// hideSeries：站在系列详情页上时，行内的系列链接会整页链回自己，摘掉它。
// variant="home"：首页极简版式 —— 去掉编号栏与「N 分钟」、不显示系列（首页下方已有
// 系列栏目区块，重复出现是噪声），其余三栏改用 .h-row* 类。
export function EditorialList({
  posts,
  compact = false,
  hideSeries = false,
  variant = 'editorial',
}: {
  posts: PostMeta[]
  compact?: boolean
  hideSeries?: boolean
  variant?: 'editorial' | 'home'
}) {
  if (!posts.length) return null

  const home = variant === 'home'

  return (
    <ol style={{ listStyle: 'none', margin: 0, padding: 0 }}>
      {posts.map((post, i) => (
        <li key={post.slug} className={home ? 'h-row' : 'arow'}>
          {!home && (
            <span className="a-idx" aria-hidden="true">
              {String(i + 1).padStart(2, '0')}
            </span>
          )}

          <p className={home ? 'h-row-date' : 'a-date'}>
            {home ? (
              <time dateTime={post.date}>{format(parseISO(post.date), 'yyyy.MM.dd', { locale: zhCN })}</time>
            ) : (
              <>
                <b>
                  <time dateTime={post.date}>{format(parseISO(post.date), 'yyyy.MM.dd', { locale: zhCN })}</time>
                </b>
                <br />
                {post.readingTime} 分钟
              </>
            )}
          </p>

          <div className={home ? 'h-row-main' : 'a-main'}>
            <Link href={`/posts/${post.slug}`} className={home ? 'h-row-title no-underline' : 'a-title no-underline'}>
              {post.title}
            </Link>
            {!compact && post.description && <p className={home ? 'h-row-desc' : 'a-desc'}>{post.description}</p>}
          </div>

          {!compact && (
            <div className={home ? 'h-row-tax' : 'a-tax'}>
              {post.category ? (
                <Link href={`/categories/${encodeURIComponent(post.category)}`} className={home ? 'h-row-cat no-underline' : 'a-cat no-underline'}>
                  {post.category}
                </Link>
              ) : (
                <span className={home ? 'h-row-cat' : 'a-cat'}>未归类</span>
              )}
              {!home && post.series && !hideSeries && (
                <Link href={`/series/${encodeURIComponent(post.series)}`} className="a-ser no-underline">
                  系列 · {post.series}
                </Link>
              )}
              {post.tags.length > 0 && (
                <span className={home ? 'h-row-tags' : 'a-tags'}>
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
