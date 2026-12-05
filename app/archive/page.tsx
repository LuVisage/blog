import type { Metadata } from 'next'
import { SITE } from '@/lib/constants'
import { getArchiveTree, getAllPosts } from '@/lib/posts'
import { PostsCalendar } from '@/components/posts-calendar'
import { PageMasthead } from '@/components/page-masthead'
import { EmptyState } from '@/components/ui/empty-state'
import Link from 'next/link'
import { IconArchive, IconPencil } from '@tabler/icons-react'
import { format, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'

export const metadata: Metadata = {
  title: '归档',
  description: `文章归档 - ${SITE.title}`,
}

const MONTH_NAMES = [
  '一月', '二月', '三月', '四月', '五月', '六月',
  '七月', '八月', '九月', '十月', '十一月', '十二月',
]

export default function ArchivePage() {
  const archive = getArchiveTree()
  const allPosts = getAllPosts()

  const totalPosts = allPosts.length
  const currentYear = new Date().getFullYear()
  const postsThisYear = allPosts.filter((p) => p.date.startsWith(String(currentYear))).length
  const activeMonths = new Set(allPosts.map((p) => p.date.slice(0, 7))).size

  return (
    <div>
      <PageMasthead
        breadcrumb={[{ label: '首页', href: '/' }, { label: '归档' }]}
        eyebrow="归档 — Archive"
        title="文章归档"
        lead="按时间排下来的全部文章。"
        counter={`${totalPosts} 篇 · ${archive.length} 个年份`}
      />

      <p className="editorial__meta-line mb-16">
        文章总数 {totalPosts} · {currentYear} 年 {postsThisYear} · 写作年份 {archive.length} · 活跃月份 {activeMonths}
      </p>

      {/* 零文章时整块不渲染：PostsCalendar 自己 return null，只留一个「写作日历」栏头、
          下面什么都没有的区块，而空态在更下方才出现（D-43）。 */}
      {allPosts.length > 0 && (
        <section className="mb-16">
          <div className="shead" style={{ flexWrap: 'wrap' }}>
            <span className="snum" aria-hidden="true">01</span>
            <h2>写作日历</h2>
            <span className="smeta">DISTRIBUTION · {activeMonths} 个活跃月份</span>
          </div>
          <PostsCalendar posts={allPosts} />
        </section>
      )}

      {archive.length > 0 ? (
        <div className="space-y-16">
          {archive.map(({ year, months }, yearIdx) => {
            const yearCount = months.reduce((sum, m) => sum + m.posts.length, 0)
            return (
              <div key={year}>
                <section>
                  <div
                    className="flex items-end justify-between gap-4 pb-3 mb-2"
                    style={{ borderTop: '2px solid var(--rule)', paddingTop: 'var(--space-16)' }}
                  >
                    <h2 className="heading-1" style={{ lineHeight: 1 }}>{year}</h2>
                    <span className="eyebrow mb-1.5">{yearCount} 篇 · {months.length} 个月</span>
                  </div>

                  {months.map(({ month, posts }) => (
                    <div
                      key={month}
                      className="grid grid-cols-1 md:grid-cols-[var(--archive-month-col)_minmax(0,1fr)] gap-x-10"
                    >
                      {/* 月份标签跟随整月滚动：md 以上网格项默认 stretch，盒子撑满该月行高，
                          所以 sticky 的可行范围正好是这一个月（§11.12）。
                          吸顶偏移与页头同源：--nav-h + --nav-rule（双规底边 3px）才是页头盒高，
                          此前写死 90px 与任何令牌无关联（D-54）。64 + 3 + 23 = 90px，数值不变。 */}
                      <div className="eyebrow pt-5 md:sticky md:top-[calc(var(--nav-h)+var(--nav-rule)+23px)]">{MONTH_NAMES[month - 1]}</div>
                      <div>
                        {posts.map((post) => (
                          <Link
                            key={post.slug}
                            href={`/posts/${post.slug}`}
                            className="pressable row-line group grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-4 sm:gap-6 py-5 rule"
                          >
                            <time
                              className="meta tabular-nums w-9 text-right transition-colors group-hover:text-[var(--accent-text)]"
                              dateTime={post.date}
                            >
                              {format(parseISO(post.date), 'M/d', { locale: zhCN })}
                            </time>
                            <span
                              className="font-serif font-bold row-title break-words transition-colors group-hover:text-[var(--accent-text)] tint-ink"
                              style={{ fontSize: 'var(--text-h4)', lineHeight: 1.45 }}
                            >
                              {post.title}
                            </span>
                            <span className="caption flex-shrink-0">{post.readingTime} 分钟</span>
                          </Link>
                        ))}
                        <div className="rule" />
                      </div>
                    </div>
                  ))}
                </section>
              </div>
            )
          })}
        </div>
      ) : (
        <EmptyState
          icon={<IconArchive size={30} strokeWidth={1.25} />}
          title="还没有文章"
          description="开始写作，让时间见证你的成长"
          action={{
            label: '写第一篇文章',
            icon: <IconPencil size={14} strokeWidth={1.75} />,
            href: `${SITE.repo}/new/main/content/posts/`,
          }}
        />
      )}
    </div>
  )
}
