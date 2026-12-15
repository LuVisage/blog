import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE, siteUrl } from '@/lib/constants'
import { getAllTags } from '@/lib/posts'

export const metadata: Metadata = {
  title: '标签',
  description: `文章标签 - ${SITE.title}`,
  alternates: { canonical: siteUrl('tags') },
}

/** 标签索引按名字排，不做标签云：字数差异在这里没有信息量。 */
export default function TagsPage() {
  const tags = getAllTags()
    .slice()
    .sort((a, b) => a.tag.localeCompare(b.tag, 'zh-Hans-CN'))

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">标签</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          按具体技术词找文章，颗粒度比分类细。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{tags.length} 个标签</p>
      </header>

      {tags.length === 0 ? (
        <p className="mt-12 border-t border-ds-line pt-8 text-[14px] text-ds-ink-2">还没有标签。</p>
      ) : (
        <ul className="mt-12 grid gap-x-8 sm:grid-cols-2">
          {tags.map(({ tag, count }) => (
            <li key={tag}>
              <Link
                href={`/tags/${tag}`}
                className="flex min-h-11 items-baseline justify-between gap-4 border-b border-ds-line py-3 text-[15px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink"
              >
                <span>{tag}</span>
                <span className="flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{count}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
