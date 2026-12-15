import Link from 'next/link'
import { getAllCategories, getAllTags } from '@/lib/posts'
import { basePathUrl } from '@/lib/constants'
import { TagChip } from './tag-chip'

/**
 * 文章列表页的侧栏：分类、标签、订阅。
 * 不放「热门文章」——只有几篇文章，没有热度数据可排序。
 */
export function PostSidebar() {
  const categories = getAllCategories()
  const tags = getAllTags().slice(0, 12)

  return (
    <aside className="lg:sticky lg:top-24">
      {categories.length > 0 && (
        <section>
          <h2 className="font-mono text-[12.5px] text-ds-ink-3">分类</h2>
          <ul className="mt-3 space-y-1">
            {categories.map(({ category, count }) => (
              <li key={category}>
                <Link
                  href={`/categories/${category}`}
                  className="flex min-h-11 items-baseline justify-between gap-3 text-[14px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink"
                >
                  <span>{category}</span>
                  <span className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {tags.length > 0 && (
        <section className="mt-10">
          <h2 className="font-mono text-[12.5px] text-ds-ink-3">标签</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {tags.map(({ tag }) => (
              <TagChip key={tag} href={`/tags/${tag}`} label={tag} />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="font-mono text-[12.5px] text-ds-ink-3">订阅</h2>
        <p className="mt-3 text-[14px] leading-[1.7] text-ds-ink-2">没有邮件列表，把订阅源加进任意阅读器即可。</p>
        <p className="mt-2 font-mono text-[12.5px]">
          <a href={basePathUrl('/rss.xml')} className="text-ds-accent-text underline underline-offset-[3px]">
            rss.xml
          </a>
        </p>
      </section>
    </aside>
  )
}
