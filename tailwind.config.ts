import type { Config } from 'tailwindcss'
import typography from '@tailwindcss/typography'

/**
 * Tailwind 只承担字体族、圆角与「动效工具类落到站内档位」这三件事，其余视觉语言全部
 * 住在 app/globals.css 的 DNA token 层（口径见 SPEC_LEDGER §1）。
 *
 * 第 17 轮（§11.33/§11.34）回炉：serif 工具类不再别名到黑体展示栈。它的用处全是
 * 标题与站名（font-serif + font-bold），因此指向 --font-title（拉丁 Georgia + 汉字黑体），
 * 与正文的 --font-serif（拉丁 Georgia + 汉字宋体）分工：标题黑体、正文宋体。
 * borderRadius 按同心阶梯落在 6/8/12/16/20/24px，与 globals.css 的 --radius-* 一致；
 * 存量组件里的 rounded-lg / xl / 2xl 因此一起落到对应外圈半径，不必逐个改写。
 *
 * 第 14 轮（§11.26）：`transition-colors` 一类工具类在组件里有 76 处，而 config 从没
 * 管过动效 —— Tailwind 默认给的是 150ms + cubic-bezier(0.4,0,0.2,1)，两个都不在站内
 * 档位（200/300/400/500/800/1200ms、--ease/--ease-out）里，`transition` 简写的属性表
 * 还包含 box-shadow / filter / backdrop-filter。在这里一次性对齐比逐处补 duration-*
 * 更可靠：默认值改的是「语言」，补 class 改的是「句子」，句子还会再写错。
 */
const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
    './content/**/*.{md,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"SF Pro Text"', '"Helvetica Neue"', '"PingFang SC"', '"Microsoft YaHei"', 'system-ui', 'sans-serif'],
        serif: ['var(--font-title)'],
        // 第 9 步（§11.97）：原先写死 ui-monospace / SFMono / JetBrains Mono / Menlo / monospace，
        // 这四款 Windows 一款都没有，兜底 monospace 在 zh-CN 页面下解析成 NSimSun（新宋体），
        // 而 NSimSun 没有 U+2318（⌘），页头键帽于是再退到 Cambria Math —— 同一个 ⌘K 由两套
        // 回退字体拼出来，字形不搭且几乎无间距，看着像字符重叠。改为直接吃 globals.css 的
        // --font-mono 令牌（'Cascadia Code', ui-monospace, 'SFMono-Regular', Consolas, Menlo,
        // 'Courier New', monospace），与代码块同一套栈；macOS / Linux 的栈序不变。
        mono: ['var(--font-mono)'],
      },
      // 新设计系统（重构方案 v1）的色板：值全在 app/ds.css 的 --ds-* 令牌里，
      // 这里只做映射，组件里不出现色号（scripts/ui-discipline.mjs R5）。
      colors: {
        ds: {
          canvas: 'var(--ds-canvas)',
          surface: 'var(--ds-surface)',
          'surface-2': 'var(--ds-surface-2)',
          ink: 'var(--ds-ink)',
          'ink-2': 'var(--ds-ink-2)',
          'ink-3': 'var(--ds-ink-3)',
          line: 'var(--ds-line)',
          'line-strong': 'var(--ds-line-strong)',
          accent: 'var(--ds-accent)',
          'accent-text': 'var(--ds-accent-text)',
          'accent-soft': 'var(--ds-accent-soft)',
          'on-accent': 'var(--ds-on-accent)',
          scrim: 'var(--ds-scrim)',
        },
      },
      maxWidth: {
        measure: 'var(--ds-measure)',
      },
      // 浮层投影：值在 app/globals.css 的 --shadow-ds-pop（亮 / 暗各一条），这里只做映射。
      // 组件里写 shadow-[var(--shadow-ds-pop)] 会被 Tailwind 当成「阴影颜色」
      // （编译成 --tw-shadow-color，box-shadow 落空），所以必须走具名档。
      boxShadow: {
        'ds-pop': 'var(--shadow-ds-pop)',
      },
      // 同心圆角：外框 12 / 内块 8 / 控件 6 / 微件 4，与 globals.css 的
      // --radius-* 同一阶梯；rounded-full 不覆写，头像与圆形揭示仍是正圆。
      // ds-1/2/3 是新设计系统的三档（4 / 8 / 12），与旧阶梯并存、互不覆盖。
      borderRadius: {
        none: '0',
        sm: '6px',
        DEFAULT: '6px',
        md: '8px',
        lg: '12px',
        xl: '16px',
        '2xl': '20px',
        '3xl': '24px',
        'ds-1': 'var(--ds-r-1)',
        'ds-2': 'var(--ds-r-2)',
        'ds-3': 'var(--ds-r-3)',
      },
      // 与 globals.css 的 --duration-fast/base/slow 同一套档位；不带 duration-* 的
      // transition-* 工具类因此落进 200ms 而不是 Tailwind 的 150ms。
      transitionDuration: {
        DEFAULT: '200ms',
        '400': '400ms',
        '800': '800ms',
        '1200': '1200ms',
      },
      transitionTimingFunction: {
        DEFAULT: 'ease',
        out: 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      // 简写 `transition` 的属性表里去掉 box-shadow / filter / backdrop-filter：
      // 投影与滤镜是逐帧重绘，站内只让 transform / opacity / color 系插值。
      transitionProperty: {
        DEFAULT:
          'color, background-color, border-color, text-decoration-color, fill, stroke, opacity, transform',
      },
    },
  },
  plugins: [typography],
}

export default config
