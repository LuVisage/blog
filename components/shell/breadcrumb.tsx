import Link from 'next/link'

export interface Crumb {
  label: string
  href?: string
}

/** 面包屑只在深层页面出现（课时页、文章页、课程页），列表页与首页不出现。 */
export function Breadcrumb({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="面包屑" className="font-mono text-[12.5px] text-ds-ink-3">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, index) => (
          <li key={`${item.label}-${index}`} className="flex items-center gap-2">
            {index > 0 && <span aria-hidden="true">/</span>}
            {item.href ? (
              <Link href={item.href} className="transition-colors duration-200 hover:text-ds-ink">
                {item.label}
              </Link>
            ) : (
              <span aria-current="page" className="text-ds-ink-2">
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
