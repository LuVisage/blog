---
name: LuVisage Blog
version: 10.0.0
codename: Paper & Vermilion
updated: 2026-12-15
---

# LuVisage Blog — Design System（当前 v10 · 纸白与朱红）

> **现行事实源：`app/globals.css` 末尾的 `--ds-*` 令牌层（原 `app/ds.css` 已并入并删除）。**
> 全站页面（首页、课程三页、文章五页、归档 / 分类 / 标签 / 系列、搜索、关于、订阅、书签、条款页、UI 实验室、404 / 500）只用这一层。
> **本文件后半段的 v9 及更早内容是历史档案**：只有课时交互组件（代码块、实验台、测验、API 控制台）
> 与 `.prose` 基础样式还在用旧令牌，不要按它们改新页面。

## v10 的定位

把博客当成一份排好版的讲义：纸白画布、发丝线分栏、等宽标注、只有一个朱红。

- 层级靠**字重、留白、1px 线、一个强调色**建立；没有卡片阴影、玻璃、渐变、抽象图形。
- 朱红只标三件事：**你在哪 / 完成了什么 / 什么可交互**。站名只染一个字母。
- 全站统一无衬线 + 等宽，不引入中文 webfont。
- 课程树必须是静态 HTML；窄屏用原生 `<details>` 收课程树与本页目录，不写抽屉。

## 令牌（`app/globals.css` 末尾，`:root` + `.dark` 两层）

| 令牌 | 亮 | 暗 | 用途 |
|---|---|---|---|
| `--ds-canvas` | `#FAF9F6` | `#0C0D0F` | 画布 |
| `--ds-surface` | `#FFFFFF` | `#141518` | 浮层与卡片底 |
| `--ds-surface-2` | `#F3F2EE` | `#1B1D21` | 次级面（骨架、代码块头） |
| `--ds-ink` | `#17181C` | `#EDEDEF` | 正文与标题 |
| `--ds-ink-2` | `#4A4D55` | `#A8ACB5` | 次要文字 |
| `--ds-ink-3` | `#6B6F78` | `#8B909A` | 元信息与等宽标注 |
| `--ds-line` | `#E4E2DC` | `#26282D` | 发丝线 |
| `--ds-line-strong` | `#CFCCC4` | `#34373D` | 控件描边与 hover |
| `--ds-accent` | `#D93A1E` | `#FF6A4D` | 强调底色（按钮、进度点） |
| `--ds-accent-text` | `#B8301A` | `#FF8A70` | 强调文字（链接、当前项） |
| `--ds-accent-soft` | `#FBEAE5` | `#2A1512` | 强调浅底 |
| `--ds-on-accent` | `#FFFFFF` | `#0C0D0F` | 强调底上的字 |
| `--ds-scrim` | `rgba(12, 13, 15, 0.4)` | `rgba(0, 0, 0, 0.55)` | 抽屉遮罩 |

- 形状与尺度：`--ds-r-1` 4px / `--ds-r-2` 8px / `--ds-r-3` 12px；`--ds-measure` 680px 是阅读栏上限（课时页实测 616px）。
- 字体：`--ds-font-sans`（系统无衬线栈）与 `--ds-font-mono`（等宽栈）。
- 唯一真阴影：`--shadow-ds-pop`（浮层），亮暗各一条；其余一律是发丝线描边。
- **字阶写在组件里**：新页面用 `text-[Npx]` 的 11 / 11.5 / 12.5 / 13 / 14 / 15 / 17 / 19 / 26 / 30 / 32 / 40 档；CSS 里的 `--text-*` 是旧层字阶，不要混用。

## 版面

- 容器 `main` 1200px；页头高 64px，5 项导航（课程 / 文章 / 归档 / 关于 / 订阅）+ 搜索（键帽随平台：Mac ⌘K / 其它 Ctrl K）+ 主题切换 + 窄屏汉堡。
- 课时页：xl 三栏 `240px + minmax(0,680px) + 200px`（课程树 / 正文 / 本页目录），lg 两栏，窄屏两棵树都进原生 `<details>`。
- 文章页：xl 两栏 `minmax(0,680px) + 200px`；正文之后依次是系列位置、相关文章、许可、评论。
- 列表页一律「日期列固定宽 + 标题 + 两行摘要 + 等宽元信息」，行间 1px 线。
- 面包屑只在深层页出现；末项要么是当前页（`aria-current="page"`），要么是指向父级的链接（文章页把标题留给 h1）。

## 组件（`components/`）

- `shell/`：`skip-link`、`site-header`、`site-footer`、`breadcrumb`、`moved`（旧路由的静态跳转页）。
- `learn/`：`course-tree`（静态）、`course-lesson-list`（状态点三态：未开始 / 进行中 / 已完成，每个点带 `aria-label`）、`lesson-view`、`course-overview`、`toc-rail`、`mark-done`、`course-continue`、`course-progress-line`、`home-continue`。
- `post/`：`post-row`、`post-list`、`pagination`（44px 触控目标，当前页走 `--ds-accent-text`）、`tag-chip`、`post-sidebar`、`post-license`、`related-posts`。
- 交互：`theme-toggle`、`bookmark-button`、`social-share`、`search-page`、`subscribe-card`、`giscus-comments`、`code-block-enhancer`。

## 动效

- 时长只用站内档位（200 / 300 / 400 / 800 / 1200ms，reduce 归零）；缓动只用 `var(--ease)` / `var(--ease-out)`。
- 只动 transform / opacity / color 系 —— 阅读进度条因此用 `scaleX` 而不是 `width`。
- 闸门在 `scripts/ui-discipline.mjs`（R1–R8），随 `npm run check` 跑。

## 无 JS 与索引

- `<main>` 带 `data-pagefind-body`；pagefind 只索引带该标记的页面，并且**不索引 `<nav>` / `<header>` / `<footer>` 内的文本**（`<aside>` 会索引，所以课程树本身必须是 `<nav>`）。
- 纯 chrome 控件（主题切换、汉堡、搜索框、收藏、复制、标记完成）一律 `data-js-only`，关掉 JS 时由 `<noscript>` 样式整块摘除，不留死按钮。
- 课程树、课时正文、列表、面包屑都是静态 HTML，关掉 JS 照常可读可点。

## 页面清单

- 新设计：首页、`/learn`、`/learn/[course]`、课时与随查页、`/posts` 与分页、文章页、`/archive`、`/categories`、`/tags`、`/series`、搜索、关于、订阅、书签、`/privacy`、`/terms`、`/ui-lab`、404、500。
- 跳转页：`/now`、`/uses`、`/projects`、`/friends` 指向 `/about/#…`（meta refresh + noindex + 可见链接 + 不进索引）。
- 条款页与 UI 实验室的正文用 `.prose ds-prose`：阅读面的字号与留白来自 `--ds-*`，代码块 / 表格 / KaTeX 仍由 `.prose` 基础样式提供。

---

## 以下是 v9 及更早的设计系统（历史档案，仅课时交互组件与 `.prose` 基础样式还在用）

# LuVisage Blog — Design System（当前 v9 · Grid Editorial）

> **现行事实源：`app/globals.css` 末尾的「第 7 轮 · 博客编辑层」（配色 / 排版）
> 与「第 8 轮 · 分栏编排」（布局）。** 两者都后置声明，覆盖 v5 / v6 / v6.1 的全部取值。
> **下文与 `DESIGN-DNA-UPGRADE.md`、`AUDIT.md`、`SPEC_LEDGER.md` 的配色与禁令均为历史档案，
> 不要再按它们改代码。** v6 的落地页组件类留作未引用的历史规则，首页不再渲染。

## v7 的依据：6 个博客的实测数据（1440px 视口，computed style）

| 站点 | 内容宽 | 正文 | H1 | 强调色 | 链接色 |
|---|---|---|---|---|---|
| Jim Nielsen's Blog | 576px | 18px / 27px / system-ui | 36px / 43.2px / 900 | `#d60015` | `#d60015` |
| overreacted | 632px | 16px / 24px / Merriweather | 28px / 28px / 900 | `#e5007d` | `#222222` |
| Retypeset（重新编排） | 704px | 16px / 24px / +0.4px 字距 | 36px / 54px / 700 | 黑白灰印刷 | 深灰 |
| Lee Robinson | ~430px + 插画 | 17px / 27.2px / Iowan Old Style | 42.4px / 48.8px / 600 | 衬线 + 插画 | `#282828` |
| Josh W. Comeau | 627px | 16px / 24px / Wotfard | 32px / 48px / 700 | `#e60067` | `#4242fa` |
| Rauno Freiberg | 1440px | 16px | 32px / 500 | 灰底 `#ededed` | `#000000` |

**归纳出的尺度与否定性规律**（这几条才是 v7 的设计契约）：

- 内容宽 **576–704px**；正文 **16–18px / 行高 1.5–1.7 / 字距 normal**；
  H1 **28–42px**，不是 72–80px。宽屏靠留白而不是靠放大字号。
- 首页就是文章列表：**日期 → 标题 → 一句话摘要 → 标签**，发丝线分隔。
  没有 hero 大标题、产品舞台、三列价值卡、深色营销带、CTA 按钮堆。
- 层级靠**字重、留白、1px 发丝线、一个强调色**建立，不靠卡片、阴影、
  玻璃、渐变、抽象图形。6 个站点里 5 个用纯白或极浅底。
- 强调色至多一个，且只出现在链接 / 当前项 / hover；多数站点链接甚至是墨色。
- 正文字距对中文应为 `0` 或微正值；负字距（v6 的 `-0.045em`）是拉丁字母规则，
  套到方块汉字上会把笔画挤在一起。

v7 落地：纸白 `#ffffff` + 暖灰发丝线 `#e8e5df` + 近黑墨 `#23211e`
+ 单一朱砂 `#b4442f`；680px 正文栏；小圆角 4–16px；阴影与玻璃全部退场；
`--font-*` 仍是系统栈（四族 Google Fonts 外链已于 v6 下线）。

## v8 的依据：布局型博客的实测网格（1440px 与 390px 两档）

| 站点 | 容器 | 网格 | 编排方式 | 390px |
|---|---|---|---|---|
| Maggie Appleton | 1268px（左右各 86px） | 3 列 × 379px | 刊头全宽；garden-section 里 Essays 跨 2 列（823px）、Notes 1 列、Patterns 1 列、Library 跨 2 列 | 全部 1 列 360px，汉堡菜单 |
| Gwern.net | main 935px / article 895px | 2 列 × 428px | NEWEST 与 POPULAR 并排成紧凑链接列；右上角浮动工具栏 | 全部 1 列 358px |
| Frank Chimero | 720px 固定半屏 | header 内 2 列 × 339px | sticky 左半屏刊头 + 右侧内容 | header 变 390×360 普通块 |
| Brian Lovin | 未实测 | 全局侧栏 + 多栏 list-detail | 作者自述「跳出单栏个人站」，受 macOS / iPadOS 启发 | 未实测 |

> Brian Lovin 站点被 Vercel 验证页拦截，只依据其公开描述；Daring Fireball 访问超时，
> 两者均未纳入实测数值。不把「听说」写成「量到」。

**归纳**：刊头跨全宽 → 内容按重要度分栏或跨列 → 全站容器共用同一中轴 → 窄屏整列坍缩。
统计、精选、书架、订阅这类辅助信息常驻侧栏，而不是线性堆在页面底部。

v8 落地：首页与文章列表 / 文章页共用同一个 `1200px` main 容器（1440px 视口下
内容区 1136px、起点 x=152）；首页内部为 `760px 主栏 + 320px 侧栏 / gap 56px`，
`max-width: 900px` 起坍缩成单列。侧栏区块用发丝线分隔、字号 13–14px，
主栏维持 17px 正文流。实测 1440 / 900 / 390 三档均无横向溢出。
v7 那套 680px 单栏不再用于首页与内页混排，避免切页时内容轴跳动。

## v9：体检后的分栏统一与交互打磨

跨 14 个页面 × 桌面 / 移动两档，外加 3 个暗色页体检：**0 控制台错误、
0 横向溢出、每页恰 1 个 h1、0 缺 alt、0 空链接**。没有坏掉的页面，于是按量到的
数值做收敛：

- 定义 `--layout-side: 320px` / `--layout-gap: 56px`；首页与 8 个列表型内页
  统一成 `760px + 320px / gap 56px`（原内页是 832/240、gap 64）。
- 分类 / 标签 / 系列详情页单栏时把文章行收回 `760px`（原 1136px，
  标题列 946px，中文一行 60+ 字，超出可读行长）。
- 搜索「Agent」原一次铺 84 条，改为首屏 30 条 + 「再显示」，切换筛选重置计数。
- 3D 舞台可键盘聚焦：方向键旋转、+/- 缩放；进入视口才加载 Three.js 与模型；
  省流量模式直接保留静态海报；移动端海报高度 320 → 190px；触屏设备提示改为
  「单指拖动 / 双指缩放」。

**回归记录**：分栏令牌第一次写成无条件声明，后置覆盖了第 8 轮的移动端单列规则，
390px 主栏被压成几十像素、图注竖排。已把双列规则限定在 `min-width: 901px`，
并补一条 `max-width: 900px` 的单列兜底；复测 390px 下 grid = `358px`、
`figcaption` 宽 358px。教训：本文件的规则全靠后置覆盖，新增布局规则必须写明断点。

**实测驱动的交互收敛（第 15 轮 · 台账 §11.30）**：CLS 与 INP 第一次量化
（`vitals.mjs`，15 类页面 × 2 视图）之后按数改了三处：主题切换去掉
View Transition（9036 节点的数学页上点击呈现段实测 285ms，快照绘制 + 全篇
KaTeX 重样式），统一走圆形遮罩揭示，reduced-motion 直接换；骨架微光从
`background-position` 改 `::after` 的 transform（前者每帧重绘整条）；同周条
标签独占一行，消掉字体到货时 `ch` 宽度推过换行边界造成的 26px 位移往返。
收尾 30 站最差 CLS 0.0000、最慢交互 192ms（闸 200ms）。

**巡检收口与简介渲染契约（第 16 轮 · 台账 §11.31）**：lead 简介的行内
markdown 不再露星号——课时导语照正文语义渲染（`InlineMd`，`lead-md` 借
`:is(.prose, .lead-md)` 共用链接/粗体/行内代码语汇），索引行 desc 取纯文本
（整行已是 `<Link>`，不能再嵌 `<a>`）。/subscribe 嵌卡走 `bare`，摘掉与页
masthead 重复的标题与导语。3D 舞台键盘契约第一次实测（`stage-key.mjs`
6/6：可聚焦 + 读屏名、方向键旋转与 +/- 缩放在 reduced-motion 下以像素差
归因、ArrowDown 不滚页）。收尾 30 站最差 CLS 0.0000、最慢交互 160ms；
两次越线复跑归因为测量期 CPU 争用（残留巡检浏览器），静机复测全绿，
闸与阈值不动。

**博客感补全（第 17 轮 · 台账 §11.32）**：标题下署名（圆头像 + 名字）、
元信息行字数、文末 CC BY-NC-SA 4.0 许可行（`data-pagefind-ignore`）、
页脚运行天数（客户端计算，SSR 只渲起始日避 hydration mismatch）与许可
入口、系列内上一篇/下一篇；/terms 增「内容许可」章。顺带摘掉 Typography
插件给 blockquote 自动加的 open/close-quote（与内容自带引号叠双、给提示框
凭空加引号），引号与否归还内容。收尾 30 站最差 CLS 0.0000、最慢交互
160ms；batchy 18/18、sweep2 215 检查 0 findings。

**视觉回炉（第 17 轮 · 台账 §11.33）**：诊断出三个病灶——系统黑体标题没有印刷
嗓音、刊头右半空荡、全页没有色彩锚点。方向定为中文报纸 / 印刷杂志：刊头双细线
（2px 墨线 + 隔 2px 发丝线）压住导航，出版数据（文章 / 课次 / 标签）从侧栏上移
到刊头右半成数据栏，页脚换成实墨。字体全走本机族，不新增一个字节下载；色号只
落在令牌定义里。首字下沉踩了两层坑：`first-child` 对以 h2 开篇的文章永不触发，
改 `first-of-type` 后仍不触发——MDX 外壳在 `.prose` 里套了一层 div，两种落点都
得接。

**排版分工与度量修正（第 17 轮 · 台账 §11.34）**：目检抓出三处不体面——拉丁与
汉字「一深一浅」（宋体没有真粗体，700 靠系统合成，竖笔比 Georgia 700 细一大截）、
正文宋体在屏幕上偏淡、嗓音在卡片边界断声。分工改成三个角色令牌：`--font-title`
（拉丁 Georgia + 汉字黑体）管所有标题与 `font-serif` 工具类，`--font-serif`
（拉丁 Georgia + 汉字宋体）管正文与导语，`--font-kai` 管引语；也就是中文报刊的
老规矩「标题黑体、正文宋体」，顺带把重量差压平。叙述性成段用衬线，控件 / 导航 /
元信息 / 卡片说明用无衬线，卡片与侧栏标题归入前者。正文 17px → 18px 由单变量
拉丁方实测（attr-z4，3 轮换位次）定：18px 的字号切换六次全部落在 176–280ms，
17px 六次全部落在 312–432ms，零重叠——上一版记的「18px 把 INP 推过闸」是每轮
首位样本撞上机器占用造出的假信号，已在台账更正；颜色侧无余量可挖（正文已是
#2b2926，对比约 13:1），字号是不牺牲嗓音的唯一补偿。索引行标题 ≥640px 从单行
省略改为封顶 2 行：标题换衬线后 Georgia 更宽，单行省略开始把「…到 DeepSeek H…」
切在词中，而索引页最显眼的元素正是标题本身。

**计时闸的收口方式（第 17 轮 · 台账 §11.35）**：`vitals.mjs` 这一轮没拿到绿跑，
但原因不在改版——把同一条闸搬去跑回炉前的 commit（`ab-head.sh`，四个文件
`git stash push -- <files>`、构建、测量、`stash apply` 还原），HEAD 同样 FAIL，
量级与 ZA 重合（300–352ms，签名一律是「呈现段占满、处理段 0–1ms」）。所以本
站对 INP 的纪律改成可核对的三条：字体与度量变动必须先用位次轮换的单变量实验
定性（attr-z4 / attr-z5），任何「A 比 B 慢」没有轮换不算结论；归因争议用 HEAD
对照跑而不是加探针来判；量具自己打印的统计要用原始样本重算一遍才许引用（本
轮抓到采样 awk 读错列，把任何负载都打成 `mean=0.0%`）。那 350ms 呈现段的直接
机制仍未坐实，最像的解释是闸在首次交互前把整页滚到最多 10 屏、账单落进了随后
的点击——同一交互在探针里 0ms、在闸里 352ms。**下一步要动的是量具，不是阈值，
也不是 UI。**

**冗余审计与减法（第 18 轮 · 台账 §11.36）**：对上 6 篇文章 + 268 篇课次的内容量，
全站做了一次「这件东西挣不挣得到它的位置」的盘点，结论是减而不是加。重料下线：
首页那件 three.js 可旋转模型（733KB GLB + 约 360KB 运行时）换成服务端渲染的 SVG
编排图版，表达的是同一句话「5 门课、239 课次围着 LLM 核心」，零 JS、零额外请求；
`three` / `@types/three` / `lenis` 三个依赖从 package.json 摘掉。封面卡整套退场：
`FeatureCard` / `GridCard` / `PostCard` 删除，`post-card.tsx` 收敛成服务端组件
`post-list.tsx`（只留一直在用的 `IndexRow`），文末「相关文章」从三张封面卡改成
台账行——文章尽头原来压着许可行、上下篇、系列块、三张卡、作者卡、评论卡，滚到底
是四张卡片而不是下一篇。随之 `.hover-zoom` / `.media-frame` / `.media-parallax` /
`.media-zoom` / `.spotlight-card` / `.aura-cursor` 与 `--accent-glow` 一并下线，
纪律闸里给死选择器留的两条渐变豁免也摘掉（`@keyframes mediaFade` 保留，头像还在用）。
导航减法：`SITE_SECTIONS` 13 → 7 项，项目 / 友链 / 近况三节并进 `/about`，唯一真源
落在 `components/about-sections.tsx`；三个旧路由保留为深链页、canonical 指向
`/about/` 并从 sitemap 摘除，旧链接与站外引用不 404。事实口径同步更正：隐私页
§3 原把 localStorage 写成 Cookie，改为逐项列出五个真实存储键；首页图注补上
239 课次之外另有 29 篇参考页；条款页 `security.txt` 的裸根 href 补上 basePath。

保留的基建（v5 起，不随换肤推倒）：`prefers-reduced-motion`、无 JS 兜底、
焦点环、44px 触摸靶、`aria-current` / `aria-pressed`、命令面板、主题切换、
`scripts/ui-discipline.mjs` 的令牌化纪律闸。

## 第 19 轮：对照优秀博客做减法与补齐（2026-11-13）

复核的参照：overreacted（首页即文章列表、文首零分享行、每个章节标题本身就是
hash 链接、文末只留一条源码链接）、Maggie Appleton（刊头全宽、内容按重要度分栏）、
Josh W. Comeau（正文优先、控件不抢首屏），加上本文件 v7 已量过的 6 站与 v8 的 4 站。
共同点是**阅读面不被装饰打断、导航只留一套、每个控件都得挣到它的位置**；本站
第 18 轮之后剩下的冗余正好都落在反面。

**砍掉**：`ui/split-reveal`（零引用，连同 `.sr-char` / `@keyframes charUp` 一起）；
`ui/prose-reveal`（正文按滚动分批淡入——文字在 JS 与滚动到位前不可见，Ctrl+F、
页内查找与打印拿到的是一份被藏起来的文档，每篇文章还要注册一批 ScrollTrigger）；
`ui/reading-progress`（页顶 2px 固定条与桌面目录 ReadRule、窄屏 ChapterBar 的百分比
是同一份数据，一页两个进度计）；`PageSweep`（换页时与内容微升抢同一帧的装饰扫光）；
社交分享排（X / 微博两枚 chip 与「分享」标签，文首只剩一枚「复制链接」）；
首页刊头第二套导航（五项全是吸顶主导航的子集，整站导航从四套收到三套）。

**补上**：章节永久链接（`mdx-components.tsx` 服务端给 h2/h3 追加一枚空 `<a>`，
井号走 `::before` 生成以免污染目录扫描器读到的章节名；`:target` 用 `background-color`
闪一次落点）；目录跳转写回 URL fragment（`useTocJump` 用 `replaceState`，不新增历史项，
刷新与复制链接都能定位）；文末「在 GitHub 上修订本文」直达源文件；正文外链的
CSS 箭头标识。

**交互收敛**：新动效只碰 `opacity` / `color` / `background-color`，时长与缓动全走令牌；
触屏没有 hover，章节锚点常驻可见；reduced-motion 下取消落点闪烁与锚点过渡；
打印时隐藏锚点。事实口径同步更正：`/uses` 不再宣称已下线的 Three.js（`USES` 属数据层，
按「`lib/**` 不改」的约束在视图侧过滤掉已不存在的依赖，页面宣称的「可在 package.json
核对」因此仍然成立）、README / HOW_TO_POST 里已下线组件的描述全部改掉。

## 第 20 轮：质感回炉（第 19 轮的方向纠正）

第 19 轮被用户判定为「太简洁、UI 效果不好、交互效果不好」——把「优秀博客都克制」
误读成了「越少越好」，删掉了读者唯一能感觉到的那些反馈。回看仓库里
`ui-concepts/verify/CT-home-light.png` 的亮色稿（字标、图标入口、带缩略图的数据栏）
与 `W4-hover.png` 的跟手高亮，确认要补回的是**视觉锚点与可感知的反馈**，
而不是回到第 18 轮那种 3D / 玻璃 / 阴影堆料。

**视觉**：刊头加 6px 签名色带、mono 眉标、编号快捷入口带、翻板数字数据栏与最近更新；
课程图版装裱成带标题栏的图版；首页文章行从纯文字改成「题图 + 编号 + 元信息 + 标题 +
摘要 + 箭头」的复合行；侧栏补编号、头像、精选序号与热门标签云；文章页题图加编号框与图注，
章节标题加强调色小方块，上下篇补日期。骨架仍是 1200px 中轴 + 760/320 分栏。

**交互**：恢复页顶 3px 阅读进度线与换页扫光（内容 400ms 微升、扫光 500ms 走完，
不再抢同一帧）；刊头轻视差只动 transform、封顶 40px；`GlowRows` 用一份
document 级委托 + rAF 节流写 `--glow-x/y`，柔光走 `--row-glow` 令牌，
触屏与 reduced-motion 不注册；行 hover 复合反馈（位移 / 题图放大 / 箭头滑入 /
标题位移 / 边框与底色）；`ProseReveal` 回归为**轻版**——只挑首屏之下的
figure / pre / blockquote / table / h2 / h3，初态 opacity 0.62、位移 10px，
段落文字一概不碰，Ctrl+F、打印、无 JS 拿到的仍是完整文档。

**纪律**：三条新增渐变（柔光 / 扫光 / 进度条）的强度与配色全在 `:root` 令牌里；
玻璃模糊只引用 `--glass-blur`；过渡属性只有 transform / opacity / color 系；
时长缓动走 `--duration-*` / `--ease-*`；reduced-motion 显式取消柔光与扫光；
打印隐藏全部装饰层。第 19 轮补的章节锚点、hash 回写、焦点交接、源码修订入口全部保留。

## 第 21 轮：简洁风减法（ZK，2026-11-17）

第 20 轮被用户判定「不行还得优化，这个效果不好，删掉没有必要的组件，只走简洁风」。
方向再次纠正，但这次不是回到第 19 轮那种「越少越好」：**保留一切有信息量的状态反馈，
删掉入场 / 滚动 / 装饰动效与重复组件**。判据是「这个动效或组件告诉读者什么」——
答不上来的就下线。

**删掉的组件（13 个文件）**：`typographic-cover`（排字图版封面，与标题文字重复）、
`image-lightbox`（文章已无位图可放大）、`font-size-control`（字号三档，浏览器自带缩放）、
`author-card`（与文首 byline 重复）、`course-plate`（首页课程图版，`/learn` 有完整版）、
`command-palette` + `palette-trigger`（与 `/search` 页重复）、`gsap-provider`、
`ui/stats-tile`（翻板数字）、`ui/animated-content`、`ui/prose-reveal`、`ui/blur-reveal`、
`ui/interaction`（GlowRows / Parallax）。

**删掉的动效**：分级入场 `stagger`、模糊聚焦 `blurIn`、章节名翻牌 `chapter-flip`、
统计滚筒 `reelRoll`、换页扫光 `PageSweep` 与内容微升、跟手柔光 `data-glow`、
聚光 `data-spotlight`、行位移 `row-shift` / `row-cover` / `row-tick`、首页轻视差。

**保留的反馈**（都传达状态，不是装饰）：页顶阅读进度（滚动驱动）、跨文档视图过渡（ZJ）、
`:target` 落点闪烁、弹层 / 吐司 / 菜单的 `scaleIn` / `fadeUp` / `slideDown` / `fadeOut`、
头像 `media-fade`、骨架 `skeleton-sweep`、勾选 `tick-pop` / `tick-note`、章节面板 `panelUp`、
代码复制 `codeFlash`、阅读比例尺 `read-rule`、链接下划线、导航指示条，以及
`PageTransition` 的焦点交接（只保留 a11y 逻辑，动画删除）。

**保留的功能**：搜索页（header 补一枚 `/search` 入口；`NAV_LINKS` 在锁定的
`lib/constants.ts` 里，不动）、目录、ChapterBar、收藏、复制链接（分享排只剩这一枚）、
PostLicense、系列导航、RelatedPosts、Giscus、写作日历、订阅卡、回到顶部、主题切换。
Batch Y 闸断言的 byline / 字数 / 许可 / 运行天数 / 系列导航全部保留。

**三个主要页面的形状**：首页刊头只剩 eyebrow + 标题 + 导语 + 一行 mono 计量
（`.editorial__meta-line`），主栏 5 行纯文字文章行，侧栏五个功能块；文章页去掉
图版 / 灯箱 / 字号控件 / 作者卡，标题直接是 `display` h1；索引行去掉迷你字牌 / 箭头 /
聚光，只剩序号 + 标题 + 摘要 + 分类 + 日期。

**CSS 与纪律**：`globals.css` 4147 → 2974 行（`wc -l`：减法 −1179，标题 lining 补 +6；
两遍按选择器的手术 + 定点收尾，格式与缩进保全）；死族、死关键帧（`blurIn` / `reelRoll` / `chapterIn` / `caret`）、
死令牌（`--row-glow` / `--page-sweep-line` / `--band-*` / `--hero-gradient` /
`--panel-gradient` / `--shadow-hero`）一并撤。纪律闸 `EXCEPT.keyframeProp` 的
`blurIn: filter` 例外撤销——主体没了还留着例外，等于悄悄放宽闸的射程。
`gsap` 依赖留在 `package.json` 但零引用（tree-shaken，首页 eager JS 无 GSAP，
`zc-verify` weight 段新增断言）；用户 2026-11-17 确认保留，不摘。
`--pagefind-ui-*` 令牌看似无消费者，实际由 Pagefind 自带 UI 读取，**保留**。
**标题数字**：Georgia 默认旧式数字，展示字号下「40 天」读成「4o 天」；先活体注入确认
`lining-nums` 在该字体栈真生效，再给标题族（含 `font-serif` 工具类）统一翻 lining，
正文保留旧式数字（报刊正文传统）。

> 历史（v5.1）：唯一事实来源为 `C:\Users\lusha\Desktop\UI_skill\design-dna\22-anthropic\DESIGN_DNA.md`（Anthropic 设计 DNA 逆向工程，14 章）。
> 本文件是该 DNA 在本站的落地规范：值取自文档原文，文档未覆盖处全部标注 `[推断]`。
> 逐条来源、冲突裁决与缺口清单见 `SPEC_LEDGER.md`；机器比对结果见 `AUDIT.md`。

## Changelog v5.3 (2026-11-03)

- 移除背景音乐播放器：FAB / 面板 / 网易云歌单取数 / `#main-content` 的 xl gutter 整块下线（下文 v5.1、v5.2 条目里提到的「音乐播放器」自此不再存在，台账 §11.18）
- 索引行封面预览改为钉在序号栏的 44/56px 缩略图，与序号交叉换位；旧版是 138×92 的跟手浮图，hover 时始终压住标题与摘要（台账 §11.18）
- 撤下标题乱码解密（`ScrambleText`）：它让正是用户在读的那行字暂时不可读
- 页脚底部留白 48→80px：右下角 68×68 是「回到顶部」浮层的固定泊位，旧留白让页脚末行（条款 / 隐私 / RSS）落在泊位里，640~1280 档 RSS 被盖 81~85%（台账 §11.18 四）
- 内容带键盘契约：重复的一份链接改 `inert`；聚焦时轨道收回原点 + `scroll-padding`，焦点离开后清 `scrollLeft`（台账 §11.17 表一 #13）
- 入场的初态全部退出 HTML：`BlurReveal`、统计滚筒、头像淡入改为一次性 CSS 关键帧，元素的静态样式就是终态。旧写法把 `opacity: 0` 和数字 `0` 烘进了 SSR —— 关掉 JS 就是 6 篇文章标题不可见、首页计量条写「文章 0 / 分类 0」而读屏在念真值
- `prefers-reduced-motion` 守卫补两条：连 `animation-delay` / `transition-delay` 一起清零；13 类一次性入场在 reduce 下直接 `animation: none`（新建动画的 pending 期会把元素按在 `from` 态，压时长压不掉它）。退场类 `.animate-fade-out` 例外，终点不等于底样（台账 §11.18 五）
- 评论区嵌入布局本地镜像：giscus 那份 `default.css` 被本站 CSP 的 `style-src` 拒载，iframe 于是退回浏览器默认的 300px —— 1440 档实测 iframe 300 / 宿主栏 790（右侧空 490px），390 档 300 / 316。四条布局规则镜像进 `globals.css` 后是 790×372 与 316×370，`border: none` 也一并补上；刻意不镜像它的 `.giscus-frame--loading { opacity: 0 }`（台账 §11.19 一）
- 评论主题同步改等 iframe 的 `load`：旧代码挂在 `client.js` 的 onload 上，那一刻 iframe 还是 `about:blank`，向 `https://giscus.app` 发的 `postMessage` 被浏览器判目标源不符整条丢弃 —— 每篇红一行控制台，且「评论区刚出现的那一秒里切主题」永远不生效（台账 §11.19 一）
- 接口控制台的连接回执搬出可收起面板，并挂常驻 `role="status"` live 区：面板展开状态由父层按 `!ready` 推导，点「保存并测试连接」的那一帧就把它自己收走了 —— 实测「正在握手」只活约 20ms、失败原因一次都没上过屏。chip 的绿色现在只代表「真验过」，存着却没测的配置是中性色 + 一行「本机存着配置，这次还没测过连接。」；实验台的失败说明同进 `sr-only` 常驻 live 区（台账 §11.19 二）
- 邮箱防收割的图标版占位补上解释：文字版占位带 `title`（「邮箱已做防收割处理，启用 JavaScript 后显示」），图标版没有 —— 关掉 JS 的人在条款页看得到解释，在关于页与基友页只看到一个不带解释的「邮件」按钮。实测 325 个 HTML 产物里明文邮箱 0 处、`mailto:` 0 处；要记全的是另一半：`EMAIL_OBFUSCATED = btoa(...)` 在客户端 chunk 里执行，明文因此存在于 5 个 JS 分块中，会执行 JS 的收割器拿得到（台账 §11.19 三）
- 七个 `dynamic(ssr:false)` 实验台（graph / trace / algo / chunk / vector / hybrid / filter）第一次被逐钮点完，也第一次补上状态播报：`aria-live` 的八处既有约定独独漏了 `components/learn/sim/`，实测 15 次操作 live 区 0→0、6 个主动作彻底静默。挂法两种 —— 结果本来就写在常驻的可见容器上，就把那个容器挂成 `role="status"`（向量相似度台的统计排、RRF 的结论句、父子文档的三个数）；结果住在按需挂载的卡片里，就补一句常驻 `sr-only`（图谱播放器 / 算法播放器 / 报文播放器 / 元数据过滤台）。切分实验台被迫多写一句：这份 218 字样例换一套分隔符，五个统计量一个都不变，只念数字的 live 区永远不响（台账 §11.20 二、三）
- 实验台的两处键盘落点：`interrupt()` 的批准 / 驳回连整个面板一起卸载，焦点现在交还给工具条（`tabIndex={-1}` 容器，同进度墙「重置」的既有做法）；「重置」改成只在有东西可重置时出现 —— 按下去什么都不做的钮比不出现的钮更糟，实测工具条 40px 不涨高、计数器距右沿 0px 不跳位（台账 §11.20 四）
- 归档写作日历的悬停浮层第一次真的出现在鼠标旁边：它用视口坐标定位、却住在 `AnimatedContent` 里，入场跑完 GSAP 留下的 `matrix(1, 0, 0, 1, 0, 0)` 照样建立 containing block —— `fixed` 于是按祖先算，实测格子 488、浮层 829，五格全越界，这功能自上线没被量过一次。现在 `createPortal` 到 body、竖向用 `bottom` 锚上沿（`animate-scale-in` 自己就是 transform，两者会互相覆盖）、`useLayoutEffect` 量一次做左右夹取与上下翻转，且宽度必须写 `max-content`：shrink-to-fit 连 `fit-content` 在内都把宽度算成「视口右沿 − left」，往左夹反而变宽，右沿永远贴着视口。复测距格 0–1px、越界 0（台账 §11.21 三）
- 日历格补上键盘与读屏：一天一篇的格子直接成为那篇文章的链接（4 个焦点站，聚焦同样召出浮层），多篇那天只留 `sr-only` 文本、不做按下去没有去处的假按钮；浮层整块 `aria-hidden`，因为它念的就是格子自己标签里那份。首页热榜不再 `return null`：标题常驻、状态词换成可见的「加载中 / 没应答 / 没有命中 / x月x日 更新」、失败给一句真话并保留不需要数据也能走的 GitHub 链接，三态共用一条常驻 `sr-only role="status"`；关 JS 的解释句走 `app/page.tsx` 的 `<noscript>`，且必须用 `dangerouslySetInnerHTML`（浏览器开着 JS 时 `<noscript>` 的内容是文本节点，挂 React 子节点就判水合不匹配）（台账 §11.21 四、五）
- hero 的 `echo ""` 补回身份串：打字机是 `useState('')` + `setInterval`，静态产物里那句「AI 探索者 & Agent 开发者」根本不存在，关 JS 读到的是一句空 echo —— §11.18 五「初态退出 HTML」在内容侧的同一种破法。改走站内已有的 `SplitReveal`（纯 CSS 交错 delay，SSR 安全），可见副本整段 `aria-hidden`（逐字 `span` 对读屏是 18 个碎片，`aria-label` 挂裸 `span` 又被忽略），读屏由一条 `sr-only` 承担；刻意不采用「先塞全文再用动画盖住」，那是必闪一次的 JS 接管再释放。同批：同周条的课名 `hidden sm:inline` 在窄屏是从可访问名里被删掉，390 档 5 个链接名实测只剩 `01…05`，补 `sr-only sm:hidden` 一份 + 完成勾配 `sr-only「已完成」`；两处 `CustomEase.create()` 忘了 `registerPlugin`，每页两声警，补齐后控制台干净（台账 §11.21 二、六、七）
- 关掉 JavaScript 后页面上那 37 具「按下去永远不会有事」的控件清零：命令面板触发钮与主题切换钮各 14 页、检索输入框、每篇文章的「喜欢」与「复制链接」、以及课程里的清单行和「标记本课完成」。纯 chrome 打 `data-js-only`，由 `app/layout.tsx` 里一条 `<noscript><style>` 整块摘除（`style-src` 本来就允许 `'unsafe-inline'`）；课程清单行**不能藏**——那一页的清单文字实测 1076 字是课程正文本身，改成挂载前渲染普通行、水合后才升级成 `button[role=checkbox]`（台账 §11.22 三）
- 主题切换的占位不再装成按钮：未挂载时它是一枚进 Tab 序列、`aria-label="切换主题"` 却永远按不动的真 `<button>`，现在是同尺寸 44×44 的非交互 `span aria-hidden`。这是「按下去什么都不做的钮比不出现的钮更糟」（§11.20 四）在时间轴上的另一面 —— 还没活起来的钮也别装成钮（台账 §11.22 四）
- `/search/` 摘掉输入框的同时补一句为什么（「检索要在浏览器里跑，关掉 JavaScript 就没有结果」+ 20 条静态栏目出路），否则用户看到的是「搜索页没有搜索框」，比死控件更像站点坏了。`batchn.mjs` 因此立成双面闸：无 JS 那半证明摘干净，有 JS 那半 12 项逐一证明水合后每只都活得回来（换档写回 `localStorage`、喜欢刷新后记住、清单勾一下计数从 `0 / 5` 走到 `1 / 5`、检索出 60 条、控制台零 error）—— 只查无 JS 的单向闸会一路绿灯放过「把交互改死」这种 bug（台账 §11.22 五、六）

- 站长邮箱的明文离开了客户端分块：`EMAIL_OBFUSCATED = btoa(明文常量)` 的写法里，那串明文跟着 `SITE` / `SOCIAL_LINKS` 一起被打包，实测在 5 个公开可读的 JS 分块里各留 2 处、共 10 处 —— 「防收割」保护到的只有 HTML，肯执行 JS 的收割器直接读常量就拿走。现在源里只存 `EMAIL_B64` 一串密文，用时走 `atob`：那是运行时调用，压缩器不会把字面量折叠回明文（`btoa(明文)` 之所以留得下来，正是因为它是个会被折叠的纯字面量表达式）。产物复测 JS 明文 10 → 0，全站只剩刻意公开的 `.well-known/security.txt` 一份明文（RFC 9116 要求它给出可用联系渠道）。诚实边界写进注释：这一手挡掉的是正则型抓取，不是肯花五分钟还原的人；真要收窄只有换渠道或上服务端渲染，而本站是纯静态（台账 §11.23 一、二）
- 这一轮真正的问题在闸上，而且有两处：`scripts/audit-build.mjs` 的邮箱扫描只遍历 `.html` 与 `.xml`，那 10 处明文正是躺在它不看的一堆 `.js` 里一路过闸；它取比对值的方式又是去源里正则抓 `email: '明文'`，于是明文一旦被修走，匹配失败就 `return` —— **这道闸会被自己刚刚守成功的结果关掉**，此后任何泄漏都读作「通过」。现在它从 `EMAIL_B64` 解码取值、扫全部 732 个文本产物（含 Next.js RSC 的 `.txt` 载荷，同样从没被扫过）、把 security.txt 列为带理由的白名单，取不到值或解出来不像邮箱一律判失败。三向验证：干净产物 exit 0；往 `.html` 和 `.js` 各注入一处明文，exit 1 且逐一点名文件名；把常量改名让闸取不到值，它自己报「这道闸已失效」而不是沉默（台账 §11.23 三、四）

- 归档写作日历的单日格在触屏上按不中，这是站内第一次量 WCAG 2.5.8（指针目标 ≥24×24）：15 类页面 × 两档视口共 30 次测量、合计 1553 个目标，唯一硬不合格的是 `/archive/` 那 4 个 13×13 的格子，与邻格重叠 6–482px² 所以间距例外也不成立 —— 它们正是 §11.21 五 把「一天一篇」的格子改成文章链接留下的尾巴（那一批修了「假按钮」，没修「按不中」）。格子尺寸是这张密度图的语言，不能全局放大，于是把尺寸与间距下沉成 `--cal-day` / `--cal-gap`，窄屏（`max-width: 896px` 既有设计断点）覆盖成 24px / 4px，组件里的 `DAY_SIZE` 常量删除。两个理由留下：用断点而不是 `(pointer: coarse)`，因为站里所有窄屏几何闸都按视口宽度条件化，跟着指针类型走就等于在没人复查的地方改动；尺寸放 CSS 而不是 `matchMedia`，因为静态导出的首屏与 SSR 必须同值，否则就是水合后改尺寸的那一下跳动（台账 §11.24 一、二）
- 新闸第一跑把 16 次 `ERR_CONNECTION_REFUSED` 结算成「真不合格 0 处」—— 静态服务器在 `next build` 清空 `out/` 的那一刻退出，而不测量的闸不是中性的，它主动撒谎，比旧版邮箱闸更难察觉因为它绿得理直气壮。补三条：载入失败计入并 `exit 1`、某页量到 0 个目标同样算失败、跑完整表再一次性报（不做 fail-fast，否则第 2 页掉线就看不到第 16 页）。判据推广成一句：**凡按页面循环的闸，收尾必须回答「我真的量了 N 页吗」**（台账 §11.24 三、四）

- 焦点三问第一次量化（WCAG 2.4.7 / 2.4.13 / 2.4.11）：`tabwalk` 数焦点站却从不问「那一站看得见吗」。新立 `focusvis.mjs` 真的按 Tab 走站，每站读计算值的 `outline-*`、按 `elementsFromPoint` 的真实绘制序在「元素 ∩ 视口」上铺 9 点网格量遮挡、停稳后量出界；画法不是 `outline` 时不判死而用截图像素差复核。首测 4 档视口/主题 × 15 类页面 = 2882 站，2.4.7 为 0，2.4.13 报 393 处、遮挡 4 处、出界 2 处（台账 §11.25 一）
- 393 处其实是同一处：全站那圈 indigo 焦点环压在页脚 `#00075f` 上实测 **2.39:1**，过不了 2.4.13 的 3:1（暗色主题下同一组数是 3.63:1，所以这条只在亮色成立，但环是同一个环）。改成 `footer :focus-visible { outline-color: var(--footer-ink) }` → **17.56:1**，零新色：页脚悬停本来就「整链转白」，焦点环跟着同一套墨色走。没有去调主色 —— 缺陷只发生在「环画在深色层上」这一种场合，该改的是环在所在层的取色（台账 §11.25 二）
- 目录的「跟随高亮」会抢键盘用户的滚动位置：Tab 进目录时浏览器把列表滚到被聚焦项，页面位移又让扫描器换了 `activeId`，跟随 effect 把列表拽回居中 —— 实测 `/learn/ml/day-10/` 第 37 站停在视口上方 **-424px**，用户按了 Tab 但屏幕上什么都没有。守卫细化到 `:focus-visible` 而不是「焦点在不在列表里」：鼠标点目录会把焦点留在链接上却根本不画环，此时不跟随只会让高亮项跟着滚丢 —— 只有真看得见环的那位才需要让位。复跑 578 站四类 0，全量 3964 站四类 0（台账 §11.25 三、四）
- 这道闸首测的 399 处里有 26 处是它自己造的：不看 z 序的几何交集（跳转链第一站被判 100% 盖住）、把 9 点网格铺在元素自身矩形而不是可见区（1323px 高的代码块在 800px 视口里永远「67% 被盖」），以及只认「矩形连续两帧不动」当停稳（Lenis 还没起步时矩形本来就是静的，量在滚动半途造出 22 处假出界）。一次量不准比不量更坏，三条都留在闸的注释里当反面教材（台账 §11.25 五）

- 纪律搬进 CI：立 `scripts/ui-discipline.mjs`（零依赖，扫 130 个源文件，R1 时长 / R2 缓动 / R3 可动画属性 / R4 语汇 / R5 颜色 / R6 关键帧存在 / R7 自证 / R8 工具类），挂进 `npm run check` 就自动挂上 `deploy.yml` 的构建前那一步 —— 浏览器闸要绝对路径、要本地服务器、要新依赖，在 CI 里一个都拿不到。它第一次开口要掉三处真改动：9 处 `transition: background` → `background-color`（简写会把 `background-image` 一起拉进插值）、`.hover-zoom` 的投影过渡删除（逐帧重绘的属性，跟 4px 抬起瞬时出现就好）、`.custom-cursor-ring` 的 `width/height` 过渡改成 JS 把 `scale()` 拼进 `translate3d`。反向验证：注入一行同时踩 5 条规则的样式，7 类 7 处全部点名并 `exit 1`（台账 §11.26 一、三）
- 光标环放大时中心偏 11px：元素 fixed 在 `left/top: 0`，`width/height` 从 14 涨到 36 是以左上角为原点长出去的，而 CSS 里若改用 `transition: transform` 又会和 JS 每帧重写打架 —— 环永远拖在光标后面。现在 lerp 出的是 `scale()`，缩放绕环自己的中心，rAF 改成收敛后自停（鼠标停下时放大仍走完）。新立 `cursor.mjs` 用真实 `mouse.move` 量几何而不是读声明：悬停 36.0px / 静止 14.0px、中心偏差 **0.00px**、37–50 帧收敛，`reduce` 下不挂载（台账 §11.26 三）
- 源码里根本没写那个 150ms：Tailwind 的 `transition-*` 工具类不写成声明，R1–R3 的正则对站内那 84 处整类失明；更要紧的是默认值本来就 off-tier（150ms + `cubic-bezier(0.4, 0, 0.2, 1)`，而 `transition` 简写的属性表还带着 `box-shadow / filter / backdrop-filter`）。新立 `motion.mjs` 读 `getComputedStyle` 的最终三件套，13 类页面 × 3 档视口/主题、4402 个带过渡元素：改默认值前 **12141 处** off-tier，改后 **0** 处、分母不变。修的是 `tailwind.config.ts` 的 `transitionDuration.DEFAULT: 200ms` 等三个默认值，而不是逐处补 `duration-200` —— 默认值改的是「语言」，补 class 改的是「句子」，句子还会再写错（台账 §11.26 四）
- 两道闸互补而不互替：源级闸看得见 `:hover` 里的写法、看不见计算值；渲染真值闸看得见默认值与优先级纠缠、看不见没渲染到的分支。`motion.mjs` 第一跑那 87 处「缓动不合格」也是它自己造的 —— `split(', ')` 把 `cubic-bezier(0.16, 1, 0.3, 1)` 从参数逗号处切了三段，按括号深度切才算数（台账 §11.26 四、闸门）

- 首屏第一次过秤：新立 `weight-net.mjs` 用 CDP 的 `loadingFinished.encodedDataLength` 量真实过线字节 —— 首页 2673.8KB、文章页 2790.9KB、课程页 6021.6KB，最大头是汉字字体（单 `notosanssc` 一族 918.8KB / 16 片子集）。旧 `weight.mjs` 按 `@font-face` 块序反推族名，把 Noto 报成 0 片，一千 KB 就这样从报表里消失；那段已标注作废并指向新闸（台账 §11.27 一）
- 第一刀砍在了不存在的地方：把 Noto 的 500 档收成 `400;700` 只省了 css2 那条**渲染阻塞的 CSS**（30.2KB），汉字二进制一片没少 —— Google 给这一族的每个字重指向同一批可变文件（101 个子集 URL 交集 101/101）。而它确实改了排版：站内「计算字重 500 且含汉字」的元素 20–27 个全在顶部导航，CSS 匹配在只有 400 与 700 时对 500 往下取 400，实测 400 与 500 的截图逐字节相同。像素比对照必须先跑一次 400 vs 400 —— 第一版把三块样本铺在不同 `top` 上，那些「不同」全是 y 相位的亚像素差造的假信号（台账 §11.27 二）
- 真正的改法不是砍档，是把离散字重列表换成可变区间 `wght@400..700`：`@font-face` 303 → 101 块、css2 92.0 → 31.5KB、声明 face 375 → 173，三类页面过线各降 60.5 / 60.4 / 60.3KB，同时 500 回到真正的 500（400 vs 500 现在像素不同）。当时留下的一句「拉丁侧仍用离散档，改成区间等于悄悄换字形」后来被 §11.29 推翻 —— 那个前提没量文件集合，实测离散与区间指向同一批可变文件（117/117、4720.0KB 一字节不差），所以拉丁侧改区间是零字节代价换回两档真实排版。LCP 三页 356/544/508 → 328/568/480ms 方向不一致：这一刀的收益在关键路径字节，不在 LCP（台账 §11.27 三）
- `/learn/ml/day-10/` 那 2775.7KB 的 Fetch 查清了不是重复下载，是 13 个**不同路由**的视口预取（静态导出里 `_rsc` 的 token 是构建号，不随路由变，所以尾巴一模一样）。报表之所以把它们显示成「同一个文件取了 5 次」，是闸自己用 `url.split('/').pop()` 把路径丢了。修的是闸的显示（完整路径 + 重复计数 + 一行自证），保留的是预取：这些请求在 load 后 0.84–1.08s 才发，关掉只是把同样的 600KB 从空闲时挪到点击后，代价是下一次导航变慢（台账 §11.27 四）

- 控件可访问名第一次量化（WCAG 4.1.2 / 3.3.2）：新立 `names.mjs` 走两条腿 —— 页内按 ARIA 名称计算规则的子集自己算，浏览器可达性树另算一遍，两者互为反证。首测 15 类页面 55 个可见控件、AX 腿核过 99 个角色，无名 0、分歧 0 —— 站内这一项本来就是干净的，这一批的产出是「干净」第一次有了两条腿的证据（台账 §11.28 一、四）
- 那条 AX 腿第一跑是死的，而且死得理直气壮：这个 playwright-core 版本没有 `p.accessibility`，于是它每页打一行 `NOTE 拿不到` 然后继续，报表和「两腿都跑通」一模一样。改成 CDP `Accessibility.getFullAXTree` 加三道自证（空树 / 有控件而无角色 / 整轮一条腿都没核到），任一触发就 `exit 1`；两腿分歧也从 NOTE 升成 finding。另修一个同类缺陷：闸只 `ctx.close()` 不 `b.close()`，进程挂着不退出，我差点把杀进程返回的 `exit 0` 当成绿灯（台账 §11.28 一、三）
- 字重一致性：把覆盖闸从「只查汉字那一族」升级成「站内真用到的每一个 族 × 字重档 都必须被声明覆盖」，第一跑报出 5 处全在拉丁侧 —— `h3` 计算值 600 而 Space Grotesk 只声明 `500;700`，CSS 匹配往上取 700，**三级标题的拉丁部分一直和 h1 一样粗**；`.prose strong` 的 650 在 Inter 取 700、在汉字落真 650，同一句话两种深浅。截图对能直接看见：`介绍 lora-trainer：一键搞定大模型 LoRA 微调` 里 `lora-trainer` / `LoRA` 改前明显重于左右汉字，改后整行一个深浅，而纯汉字的 `数值稳定性` 逐字节未变（台账 §11.29 一）
- 四族全改可变区间是零字节代价：`@font-face` 153 → 117 块、CSS 文本 129.5 → 116.2KB、css2 过线 61.8 → **31.4KB**，而字体二进制 4720.0KB 一字节不差（离散写法只是把同一批可变文件钉成单档脸）。设计语言里写了 600 与 650 两档，产物里拉丁侧从来没这两档的脸 —— 「改成区间等于换字形」那句顾虑把因果看反了（台账 §11.29 二）
- 像素判据从「各档 vs 400」换成「真用到的档两两比」，因为 Space Grotesk 的轴从 500 起、请求 400 会被夹持到 500：400 与 500 逐字节相同是**夹持而不是假档**，拿 400 当唯一基准就会造出假警报。摸底实测 28px 下 500/600/650/700 两两逐字节不同（含 600 vs 650 这种只差 50 的相邻档），判据才立得住（台账 §11.29 三）
- 归因错一处就会造假案：第一版把**纯中文文本**记到字体栈首的拉丁族名下，于是报「Space Grotesk 缺 600」—— 那些字根本没用过这个族。改成按脚本归因（拉丁归栈首、汉字归 Noto、KaTeX 族归非空白字符）后假案归零，真案才浮出来。同轮还修了闸的盲区：404 模板页被当成正常页面跑完检查（现在查 HTTP 状态 + 文档外壳里有没有字体外链），本机族（`Times New Roman` 这类永远排在有字形族后面的 fallback）不参与声明核对但必须登记在报表上（台账 §11.29 四）

## Changelog v5.2 (2026-10-05)

- 新增内容带 `.marquee`（文档 §11.3 列出 `marquee` 关键帧、§11.2 有 hover 暂停实测规则）：首页主题标签改为单行无缝滚动，悬停与键盘聚焦暂停，减少动态效果时静止换行
- 刊头与文章头改为分级入场（复用 `.stagger`）：计量条 → 标题块／元信息 → 标题 → 摘要 → 系列 → 标签
- 代码块复制按钮升级为状态机：复制 → 已复制（图标切换 + 强调色 + 300ms 缩放进入），并对读屏同步更新 label
- `DESIGN.md` 结构对齐业界常见的 9 章式设计文档：补第 8 章「Responsive Behavior」与第 9 章「Agent Prompt Guide」

## Changelog v5.1 (2026-10-05)

**交互与动效打磨（不动配色 / 字体 / 版式）**：

- 动效语汇收敛到文档档位：`AnimatedContent` 默认 600ms 改 400ms、缓动 `power2.out` 改 §11.1 的 `cubic-bezier(0.16, 1, 0.3, 1)`（GSAP 侧用 CustomEase 对齐同一曲线）；`StatsTile` 计数 600/900ms 改 500/800ms
- 新增五个交互基元：`.pressable`（按下 scale .98）、`.link-underline`（下划线自左向右展开）、`.indicator-bar`（导航 / 目录 / 面板选中项的 2px 强调色指示条）、`.stagger`（列表分级入场，步进 40ms）、`.media-zoom` / `.media-fade`（封面缩放与渐显）
- 状态补齐：`.btn-secondary` / `.btn-ghost` 补 `:active` 与 `:disabled`；`.chip` 补按下态；导航、页脚、台账行、目录、命令面板、提示条、音乐播放器、课程控件接入统一语汇
- 卡片悬停改为「封面 `scale(1.05)`（§8.3 原值）+ 卡片本体 `scale(1.005)` + 边框变色」，避免整卡缩放导致文字模糊
- 三处 `[文档外]` 签名动效（用户授权，依据见 `SPEC_LEDGER` §1.8.4）：首页刊头滚动视差（位移封顶 48px）、封面与头像加载渐显、列表分级入场编排
- 提示条补退场动画（200ms），搜索输入行聚焦时下划线转强调色，正文链接 hover 抬升下划线偏移

## Changelog v5.0 (2026-10-03)

**设计语言整体替换**：v4.1 的 Alchemy（紫罗兰 + 毛玻璃 + 光晕）与随后的 Press v5（Linear 派）都已作废，本轮改为 **Anthropic 暖调纸感编辑风**。

- 色彩：画布改象牙白 `#faf9f5`，正文近黑暖色 `#141413`，唯一强调色陶土橙 `#cc785c`；暗色改为沿暖黑推导的 `[推断]` 变体
- 排版：衬线（Newsreader + Noto Serif SC）承担展示标题，无衬线（Inter + Noto Sans SC）承担正文
- 形状：圆角收敛到 `3px` / `24px` / `50%` 三档，**全站 0 阴影**，层级只由 1px 发丝线表达
- 装饰：删除光晕、网格、暗角、噪点、粒子、光标光斑、3D 倾斜、渐变边框与扫光渐变
- 功能：保留亮 / 暗双模式（默认跟随系统），**移除 6 种强调色与 4 种背景换肤**
- 动效：时长统一到 200 / 300 / 400 / 500ms（循环类 800 / 1200ms），只动 transform / opacity / color
- 组件：按钮、卡片、标签、目录、页脚、命令面板、音乐播放器、课程块全部对齐新 token

## 1. Philosophy

**"把长文放在纸上。"**

Anthropic 的界面近乎纯排版：层级不靠阴影与装饰，而靠 1px 发丝线、留白与字体分工。

**Three pillars**：

1. **纸感画布** —— 纸白 `#f6f5f1` 而非纯白；暗色用冷黑 `#121418` 而非纯黑
2. **一个强调色** —— 朱砂 `#c82217`（暗色 `#F0A095`）只出现在高权重动作与 `::selection`，绝不铺面
3. **发丝线分层** —— 亮色 0 阴影、暗色 3 条面层阴影；0 毛玻璃、0 渐变，分隔由 1px 线与留白承担

## 2. Color Palette

### 2.1 亮色（`app/globals.css` 的 `:root` 现行值）

| Token | 值 | 角色 |
|---|---|---|
| `--color-canvas` | `#f6f5f1` | 页面底色 |
| `--color-surface` | `#f6f5f1` | 卡片 / 浮层 / 代码块面 |
| `--color-surface-raised` | `#edeae2` | 抬升面 |
| `--color-surface-2` | `#edeae2` | 浅底（hover、表头） |
| `--color-surface-3` | `#e6e2d8` | 更浅底（行内代码） |
| `--color-text-primary` | `#101010` | 标题 |
| `--color-text-prose` | `#161615` | 正文 |
| `--color-text-secondary` | `#55534e` | 次要文字 |
| `--color-text-muted` | `#696761` | 弱化文字 |
| `--color-text-faint` | `#696761` | 元信息 |
| `--color-text-inverse` | `#ffffff` | 反色面上的墨（`--on-accent`） |
| `--color-border-subtle` | `#d6d4cd` | 发丝分隔线 |
| `--color-border-default` | `#a9a7a0` | 卡片 / 输入框边框 |
| `--color-border-strong` | `#101010` | 强调边框 |
| `--color-primary` | `#c82217` | 唯一强调色（朱砂） |
| `--color-primary-hover` | `#a01810` | 悬停 / 按压 |
| `--color-primary-subtle` | `rgba(200, 34, 23, 0.07)` | 浅底（选中、标记） |
| `--color-success` | `#2f7a4f` | 成功 |
| `--color-warning` | `#a8631b` | 警告 |
| `--color-danger` | `#c82217` | 危险 |
| `--color-focus-ring` | `rgba(200, 34, 23, 0.5)` | 聚焦环 |
| `--color-overlay` | `#f6f5f1` | 吸顶条 / 浮层（**不透明**，不是半透明） |
| `--color-scrim` | `rgba(16, 16, 16, 0.32)` | 抽屉遮罩 |

### 2.2 暗色（`.dark` 现行值）

画布 `#121418`、面层 `#1B1E24` / `#252931` / `#2F343E`、文字 `#E6E8EC` / `#DADEE5` / `#B7BDC8` / `#A8AEB9` / `#9BA2AE`、反色墨 `#121418`、边框 `#2E333D` / `#454C59` / `#DADEE5`、强调 `#F0A095`（hover `#F5B3AA`、浅底 `rgba(240, 160, 149, 0.12)`）、success `#86D9A8` / warning `#E8C07A` / danger `#F2A1A1`、focus `rgba(240, 160, 149, 0.55)`、overlay `#1B1E24`、scrim `rgba(7, 9, 14, 0.62)`。暗色是**独立取值**的一整套，不是亮色的机械反相；`--on-accent` 跟着 `--color-text-inverse` 翻，暗色才是 6.08:1 而不是 3.05:1。

### 2.3 兼容别名层

既有组件读的是语义名（`--canvas` / `--ink` / `--line` / `--accent` 等），它们在本轮全部改为指向 DNA token 的**别名**。改名而不是改值：`--color-*` 与 `--canvas` 系列回答的是同一个问题，后者只是旧 API。

## 3. Typography

- **标题族 `--font-title`**：`Georgia, 'Songti SC', 'Source Han Serif SC', 'Noto Serif SC', 'SimSun', serif`，标题字重 900
- **正文族 `--font-serif`**：与 `--font-title` **字节相同**（同一个 Georgia + 宋体系），嗓音分工由字重与字号承担
- **界面族 `--font-sans`**：`-apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', system-ui, sans-serif`
- **等宽 `--font-mono`**：`'Cascadia Code', ui-monospace, 'SFMono-Regular', Consolas, Menlo, 'Courier New', monospace`，承担标签、元信息与代码
- **引语 `--font-kai`**：`'KaiTi', 'Kaiti SC', 'STKaiti', Georgia, serif`
- **全本机族，零下载**：第 6 轮起四族 Google Fonts 外链全部下线（`app/layout.tsx:90` 的注释 + CSP `font-src 'self' data:`），仓库里已无 `next/font` / `fonts.googleapis` / `Newsreader` / `Space Grotesk` 引用。
- **字重轴（历史）**：v5.3 第 14 轮曾按 400 / 500 / 600 / 650 / 700 五档 + 可变区间声明四族，并由 `ui-concepts/verify/fontwt.mjs` 守卫「每个真用到的 族 × 档 都有脸覆盖」。外链下线后该闸已无对象，且它不在 `npm run check` 的任何一步里 —— 本轮未重跑，不声称它仍绿。

| 档 | 值 | 用途 |
|---|---|---|
| display | 56px / 1.08 / 700 | 首页刊头 |
| h1 | 40px / 1.15 / 700 | 页面主标题 |
| h2 | 28px / 1.2 / 700 | 区块标题、文章小节 |
| h3 | 20px / 1.3 / 600 | 行标题、子标题 |
| h4 | 17px / 1.4 / 600 | 正文内最小标题 |
| lg | 18px / 1.7 | 导语 |
| body | 16px / 1.6 | 正文基准 |
| reading-sm | 15px | 阅读字号「小」 |
| sm | 14px | 控件、次要文字 |
| code | 13px / 1.7 | 代码 |
| caption | 12px / 1.5 | 说明文字 |
| eyebrow | 11px / 0.16em / 500 | 等宽小标 |

`[推断]`：DESIGN_DNA §4.2 明确「未观察到字号阶梯」，上表由 theme.css 基础层（`h1 40 / h2 28 / h3 20 / body 16`）与站点既有档位外推。

**中文行长**：§12.1 的 65–75 拉丁字符按 CJK 双宽折算为 34–40 全角，实现为 `.prose { max-width: var(--measure) }`（`--measure: 42em`，prose 18px 下 756px）。

### 3.1 字阶与嗓音现行基线（第 26 轮 ZL · 台账 §11.47）

上表为出处外推值，保留作历史；**现行生效字阶**以 `app/globals.css` 单层令牌为准（ZL 重写，色值承第 17 轮实测基线）：

| 档 | 值 | 用途 |
|---|---|---|
| display | 154px / 1.08 / 900 | 令牌档（clamp(40px, 8vw, 154px)）；**`.display` 当前无引用点**，首页刊头实际是 `.hero-h1`（clamp(58px, 9.5vw, 128px) / 1.08 / 900） |
| h1 | 62px / 1.2 / 900 | 页面主标题（clamp(34px, 4.6vw, 62px)） |
| h2 | 38px / 1.2 / 900 | 区块标题、文章小节（clamp(28px, 3vw, 38px)） |
| h3 | 22px / 1.35 / 700 | 行标题、子标题 |
| h4 | 17px / 1.5 / 600 | 正文内最小标题 |
| lg | 19px / 1.65–1.75 | 导语（宋体） |
| body | 16px / 1.7 | UI 正文基准 |
| prose | 18px / 1.85 | 长文阅读（attr-z4 INP 证据档，不动） |
| reading-sm | 16px | 阅读字号「小」 |
| sm | 14px | 控件、次要文字 |
| code | 14px / 1.7 | 代码 |
| caption | 13px / 1.5 | 说明文字 |
| eyebrow | 12px / 0.14em / 500 | mono 小标 |

- **嗓音分工**：标题族 `--font-title` 与正文族 `--font-serif` **字节相同**（`Georgia, 'Songti SC', 'Source Han Serif SC', 'Noto Serif SC', 'SimSun', serif`），分工由字重（标题 900 / 行标题 700）与字号承担；引语 `--font-kai`（KaiTi 系）、元信息 `--font-mono`（Cascadia Code 系）、界面 `--font-sans`（系统无衬线）。全本机族，零下载。
- **数字字形**：标题族与 `.font-serif` 翻 `lining-nums`（Georgia 旧式数字在展示字号下「40」读成「4o」）；正文保留旧式数字。
- **行长**：`--measure: 42em`（prose 18px 下 756px）。
- 字重档（历史）：400 / 500 / 600 / 650 / 700 曾由 `fontwt.mjs` 常驻闸守卫；外链四族下线后该闸已无对象，见本节上方「字重轴（历史）」。现行字重只由本机族自身的能力决定。

## 4. Spacing & Layout

- 基准单位 **4px**（§5.1）
- 微阶梯 **4 / 8 / 24**（§5.1 与 §12.4 自检）
- 区块节奏 **96 / 128 / 160px**（§1「区块间距目视 96–160px」与 §12.1「≥96px」）
- 中间档 `12 / 16 / 20 / 32 / 40 / 48 / 64`：与上面合计 `--space-4…160` 共 **13 档**（`app/globals.css` 的 `:root`）
- 容器 **1400px**（`--container-max`；台账已确认 1200px 是旧值）；断点 **896px** 为设计断点，`app/globals.css` 里的媒体查询断点是 `520 / 560 / 640 / 860 / 896 / 1023 / 1024 / 1100 / 1101 / 1280`，产物 CSS 里另有 Tailwind 的 `768`（`md:` 档）与 `1536`（container 2xl），合计 12 个

## 5. Shape & Motion

- 圆角：多档 `2 / 4 / 6 / 8 / 12 / 16 / 20 / 24px`（`--radius-2xs…3xl`）+ `9999px`（`--radius-pill`）+ `50%`（`--radius-full`）—— §7 / §14 的「3 / 24 / 50% 三档」已被后续轮次覆写
- 边框：`1px` 发丝线承担全部层级
- 阴影：亮色 **0 条**（`--shadow-*` 全是 `inset 0 0 0 1px` 发丝线，视觉等价无阴影）；暗色 **3 条**真阴影（`--shadow-card` / `--shadow-card-hover` / `--shadow-pop`，在 `.dark` 里）
- 渐变：不作为设计元素（§3.4 / §7）
- 动效时长：`200ms`（交互反馈）/ `300ms` / `400ms`（入场）/ `500ms`（大位移）；循环类 `800ms` / `1200ms`（§11.1）
- 缓动：`ease`、`cubic-bezier(0.16, 1, 0.3, 1)`（§11.1）
- 过渡属性：只动 `opacity` / `transform` / `color`（§12.4）
- 卡片 hover：`transform: scale(1.05)` + `200ms ease`（§8.3 原文配方，作用在封面图上）
- `prefers-reduced-motion`：全局守卫（§11.4 未观察到，属站点既有加分项，保留），视差不注册 ScrollTrigger

### 5.1 交互语汇（v5.1 增补）

时长只用 `200 / 300 / 400 / 500 / 800 / 1200ms`，缓动只用 `ease` 与 `cubic-bezier(0.16, 1, 0.3, 1)`，属性只动 `transform / opacity / color`（含 `border-color`、`background-color`）。

| 交互 | 时长 | 缓动 | 属性 |
| --- | --- | --- | --- |
| 悬停变色（文字、边框、底色） | 200ms | `ease` | `color` / `border-color` / `background-color` |
| 按下反馈 | 200ms | `ease` | `transform: scale(0.98)` |
| 下划线展开 | 200ms | `ease` | `transform: scaleX`（`transform-origin: left`） |
| 指示条滑动 | 300ms | `ease` | `transform: translateX` / `scaleY` |
| 浮层与抽屉进入 | 300ms | `--ease-out` | `transform` + `opacity` |
| 内容入场 | 400ms | `--ease-out` | `transform: translateY` + `opacity` |
| 大位移与图片渐显 | 400–500ms | `--ease-out` | `transform` / `opacity` |

基元（`app/globals.css` §9e）：`.pressable`、`.link-underline`、`.indicator-bar`（含 `.indicator-bar--lead`）、`.stagger`、`.media-fade`、`.field-rule`。

### 5.2 文档外签名动效（用户授权，逐条留档）

| 效果 | 约束 | 依据 |
| --- | --- | --- |
| 首页刊头滚动视差 | 位移封顶 `48px`（台账外推档）、只动 `transform`，`scrub` 驱动 | §12.2 允许自由变化；文档未描述滚动编排，故不冒充事实 |
| 封面与头像渐显 | `opacity 0→1`、400ms | §10「图像处理」为文档缺口；实现落在 §12.4 白名单内 |
| 列表分级入场 | 步进 40ms、单条 400ms、总窗口 ≤500ms | §9.1 只给区块顺序，未给入场编排 |

> 这三项在 `SPEC_LEDGER.md` §1.8.4 与 `README.md` 的假设清单里各有一条依据；审计脚本不会把它们报成「无解释的自创值」。
> **第 21 轮（ZK）起三项全部下线**：视差与分级入场随组件删除，封面渐显只剩头像 `media-fade`。本表留作历史依据。

### 5.3 滚动驱动与滚动条（第 21 轮增补 · 台账 §11.38–§11.41）

**阅读进度线走滚动驱动动画。** `.reading-progress__fill` 在 `@supports (animation-timeline: scroll())` + `prefers-reduced-motion: no-preference` 里挂 `animation: reading-progress-grow auto linear`，时间轴 `scroll(root block)` 必须写在简写**之后**（简写会把它重置回 `auto`）。进度与手指 1:1，不经 React。组件里的行内 `transform: scaleX(progress)` 保留作降级：CSS 动画在层叠里压过行内样式，支持时自动被盖掉、不支持时接管，不需要 JS 嗅探。

- **`linear` 在这里不是「缓动选错了」**：时间轴就是滚动位置本身，任何 ease 都会让进度滞后或超前于手指。纪律闸按选择器点名放行（`EXCEPT.ease['.reading-progress__fill'] = ['linear']`），并自证「每条例外都真被命中过」——没人命中的例外是死条文，会悄悄放宽闸的射程。
- 不用 `scroll-timeline-polyfill`（指南明确 DO NOT，且本站零新依赖）。
- 行内值仍量化到 1%：它同时喂 `aria-valuenow`，量化把滚动期间的重渲染封顶在 100 次。reduced-motion 下回到这条量化路，位置反馈还在。
- **两条路已在活体分开量过**（`reading-progress.mjs`，day-10 实测滚动范围 14131px）：支持档 computed `animation-timeline: scroll(root)`，每 35px 一步 scaleX 增量恒为 0.0025、12/12 步都在动、值不落在 1% 网格上；关掉 animation 的降级档与 reduced-motion 档都是 3/12 步动、每步 0.01、值全在网格上。三档 `role=progressbar` 都在、都真滚到底且 `aria-valuenow=100`。
- 量这条闸有两个坑：**步长要从实测滚动范围推**（取 range/400 ≈ 0.25%，才细于 1% 量化），写死像素值会让两条路看起来一样连续；**站点开了 `scroll-behavior: smooth`**，采样前必须归一成 `auto` 并用 `behavior:'instant'` 跳转，否则量到的是滚动动画的半路位置（第一版因此误报「滚到底只有 75%」，而 reduced-motion 档反而正常 —— 那个反差就是线索）。

**滚动条用标准属性，拇指对比度是量出来的。** `html { scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track) }` + `* { scrollbar-width: thin }`，令牌落在 `:root` 别名层：`--scrollbar-thumb: var(--faint)`、`--scrollbar-track: transparent`。

- 拇指**不能**用 `--line-strong`：它是画布上的发丝线，压在同一块画布上亮色 1.48:1、暗色 1.60:1，够不到 WCAG 1.4.11 的 3:1。换 `--faint` 后亮 **5.29:1**、暗 **6.73:1**（`scrollbar-contrast.mjs` 纯数学闸，注入回 `--line-strong` 时闸开口）。
- 轨道透明，所以拇指要同时压住轨道背后那层画布 —— 只比轨道是不够的。
- **两个属性的继承行为不一样，别当成一对。** Chrome 140 实测（空白页只写 `html` 也一样）：`scrollbar-color` 继承，`scrollbar-width` **不继承** —— body 与内层 `overflow:scroll` 容器的 computed 仍是 `auto`、占位 15px，而根是 thin 的 10px。只写 `html` 的话，代码块与长公式段落里冒出来的是比页面滚动条更粗的一根。所以 width 用 `*` 逐元素铺（特异性 0,0,0，`toc.tsx` 那枚 `[scrollbar-width:none]` 工具类照旧压过它），color 靠继承就够。
- 旧 `::-webkit-scrollbar` 配方整段包在 `@supports not (scrollbar-color: auto)` 里，只作降级。
- **量几何必须让滚动条真的占位。** Playwright 默认给 chromium 加 `--hide-scrollbars`，不摘掉它，`auto/thin/none` 三档 `clientWidth` 全等于视口宽，几何闸是空转的。摘掉后实测 auto 占 15px、thin 占 10px、none 0px，thin 让可用宽度 **+5px**（1280→1270 / 390→380 / 320→310），横向溢出 0、生效断点不漂移。全站 25 条路由 × 3 视图 × 明暗 = **150/150 组通过**。这也意味着**此前所有浏览器几何闸都是在比真实桌面 Chrome 宽 15px 的视口里量的**，窄屏结论要在这个环境下复核。
- **`*` 是通用选择器，所以铺之前先量了代价。** day-10 本来就在 INP 红线上，同构建配对 A/B（4 轮 × 2 变体 × 2 轮，位次轮换，16 行全自证通过）显示：**重样式次数 6、重排次数 1 在两档全部 16 行里完全一致**，通用选择器没增加失效或布局趟数；INP 两轮都是出厂态不比摘掉规则贵。第一轮重样式低约 8ms，但第二轮在安静轮次里两档交错分不开，所以只说「量不出代价」，不说「省了多少」。

**强调面上的墨必须跟着模式翻。** `--on-accent: var(--color-text-inverse)`（亮 `#ffffff` / 暗 `#141311`），不再钉死白色。强调色本身在两档是不同明暗的陶土（亮 `#b4442f` 深 / 暗 `#e0755f` 浅），字色若不跟着翻，暗色就是白压浅陶土 **3.05:1**，够不到 AA 的 4.5。改后暗色 **6.08:1**、亮色两档一字未变（5.51 / 7.83）。

- 选 `--color-text-inverse` 不是随便找个深色：它的语义就是「反色面上的墨」，且此前全仓声明了 6 次却从未被消费。改这一枚即兜住全部消费者，**零新增写死色**；`components/**` 与 `app/**` 里 `text-white` / `color:#fff` 零命中，没有绕过令牌的漏网。
- **「写了 `color: var(--on-accent)`」不等于「最终生效」。** `.btn-primary` 在 `@layer components` 里写了 on-accent，但两条**未分层**规则把它改写成 `background: var(--ink); color: var(--canvas)` —— 未分层压过分层，与特异性无关。只扫声明就会把它算进覆盖，拿强调色那一档去替一个刷墨色的按钮背书。声明闸因此加了后置覆盖检测（宁可少声称覆盖，也不放假绿），渲染闸只量真刷强调色的三处控件，并自证「量到的底色 == `--color-primary`」。
- **悬停档要单独量，但别声称量到了不存在的东西。** `contrast.mjs` 是报告探针，不 hover、也没有 exit 逻辑（印 624 条低于 AA 仍退出 0，`rc=0` 不构成通过）。新开的 `accent-render.mjs` 对三处控件做 hover 前后对照，实测 **6 行全部「悬停未换底」**：真渲染出来的缺陷只有静止态。更差的 2.38:1 悬停档只存在于 `.btn-accent:hover`，而 `.btn-accent` 在 tsx 里零使用者（歌单播放器已下线），是死 CSS —— 所以那一档属**潜在契约修复**，不是已渲染缺陷修复。`.btn-accent` 与同遗留的 `.song-row` 已在 ZC 收口时下线（台账 §11.36 收口补记），悬停基准仍由声明侧闸显式保留。
- 两道闸都有注入自证：`ACCENT_INJECT=1` 把 `--on-accent` 钉回 `#ffffff`，声明闸 rc=1 并精确咬出 3.05 与 2.38，与浏览器调查探针量到的 3.05 是同一个数。
- Shiki 三条亮色语法色（3.26 / 4.27 / 4.49）仍是已知边界：要动就得写死新色，越过令牌纪律。**不声称全站 AA 全绿。**

**含公式块的选择器改用构建期打标。** `.prose p.has-math` 等七条取代原来的 `:has(.katex)`，类由 `components/mdx-content.tsx` 的零依赖 rehype 插件 `rehypeMathBlocks` 在构建期打。`:has()` 要在后代变化时向上失效，day-10 的 7404 个 KaTeX 后代让一次字号切换触发 ~45 次重样式 / 5 次重排；换类后 ~15 次 / 1 次，INP 368→323ms。特异性同为 (0,2,1)，声明一字未动。等价由 `mathclass.mjs` 对全部 92 个含公式页逐元素比对守住（2750 个命中块，漏标/多标一个就 FAIL）。

- 遍历必须穿过非 element 节点：MDX 的 `<details>` 在 hast 里是 `mdxJsxFlowElement`，按 `type === 'element'` 过滤会跳过整棵子树 —— 第一版就这么漏了 229 个块。
- `overflow-y: clip` 与 `overflow-x: auto` 同用时**计算值是 `hidden`**（CSS Overflow 规定），不是 clip。结果一样不出纵向滚动条，但它确实成了滚动容器。
- containment（`contain: layout style paint`）在同一页实测**无效**：两轮 INP 与基线持平、重排反而更差。它治局部变化，治不了全局字号切换。

### 5.4 开本与栏线（第 26 轮 ZL · 视觉层推倒重写 · 台账 §11.47）

用户裁定「视觉层推倒 + 简洁风·新版面」：`app/globals.css` 从 2974 行七层历史覆写重写为单层令牌 + 一套新版面；`lib/` / `content/` / `proxy/` 与全部 DOM 契约不动。嗓音与色值不变，换的是**开本**：

- **形状（已被后续轮次覆写）**：ZL 当时把 `--radius-xs…3xl` 全归 `0`（方角）、`pill 9999` 只留语义保留位；现行令牌已是多档 `2 / 4 / 6 / 8 / 12 / 16 / 20 / 24px`（见 §5）。本条留作历史，**不要再按它把圆角归 0**。
- **刊头**：eyebrow mono → 黑体大题 → 宋体导语 → **出版数据栏**（`.editorial__meta-line` 夹在 1px line-strong 与 1px line 之间）→ `.editorial__rule` 双细线（2px 墨 + 隔 3px 发丝线）。
- **栏线**：≥901px `.editorial__side` 通高 `border-left: 1px line-strong` + `padding-left: 40px`，主侧栏由竖线分开而非空白；侧栏 `padding-top: 60px` 使首块题头与主栏 folio 头光学对齐。≤900px 单栏、竖线摘除。
- **挂码**：索引行 `display: grid` 44px 外沿栏（窄屏 32px）挂 mono 页码 `.editorial__folio`，与标题顶对齐、随悬停转朱砂；标签行坐第二行右栏。
- **folio 章节头**：2px 墨线压顶 + 黑体题 + `.head-rule` 延伸发丝线 + 右端入口；`.section-title::before` 与 `.prose h2::before` 同用朱砂方印。
- **控件反馈**：方角发丝线，只换色不位移——`btn-primary` 墨底纸字→hover 次墨；`btn-secondary` / `apple-copy-btn` →hover 墨色翻白；分页当前项与筛选 pressed 墨底；chip/capsule/side-tag/share-tool 换色 + 边框转朱砂。
- **留白节奏**：刊头 pb 32、节 pt 48、索引行 26/28（compact 16/18）；首屏 900px 容两条完整文章行。
- **承继不动**：17 个 @keyframes、两处纪律例外（range 渐变轨 / reading-progress linear）、reduce 一处收口（含颜色反馈保留与 VT 伪元素点名）、print、scrollbar、has-math 构建期打标、Shiki 双主题、首字下沉、楷体引语、主题圆形揭示、跨文档 VT。
- **证据**：build/check rc=0；纪律闸 17 keyframes / 0 违规 / 例外全命中；七闸（zc-verify / narrow-overflow / fontwt / noscript / mathclass / batchy / sweep2）全绿；`zl-interact.mjs` 28/28（悬停换色、主题两段揭示、抽屉焦点归还、订阅剪贴板真值、收藏闭环、代码复制、搜索、reduce 颜色反馈）；截图目检明暗 × 1440/390。

### 5.5 首屏的人与入口（第 27 轮 ZM · 对照缺陷 D1–D5 · 台账 §11.48）

七站参照实测对照后补齐「首屏见人、入口可承诺」：

- **方印锚点**：`.editorial__seal` 刊头右端朱砂方印「志」，72px / 楷体 40px（≤640px 48 / 26），`--color-primary` 底 `--on-accent` 字随模式翻；aria-hidden、不可选。刊头 flex 化（main flex:1 min-width:0），pb 24。
- **主笔与署名**：计量行首格 `作者名 主笔`；侧栏关于本站 `.side-about__name`（title 族 15/700）首行立名。
- **⌘K 契约**：header 全局 Meta/Ctrl+K——站外 push `/search`、站内聚焦搜索输入框（`startsWith` 兼容 trailingSlash）。三处键帽（页头 kbd / 搜索页说明行 / 搜索页输入行 kbd）随平台切文案：Mac 是 ⌘K、其它是 Ctrl K。平台判断写在 `app/layout.tsx` 的 head 预置脚本里，首帧前给 `<html>` 打上 `is-mac`；两套变体都渲染，由 `app/globals.css` 的 `.kbd-mac` / `.kbd-other` 选面 —— 放进组件里等水合再翻面，Mac 上会先闪一帧 Ctrl K（台账 §11.100）。⌘ 一律用内联 SVG（`IconCommand`），不靠字体兜底（§11.98 / §11.102）。关掉 JS 时没有 `is-mac`，三处都显示 Ctrl K。
- **文末订阅**：`.post-subscribe` 复用 SubscribeCard，相关文章与评论之间；line-strong 顶线 + pt 22，h2 15/700 title 族。
- **密度**：索引行 18/20、摘要单行 clamp、节 32/8、head pt 10、tags mt 10；首屏 900px 完整 2 起头 3（superseding §5.4 的行 26/28 与刊头 pb 32）。
- **CSP**：style-src 增 `https://giscus.app`（client.js 往父文档注 default.css，不放行整条被拒）。
- **证据**：见台账 §11.48（zm-interact 33/33、七闸、纪律 0 违规、明暗 × 1440/390 目检）。

### 5.6 阅读秩序与可见性（第 28 轮 · 对照缺陷 D-01…D-54 · 台账 §11.64–§11.67）

- **进度条可见性**：`.reading-progress` 必须落在 `--nav-h` 之下（`top: var(--nav-h)`）。它的 `z-index` 在 `<main>` 的 `relative z-10` 层叠上下文内不生效，任何「调大 z-index」的修法都是错的。
- **阅读轴**：文章页 ≥1280px 的正文左边缘 = 280（目录）+ 64（gap）= 344px；文末的上下篇 / 相关文章 / 评论必须与正文同轴（都在 `.pwrap` 第二列内）。`.pmeta`（巨字标题）保持通栏。
- **锚点补偿**：`scroll-padding-top` 必须 ≥ 吸顶元件底边。<1280px 有章节条 → `calc(var(--nav-h) + var(--nav-rule) + var(--chapter-bar-h) + 16px)`；≥1280px 无章节条 → `calc(var(--nav-h) + var(--nav-rule) + 24px)`。`use-toc-spy.ts` 的 `ACTIVE_LINE` 必须与这条保持同源。
- **吸顶偏移与页头同源**：任何 `sticky` 的 `top` 都写成 `calc(var(--nav-h) + …)`，不许写死像素（归档月份列曾是 `top-[90px]`）。
- **列表行的维度可点性**：分类 / 系列 / 标签三个维度在 `.a-tax` 里必须同为 Link 或同为不可点，不允许「两个能点一个不能」。无分类时渲染弱化态，不复用 `.a-cat` 的强调样式。
- **筛选空态**：零命中的筛选按钮必须 `disabled`，且列表区必须有「没找到」文案，不允许出现「筛选条还在、列表空了」的无反馈状态。
- **标题层级**：空态与栏头的标题必须接得上 h1 —— 站内 7 处 `EmptyState` 上方都只有 `PageMasthead` 的 h1（各自的 h2 在兄弟分支里），所以 `EmptyState` 默认渲染 `h2`；上方已有 h2 的新场景显式传 `as="h3"`。
- **面包屑**：凡带 `PageMasthead` 的页面都要传 `breadcrumb`（末项为当前页、不带 href）。整块标 `data-pagefind-ignore` —— 它在 `<main data-pagefind-body>` 里，不排除会把「首页 / 分类 / …」灌进搜索索引。
- **动效档位**：`animate-*` 类必须在 `app/globals.css` 有同名自定义定义，不允许落 Tailwind 默认（`spin` 1s linear / `pulse` 2s ease-in-out 都越档）。`scripts/ui-discipline.mjs` 的 `TW_MOVE_RE` 已纳入 `animate` 前缀。
- **打印**：任何 `position: fixed` 的控件必须带 print 规则点名的类名，或带 `data-js-only`。
- **证据**：见台账 §11.64–§11.67。

## 6. Components

| 组件 | 变体 | 状态 | 关键 token |
|---|---|---|---|
| `.btn-primary` | 实心 | hover 变 `--color-primary-hover`、active `scale(.98)`、disabled `opacity .45` | `--radius-xs`, `--duration-fast` |
| `.btn-secondary` | 描边 | `height: 40px`；hover 描边转强调色 + `--color-primary-subtle` 浅底、active `scale(.98)`、disabled `opacity .45` | `--line-strong` |
| `.btn-ghost` | 无框 | hover 转 `--ink` + `--surface-2`、active `scale(.98)`、disabled `opacity .45` | `--muted` |
| `.surface` / `.surface-hover` | 卡片 / 行 | hover 换 `--surface-2` 与 `--line-strong` | `--radius-xs` |
| `.overlay` | 吸顶条 / 浮层 | `--color-overlay` 亮暗都是**不透明色**（`#f6f5f1` / `#1B1E24`），不是半透明；带 `--shadow-pop`（暗色是真阴影）与 `--radius-lg` | `--color-overlay` |
| `.chip` | 标签胶囊 | hover 转强调色描边与文字、active `scale(.98)`；圆角是 `--radius-xs`，**不是** `--radius-pill` | `--radius-xs` |
| `.pressable` | 通用按下态 | active `scale(.98)`（200ms） | `--duration-fast` |
| `.link-underline` | 单行链接 | hover / focus-visible 下划线 `scaleX(0→1)` | `--color-primary` |
| `.indicator-bar`（含 `--lead`） | 导航 / 目录 / 面板选中项 | 当前项 `scaleY(0→1)`（300ms） | `--color-primary` |
| `.media-fade` | 头像等真实图片 | `.is-loaded` 时 `opacity 0→1` | `--duration-slow` |
| `.field-rule` | 下划线式输入行 | `:focus-within` 线色转强调色、光标同色 | `--color-primary` |
| `.feature-row__link` | 首页文章行 | 单栏文字，hover / focus-visible 只换标题色 | `--accent-text`, `--duration-fast` |
| `.editorial__meta-line` | 刊头计量行 | mono 小字、次要色，`time` 用墨色 | `--font-mono`, `--text-caption`, `--muted` |
| `.prose` | 阅读面 | 链接下划线转实并抬升偏移、引用块 2px 强调色左线、表格发丝线 | `--measure` |

**封面已整体下线（Batch ZK， superseding ZI）。** ZI 把三张 AI 渲染封面换成排字图版
（`typographic-cover`），ZK 进一步把排字图版也删了：它与标题文字重复，读者从图上
读不到任何新信息。文章页、首页行、索引行现在都是纯文字。OG 分享图仍是
`ui-concepts/verify/og-card.mjs` 的排字渲染（1200×630 PNG，同款字体栈与令牌色值），
不是生成式素材。`lib/covers.ts` 依旧是锁定死代码（台账 §11.44）。

聚焦环：`2px solid var(--color-primary)` + `offset 2px`（§3.1 的 `--color-focus-ring` 用于按钮与滑块的柔化环）。

## 7. Do's and Don'ts

### Do

- 一切颜色走 CSS 变量；`--color-*` 是文档值，语义别名指向它
- 层级用 1px 发丝线与留白表达
- 强调色只出现在高权重动作、链接与 `::selection`
- 图标一律 `@tabler/icons-react`，全站禁 emoji（`npm run check:emoji` 守卫）
- 亮暗双模式保持一致的信息层级

### Don't

- 不用冷白或纯白画布，不用纯黑正文
- 不用蓝紫科技配色、不用渐变、不用毛玻璃、不用发光、不用投影
- 不用无理由的大圆角：圆角档位是 `2 / 4 / 6 / 8 / 12 / 16 / 20 / 24px` + `9999` + `50%`，不许出现档外值
- 不引入第二个强调色（金色高光已并入陶土橙）
- 不再引入换色 / 换背景轴（v5.0 已移除该功能）

## 8. Responsive Behavior

- **断点**：`896px` 为设计断点（§6.1）；`app/globals.css` 里是 `520 / 560 / 640 / 860 / 896 / 1023 / 1024 / 1100 / 1101 / 1280`，产物 CSS 另有 Tailwind 的 `768`（`md:` 档）与 `1536`（container 2xl）；1280 起文章 / 课时页的侧栏目录展开
- **收拢策略**：896px 以下导航收进抽屉（300ms 滑入）；索引台账由网格降为单列；文章页侧栏目录折叠为可展开块
- **触控目标**：控件高 40px；行内控件用 `padding` 扩到 24px 下限；不因动效收紧命中区。**页面级导航控件（分页）本轮例外提到 44px**（台账 §11.66），这不是全面达标 —— 44px AAA 线仍未达
- **阅读面**：正文窄栏（`--measure` 42em）在窄屏自然收缩为满宽
- **图片**：封面 `object-fit: cover`；文章索引行的封面预览钉在序号栏（`row-cover`），不跟手
- **课程体系图版**：≥640px 用 SVG 编排图，<640px 换成同一份数据的 HTML 清单（SVG 缩到 360px 宽时字号会掉到 7px，那不是可读的图）

## 9. Agent Prompt Guide

给后续 AI 代理的最短提示（复制即可生成同风格界面）：

- 画布 `#f6f5f1`、正文 `#161615`、标题 `#101010`、唯一强调色 `#c82217`（暗色 `#F0A095`）、发丝线 `#d6d4cd` / `#a9a7a0`；暗色画布 `#121418`、面层 `#1B1E24`
- 标题族与正文族**同值**（`Georgia, 'Songti SC', 'Source Han Serif SC', 'Noto Serif SC', 'SimSun', serif`），分工靠字重与字号；界面用系统无衬线；元信息用 `Cascadia Code` 系等宽。**全本机族，零下载**
- 圆角多档 `2 / 4 / 6 / 8 / 12 / 16 / 20 / 24px` + `9999` + `50%`；亮色 0 阴影、暗色 3 条面层阴影；层级一律用 1px 发丝线与留白表达
- 动效只动 `transform / opacity / color`；时长 `200/300/400/500ms`（循环类 `800/1200ms`）；缓动 `ease` 或 `cubic-bezier(.16, 1, .3, 1)`
- 可点元素必须三态齐全（hover / focus-visible / active），并优先复用基元：`.pressable`、`.link-underline`、`.indicator-bar`、`.stagger`、`.media-fade`、`.field-rule`、`[data-spotlight='row']`
- 列表一律用台账行（`Ledger` / `LedgerRow`），不用封面卡：全站索引、相关文章、项目、标签都是同一种行语汇
- 禁项：渐变、毛玻璃、发光、投影、第二强调色、emoji（`npm run check:emoji` 守卫）

## 10. 出处与校验

| 内容 | 文件 |
|---|---|
| 规格台账（来源 + 置信度 + 缺口 + 冲突裁决） | `SPEC_LEDGER.md` |
| 审计基线（机器可读 token） | `SPEC_LEDGER.tokens.json` |
| 机器比对报告（自创值 / 未落地 token / 间距 / 状态） | `AUDIT.md` |
| 本轮改动台账（文档依据 → 缺口 → 落地） | `DESIGN-DNA-UPGRADE.md` |
| 交付与运行说明 | `README.md` |

### Modern Web Guidance

依据仓库：[GoogleChrome/modern-web-guidance](https://github.com/GoogleChrome/modern-web-guidance)（配套源仓库 modern-web-guidance-src）。209 篇指南索引存于 `ui-concepts/mwg-guides.txt`；以下六篇于 2026-11-16 / 11-17 经 raw.githubusercontent.com 逐字取回并落地，其余篇目未应用、不声称覆盖。引文为原文逐字摘录。

- **`performance/identify-inp-causes`**（Batch ZE，台账 §11.36）——「Use `script.forcedStyleAndLayoutDuration` on `PerformanceScriptTiming` for synchronous forced style and layout work inside scripts.」本机 Playwright Chromium 140 的 LoAF 不暴露 `styleDuration` / `layoutDuration` 分量，`vitals.mjs:144-172` 按指南该条落回合并值，风格/几何拆分改由 CDP 累计计数差承担；`attr-ze.mjs:77` 用同一字段归因强制重排脚本。指南的拆分判据（「high style duration points to expensive CSS selector matching … high layout duration points to expensive geometry calculations」）是 ZF 三侧归因的口径来源。
- **`visual-design/customize-scrollbar-color-and-thickness`**（Batch ZE + ZG，台账 §11.38 / §11.41）——「Choose a thumb color with a contrast ratio of at least 3:1 against the track color … (WCAG 1.4.11 Non-text Contrast).」落地为 `globals.css:350-361`：`html` 上 `scrollbar-color: var(--scrollbar-thumb) var(--scrollbar-track)` + `@supports not (scrollbar-color: auto)` 的 WebKit 回退，拇指对比度由 `scrollbar-contrast.mjs` 闸守卫（含注入自证）。指南未提及的一点由 ZG 实测补上：Chrome 140 上 `scrollbar-color` 继承而 `scrollbar-width` **不继承**，故 `*{scrollbar-width:thin}` 显式铺开，几何闸量具同步修正。
- **`ui-atoms/scroll-progress-indicator`**（Batch ZE，台账 §11.39）——「**DO** use the correct declaration order: When using the `animation` shorthand property, declare `animation-timeline` *after* it to prevent the shorthand from resetting the timeline.」落地为 `globals.css:3664-3676`：`@supports (animation-timeline: scroll())` 内 `animation: reading-progress-grow auto linear` 后置 `animation-timeline: scroll(root block)`，keyframes 只动 `scaleX(0→1)`；按指南「DO respect user preferences」整段包在 `prefers-reduced-motion: no-preference` 里，不支持/减动态时落回组件行内 transform（1% 粒度），位置反馈不丢。
- **`ui-behaviors/motion`**（动效纪律的独立佐证 + Batch ZJ 补一处真差距）——「Prefer to animate `opacity` and `transform` … to ensure animations stay on the compositor thread.」与「Keep non-motion transitions (such as `color` or `background-color` changes on links and buttons) enabled; only dampen or disable spatial movement, scaling, rotation, or persistent animations.」本站「只动 transform/opacity/color」先于该指南存在；但减动态主块（`globals.css:1802-1847`）原先通用清零把**颜色过渡一起掐掉**，与指南第二句不符——ZJ 在 reduce 档对 `a, button, .pressable, .link-underline` 恢复 color/background-color/border-color/text-decoration-color 四系 200ms 过渡（`!important` 压过后段点名的 `transition:none`），空间位移仍归零；`vt.mjs` 实测 reduce 档计算值四系 0.2s 且不含 transform。阅读进度的 no-preference opting-in 写法亦与指南「Opt in to motion」一节一致。
- **`visual-design/typography`**（Batch ZJ，台账 §11.45）——「Use `text-wrap: pretty` for long-form body text (paragraphs, blockquotes, etc.)」与「Use `text-wrap: balance` or `text-wrap: pretty` deliberately, **DO NOT** apply it on `*` as it does have a performance cost.」落地为 `globals.css:792-800`：`@supports (text-wrap: pretty)` 内只点名 `.prose p / .prose li / .editorial__intro / .lead-md`；`.prose h2/h3` 补 balance（headline-like），既有三处 balance 落点（h1 / `.heading-1` / `.editorial__title`）均无外框，符合同篇「Avoid `text-wrap: balance` on elements with a visible box」。同轮考察的 CJK `text-autospace` 实测为 no-op：content 全库汉英相邻无空格计数 0（作者已手工加空格），不引入。
- **`ui-behaviors/directional-navigation-transitions`**（Batch ZJ，台账 §11.45）——「For best performance, animate position changes using the `transform` property … `opacity` is generally performant as well」与减动态处方「`::view-transition-group(root) { animation: none !important; }`」。方向性滑动是 SPA `startViewTransition(types)` 的语汇；本站静态导出为 MPA，取同源跨文档交叉淡入：`globals.css:3685-3699` 的 `@view-transition { navigation: auto; }` + old/new root 只动 opacity / translateY(8px)，200/300ms 令牌档；reduce 主块对 group/old/new 逐条归零（伪元素树不吃通用选择器）。覆盖边界实测登记：站内 Link 是 App Router 软导航（文档不换），跨文档过渡只覆盖硬导航（刷新/地址栏/站外返回），软导航保留既有入场序列；Next `experimental.viewTransition` 依赖 React `unstable_ViewTransition`，本机 React 19.0 不导出该组件，启用即运行时错误，故不启用。`vt.mjs` 以 `pagereveal.viewTransition` + `finished` 耗时实测：默认档 312ms 真播放、reduce 档 12ms 立即交接。
