import type { ReactNode } from 'react'

interface LabSectionProps {
  id: string
  term: string
  en: string
  /** 是什么 */
  definition: string
  /** 为什么有用 */
  why: string
  /** 本站现在怎么用的 */
  site: string
  children: ReactNode
}

const ROWS = [
  { key: 'definition', label: '是什么' },
  { key: 'why', label: '为什么' },
  { key: 'site', label: '本站' },
] as const

/**
 * /ui-lab 的小节外壳：名词 + 英文名 + 三行固定问答（是什么 / 为什么 / 本站）+ 示例区。
 * 保持静态，交互全部留给示例组件，这样整页只有示例那一小块进水合。
 */
export function LabSection({ id, term, en, definition, why, site, children }: LabSectionProps) {
  const answers = { definition, why, site }

  return (
    <section id={id} className="mt-16 scroll-mt-24 border-t border-ds-line pt-10" aria-labelledby={`${id}-title`}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h2 id={`${id}-title`} className="text-[19px] font-semibold text-ds-ink">
          {term}
        </h2>
        <span className="font-mono text-[12.5px] text-ds-ink-3">{en}</span>
      </div>

      <dl className="mt-6 grid gap-3">
        {ROWS.map((row) => (
          <div key={row.key} className="grid gap-1 sm:grid-cols-[72px_minmax(0,1fr)] sm:gap-4">
            <dt className="font-mono text-[12.5px] text-ds-ink-3">{row.label}</dt>
            <dd className="m-0 text-[14px] leading-[1.7] text-ds-ink-2">{answers[row.key]}</dd>
          </div>
        ))}
      </dl>

      <div className="lab-demo">{children}</div>
    </section>
  )
}
