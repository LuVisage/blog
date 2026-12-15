import type { PostMeta } from '@/lib/posts'
import { PostRow } from './post-row'

/** 文章列表：行与行之间只有一条 1px 线，空态给一句话而不是插画。 */
export function PostList({ posts, empty = '这里还没有文章。' }: { posts: PostMeta[]; empty?: string }) {
  if (posts.length === 0) {
    return <p className="mt-8 border-t border-ds-line pt-8 text-[14px] text-ds-ink-2">{empty}</p>
  }

  return (
    <ul className="divide-y divide-ds-line border-t border-ds-line">
      {posts.map((post) => (
        <PostRow key={post.slug} post={post} />
      ))}
    </ul>
  )
}
