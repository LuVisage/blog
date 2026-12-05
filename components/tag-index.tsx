import type { PostMeta } from '@/lib/posts'
import { PageMasthead } from '@/components/page-masthead'
import { IndexRail } from '@/components/index-rail'
import { EmptyState } from '@/components/ui/empty-state'
import { Ledger, LedgerRow } from '@/components/ledger-row'
import { IconTag } from '@tabler/icons-react'

interface Props {
  posts: PostMeta[]
  tags: { tag: string; count: number }[]
}

/**
 * 标签索引 = 一张按篇数排好的清单，不是一个在前端重算的筛选器。
 * 行直接链到 /tags/[tag]（服务端已渲染、可收藏）；
 * 计数比例尺复用 .read-rule —— 同一个「位置映射」语汇，一处用在滚动、一处用在数量。
 */
export function TagIndex({ posts, tags }: Props) {
  const sorted = [...tags].sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-Hans-CN'))
  const max = sorted[0]?.count ?? 1

  return (
    <div>
      <PageMasthead
        breadcrumb={[{ label: '首页', href: '/' }, { label: '标签' }]}
        eyebrow="标签 — Tags"
        title="标签"
        lead="按主题归档的全部线索。篇数多的排在前面。"
        counter={`${tags.length} 个标签 · ${posts.length} 篇文章`}
      />

      {tags.length > 0 ? (
        <div className="grid grid-cols-1 index-grid gap-12 lg:gap-16 items-start">
          <div className="min-w-0">
            {/* 与 /categories、/series 索引页同款的编号栏头（此前这里只有一枚 eyebrow，没有 h2）。
                h2 不与 h1 同名：/categories 是「分类索引」、/series 是「系列索引」，这里同理。 */}
            <div className="shead" style={{ flexWrap: 'wrap' }}>
              <span className="snum" aria-hidden="true">01</span>
              <h2>标签索引</h2>
              <span className="smeta">{tags.length} 个标签 · 按篇数</span>
            </div>
            <Ledger>
              {sorted.map(({ tag, count }, i) => (
                <LedgerRow
                  key={tag}
                  ordinal={i + 1}
                  href={`/tags/${tag}`}
                  title={tag}
                  desc={count <= 2 ? posts.filter((p) => p.tags.includes(tag)).map((p) => p.title).join(' · ') : undefined}
                  meta={`${count} 篇`}
                  ratio={count / max}
                />
              ))}
            </Ledger>
          </div>

          <IndexRail hide={['tags']} />
        </div>
      ) : (
        <EmptyState
          icon={<IconTag size={30} strokeWidth={1.25} style={{ color: 'var(--accent-text)' }} />}
          title="还没有标签"
          description="文章发出后，主题线索会在这里汇总"
        />
      )}
    </div>
  )
}
