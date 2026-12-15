import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE, siteUrl } from '@/lib/constants'
import { getAllCategories, getAllPosts, getAllSeries } from '@/lib/posts'

export const metadata: Metadata = {
  title: '分类',
  description: `文章分类 - ${SITE.title}`,
  alternates: { canonical: siteUrl('categories') },
}

export default function CategoriesPage() {
  const categories = getAllCategories()
  const allPosts = getAllPosts()
  const series = getAllSeries()
  // 分类只覆盖有 category 的文章：说「6 篇文章」会和下方各分类的合计对不上。
  const categorized = allPosts.filter((post) => post.category).length

  const detail = new Map<string, { latest: string; tags: string[] }>()
  for (const post of allPosts) {
    if (!post.category) continue
    const entry = detail.get(post.category)
    if (!entry) {
      detail.set(post.category, { latest: post.title, tags: post.tags.slice(0, 3) })
    } else if (entry.tags.length < 3) {
      for (const tag of post.tags) {
        if (entry.tags.length >= 3) break
        if (!entry.tags.includes(tag)) entry.tags.push(tag)
      }
    }
  }

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">分类</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          文章按栏目归档，每个分类下是一组连续的思考。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
          {categories.length} 个分类 · 覆盖 {categorized} / {allPosts.length} 篇
        </p>
      </header>

      {categories.length === 0 ? (
        <p className="mt-12 border-t border-ds-line pt-8 text-[14px] text-ds-ink-2">还没有分类。</p>
      ) : (
        <ul className="mt-12 border-t border-ds-line">
          {categories.map(({ category, count }) => {
            const info = detail.get(category)
            return (
              <li key={category} className="border-b border-ds-line">
                <Link href={`/categories/${category}`} className="group block py-5">
                  <div className="flex items-baseline justify-between gap-4">
                    <span className="text-[17px] font-medium text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                      {category}
                    </span>
                    <span className="flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{count} 篇</span>
                  </div>
                  {info && (
                    <p className="mt-1 text-[14px] text-ds-ink-2">
                      最新一篇 · {info.latest}
                      {info.tags.length > 0 ? ` · ${info.tags.join(' / ')}` : ''}
                    </p>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}

      <section className="mt-16 border-t border-ds-line pt-8">
        <h2 className="text-[19px] font-semibold text-ds-ink">还有两种找法</h2>
        <ul className="mt-3 space-y-2 text-[14px] text-ds-ink-2">
          <li>
            <Link href="/tags" className="text-ds-accent-text underline underline-offset-[3px]">
              标签
            </Link>
            ：按具体技术词找，颗粒度比分类细。
          </li>
          <li>
            <Link href="/series" className="text-ds-accent-text underline underline-offset-[3px]">
              系列
            </Link>
            ：{series.length} 个系列，同一主题拆成多篇、按顺序读。
          </li>
        </ul>
      </section>
    </div>
  )
}
