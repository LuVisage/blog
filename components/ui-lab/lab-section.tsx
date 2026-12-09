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

/**
 * /ui-lab 的小节外壳：名词 + 英文名 + 三行固定问答（是什么 / 为什么 / 本站）+ 示例区。
 * 保持静态，交互全部留给示例组件，这样整页只有示例那一小块进水合。
 */
export function LabSection({ id, term, en, definition, why, site, children }: LabSectionProps) {
  return (
    <section id={id} className="lab-sec" aria-labelledby={`${id}-title`}>
      <div className="lab-sec__head">
        <h2 id={`${id}-title`} className="lab-sec__term">
          {term}
        </h2>
        <span className="lab-sec__en">{en}</span>
      </div>

      <dl className="lab-sec__meta">
        <div className="lab-sec__row">
          <dt>是什么</dt>
          <dd>{definition}</dd>
        </div>
        <div className="lab-sec__row">
          <dt>为什么</dt>
          <dd>{why}</dd>
        </div>
        <div className="lab-sec__row">
          <dt>本站</dt>
          <dd>{site}</dd>
        </div>
      </dl>

      <div className="lab-demo">{children}</div>
    </section>
  )
}
