import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import type { PostMeta } from '@/lib/posts'

const fmtDate = (date: string) => format(parseISO(date), 'yyyy.MM.dd')

/**
 * 文章列表行：日期占固定宽的一列，标题与摘要占剩下的宽度。
 * 不放封面：没有图的帖子不该为一个占位留白。
 */
export function PostRow({ post }: { post: PostMeta }) {
  return (
    <li>
      <Link href={`/posts/${post.slug}`} className="group block py-5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-6">
          <time
            dateTime={post.date}
            className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums sm:w-24 sm:flex-none"
          >
            {fmtDate(post.date)}
          </time>
          <div className="min-w-0">
            <h3 className="text-[17px] font-medium text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
              {post.title}
            </h3>
            {post.description && (
              <p className="mt-1 line-clamp-2 text-[14px] leading-[1.6] text-ds-ink-2">{post.description}</p>
            )}
            <p className="mt-2 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
              {post.category ? `${post.category} · ` : ''}
              {post.readingTime} 分钟
            </p>
          </div>
        </div>
      </Link>
    </li>
  )
}
