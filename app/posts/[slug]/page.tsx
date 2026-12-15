import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { SITE, siteUrl } from '@/lib/constants'
import { getAllPosts, getPostBySlug, getPostsBySeries } from '@/lib/posts'
import { MDXContent } from '@/components/mdx-content'
import { CodeBlockEnhancer } from '@/components/code-block-enhancer'
import { ReadingProgress } from '@/components/ui/reading-progress'
import { GiscusComments } from '@/components/giscus-comments'
import { SocialShare } from '@/components/social-share'
import { BookmarkButton } from '@/components/bookmark-button'
import { Breadcrumb } from '@/components/shell/breadcrumb'
import { MobileToc, TocRail } from '@/components/learn/toc-rail'
import { PostLicense, LICENSE_URL } from '@/components/post/post-license'
import { RelatedPosts } from '@/components/post/related-posts'
import { TagChip } from '@/components/post/tag-chip'

type PageParams = Promise<{ slug: string }>

export function generateStaticParams() {
  return getAllPosts().map((post) => ({ slug: post.slug }))
}

export async function generateMetadata({ params }: { params: PageParams }): Promise<Metadata> {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) return {}
  const url = siteUrl(`posts/${post.slug}`)
  // 有自定义封面就让它当分享图；否则用刊头排字卡渲染出的 PNG（og-card.mjs
  // 以站点同款字体栈与令牌截图生成，非 AI 素材；SVG 在多数社交平台不被抓取）。
  const ogImage = post.cover
    ? (/^https?:\/\//i.test(post.cover) ? post.cover : siteUrl(post.cover))
    : siteUrl('og-default.png')
  return {
    title: post.title,
    description: post.description,
    alternates: { canonical: url },
    openGraph: {
      title: post.title, description: post.description, type: 'article',
      publishedTime: post.date, modifiedTime: post.updated, url, tags: post.tags,
      images: [{ url: ogImage, width: 1200, height: 630, alt: post.title }],
    },
    twitter: { card: 'summary_large_image', title: post.title, description: post.description, images: [ogImage] },
  }
}

export default async function PostPage({ params }: { params: PageParams }) {
  const { slug } = await params
  const post = getPostBySlug(slug)
  if (!post) notFound()

  const seriesPosts = post.series ? getPostsBySeries(post.series) : []
  const seriesIndex = seriesPosts.findIndex((p) => p.slug === slug)
  const seriesPrev = seriesIndex > 0 ? seriesPosts[seriesIndex - 1] : null
  const seriesNext = seriesIndex >= 0 && seriesIndex < seriesPosts.length - 1 ? seriesPosts[seriesIndex + 1] : null
  const date = parseISO(post.date)
  const postUrl = siteUrl(`posts/${post.slug}`)
  // 字数照中文博客惯例按字符计：去掉代码块/行内代码/图片/链接地址/ markdown 符号与空白
  const wordCount = post.content
    .replace(/```[\s\S]*?```/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_|\-]/g, '')
    .replace(/\s+/g, '').length

  const jsonLd = {
    '@context': 'https://schema.org', '@type': 'BlogPosting',
    headline: post.title, description: post.description,
    datePublished: post.date, dateModified: post.updated || post.date,
    author: { '@type': 'Person', name: SITE.author.name }, url: postUrl,
    license: LICENSE_URL,
  }

  const crumbTail = post.series
    ? { label: post.series, href: `/series/${post.series}` }
    : post.category
      ? { label: post.category, href: `/categories/${post.category}` }
      : null

  return (
    <div className="font-sans">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ReadingProgress />

      <div className="grid gap-12 xl:grid-cols-[minmax(0,680px)_200px]">
        <article className="min-w-0">
          {/* 末项不放文章标题：h1 就在下一行，重复一遍只会让窄屏面包屑折行。 */}
          <Breadcrumb
            items={[{ label: '首页', href: '/' }, { label: '文章', href: '/posts' }, ...(crumbTail ? [crumbTail] : [])]}
          />

          <h1 className="mt-4 text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">
            {post.title}
          </h1>

          {post.description && (
            <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">{post.description}</p>
          )}

          <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
            {format(date, 'yyyy.MM.dd')}
            {post.category ? ` · ${post.category}` : ''} · {post.readingTime} 分钟 · 约 {wordCount} 字
            {post.updated ? ` · 更新于 ${format(parseISO(post.updated), 'yyyy.MM.dd')}` : ''}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <BookmarkButton slug={post.slug} />
            <SocialShare url={postUrl} />
          </div>

          <MobileToc />

          <div className="prose ds-prose mt-10">
            <CodeBlockEnhancer>
              <MDXContent source={post.content} />
            </CodeBlockEnhancer>
          </div>

          {post.tags.length > 0 && (
            <div className="mt-12 flex flex-wrap gap-2" aria-label="标签">
              {post.tags.map((tag) => (
                <TagChip key={tag} href={`/tags/${tag}`} label={tag} />
              ))}
            </div>
          )}

          {seriesPosts.length > 1 && (
            <nav aria-label="系列位置" className="mt-12 grid gap-4 sm:grid-cols-2">
              {seriesPrev ? (
                <Link
                  href={`/posts/${seriesPrev.slug}`}
                  className="block rounded-ds-2 border border-ds-line p-4 transition-colors duration-200 hover:border-ds-line-strong"
                >
                  <span className="font-mono text-[12.5px] text-ds-ink-3">系列上一篇</span>
                  <div className="mt-1 line-clamp-2 text-[15px] font-medium text-ds-ink">{seriesPrev.title}</div>
                </Link>
              ) : (
                <div className="rounded-ds-2 border border-ds-line p-4 text-[14px] text-ds-ink-3">已是系列第一篇</div>
              )}
              {seriesNext ? (
                <Link
                  href={`/posts/${seriesNext.slug}`}
                  className="block rounded-ds-2 border border-ds-line p-4 transition-colors duration-200 hover:border-ds-line-strong sm:text-right"
                >
                  <span className="font-mono text-[12.5px] text-ds-ink-3">系列下一篇</span>
                  <div className="mt-1 line-clamp-2 text-[15px] font-medium text-ds-ink">{seriesNext.title}</div>
                </Link>
              ) : (
                <div className="rounded-ds-2 border border-ds-line p-4 text-[14px] text-ds-ink-3 sm:text-right">
                  已是系列最新一篇（第 {seriesIndex + 1} 篇 / 共 {seriesPosts.length} 篇）
                </div>
              )}
            </nav>
          )}

          <RelatedPosts currentSlug={slug} />

          <PostLicense editHref={`${SITE.repo}/edit/main/content/posts/${slug}.mdx`} />

          <section className="mt-12 border-t border-ds-line pt-8">
            <GiscusComments />
          </section>
        </article>

        <aside className="hidden xl:block">
          <div className="sticky top-24">
            <TocRail />
          </div>
        </aside>
      </div>
    </div>
  )
}
