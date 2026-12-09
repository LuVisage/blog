import type { Metadata } from 'next'
import { PageMasthead } from '@/components/page-masthead'
import { LabSection } from '@/components/ui-lab/lab-section'
import {
  ContainerQueryDemo,
  EasingDemo,
  FocusDemo,
  HierarchyDemo,
  LiveRegionDemo,
  MicroDemo,
  ScrollDemo,
  SkeletonDemo,
  TypeScaleDemo,
  WrapDemo,
} from '@/components/ui-lab/lab-demos'

export const metadata: Metadata = {
  title: 'UI 实验室',
  description: '十个前端 UI 名词：是什么、为什么有用，以及一个能动手试的示例。',
}

const TERMS = [
  { id: 'type-scale', label: '字阶与流体字号' },
  { id: 'hierarchy', label: '视觉层级' },
  { id: 'text-wrap', label: '换行微调' },
  { id: 'micro-interaction', label: '微交互四段式' },
  { id: 'easing', label: '缓动与时长' },
  { id: 'skeleton', label: '骨架屏' },
  { id: 'container-query', label: '容器查询' },
  { id: 'scroll-driven', label: '滚动驱动动画' },
  { id: 'focus', label: '焦点可见性' },
  { id: 'live-region', label: '实时区域' },
]

const GLOSSARY = [
  { term: 'Popover API', text: '原生浮层：用 popover 属性与 ::backdrop 取代手写的定位、焦点与 Esc 逻辑。' },
  { term: 'View Transitions', text: '把一次状态切换拍成前后两帧，由浏览器补出过渡；适合主题切换与列表增删。' },
  { term: 'Anchor Positioning', text: '用 anchor-name / position-anchor 让浮层锚在触发元素上，不再自己算坐标。' },
  { term: 'subgrid', text: '让子网格继承父网格的轨道，行与列在多张卡片之间自动对齐。' },
  { term: ':has()', text: '按「有没有某个子元素」选父元素，例如给含图的文章行换布局。' },
  { term: 'field-sizing', text: '让输入框按内容自动长高，textarea 不再需要 JS 监听输入。' },
  { term: 'interpolate-size', text: '让 height / width 也能过渡到 auto，折叠面板不必再量像素。' },
  { term: 'sibling-index()', text: '在 CSS 里拿到元素在兄弟中的序号，错开入场不必写内联延迟。' },
]

/**
 * /ui-lab —— 十个 UI 名词的说明与示例。
 *
 * 页面本身是静态的，交互只发生在示例组件里。示例全部用站内令牌与动效档位实现；
 * 缓动对照一节故意摆出站内禁用的曲线，因此在 scripts/ui-discipline.mjs 里按选择器点名放行。
 */
export default function UiLabPage() {
  return (
    <div className="slash-page">
      <PageMasthead
        breadcrumb={[{ label: '首页', href: '/' }, { label: 'UI 实验室' }]}
        eyebrow="UI LAB · 名词与示例"
        title="UI 实验室"
        lead="十个前端 UI 名词，每个都配一个能动手试的示例。示例全部用本站的令牌与动效档位实现，所以它们同时也是本站的写法说明。"
        counter="10 个名词"
      />

      <nav aria-label="名词目录">
        <ul className="lab-toc">
          {TERMS.map((t) => (
            <li key={t.id}>
              <a href={`#${t.id}`}>{t.label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <LabSection
        id="type-scale"
        term="字阶与流体字号"
        en="Type Scale & Fluid Type"
        definition="字阶是按固定比例从基准字号推出来的一串字号；流体字号用 clamp() 让字号在视口区间内连续缩放，而不是在断点处突然跳档。"
        why="层级靠相邻两级的差值被看见。差值太小，页面像一张规格表；差值太大，中间就没有可用的档。"
        site="正文 16、行题 22、节题 38、章题 62、展示 154 手工定了六档，没有套比例；.heading-1 用 clamp(34px, 4.6vw, 62px) 做流体缩放。"
      >
        <TypeScaleDemo />
      </LabSection>

      <LabSection
        id="hierarchy"
        term="视觉层级"
        en="Visual Hierarchy"
        definition="用字号、字重、颜色、留白和位置告诉眼睛：先看哪里，再看哪里。"
        why="读者不会平均分配注意力。没有层级，所有字都在抢同一个音量，页面就只能靠读者自己扫。"
        site="区块头是「小字标签 + 衬线大标题 + 发丝线」；红色只留给链接与交互，页头不放红色文字块。"
      >
        <HierarchyDemo />
      </LabSection>

      <LabSection
        id="text-wrap"
        term="换行微调"
        en="text-wrap: balance · pretty"
        definition="balance 让标题各行长度接近，避免末行只剩两个字；pretty 让正文末行不落单一个词。"
        why="孤字孤词会让版面显得头重脚轻，而这是纯排版问题，不需要改文案。"
        site="标题族用 balance；.prose p、.prose li 与导语用 pretty，包在 @supports 里，不支持的浏览器照旧显示。"
      >
        <WrapDemo />
      </LabSection>

      <LabSection
        id="micro-interaction"
        term="微交互四段式"
        en="Trigger → Rules → Feedback → Loops"
        definition="把一次小交互拆成四段：触发、规则、反馈、循环。"
        why="只做反馈是最常见的半成品：按钮变了样，却没规定连点会怎样、之后回到哪里。"
        site="文章页的收藏按钮有 live region 播报；收藏夹删除一行后会把焦点交还给相邻行，而不是掉回页面顶部。"
      >
        <MicroDemo />
      </LabSection>

      <LabSection
        id="easing"
        term="缓动与时长"
        en="Easing & Duration"
        definition="缓动决定速度怎么变，时长决定变多久。入场用减速，离场用加速，进度类用匀速。"
        why="匀速运动会显得机械。同一段位移，曲线不同，重量感完全不同。"
        site="只有 --ease 与 --ease-out 两条曲线、200 到 1200ms 六档时长，由 scripts/ui-discipline.mjs 强制；阅读进度条是唯一点名放行 linear 的地方。"
      >
        <EasingDemo />
      </LabSection>

      <LabSection
        id="skeleton"
        term="骨架屏"
        en="Skeleton Screen"
        definition="用与真实布局同形的灰块占位，替代 spinner。"
        why="spinner 只说明「在等」，不说明「等的是什么形状」；骨架屏让内容出现时不再把版面推走一截。"
        site="课时页的实验区用 .skeleton-line 兜底；收藏夹原来只有一行「正在读取本机收藏」，这次换成了骨架屏。"
      >
        <SkeletonDemo />
      </LabSection>

      <LabSection
        id="container-query"
        term="容器查询"
        en="Container Queries"
        definition="组件按自己所在容器的宽度决定布局，而不是按视口宽度。"
        why="同一个组件放进窄栏和宽栏时，媒体查询给的答案只有一个，容器查询会给两个。"
        site="目前 0 处 @container。文章行只在首页与列表页使用，两处都是整幅容器，视口断点与容器宽度一致，所以先不动。"
      >
        <ContainerQueryDemo />
      </LabSection>

      <LabSection
        id="scroll-driven"
        term="滚动驱动动画"
        en="Scroll-Driven Animations"
        definition="把动画进度绑到滚动位置（animation-timeline: scroll() / view()），不写一行 JS。"
        why="进度与手指 1:1，也不占主线程；不支持的浏览器可以整段跳过。"
        site="文章页的阅读进度条已经这样做：JS 兜底，浏览器支持 animation-timeline 时由 CSS 接管。"
      >
        <ScrollDemo />
      </LabSection>

      <LabSection
        id="focus"
        term="焦点可见性与跳转链接"
        en="Focus Visibility & Skip Link"
        definition=":focus-visible 只在键盘操作时显示焦点环；跳转链接让键盘用户一键跳过重复的导航。"
        why="鼠标点击不需要焦点环，键盘操作没有焦点环就等于在盲走。"
        site='全站布局里有跳转链接，平时用 transform 移出屏外、聚焦时滑入；#main-content 带 tabIndex="-1" 接住焦点。'
      >
        <FocusDemo />
      </LabSection>

      <LabSection
        id="live-region"
        term="实时区域"
        en="ARIA Live Region"
        definition='内容不换页就更新时，用 role="status"（礼貌播报）或 role="alert"（打断）让读屏念出来。'
        why="视觉上看得见的变化，读屏用户可能完全不知道；而 live region 容器必须先存在，再改内容。"
        site="toast、收藏按钮、分享、搜索结果数都有 live region；收藏夹原来没有，这次补上了。"
      >
        <LiveRegionDemo />
      </LabSection>

      <section className="lab-sec" aria-labelledby="glossary-title">
        <div className="lab-sec__head">
          <h2 id="glossary-title" className="lab-sec__term">
            未展开的名词
          </h2>
          <span className="lab-sec__en">Glossary</span>
        </div>

        <dl className="lab-glossary">
          {GLOSSARY.map((g) => (
            <div key={g.term} className="lab-glossary__row">
              <dt>{g.term}</dt>
              <dd>{g.text}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
