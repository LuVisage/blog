import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { zhCN } from 'date-fns/locale'
import { getAllPosts, getAllSeries, getPostsBySeries } from '@/lib/posts'
import { COURSES, COURSE_IDS, getCurriculumStats, getAllLessons, lessonHref, type CourseId } from '@/lib/curriculum'
import { SITE, ABOUT, SOCIAL_LINKS, EMAIL_OBFUSCATED, basePathUrl } from '@/lib/constants'
import { EditorialList } from '@/components/editorial-list'
import { ObfuscatedEmailIcon } from '@/components/obfuscated-email'

/**
 * 首页 · 极简方向（排版纪律对齐 Vercel / Linear，保留本站的红点缀与衬线标题）。
 *
 * 与旧版「巨字工程出版」的差别：去掉照片背景、右侧 LATEST 样张卡、01–04 编号、
 * 3px 双横线栏头、DAY / WEEK 等宽编号纹理与逐行红勾；改用留白 + 单条发丝线分层。
 * hero 只留作者原话作标题（这句是作者自己的话，不删）+ 一句自述 + 两个入口。
 * 所有计数、日期、课程进度仍从 content/ 与 lib/ 现算，不编造。
 */

// 课程显示名与 /learn 的 CARDS 同源；首页只取名称与统计，不复制 tagline。
const COURSE_NAMES: Record<CourseId, string> = {
  devtool: '工具箱 · 开发工具链',
  ml: '机器学习与深度学习',
  backend: 'Python 工程化与后端实战',
  agent: '从零到生产级 Agent',
  csp: 'CSP 认证 20 天冲刺',
}
// 旧版这里是大写英文 + 中文的双语 mono 标签（TOOLBOX · 工具手册），
// 极简方向下只留中文短标签，不再用大写等宽做装饰。
const COURSE_KIND: Record<CourseId, string> = {
  devtool: '工具手册',
  ml: '主线课程',
  backend: '工程实战',
  agent: '交互教程',
  csp: '备考冲刺',
}

const fmtDate = (d: string) => format(parseISO(d), 'yyyy.MM.dd', { locale: zhCN })

export default function HomePage() {
  const allPosts = getAllPosts()
  const series = getAllSeries()
  // 首页只放最新 3 篇：此前 slice(0, 6) 恰好等于全站 6 篇，首页与 /posts 两页内容
  // 完全重复，「最新」没有起到筛选作用（D-01）。全部文章由「全部文章」入口承担。
  const latestPosts = allPosts.slice(0, 3)
  const totalLessons = COURSE_IDS.reduce((sum, id) => sum + getCurriculumStats(id).lessons, 0)

  return (
    <div>
      {/* hero：作者原话作标题，无照片、无侧栏 */}
      <section className="h-hero" aria-label="作者与主张">
        <p className="h-eyebrow">{SITE.title}</p>
        <h1 className="h-h1">
          <span className="ln"><span>问题不大，</span></span>
          <span className="ln"><span>我们再来<i className="h-dot">！</i></span></span>
        </h1>
        <p className="h-lead">{ABOUT.bio}</p>
        <div className="h-cta">
          <Link href="/learn" className="h-btn h-btn-solid no-underline">开始第一课</Link>
          <Link href="/posts" className="h-link no-underline">
            全部 {allPosts.length} 篇文章 <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      {/* 最新文章 */}
      <section className="h-sec" aria-labelledby="latest-title">
        <div className="h-sec-head">
          <h2 id="latest-title">最新文章</h2>
          <Link href="/posts" className="h-more no-underline">全部文章</Link>
        </div>
        <EditorialList posts={latestPosts} variant="home" />
      </section>

      {/* 交互教程：五门课等权，不再把 backend 整门摊开 */}
      <section className="h-sec" aria-labelledby="learn-title">
        <div className="h-sec-head">
          <h2 id="learn-title">交互教程</h2>
          <span className="h-sec-note">{COURSE_IDS.length} 门课 · 共 {totalLessons} 课次，每课附验收命令</span>
          <Link href="/learn" className="h-more no-underline">全部教程</Link>
        </div>
        <ul className="h-courses">
          {COURSE_IDS.map((course) => {
            const stats = getCurriculumStats(course)
            const first = getAllLessons(course)[0]
            return (
              <li className="h-course" key={course}>
                <div>
                  <p className="h-course-kind">{COURSE_KIND[course]}</p>
                  <h3 className="h-course-name">
                    <Link href={COURSES[course].path} className="no-underline">{COURSE_NAMES[course]}</Link>
                  </h3>
                </div>
                <p className="h-course-meta">{stats.lessons} 天 · {stats.weeks} 周</p>
                {first && (
                  <p className="h-course-first">
                    <Link href={lessonHref(course, first.slug)} className="no-underline">从「{first.title}」开始</Link>
                  </p>
                )}
              </li>
            )
          })}
        </ul>
      </section>

      {/* 系列栏目 */}
      {series.length > 0 && (
        <section className="h-sec" aria-labelledby="series-title">
          <div className="h-sec-head">
            <h2 id="series-title">系列栏目</h2>
            <Link href="/series" className="h-more no-underline">全部系列</Link>
          </div>
          <div className="h-series">
            {series.slice(0, 3).map(({ series: name, count }) => {
              const posts = getPostsBySeries(name)
              return (
                <article className="h-serie" key={name}>
                  <h3 className="h-serie-name">
                    <Link href={`/series/${encodeURIComponent(name)}`} className="no-underline">{name}</Link>
                    <span className="h-serie-count">{count} 篇</span>
                  </h3>
                  <ul className="h-serie-list">
                    {posts.slice(0, 3).map((post) => (
                      <li key={post.slug}>
                        <Link href={`/posts/${post.slug}`} className="no-underline">{post.title}</Link>
                        <time dateTime={post.date}>{fmtDate(post.date)}</time>
                      </li>
                    ))}
                  </ul>
                </article>
              )
            })}
          </div>
        </section>
      )}

      {/* 关注方向 × 订阅：深色收尾，去掉编号与红底装饰 */}
      <section className="h-band" aria-labelledby="focus-title">
        <div className="h-band-grid">
          <div>
            <h2 className="h-band-h" id="focus-title">关注方向</h2>
            <ul className="h-focus">
              {ABOUT.focusAreas.map((area) => (
                <li key={area.title}>
                  <b>{area.title}</b>
                  <span>{area.desc}</span>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="h-band-h">订阅</h2>
            <p className="h-band-note">没有邮件列表，也不收集地址。把订阅源加进任意阅读器即可。</p>
            <div className="h-feeds">
              <a className="h-feed no-underline" href={basePathUrl('/rss.xml')}>RSS 2.0</a>
              <a className="h-feed no-underline" href={basePathUrl('/atom.xml')}>Atom 1.0</a>
              <a className="h-feed no-underline" href={basePathUrl('/feed.json')}>JSON Feed 1.1</a>
            </div>
            <p className="h-band-note">
              联系：
              <ObfuscatedEmailIcon encoded={EMAIL_OBFUSCATED} label="邮件" className="cursor-pointer">
                邮箱
              </ObfuscatedEmailIcon>
              {SOCIAL_LINKS.github && (
                <>
                  {' · '}
                  <a href={SOCIAL_LINKS.github} target="_blank" rel="noopener noreferrer">GitHub</a>
                </>
              )}
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
