import { readFileSync, readdirSync } from 'fs'
import { join } from 'path'
import matter from 'gray-matter'
import { isNotFound } from './is-not-found'

export interface PostMeta {
  slug: string
  title: string
  date: string
  updated?: string
  description: string
  tags: string[]
  category?: string
  series?: string
  seriesOrder?: number
  popular?: boolean
  /** frontmatter 里的自定义封面（相对 public/，如 /images/foo.jpg）。缺省时由 lib/covers.ts 生成。 */
  cover?: string
  draft: boolean
  readingTime: number
}

export interface Post extends PostMeta {
  content: string
}

export interface ArchiveMonth {
  month: number
  posts: PostMeta[]
}

export interface ArchiveYear {
  year: number
  months: ArchiveMonth[]
}

const postsDirectory = join(process.cwd(), 'content', 'posts')

/** Parse reading time from word count (Chinese: ~400 chars/min, English: ~225 words/min) */
export function estimateReadingTime(text: string): number {
  const cleaned = text.replace(/```[\s\S]*?```/g, '').replace(/[#*\->`|~]/g, '')
  const chineseChars = (cleaned.match(/[一-鿿]/g) || []).length
  const englishWords = cleaned
    .replace(/[一-鿿]/g, '')
    .split(/\s+/)
    .filter(Boolean).length
  const minutes = Math.ceil(chineseChars / 400 + englishWords / 225)
  return Math.max(1, minutes)
}

/** gray-matter 交回来的原始 frontmatter。字段全可缺，所以下面每个都有兜底。 */
interface PostFrontmatter {
  title?: string
  date?: string | Date
  updated?: string | Date
  description?: string
  tags?: string[]
  category?: string
  series?: string
  seriesOrder?: number
  popular?: boolean
  cover?: string
  draft?: boolean
}

/** frontmatter → PostMeta。列表和详情两个读取入口共用这一份字段映射。 */
function toPost(slug: string, data: PostFrontmatter, content: string): PostMeta {
  return {
    slug,
    title: data.title || slug,
    date: data.date ? new Date(data.date).toISOString() : new Date().toISOString(),
    updated: data.updated ? new Date(data.updated).toISOString() : undefined,
    description: data.description || '',
    tags: Array.isArray(data.tags) ? data.tags : [],
    category: data.category || undefined,
    series: data.series || undefined,
    seriesOrder: data.seriesOrder ?? undefined,
    popular: data.popular === true,
    cover: data.cover || undefined,
    draft: data.draft === true,
    readingTime: estimateReadingTime(content),
  }
}

/** Get all posts sorted by date (newest first), excluding drafts */
export function getAllPosts(): PostMeta[] {
  let filenames: string[]
  try {
    filenames = readdirSync(postsDirectory).filter((f) => f.endsWith('.mdx'))
  } catch (err) {
    // 目录不存在才是真·没有文章；解析或读取抛错必须让构建停下来，
    // 否则会发出一个首页空空如也、却显示「构建成功」的站点。
    if (!isNotFound(err)) throw err
    return []
  }

  return filenames
    .map((filename) => {
      const { data, content } = matter(readFileSync(join(postsDirectory, filename), 'utf-8'))
      return toPost(filename.replace(/\.mdx$/, ''), data, content)
    })
    .filter((p) => !p.draft)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
}

/** Get a single post by slug. 只有「文件不存在」才返回 null。 */
export function getPostBySlug(slug: string): Post | null {
  let raw: string
  try {
    raw = readFileSync(join(postsDirectory, `${slug}.mdx`), 'utf-8')
  } catch (err) {
    if (!isNotFound(err)) throw err
    return null
  }
  const { data, content } = matter(raw)
  return { ...toPost(slug, data, content), content }
}

// ─── Tags ───────────────────────────────────────────────

/** Get all unique tags with post counts */
export function getAllTags(): { tag: string; count: number }[] {
  const posts = getAllPosts()
  const tagMap = new Map<string, number>()

  posts.forEach((post) => {
    post.tags.forEach((tag) => {
      tagMap.set(tag, (tagMap.get(tag) || 0) + 1)
    })
  })

  return Array.from(tagMap.entries())
    .map(([tag, count]) => ({ tag, count }))
    // 计数相同时必须有决胜：否则顺序取决于 readdirSync 的返回顺序（文件系统相关），
    // 同一个标签在 /tags 与 IndexRail（那边用 localeCompare）里可能排在不同位置。
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-Hans-CN'))
}

/** Get posts filtered by tag */
export function getPostsByTag(tag: string): PostMeta[] {
  return getAllPosts().filter((post) => post.tags.includes(tag))
}

// ─── Categories ─────────────────────────────────────────

/** Get all unique categories with post counts */
export function getAllCategories(): { category: string; count: number }[] {
  const posts = getAllPosts()
  const catMap = new Map<string, number>()

  posts.forEach((post) => {
    if (post.category) {
      catMap.set(post.category, (catMap.get(post.category) || 0) + 1)
    }
  })

  return Array.from(catMap.entries())
    .map(([category, count]) => ({ category, count }))
    // 计数相同时用 localeCompare 决胜，与 IndexRail 的 byWeight 同口径。
    .sort((a, b) => b.count - a.count || a.category.localeCompare(b.category, 'zh-Hans-CN'))
}

/** Get posts filtered by category */
export function getPostsByCategory(category: string): PostMeta[] {
  return getAllPosts().filter((post) => post.category === category)
}

// ─── Series ──────────────────────────────────────────────

/** Get all unique series with post counts */
export function getAllSeries(): { series: string; count: number }[] {
  const posts = getAllPosts()
  const seriesMap = new Map<string, number>()

  posts.forEach((post) => {
    if (post.series) {
      seriesMap.set(post.series, (seriesMap.get(post.series) || 0) + 1)
    }
  })

  return Array.from(seriesMap.entries())
    .map(([series, count]) => ({ series, count }))
    // 计数相同时用 localeCompare 决胜，与 IndexRail 的 byWeight 同口径。
    .sort((a, b) => b.count - a.count || a.series.localeCompare(b.series, 'zh-Hans-CN'))
}

/** Get posts in a series, ordered by seriesOrder then date */
export function getPostsBySeries(series: string): PostMeta[] {
  return getAllPosts()
    .filter((post) => post.series === series)
    .sort((a, b) => {
      if (a.seriesOrder !== undefined && b.seriesOrder !== undefined) {
        return a.seriesOrder - b.seriesOrder
      }
      return new Date(a.date).getTime() - new Date(b.date).getTime()
    })
}

// ─── Archive ─────────────────────────────────────────────

/** Get posts grouped by year and month */
export function getArchiveTree(): ArchiveYear[] {
  const posts = getAllPosts()
  const yearMap = new Map<number, Map<number, PostMeta[]>>()

  posts.forEach((post) => {
    const d = new Date(post.date)
    const year = d.getFullYear()
    const month = d.getMonth() + 1

    if (!yearMap.has(year)) yearMap.set(year, new Map())
    const monthMap = yearMap.get(year)!
    if (!monthMap.has(month)) monthMap.set(month, [])
    monthMap.get(month)!.push(post)
  })

  return Array.from(yearMap.entries())
    .sort(([a], [b]) => b - a)
    .map(([year, monthMap]) => ({
      year,
      months: Array.from(monthMap.entries())
        .sort(([a], [b]) => b - a)
        .map(([month, posts]) => ({ month, posts })),
    }))
}

// ─── Related Posts ───────────────────────────────────────

/** Get related posts based on shared tags */
export function getRelatedPosts(slug: string, count: number = 3): PostMeta[] {
  const all = getAllPosts()
  const current = all.find((p) => p.slug === slug)
  if (!current || !current.tags.length) return all.filter((p) => p.slug !== slug).slice(0, count)

  const scored = all
    .filter((p) => p.slug !== slug)
    .map((p) => ({
      post: p,
      score: p.tags.filter((t) => current.tags.includes(t)).length,
    }))
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)

  // If we don't have enough tag-matching posts, fill with recent posts
  if (scored.length < count) {
    const existing = new Set(scored.map((s) => s.post.slug))
    const fillers = all
      .filter((p) => p.slug !== slug && !existing.has(p.slug))
      .slice(0, count - scored.length)
    return [...scored.map((s) => s.post), ...fillers]
  }

  return scored.slice(0, count).map((s) => s.post)
}

// ─── Pagination ──────────────────────────────────────────

/** Get paginated posts */
export function getPaginatedPosts(page: number, perPage: number = 10) {
  const all = getAllPosts()
  const totalPages = Math.ceil(all.length / perPage)
  const posts = all.slice((page - 1) * perPage, page * perPage)
  return { posts, totalPages, currentPage: page }
}

/** Get adjacent posts for prev/next navigation */
export function getAdjacentPosts(slug: string): {
  prev: PostMeta | null
  next: PostMeta | null
} {
  const posts = getAllPosts()
  const index = posts.findIndex((p) => p.slug === slug)
  return {
    prev: index > 0 ? posts[index - 1] : null,
    next: index < posts.length - 1 ? posts[index + 1] : null,
  }
}

/** Get recent posts */
export function getRecentPosts(count: number = 5): PostMeta[] {
  return getAllPosts().slice(0, count)
}

/** Get popular posts (marked with `popular: true` in frontmatter). Falls back to recent posts if none are marked. */
export function getPopularPosts(count: number = 6): PostMeta[] {
  const all = getAllPosts()
  const popular = all.filter((p) => p.popular)
  if (popular.length >= count) return popular.slice(0, count)
  // Pad with recent posts not already in popular
  const existing = new Set(popular.map((p) => p.slug))
  const fillers = all.filter((p) => !existing.has(p.slug)).slice(0, count - popular.length)
  return [...popular, ...fillers]
}
