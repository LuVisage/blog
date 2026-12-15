import { MDXRemote } from 'next-mdx-remote-client/rsc'
import type { MDXComponents } from 'mdx/types'
import rehypeKatex from 'rehype-katex'
import rehypePrettyCode from 'rehype-pretty-code'
import rehypeSlug from 'rehype-slug'
import remarkGfm from 'remark-gfm'
import remarkMath from 'remark-math'
import githubDarkDefault from 'shiki/themes/github-dark-default.mjs'
import githubDarkDimmed from 'shiki/themes/github-dark-dimmed.mjs'
import { useMDXComponents } from './mdx-components'

interface MDXContentProps {
  source: string
  /** Extra tags merged over the shared article components. */
  components?: MDXComponents
}

/**
 * Shiki 双主题：亮色页面取 `github-light-high-contrast`、暗色页面取 `codeThemeDark`
 * （见 app/globals.css 的 Shiki 说明），所以只有暗面需要调色板。
 *
 * dimmed 的注释灰在本站暗面代码面上不过线：暗面 --demo-bg(#1B1E24) 只有 4.31:1。
 * 整包换成 github-dark-default 会让整套配色亮一档（关键字、字符串、函数名全变亮），
 * 所以这里保留 dimmed 的全部规则，只把注释类规则的前景换成 default 主题自己的注释色：
 * 暗面 5.43:1。亮面整包用 high-contrast 而不是 github-light —— 后者的 variable 色压白底
 * 只有 3.49:1，前者所有真实文字令牌都 ≥ 5.04:1。
 *
 * 色号不写死：check:ui 的 R5 会判 TSX 里的颜色字面量违规，两个色都从主题对象里读。
 */
const isCommentRule = (rule: { scope?: string | string[] }) =>
  Array.isArray(rule.scope) && rule.scope.includes('comment')

const commentForeground = (theme: typeof githubDarkDimmed) =>
  theme.tokenColors?.find(isCommentRule)?.settings?.foreground

const liftedComment = commentForeground(githubDarkDefault)

const codeThemeDark = {
  ...githubDarkDimmed,
  tokenColors: githubDarkDimmed.tokenColors?.map((rule) =>
    isCommentRule(rule) && liftedComment
      ? { ...rule, settings: { ...rule.settings, foreground: liftedComment } }
      : rule,
  ),
}

/**
 * 正文里裸 URL 直接紧跟中文时，remark-gfm 的 autolink-literal 会把后面那串中文
 * 一起吞进 href（`http://x/docs（自动生成的` → href 带 `%EF%BC%88…`），点出去是
 * 一个坏地址；`**http://x**，点` 这种「给 URL 加粗」的写法更糟，连整句都会被并进
 * 链接、加粗也一起失效。这里在解析前补一个分隔空格，并把 URL 外层的 `**` 摘掉。
 *
 * 只动散文：围栏代码块与行内代码原样保留（那里面是给人抄的命令，不能插字符）。
 */
const ASCII_URL = /(https?:\/\/[\x21-\x7E]+)(?=[^\x00-\x7F])/g
const BOLD_URL = /\*\*(https?:\/\/[\x21-\x7E]+?)\*\*/g
const INLINE_CODE = /(`+)[\s\S]*?\1/g

function repairProse(segment: string) {
  return segment.replace(BOLD_URL, '$1').replace(ASCII_URL, '$1 ')
}

function normalizeUrlBoundaries(source: string) {
  let inFence = false
  return source
    .split('\n')
    .map((line) => {
      if (/^\s*(?:```|~~~)/.test(line)) {
        inFence = !inFence
        return line
      }
      if (inFence) return line
      let out = ''
      let last = 0
      for (const m of line.matchAll(INLINE_CODE)) {
        out += repairProse(line.slice(last, m.index)) + m[0]
        last = (m.index ?? 0) + m[0].length
      }
      return out + repairProse(line.slice(last))
    })
    .join('\n')
}

const MATH_BLOCK_TAGS = new Set(['p', 'li', 'dd', 'td', 'h3', 'h4', 'blockquote'])

/**
 * 给「含行内公式的块」在构建期打上 has-math，供 globals.css 的窄屏横滚出口使用。
 * 与 .prose p:has(.katex) 等选择器命中等价、特异性相同，但避开 :has() 在后代变化时
 * 向上失效引发的重样式风暴（公式密集页有数千个 KaTeX 后代）。静态站里公式只在
 * 构建期产生，所以构建期打标与运行期 :has() 命中同一批元素。
 *
 * 遍历必须穿过非 element 节点：MDX 里的 <details> 之类 JSX 块在 hast 里是
 * mdxJsxFlowElement，按 type === 'element' 过滤会把整棵子树跳过，漏掉其中的公式块。
 */
function rehypeMathBlocks() {
  return (tree: { type: string; tagName?: string; properties?: Record<string, unknown>; children?: unknown[] }) => {
    const walk = (node: typeof tree): boolean => {
      let hasMath = false
      for (const kid of node.children ?? []) {
        const k = kid as typeof tree
        const cls = k.properties?.className
        if (Array.isArray(cls) && cls.includes('katex')) hasMath = true
        if (walk(k)) hasMath = true
      }
      if (hasMath && node.type === 'element' && node.tagName && MATH_BLOCK_TAGS.has(node.tagName)) {
        const cls = node.properties?.className
        node.properties = node.properties ?? {}
        node.properties.className = Array.isArray(cls) ? [...cls, 'has-math'] : cls ? [cls, 'has-math'] : ['has-math']
      }
      return hasMath
    }
    walk(tree)
  }
}

export function MDXContent({ source, components: extra }: MDXContentProps) {
  const components = useMDXComponents(extra ?? {})

  return (
    <MDXRemote
      source={normalizeUrlBoundaries(source)}
      components={components}
      options={{
        mdxOptions: {
          // Math first: the ML curriculum is full of $…$ spans, and extracting
          // them before GFM keeps braces out of the JSX expression parser.
          remarkPlugins: [remarkMath, remarkGfm],
          rehypePlugins: [
            rehypeSlug,
            rehypeKatex,
            rehypeMathBlocks,
              [
                rehypePrettyCode,
                {
                  theme: {
                    dark: codeThemeDark,
                    // 亮面用 high-contrast：github-light 的 variable 色 #e36209 压白底只有
                    // 3.49:1（实测），整包换 high-contrast 后真实文字令牌全部 ≥ 5.04:1
                    // （carriage-return / markup.ignored 那两个是显示标记不是文字，不算）。
                    light: 'github-light-high-contrast',
                  },
                  keepBackground: false,
                  defaultLang: 'plaintext',
                },
              ],
          ],
        },
      }}
    />
  )
}
