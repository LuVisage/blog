import Link from 'next/link'

export interface BreadcrumbItem {
  label: string
  /** 末项（当前页）不传 href，渲染成 aria-current="page" 的纯文本。 */
  href?: string
}

/**
 * 「你在这里」的可访问层（D-38）。
 *
 * PageMasthead 的 eyebrow 只是视觉：屏幕阅读器与键盘用户拿不到层级，索引页与详情页的
 * eyebrow 又一度同名。这条 nav 才是真正的导航。
 *
 * 整块标 data-pagefind-ignore：它在 <main data-pagefind-body> 里，不排除会把
 * 「首页 / 分类 / …」灌进搜索索引（复核方式见台账 §11.67）。
 */
export function Breadcrumb({ items }: { items: BreadcrumbItem[] }) {
  // 只有一项时没有层级可言，不渲染空 nav。
  if (items.length < 2) return null

  return (
    <nav aria-label="面包屑" data-pagefind-ignore className="mb-4">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 eyebrow">
        {items.map((item, i) => {
          const isLast = i === items.length - 1
          return (
            <li key={`${item.label}-${i}`} className="flex items-center gap-2">
              {i > 0 && <span aria-hidden="true">/</span>}
              {item.href && !isLast ? (
                <Link
                  href={item.href}
                  className="no-underline transition-colors hover:text-[var(--accent-text)]"
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current={isLast ? 'page' : undefined} className="tint-ink">
                  {item.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
