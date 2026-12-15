import type { Metadata } from 'next'
import Link from 'next/link'
import { format, parseISO } from 'date-fns'
import { SITE, ABOUT, SOCIAL_LINKS, EMAIL_OBFUSCATED, PROJECTS, FRIENDS, USES, basePathUrl } from '@/lib/constants'
import { getAllPosts } from '@/lib/posts'
import { COURSE_IDS, getCurriculumStats } from '@/lib/curriculum'
import { AvatarImage } from '@/components/avatar-image'
import { ObfuscatedEmail } from '@/components/obfuscated-email'

export const metadata: Metadata = {
  title: '关于',
  description: `关于 ${SITE.author.name} - ${ABOUT.title}`,
  alternates: { canonical: `${SITE.url}/about/` },
  openGraph: {
    title: `关于 | ${SITE.title}`,
    description: `了解 ${SITE.author.name}——${ABOUT.title}`,
  },
}

const JUMPS = [
  { href: '#focus', label: '关注方向' },
  { href: '#now', label: '近况' },
  { href: '#projects', label: '项目' },
  { href: '#friends', label: '友链' },
  { href: '#uses', label: '用什么做的' },
  { href: '#contact', label: '联系' },
]

/**
 * 关于页：单栏纵向四段——我是谁 / 关注方向 / 站点此刻 / 项目 / 友链 / 用什么做的 / 联系。
 * now / uses / projects / friends 四个独立页并在这里，旧路由留静态跳转页。
 */
export default function AboutPage() {
  const posts = getAllPosts()
  const lessons = COURSE_IDS.reduce((sum, id) => sum + getCurriculumStats(id).lessons, 0)
  const latest = posts[0]
  const updated = latest ? format(parseISO(latest.date), 'yyyy.MM.dd') : '—'

  // USES 在数据层（lib/** 按约束不改），里面还留着已下线的 Three.js。
  // 这一节宣称「可在 package.json 核对」，所以按当前构建过滤掉已不存在的依赖。
  const retired = ['Three.js']
  const usesGroups = USES.groups.map((group) => ({
    ...group,
    items: group.items.filter((item) => !retired.some((name) => item.includes(name))),
  }))

  const nowRows = [
    { label: '文章', value: `${posts.length} 篇` },
    { label: '课程', value: `${COURSE_IDS.length} 门 · ${lessons} 课时` },
    { label: '最近更新', value: updated },
  ]

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <div className="flex items-center gap-4">
          <span className="h-16 w-16 flex-none overflow-hidden rounded-ds-2 border border-ds-line">
            <AvatarImage src={SITE.avatar} alt={SITE.author.name} />
          </span>
          <div className="min-w-0">
            <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">
              {ABOUT.greeting}
            </h1>
            <p className="mt-1 font-mono text-[12.5px] text-ds-ink-3">{ABOUT.title}</p>
          </div>
        </div>

        <p className="mt-6 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">{ABOUT.bio}</p>

        <nav aria-label="本页分节" className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[12.5px] text-ds-ink-3">
          {JUMPS.map((jump) => (
            <a key={jump.href} href={jump.href} className="transition-colors duration-200 hover:text-ds-ink">
              {jump.label}
            </a>
          ))}
        </nav>
      </header>

      <section id="focus" className="mt-16 scroll-mt-24">
        <h2 className="text-[19px] font-semibold text-ds-ink">关注方向</h2>
        <ul className="mt-4 border-t border-ds-line">
          {ABOUT.focusAreas.map((area) => (
            <li key={area.title} className="border-b border-ds-line py-4">
              <p className="text-[17px] font-medium text-ds-ink">{area.title}</p>
              <p className="mt-1 text-[14px] leading-[1.7] text-ds-ink-2">{area.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="now" className="mt-16 scroll-mt-24">
        <h2 className="text-[19px] font-semibold text-ds-ink">站点此刻</h2>
        <dl className="mt-4 border-t border-ds-line">
          {nowRows.map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-4 border-b border-ds-line py-3">
              <dt className="text-[14px] text-ds-ink-2">{row.label}</dt>
              <dd className="font-mono text-[12.5px] text-ds-ink-3 tabular-nums">{row.value}</dd>
            </div>
          ))}
          <div className="flex items-baseline justify-between gap-4 border-b border-ds-line py-3">
            <dt className="text-[14px] text-ds-ink-2">最新一篇</dt>
            <dd className="min-w-0 text-right text-[14px]">
              {latest ? (
                <Link href={`/posts/${latest.slug}`} className="text-ds-accent-text underline underline-offset-[3px]">
                  {latest.title}
                </Link>
              ) : (
                '—'
              )}
            </dd>
          </div>
        </dl>
        <p className="mt-3 text-[13px] text-ds-ink-3">
          这些数字从本地 MDX 现算，不是手填的。
          <Link href="/archive" className="ml-1 text-ds-accent-text underline underline-offset-[3px]">
            看归档
          </Link>
        </p>
      </section>

      <section id="projects" className="mt-16 scroll-mt-24">
        <h2 className="text-[19px] font-semibold text-ds-ink">项目</h2>
        {PROJECTS.length === 0 ? (
          <p className="mt-4 border-t border-ds-line pt-4 text-[14px] text-ds-ink-2">还没有登记公开项目。</p>
        ) : (
          <ul className="mt-4 border-t border-ds-line">
            {PROJECTS.map((project) => (
              <li key={project.url} className="border-b border-ds-line py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[17px] font-medium text-ds-ink transition-colors duration-200 hover:text-ds-accent-text"
                  >
                    {project.name}
                  </a>
                  {project.repo && <span className="flex-none font-mono text-[12.5px] text-ds-ink-3">{project.repo}</span>}
                </div>
                <p className="mt-1 text-[14px] leading-[1.7] text-ds-ink-2">{project.description}</p>
                {project.tags.length > 0 && (
                  <p className="mt-2 font-mono text-[12.5px] text-ds-ink-3">{project.tags.join(' · ')}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section id="friends" className="mt-16 scroll-mt-24">
        <h2 className="text-[19px] font-semibold text-ds-ink">友链</h2>
        {FRIENDS.length > 0 ? (
          <ul className="mt-4 border-t border-ds-line">
            {FRIENDS.map((friend) => (
              <li key={friend.url} className="border-b border-ds-line py-4">
                <a
                  href={friend.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[17px] font-medium text-ds-ink transition-colors duration-200 hover:text-ds-accent-text"
                >
                  {friend.name}
                </a>
                <p className="mt-1 text-[14px] leading-[1.7] text-ds-ink-2">{friend.description}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-4 border-t border-ds-line pt-4 text-[14px] leading-[1.7] text-ds-ink-2">
            如果你也在写 AI 算法、大模型、Agent 或工程实践方向的博客，欢迎交换友链：把站点名称、简介和 RSS 发给我。
          </p>
        )}
        <dl className="mt-6 border-t border-ds-line">
          {[
            { label: '名称', value: SITE.title },
            { label: '地址', value: SITE.url },
            { label: 'RSS', value: `${SITE.url}/rss.xml` },
          ].map((row) => (
            <div key={row.label} className="flex items-baseline justify-between gap-4 border-b border-ds-line py-3">
              <dt className="text-[14px] text-ds-ink-2">{row.label}</dt>
              <dd className="font-mono text-[12.5px] text-ds-ink-3">{row.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="uses" className="mt-16 scroll-mt-24">
        <h2 className="text-[19px] font-semibold text-ds-ink">用什么做的</h2>
        <p className="mt-2 text-[14px] leading-[1.7] text-ds-ink-2">{USES.note}</p>
        <div className="mt-4 space-y-6">
          {usesGroups.map((group) => (
            <div key={group.label}>
              <h3 className="font-mono text-[12.5px] text-ds-ink-3">{group.label}</h3>
              <ul className="mt-2 border-t border-ds-line">
                {group.items.map((item) => (
                  <li key={item} className="border-b border-ds-line py-2 text-[14px] text-ds-ink-2">
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="contact" className="mt-16 scroll-mt-24">
        <h2 className="text-[19px] font-semibold text-ds-ink">联系</h2>
        <ul className="mt-4 border-t border-ds-line">
          {SOCIAL_LINKS.github && (
            <li className="border-b border-ds-line py-3">
              <a
                href={SOCIAL_LINKS.github}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[15px] text-ds-accent-text underline underline-offset-[3px]"
              >
                GitHub
              </a>
            </li>
          )}
          {SOCIAL_LINKS.email && (
            <li className="border-b border-ds-line py-3 text-[15px]">
              <ObfuscatedEmail encoded={EMAIL_OBFUSCATED} className="text-ds-accent-text underline underline-offset-[3px]" />
            </li>
          )}
          <li className="border-b border-ds-line py-3">
            <a href={basePathUrl('/rss.xml')} className="text-[15px] text-ds-accent-text underline underline-offset-[3px]">
              RSS
            </a>
          </li>
        </ul>
      </section>
    </div>
  )
}
