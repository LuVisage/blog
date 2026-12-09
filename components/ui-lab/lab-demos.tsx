'use client'

import { useEffect, useRef, useState } from 'react'
import { IconBookmark } from '@tabler/icons-react'

/* ── 1. 字阶与流体字号 ─────────────────────────────────────────────────── */

const RATIOS = [
  { label: '紧凑 1.20', value: 1.2 },
  { label: '标准 1.25', value: 1.25 },
  { label: '舒展 1.33', value: 1.33 },
] as const

export function TypeScaleDemo() {
  const [ratio, setRatio] = useState<number>(1.25)
  const steps = [0, 1, 2, 3, 4, 5]

  return (
    <div className="lab-stack">
      <div className="lab-switch" role="group" aria-label="字阶比例">
        {RATIOS.map((r) => (
          <button
            key={r.value}
            type="button"
            className="lab-chip"
            aria-pressed={ratio === r.value}
            onClick={() => setRatio(r.value)}
          >
            {r.label}
          </button>
        ))}
      </div>

      <ol className="lab-ladder">
        {steps.map((n) => {
          const px = Math.round(16 * ratio ** n * 10) / 10
          return (
            <li key={n} className="lab-ladder__row">
              <span className="lab-ladder__label">
                16 × {ratio}
                <sup>{n}</sup> = {px}px
              </span>
              <span className="lab-ladder__sample" style={{ fontSize: `${px}px` }}>
                字阶 Aa
              </span>
            </li>
          )
        })}
      </ol>

      <p className="lab-note">
        比例越大，相邻两级差得越开，层级越容易看清，但可用的级数越少。中文长标题在 1.33 下容易溢出，所以本站没有套比例，而是手工定了六档。
      </p>
    </div>
  )
}

/* ── 2. 视觉层级 ───────────────────────────────────────────────────────── */

export function HierarchyDemo() {
  return (
    <div className="lab-grid3">
      <article className="lab-card">
        <p className="lab-card__eyebrow">平权</p>
        <p className="lab-h--flat">视觉层级</p>
        <p className="lab-h--flat">标题、正文、链接全是同一号字、同一颜色，读者得自己找重点。</p>
        <span className="lab-h--flat">读全文</span>
      </article>

      <article className="lab-card">
        <p className="lab-card__eyebrow">只加粗</p>
        <p className="lab-h--bold">视觉层级</p>
        <p className="lab-h--flat">标题加了粗，但正文和链接还是同一号字，层级只多了一档。</p>
        <span className="lab-h--flat">读全文</span>
      </article>

      <article className="lab-card">
        <p className="lab-card__eyebrow">完整层级</p>
        <p className="lab-card__title">视觉层级</p>
        <p className="lab-card__desc">小字标签、衬线大标题、灰色正文、红色链接：四档信号一起给眼睛排序。</p>
        <a className="lab-card__link" href="#hierarchy">
          读全文
        </a>
      </article>
    </div>
  )
}

/* ── 3. 换行微调 ───────────────────────────────────────────────────────── */

const WRAP_TITLE = '把长标题折成两行时，末行只剩两个字'
const WRAP_PARA =
  '正文段落的最后一行只剩一个词时，页面会显得头重脚轻。pretty 会把末行的词往前挪一行，让段尾不再孤零零地挂着一个词。'

export function WrapDemo() {
  const [narrow, setNarrow] = useState(false)

  return (
    <div className="lab-stack">
      <div className="lab-switch">
        <button type="button" className="lab-chip" aria-pressed={narrow} onClick={() => setNarrow(!narrow)}>
          {narrow ? '容器：窄' : '容器：宽'}
        </button>
      </div>

      <div className={`lab-wrap${narrow ? ' is-narrow' : ''}`}>
        <div className="lab-box">
          <p className="lab-box__cap">balance 关</p>
          <p className="lab-wrap__title">{WRAP_TITLE}</p>
        </div>
        <div className="lab-box">
          <p className="lab-box__cap">balance 开</p>
          <p className="lab-wrap__title is-balance">{WRAP_TITLE}</p>
        </div>
        <div className="lab-box">
          <p className="lab-box__cap">pretty 关</p>
          <p className="lab-wrap__para">{WRAP_PARA}</p>
        </div>
        <div className="lab-box">
          <p className="lab-box__cap">pretty 开</p>
          <p className="lab-wrap__para is-pretty">{WRAP_PARA}</p>
        </div>
      </div>

      <p className="lab-note">
        把容器收窄，差别会更明显：balance 让标题各行长度接近，pretty 只动末行、不重排整段。
      </p>
    </div>
  )
}

/* ── 4. 微交互四段式 ───────────────────────────────────────────────────── */

type Phase = 'idle' | 'loading' | 'saved'

const STAGES = [
  { key: 'trigger', label: '触发 Trigger', text: '点一下按钮' },
  { key: 'rules', label: '规则 Rules', text: '读取期间不再接受第二次点击' },
  { key: 'feedback', label: '反馈 Feedback', text: '按钮先进入读取态，再变成已收藏' },
  { key: 'loops', label: '循环 Loops', text: '再点一次取消，回到起点' },
] as const

export function MicroDemo() {
  const [phase, setPhase] = useState<Phase>('idle')
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  const press = () => {
    if (phase === 'loading') return
    if (phase === 'saved') {
      setPhase('idle')
      return
    }
    setPhase('loading')
    timer.current = window.setTimeout(() => setPhase('saved'), 800)
  }

  const active = phase === 'idle' ? [0] : phase === 'loading' ? [1, 2] : [3]

  return (
    <div className="lab-stack">
      <button
        type="button"
        className={`lab-btn is-${phase}`}
        aria-pressed={phase === 'saved'}
        disabled={phase === 'loading'}
        onClick={press}
      >
        <IconBookmark size={16} strokeWidth={1.75} />
        {phase === 'idle' ? '收藏' : phase === 'loading' ? '保存中…' : '已收藏'}
      </button>

      <ol className="lab-stages">
        {STAGES.map((s, i) => (
          <li key={s.key} className={`lab-stage${active.includes(i) ? ' is-on' : ''}`}>
            <span className="lab-stage__label">{s.label}</span>
            <span className="lab-stage__text">{s.text}</span>
          </li>
        ))}
      </ol>

      <p className="lab-note">
        「规则」这一段不只是视觉：读取中按钮是 disabled，键盘与读屏也一起被挡住。
      </p>
    </div>
  )
}

/* ── 5. 缓动与时长 ─────────────────────────────────────────────────────── */

const CURVES = [
  { key: 'linear', label: 'linear', note: '匀速：只给进度条与滚动时间轴' },
  { key: 'in', label: 'ease-in', note: '加速：元素离场' },
  { key: 'out', label: 'ease-out', note: '减速：元素入场，本站默认' },
  { key: 'spring', label: 'spring', note: '回弹：一次性强调，克制使用' },
] as const

const TIERS = [200, 300, 400, 500, 800, 1200] as const

export function EasingDemo() {
  const [run, setRun] = useState(false)
  const [tier, setTier] = useState<number>(400)

  return (
    <div className="lab-stack">
      <div className="lab-switch">
        <button type="button" className="lab-chip" aria-pressed={run} onClick={() => setRun(!run)}>
          {run ? '复位' : '播放'}
        </button>
        {TIERS.map((t) => (
          <button key={t} type="button" className="lab-chip" aria-pressed={tier === t} onClick={() => setTier(t)}>
            {t}ms
          </button>
        ))}
      </div>

      <ul className="lab-tracks">
        {CURVES.map((c) => (
          <li key={c.key} className="lab-track">
            <span className="lab-track__label">{c.label}</span>
            <span className="lab-track__lane">
              <span
                className={`lab-ball lab-ball--${c.key}${run ? ' is-run' : ''}`}
                style={{ transitionDuration: `${tier}ms` }}
              />
            </span>
            <span className="lab-track__note">{c.note}</span>
          </li>
        ))}
      </ul>

      <p className="lab-note">
        四条赛道位移相同、时长相同，只有曲线不同。站内只准 --ease 与 --ease-out 两条，linear / ease-in / spring
        在这里出现，是因为这一节要把它们摆出来对比。
      </p>
    </div>
  )
}

/* ── 6. 骨架屏 ─────────────────────────────────────────────────────────── */

const SKEL_ROWS = [
  { title: '把收藏夹的加载态换成骨架屏', desc: '列表出现时不再把整页往下推一截。' },
  { title: '为什么不用 spinner', desc: 'spinner 只说明「在等」，不说明「等的是什么形状」。' },
  { title: '骨架的形状必须跟真内容一致', desc: '否则骨架消失的那一刻还是会跳。' },
] as const

export function SkeletonDemo() {
  const [mode, setMode] = useState<'skeleton' | 'spinner'>('skeleton')
  const [loading, setLoading] = useState(true)
  const timer = useRef<number | null>(null)

  useEffect(
    () => () => {
      if (timer.current) window.clearTimeout(timer.current)
    },
    [],
  )

  const reload = () => {
    setLoading(true)
    timer.current = window.setTimeout(() => setLoading(false), 1200)
  }

  return (
    <div className="lab-stack">
      <div className="lab-switch">
        <button
          type="button"
          className="lab-chip"
          aria-pressed={mode === 'skeleton'}
          onClick={() => setMode('skeleton')}
        >
          骨架屏
        </button>
        <button
          type="button"
          className="lab-chip"
          aria-pressed={mode === 'spinner'}
          onClick={() => setMode('spinner')}
        >
          spinner
        </button>
        <button type="button" className="lab-chip" onClick={reload}>
          重新加载
        </button>
      </div>

      {loading ? (
        mode === 'skeleton' ? (
          <ul className="lab-skel" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <li key={i} className="lab-skel__row">
                <span className="skeleton-line" style={{ width: '34%', height: '12px' }} />
                <span className="skeleton-line" style={{ width: '62%', height: '22px' }} />
                <span className="skeleton-line" style={{ width: '92%', height: '14px' }} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="lab-spinner-row" aria-hidden="true">
            <span className="lab-spinner" />
            <span className="lab-note">正在读取…</span>
          </div>
        )
      ) : (
        <ul className="lab-skel">
          {SKEL_ROWS.map((row) => (
            <li key={row.title} className="lab-skel__row">
              <span className="lab-skel__meta">收藏 · 3 分钟</span>
              <span className="lab-skel__title">{row.title}</span>
              <span className="lab-skel__desc">{row.desc}</span>
            </li>
          ))}
        </ul>
      )}

      <p className="sr-only" role="status">
        {loading ? '正在读取示例列表' : `已显示 ${SKEL_ROWS.length} 条示例`}
      </p>

      <p className="lab-note">
        骨架屏与真内容用同一套行高与间距，所以切换的那一刻版面不动；spinner 版会把内容整体往下推。
      </p>
    </div>
  )
}

/* ── 7. 容器查询 ───────────────────────────────────────────────────────── */

export function ContainerQueryDemo() {
  const [width, setWidth] = useState(560)

  return (
    <div className="lab-stack">
      <label className="lab-range">
        <span>容器宽度 {width}px</span>
        <input
          type="range"
          className="range-control"
          min={240}
          max={640}
          step={8}
          value={width}
          onChange={(e) => setWidth(Number(e.target.value))}
        />
      </label>

      <div className="lab-cq" style={{ width: `${width}px` }}>
        <article className="lab-cq__card">
          <div className="lab-cq__thumb" aria-hidden="true" />
          <div>
            <p className="lab-cq__title">容器查询</p>
            <p className="lab-cq__desc">卡片只看自己所在容器有多宽，不看视口。</p>
          </div>
        </article>
      </div>

      <p className="lab-note">
        拖到 400px 以下：同一张卡片从横排变纵排，而视口宽度自始至终没有变。媒体查询在这里给不出任何答案。
      </p>
    </div>
  )
}

/* ── 8. 滚动驱动动画 ───────────────────────────────────────────────────── */

export function ScrollDemo() {
  return (
    <div className="lab-stack">
      <div className="lab-scroll__box" tabIndex={0} aria-label="滚动驱动动画演示区域">
        <div className="lab-scroll__bar" aria-hidden="true">
          <span className="lab-scroll__fill" />
        </div>
        {[1, 2, 3, 4, 5].map((n) => (
          <article key={n} className="lab-scroll__card">
            第 {n} 屏：在支持滚动时间轴的浏览器里，这张卡片随滚动淡入。
          </article>
        ))}
      </div>

      <p className="lab-note">
        进度条与卡片淡入都由 CSS 的 scroll() / view() 时间轴驱动，没有一行 JS。不支持的浏览器会跳过整段，卡片直接静态显示。
      </p>
    </div>
  )
}

/* ── 9. 焦点可见性与跳转链接 ───────────────────────────────────────────── */

export function FocusDemo() {
  const target = useRef<HTMLDivElement>(null)

  return (
    <div className="lab-stack">
      <div className="lab-focus">
        <button type="button" className="lab-chip">
          第一个
        </button>
        <button type="button" className="lab-chip">
          第二个
        </button>
        <button type="button" className="lab-chip" onClick={() => target.current?.focus()}>
          跳到正文
        </button>
      </div>

      <div ref={target} tabIndex={-1} className="lab-focus__target">
        <p className="lab-note">
          焦点落在这里。它带 tabIndex=&quot;-1&quot;：可以被脚本 focus()，但不会进入 Tab 序列 —— 跳转链接正是靠这一点把焦点交给正文。
        </p>
      </div>

      <p className="lab-note">
        用 Tab 键走一遍：只有键盘操作时焦点环才出现，鼠标点击不会。这是 :focus-visible 的默认行为，不需要额外写样式。
      </p>
    </div>
  )
}

/* ── 10. 实时区域 ──────────────────────────────────────────────────────── */

export function LiveRegionDemo() {
  const [items, setItems] = useState<string[]>([])

  return (
    <div className="lab-stack">
      <div className="lab-switch">
        <button
          type="button"
          className="lab-chip"
          onClick={() => setItems((prev) => [...prev, `第 ${prev.length + 1} 条`])}
        >
          加一条
        </button>
        <button type="button" className="lab-chip" onClick={() => setItems([])}>
          清空
        </button>
      </div>

      <ul className="lab-live__list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      {/* 容器必须先在 DOM 里，再改内容；晚于内容一起挂载的 live region 不会被播报。 */}
      <p className="sr-only" role="status">
        {items.length === 0 ? '列表已清空' : `共 ${items.length} 条`}
      </p>

      <p className="lab-note">
        上面那块视觉上不可见的区域才是重点：它一直存在，只在内容变化时被读屏念出来。需要打断用户时换成 role=&quot;alert&quot;，但只留给错误与紧急提示。
      </p>
    </div>
  )
}
