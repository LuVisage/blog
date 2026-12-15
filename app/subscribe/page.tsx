import type { Metadata } from 'next'
import Link from 'next/link'
import { SITE, SOCIAL_LINKS, EMAIL_OBFUSCATED, siteUrl } from '@/lib/constants'
import { SubscribeCard } from '@/components/subscribe-card'
import { ObfuscatedEmail } from '@/components/obfuscated-email'

export const metadata: Metadata = {
  title: '订阅',
  description: '用 RSS、Atom 或 JSON Feed 订阅本站更新。',
  alternates: { canonical: siteUrl('subscribe') },
}

const READERS = ['Feedly', 'Inoreader', 'NetNewsWire', 'Readwise Reader', 'Follow']

/** 订阅页：主块只放一个能复制的 RSS 地址，其余都是说明。 */
export default function SubscribePage() {
  const feeds = [
    { label: 'RSS 2.0', url: siteUrl('rss.xml') },
    { label: 'Atom 1.0', url: siteUrl('atom.xml') },
    { label: 'JSON Feed 1.1', url: siteUrl('feed.json') },
  ]

  return (
    <div className="font-sans">
      <header className="pt-4 sm:pt-8">
        <h1 className="text-[26px] leading-[1.3] font-semibold text-ds-ink sm:text-[32px] sm:leading-[1.25]">订阅</h1>
        <p className="mt-3 max-w-measure text-[17px] leading-[1.8] text-ds-ink-2">
          把地址加进任意阅读器，新文章会自己来找你。
        </p>
        <p className="mt-4 font-mono text-[12.5px] text-ds-ink-3">RSS / Atom / JSON Feed</p>
      </header>

      <section className="mt-12 rounded-ds-2 border border-ds-line p-5 sm:p-6">
        <h2 className="text-[19px] font-semibold text-ds-ink">订阅源</h2>
        <p className="mt-2 text-[14px] leading-[1.7] text-ds-ink-2">
          全文输出，有新文章才更新；三个源指向同一批文章，选阅读器支持的那种即可。
        </p>
        <div className="mt-5">
          <SubscribeCard bare />
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-[19px] font-semibold text-ds-ink">三个地址</h2>
        <dl className="mt-4 border-t border-ds-line">
          {feeds.map((feed) => (
            <div key={feed.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ds-line py-3">
              <dt className="text-[14px] text-ds-ink-2">{feed.label}</dt>
              <dd className="font-mono text-[12.5px] break-all">
                <a href={feed.url} className="text-ds-accent-text underline underline-offset-[3px]">
                  {feed.url}
                </a>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-16">
        <h2 className="text-[19px] font-semibold text-ds-ink">邮件</h2>
        <p className="mt-2 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">
          暂未开邮件订阅：纯静态站没有发信的后端，也不收集邮箱。有事直接发邮件，
          {SOCIAL_LINKS.email && (
            <>
              {' '}
              <ObfuscatedEmail encoded={EMAIL_OBFUSCATED} className="text-ds-accent-text underline underline-offset-[3px]" />
            </>
          )}
          。
        </p>
      </section>

      <section className="mt-16">
        <h2 className="text-[19px] font-semibold text-ds-ink">没有广告，也不发推广</h2>
        <p className="mt-2 max-w-measure text-[14px] leading-[1.7] text-ds-ink-2">
          订阅源里只有文章本身。想退订，把源从阅读器里删掉就好；也可以直接从
          <Link href="/archive" className="mx-1 text-ds-accent-text underline underline-offset-[3px]">
            归档
          </Link>
          翻旧文，或用
          <Link href="/search" className="mx-1 text-ds-accent-text underline underline-offset-[3px]">
            站内搜索
          </Link>
          找内容。
        </p>
      </section>

      <section className="mt-16">
        <h2 className="text-[19px] font-semibold text-ds-ink">常见阅读器</h2>
        <ul className="mt-4 border-t border-ds-line">
          {READERS.map((reader) => (
            <li key={reader} className="border-b border-ds-line py-2 text-[14px] text-ds-ink-2">
              {reader}
            </li>
          ))}
        </ul>
        <p className="mt-3 font-mono text-[12.5px] text-ds-ink-3">{SITE.title}</p>
      </section>
    </div>
  )
}
