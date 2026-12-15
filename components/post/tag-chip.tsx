import Link from 'next/link'

/** 标签 / 分类的胶囊链接。命中区 44px：它是一排可点的入口，不是装饰。 */
export function TagChip({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-11 items-center rounded-ds-1 border border-ds-line bg-ds-surface px-3 text-[13px] text-ds-ink-2 transition-colors duration-200 hover:border-ds-line-strong hover:text-ds-ink"
    >
      {label}
    </Link>
  )
}
