'use client'

import { useState, useEffect, useRef, useCallback, Fragment } from 'react'
import type { ReactNode } from 'react'
import Link from 'next/link'
import { IconCommand, IconSearch, IconX } from '@tabler/icons-react'
import { BASE_PATH, basePathUrl } from '@/lib/constants'

/** 只声明本页用到的 pagefind 字段，其余交给它自己负责。 */
type Pagefind = {
  search(term: string): Promise<{
    results?: {
      data(): Promise<{
        url: string
        meta?: { title?: string }
        /** pagefind 默认就返回带 <mark> 高亮的摘录；不声明它就等于放弃「为什么命中」。 */
        excerpt?: string
      }>
    }[]
  } | null>
}

declare global {
  interface Window {
    __pagefind?: Pagefind
  }
}

type Kind = '文章' | '教程' | '分类' | '标签' | '系列' | '栏目'
/**
 * 主结果只有内容两类（文章 / 教程）；分类、标签、系列、栏目是「入口命中」，单独列在下面。
 * 把入口页算进结果条数会让数字灌水 —— 命中一个标签页并不是找到了一篇可读的东西，
 * 「104 条」里真正能读的可能只有六十来条。
 */
const CONTENT_KINDS = new Set<Kind>(['文章', '教程'])
const FILTERS = ['全部', '文章', '教程'] as const
type Filter = (typeof FILTERS)[number]

/** 一次最多铺开多少条；再多走「显示更多」，避免几十条结果把页面拉到无限长。 */
const RESULT_PAGE = 30

/** 空态给的建议词：都是站内确有内容的关键词。 */
const SUGGESTIONS = ['Agent', 'LangGraph', 'RAG', 'PyTorch', 'Docker']

interface SearchResult {
  title: string
  url: string
  kind: Kind
  course: string | null
  excerpt?: string
}

/** 服务端算好的真实体量，客户端不猜数字。 */
export interface Start {
  href: string
  name: string
  count: number
  unit: string
}

/** 空态下的真实最近发布，服务端切片传入。 */
export interface Recent {
  href: string
  title: string
  date: string
  minutes: number
}

export interface CourseRef {
  id: string
  name: string
  path: string
}

/** pagefind 报的 URL 自带部署前缀（/blog/posts/x/），先摘掉再喂给 next/link，
    否则它会再加一次 basePath，变成 /blog/blog/。 */
function routePath(url: string): string {
  return BASE_PATH && url.startsWith(BASE_PATH + '/') ? url.slice(BASE_PATH.length) : url
}

/** 分类/标签/系列/栏目页也是内容，不该被丢掉；分页路由只是列表切片，不算独立结果。 */
function resultKind(url: string): Kind | null {
  const path = routePath(url)
  if (/^\/posts\/page\/\d+\/$/.test(path)) return null
  if (/^\/posts\/[^/]+\/$/.test(path)) return '文章'
  if (/^\/learn\/[^/]+\/[^/]+\/$/.test(path)) return '教程'
  // 课程落地页只有一段（/learn/ml/），两段的正则吃不到它；此前被静默丢弃。
  if (/^\/learn\/[^/]+\/$/.test(path)) return '栏目'
  if (/^\/categories\/[^/]+\/$/.test(path)) return '分类'
  if (/^\/tags\/[^/]+\/$/.test(path)) return '标签'
  if (/^\/series\/[^/]+\/$/.test(path)) return '系列'
  if (/^\/(posts|learn|categories|tags|series|archive|about|search)\/$/.test(path)) return '栏目'
  // 独立页面此前不在白名单里：搜「收藏」搜不到 /bookmarks，且丢弃是静默的。
  if (/^\/(bookmarks|now|uses|subscribe|terms|privacy)\/$/.test(path)) return '栏目'
  return null
}

/** 教程与课程页归到具体课程上，课程筛选靠它。 */
function resultCourse(url: string): string | null {
  const match = /^\/learn\/([^/]+)\//.exec(routePath(url))
  return match ? match[1] : null
}

/**
 * pagefind 的 excerpt 自带按词切好的 <mark> 高亮（`create_<mark>agent</mark>` 这种，
 * 大小写与分词都由它定）。用整串 query 再 indexOf 一遍会把这些分词全丢掉，
 * 多词查询更是常常一条都高亮不出来 —— 恰好丢了这次改动想补的「为什么命中」。
 * 所以按 <mark> 切段渲染：保留它自己的分词，全程不碰 innerHTML，标签外的文本由 React 转义。
 */
const ENTITIES: Record<string, string> = { lt: '<', gt: '>', amp: '&', quot: '"', '#39': "'" }

/** 单趟解码：pagefind 会把正文里的 < > 转成实体；只解一趟，&amp;lt; 不会被二次解码。 */
function decodeEntities(text: string): string {
  return text.replace(/&(lt|gt|amp|quot|#39);/g, (whole, name: string) => ENTITIES[name] ?? whole)
}

function Excerpt({ text }: { text: string }) {
  const parts = text.split(/(<mark>[\s\S]*?<\/mark>)/g).filter((part) => part !== '')
  return (
    <>
      {parts.map((part, i) => {
        const marked = /^<mark>([\s\S]*?)<\/mark>$/.exec(part)
        return marked ? (
          <mark key={i} className="ds-mark">{decodeEntities(marked[1])}</mark>
        ) : (
          <Fragment key={i}>{decodeEntities(part)}</Fragment>
        )
      })}
    </>
  )
}

/** 关键词高亮按片段拼 React 节点，不碰 innerHTML，用户输入天然被转义。 */
function Highlight({ text, term }: { text: string; term: string }) {
  const needle = term.trim().toLowerCase()
  if (!needle) return <>{text}</>
  const lower = text.toLowerCase()
  const parts: ReactNode[] = []
  let cursor = 0
  for (;;) {
    const at = lower.indexOf(needle, cursor)
    if (at === -1) {
      parts.push(text.slice(cursor))
      break
    }
    if (at > cursor) parts.push(text.slice(cursor, at))
    parts.push(<mark key={at} className="ds-mark">{text.slice(at, at + needle.length)}</mark>)
    cursor = at + needle.length
  }
  return <>{parts}</>
}

function EmptyBlock({ children }: { children: ReactNode }) {
  return <div className="mt-8 border-t border-ds-line pt-8">{children}</div>
}

export function SearchPage({ starts, recent, courses }: { starts: Start[]; recent: Recent[]; courses: CourseRef[] }) {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('全部')
  const [courseFilter, setCourseFilter] = useState<string>('全部')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [ready, setReady] = useState(false)
  const [visible, setVisible] = useState(RESULT_PAGE)
  const pagefindRef = useRef<Pagefind | null>(null)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  // 搜索请求的递增序号：debounce 只推迟「发起」，不保护「返回」。
  const seqRef = useRef(0)

  // 404 页的搜索框是一个普通 GET 表单，落到这里时把 q 读进输入框。
  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')
    if (q) setQuery(q)
  }, [])

  // 不用 autoFocus：它在 hydration commit 才开火，而搜索子树等 pagefind、比页头晚
  // commit——抽屉先开的话焦点会被拽到遮罩背后。只在焦点还无人使用时接过来。
  useEffect(() => {
    const a = document.activeElement
    if (!a || a === document.body || a === document.documentElement) inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = basePathUrl('/pagefind/pagefind-ui.css')
    document.head.appendChild(link)

    const script = document.createElement('script')
    script.type = 'module'
    // 内联模块的字符串必须闭合：少一个收尾引号就是「Invalid or unexpected token」，
    // window.__pagefind 永远不出现，检索框看着活着、打字永远零结果。
    script.textContent = `
      import * as pf from '${window.location.origin}${basePathUrl('/pagefind/pagefind.js')}';
      window.__pagefind = pf;
    `
    document.head.appendChild(script)

    let tries = 0
    const interval = setInterval(() => {
      tries += 1
      if (window.__pagefind) {
        pagefindRef.current = window.__pagefind
        setReady(true)
        clearInterval(interval)
      } else if (tries >= 100) {
        // 10 秒还没等到就是加载失败，别让 100ms 的轮询空转一生。
        clearInterval(interval)
      }
    }, 100)

    return () => clearInterval(interval)
  }, [])

  const doSearch = useCallback(async (term: string) => {
    if (!term.trim() || !pagefindRef.current) {
      seqRef.current += 1 // 作废在途请求：它的 finally 不许再动 loading
      setResults([])
      setSearched(false)
      setLoading(false)
      return
    }

    const seq = ++seqRef.current
    setLoading(true)
    setSearched(true)
    setVisible(RESULT_PAGE)

    try {
      const search = await pagefindRef.current.search(term.trim())
      const seen = new Set<string>()
      const unique: SearchResult[] = []

      for (const r of search?.results ?? []) {
        const data = await r.data()
        const kind = resultKind(data.url)
        if (!kind || seen.has(data.url)) continue
        seen.add(data.url)
        unique.push({
          title: data.meta?.title || data.url,
          url: data.url,
          kind,
          course: resultCourse(data.url),
          excerpt: data.excerpt,
        })
      }

      // 序号守卫：先发起的慢查询可能后返回，不能用旧结果盖掉新结果。
      if (seq !== seqRef.current) return
      setResults(unique)
      // 筛选档只看主结果（内容两类）：入口命中不进主列表，档位里自然也不该有它们。
      const content = unique.filter((r) => CONTENT_KINDS.has(r.kind))
      // 当前筛选档在新结果里一条都没有时退回「全部」，否则会停在「按钮禁用 + 列表空」。
      setFilter((cur) => (cur !== '全部' && !content.some((r) => r.kind === cur) ? '全部' : cur))
      setCourseFilter((cur) => (cur !== '全部' && !content.some((r) => r.course === cur) ? '全部' : cur))
    } catch {
      if (seq !== seqRef.current) return
      setResults([])
    } finally {
      if (seq === seqRef.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current)

    if (!query.trim()) {
      // 清空输入也要作废在途请求，并复位 loading —— 否则它回来时会把结果写回空列表。
      seqRef.current += 1
      setResults([])
      setSearched(false)
      setLoading(false)
      return
    }

    debounceRef.current = setTimeout(() => doSearch(query), 300)
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
      // 换词或卸载时作废在途请求：否则迟到的结果会盖掉新词的结果，卸载后还会白解一遍 fragment。
      seqRef.current += 1
    }
  }, [query, doSearch])

  const contentResults = results.filter((r) => CONTENT_KINDS.has(r.kind))
  const entryResults = results.filter((r) => !CONTENT_KINDS.has(r.kind))
  const byKind = filter === '全部' ? contentResults : contentResults.filter((r) => r.kind === filter)
  const shown = courseFilter === '全部' ? byKind : byKind.filter((r) => r.course === courseFilter)
  const displayed = shown.slice(0, visible)

  const courseIds = Array.from(
    new Set(contentResults.map((r) => r.course).filter((id): id is string => Boolean(id))),
  )
  const coursesInResults = courses.filter((course) => courseIds.includes(course.id))

  // 选中态不能只靠描边变色：加一层 accent-soft 底色，色弱用户也分得出来。
  const chip = (active: boolean) =>
    `inline-flex min-h-11 items-center rounded-ds-1 border px-3 text-[13px] transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50 ${
      active
        ? 'border-ds-accent bg-ds-accent-soft text-ds-accent-text'
        : 'border-ds-line text-ds-ink-2 hover:border-ds-line-strong'
    }`

  return (
    <div data-pagefind-ignore className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">搜索</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          输入关键词，在文章、教程与各个栏目里找相关内容。
        </p>
        {/* 平台选面走 app/layout.tsx 的 is-mac 预置脚本 + globals.css 的 .kbd-mac / .kbd-other，
            两套都渲染、首帧即对（§11.101）；此前用 isMac 状态，Mac 上要等水合才翻面。
            ⌘ 与页头键帽一样用内联 SVG（§11.102）：字面量在缺 U+2318 的等宽字体上会退到
            Cambria Math，与 K 拼成两套字形。 */}
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3">
          <span className="kbd-mac items-center gap-1">
            <IconCommand size={12} strokeWidth={1.75} aria-hidden="true" />
            K 随时可用
          </span>
          <span className="kbd-other">Ctrl K 随时可用</span>
        </p>
      </header>

      {/* 关掉 JS 时这是一具死控件：能打进去但 pagefind 跑不了 ——
          整行摘掉，由下面的 noscript 说明接班。 */}
      <div className="mt-8 flex items-center gap-3 border-b border-ds-line pb-3" data-js-only>
        <IconSearch size={18} strokeWidth={1.5} className="flex-none text-ds-ink-3" aria-hidden="true" />
        <label htmlFor="site-search" className="sr-only">
          搜索全站内容
        </label>
        <input
          id="site-search"
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="搜索文章、教程与栏目…"
          aria-label="搜索全站内容"
          className="min-w-0 flex-1 bg-transparent text-[17px] text-ds-ink outline-none"
        />
        {loading ? (
          <span className="flex-none font-mono text-[12.5px] text-ds-ink-3">检索中</span>
        ) : query ? (
          <button
            onClick={() => setQuery('')}
            className="inline-flex min-h-11 flex-none items-center gap-1 px-2 text-[13px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink"
            aria-label="清空搜索"
          >
            <IconX size={14} strokeWidth={1.5} />
            清除
          </button>
        ) : (
          <kbd className="hidden flex-none items-center gap-1 font-mono text-[12.5px] text-ds-ink-3 sm:inline-flex">
            <span className="kbd-mac items-center gap-1">
              <IconCommand size={12} strokeWidth={1.75} aria-hidden="true" />
              K
            </span>
            <span className="kbd-other">Ctrl K</span>
          </kbd>
        )}
      </div>

      {/* 用 dangerouslySetInnerHTML 而不是给 noscript 挂 JSX 子节点：开着 JS 时浏览器把
          noscript 的内容当文本节点，React 拿子节点去水合就判不匹配。 */}
      <noscript
        dangerouslySetInnerHTML={{
          __html:
            '<p class="mt-6 text-[14px] text-ds-ink-3">检索要在浏览器里跑，关掉 JavaScript 就没有结果。下面的栏目都是静态页，照常能进。</p>',
        }}
      />

      {/* 结果条数是状态消息：容器常驻 DOM，读屏才会在文案换掉时播报。 */}
      <p className="sr-only" role="status" aria-live="polite">
        {loading
          ? '正在检索'
          : searched
            ? shown.length
              ? `共 ${shown.length} 条结果`
              : results.length > 0 && contentResults.length === 0
                ? '没有匹配的文章或教程'
                : '没有匹配的内容'
            : ''}
      </p>

      {!query && !loading && (
        <nav className="mt-12" aria-label="检索之外的入口">
          <p className="font-mono text-[12.5px] text-ds-ink-3">还没想好搜什么</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {SUGGESTIONS.map((word) => (
              <button key={word} type="button" data-js-only onClick={() => setQuery(word)} className={chip(false)}>
                {word}
              </button>
            ))}
          </div>

          <ul className="mt-10 border-t border-ds-line">
            {starts.map((start) => (
              <li key={start.href} className="border-b border-ds-line">
                <Link
                  href={start.href}
                  className="flex min-h-11 items-baseline justify-between gap-4 py-3 text-[15px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink"
                >
                  <span>{start.name}</span>
                  <span className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                    {start.count} {start.unit}
                  </span>
                </Link>
              </li>
            ))}
          </ul>

          {recent.length > 0 && (
            <div className="mt-12">
              <p className="font-mono text-[12.5px] text-ds-ink-3">最近发布</p>
              <ul className="mt-3 border-t border-ds-line">
                {recent.map((r) => (
                  <li key={r.href} className="border-b border-ds-line">
                    <Link href={r.href} className="group flex items-baseline gap-4 py-3">
                      <span className="flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{r.date}</span>
                      <span className="min-w-0 flex-1 text-[15px] text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                        {r.title}
                      </span>
                      <span className="hidden flex-none font-mono text-[12.5px] text-ds-ink-3 tabular-nums sm:inline">
                        {r.minutes} 分钟
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>
      )}

      {loading && results.length === 0 && (
        <div className="mt-8 border-t border-ds-line">
          {[0, 1, 2].map((i) => (
            <div key={i} className="border-b border-ds-line py-5">
              <div className="h-4 w-3/5 bg-ds-surface-2" />
              <div className="mt-2 h-3 w-4/5 bg-ds-surface-2" />
            </div>
          ))}
        </div>
      )}

      {/* 索引没到位时不要静默：静默看起来像「搜不到」，其实是「没在搜」。 */}
      {!loading && query && !ready && (
        <EmptyBlock>
          <p className="text-[17px] text-ds-ink">索引还没就绪。</p>
          <p className="mt-2 text-[14px] text-ds-ink-2">稍等片刻再搜一次。</p>
        </EmptyBlock>
      )}

      {!loading && searched && results.length === 0 && (
        <EmptyBlock>
          <p className="text-[17px] text-ds-ink">没有匹配「{query}」的内容。</p>
          <p className="mt-2 text-[14px] text-ds-ink-2">换个关键词，或者直接从课程进去翻：</p>
          <ul className="mt-4 border-t border-ds-line">
            {courses.map((course) => (
              <li key={course.id} className="border-b border-ds-line">
                <Link
                  href={course.path}
                  className="flex min-h-11 items-center text-[15px] text-ds-accent-text underline underline-offset-[3px]"
                >
                  {course.name}
                </Link>
              </li>
            ))}
          </ul>
        </EmptyBlock>
      )}

      {!loading && shown.length > 0 && (
        <div className="mt-10">
          <div className="flex items-baseline justify-between gap-4">
            <p className="font-mono text-[12.5px] text-ds-ink-3">结果</p>
            <span className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{shown.length} 条</span>
          </div>

          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="按类型筛选结果">
            {FILTERS.map((item) => {
              const count =
                item === '全部' ? contentResults.length : contentResults.filter((r) => r.kind === item).length
              return (
                <button
                  key={item}
                  type="button"
                  data-js-only
                  aria-pressed={filter === item}
                  // 零命中的档位直接禁用：点进去只会得到空列表，读起来像坏了。
                  disabled={count === 0}
                  onClick={() => {
                    setFilter(item)
                    setVisible(RESULT_PAGE)
                  }}
                  className={chip(filter === item)}
                >
                  {item}
                  {item !== '全部' && <span className="ml-1.5 font-mono text-[12.5px] text-ds-ink-3">{count}</span>}
                </button>
              )
            })}
          </div>

          {coursesInResults.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="按课程筛选结果">
              <button
                type="button"
                data-js-only
                aria-pressed={courseFilter === '全部'}
                onClick={() => {
                  setCourseFilter('全部')
                  setVisible(RESULT_PAGE)
                }}
                className={chip(courseFilter === '全部')}
              >
                全部课程
              </button>
              {coursesInResults.map((course) => (
                <button
                  key={course.id}
                  type="button"
                  data-js-only
                  aria-pressed={courseFilter === course.id}
                  onClick={() => {
                    setCourseFilter(course.id)
                    setVisible(RESULT_PAGE)
                  }}
                  className={chip(courseFilter === course.id)}
                >
                  {course.name}
                </button>
              ))}
            </div>
          )}

          <div className="mt-6 border-t border-ds-line">
            {displayed.map((result) => (
              <Link
                key={result.url}
                href={routePath(result.url)}
                className="group flex items-start gap-4 border-b border-ds-line py-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[17px] font-medium text-ds-ink transition-colors duration-200 group-hover:text-ds-accent-text">
                    <Highlight text={result.title} term={query} />
                  </span>
                  {result.excerpt && (
                    <span className="mt-1 line-clamp-2 text-[14px] leading-[1.6] text-ds-ink-2">
                      <Excerpt text={result.excerpt} />
                    </span>
                  )}
                </span>
                <span className="flex-none font-mono text-[12.5px] text-ds-ink-3">{result.kind}</span>
              </Link>
            ))}
          </div>

          {shown.length > displayed.length && (
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <button
                type="button"
                data-js-only
                onClick={() => setVisible((v) => v + RESULT_PAGE)}
                className={chip(false)}
              >
                再显示 {Math.min(RESULT_PAGE, shown.length - displayed.length)} 条
              </button>
              <span className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">
                已显示 {displayed.length} / {shown.length}
              </span>
            </div>
          )}
        </div>
      )}

      {/* 命中了入口页但没有文章或教程：说清楚是「没有可读的内容」，别谎报成整站搜不到。 */}
      {!loading && searched && results.length > 0 && contentResults.length === 0 && (
        <EmptyBlock>
          <p className="text-[17px] text-ds-ink">没有匹配「{query}」的文章或教程。</p>
          <p className="mt-2 text-[14px] text-ds-ink-2">命中的只有下面这些分类、标签与栏目入口。</p>
        </EmptyBlock>
      )}

      {/* 有内容结果、但当前筛选档下一条都没有 —— 别误报成「整站搜不到」。 */}
      {!loading && searched && contentResults.length > 0 && shown.length === 0 && (
        <EmptyBlock>
          <p className="text-[17px] text-ds-ink">这一档没有匹配。</p>
          <p className="mt-2 text-[14px] text-ds-ink-2">切回「全部」可以看到另外 {contentResults.length} 条结果。</p>
        </EmptyBlock>
      )}

      {/* 入口命中：分类 / 标签 / 系列 / 栏目。它们不是可读内容，单独一节，
          不混进主结果的条数，也不参与主列表的类型筛选。 */}
      {!loading && entryResults.length > 0 && (
        <section
          className="mt-16 rounded-ds-2 border border-ds-line bg-ds-surface p-5 sm:p-6"
          aria-labelledby="search-entries"
        >
          <div className="flex items-baseline justify-between gap-4">
            <h2 id="search-entries" className="text-[19px] font-semibold text-ds-ink">
              相关入口
            </h2>
            <span className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{entryResults.length} 条</span>
          </div>
          {/* 这一节必须和主结果长得不一样：否则读者扫到这里会以为还是搜索结果、
              只是页面变长了。整块加底板 + 一句说明，把「换章节」写在脸上。 */}
          <p className="mt-2 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">
            命中的分类、标签、系列与栏目。它们是列表页不是文章，所以不计入上面的结果条数。
          </p>
          <ul className="mt-4 border-t border-ds-line">
            {entryResults.map((result) => (
              <li key={result.url} className="border-b border-ds-line">
                <Link href={routePath(result.url)} className="flex min-h-11 items-baseline justify-between gap-4 py-3">
                  <span className="min-w-0 text-[15px] text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink">
                    <Highlight text={result.title} term={query} />
                  </span>
                  <span className="flex-none font-mono text-[12.5px] text-ds-ink-3">{result.kind}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
