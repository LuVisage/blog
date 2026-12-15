import Link from 'next/link'
import { SITE, SOCIAL_LINKS, EMAIL_OBFUSCATED, basePathUrl } from '@/lib/constants'
import { SITE_SECTIONS } from '@/components/site-sections'
import { CurrentYear } from '@/components/ui/current-year'
import { ObfuscatedEmail } from '@/components/obfuscated-email'

/**
 * 页脚只放四件事：站点一句话、全部栏目、订阅源、联系方式。
 * 技术栈清单与「已运行 N 天」属于装饰，挪进 /about。
 */
export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-ds-line bg-ds-canvas font-sans">
      <div className="mx-auto grid max-w-[1200px] gap-8 px-5 py-12 sm:px-6 md:grid-cols-[1fr_auto]">
        <div>
          <p className="max-w-measure text-[14px] leading-[1.6] text-ds-ink-2">{SITE.description}</p>
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[12.5px] text-ds-ink-3">
            <span>
              &copy; <CurrentYear /> {SITE.author.name}
            </span>
            {SOCIAL_LINKS.github && (
              <a href={SITE.repo} target="_blank" rel="noopener noreferrer" className="transition-colors duration-200 hover:text-ds-ink">
                GitHub
              </a>
            )}
            {SOCIAL_LINKS.email && (
              <ObfuscatedEmail encoded={EMAIL_OBFUSCATED} className="transition-colors duration-200 hover:text-ds-ink" />
            )}
            <a href={basePathUrl('/rss.xml')} className="transition-colors duration-200 hover:text-ds-ink">
              RSS
            </a>
          </p>
        </div>

        <nav aria-label="站点目录" className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] md:max-w-[320px] md:justify-end">
          {SITE_SECTIONS.map((section) => (
            <Link
              key={section.href}
              href={section.href}
              className="text-ds-ink-2 transition-colors duration-200 hover:text-ds-ink"
            >
              {section.label}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}
