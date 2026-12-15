import { getRelatedPosts } from '@/lib/posts'
import { PostRow } from './post-row'

/** 文末「接着读」：三条可扫读的行，不是封面卡。 */
export function RelatedPosts({ currentSlug }: { currentSlug: string }) {
  const related = getRelatedPosts(currentSlug, 3)
  if (related.length === 0) return null

  return (
    <section className="mt-14">
      <h2 className="text-[19px] font-semibold text-ds-ink">接着读</h2>
      <ul className="mt-4 divide-y divide-ds-line border-t border-ds-line">
        {related.map((post) => (
          <PostRow key={post.slug} post={post} />
        ))}
      </ul>
    </section>
  )
}
