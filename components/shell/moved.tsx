import Link from 'next/link'
import { basePathUrl } from '@/lib/constants'

/**
 * 并入 /about 的旧路由：留一个静态跳转页，外链不至于 404。
 * 纯静态站没有服务端，301 只能靠 meta refresh；它不依赖 JS，
 * 同时给一条看得见的链接兜底（浏览器禁用自动跳转时还能点）。
 */
export function Moved({ anchor, label }: { anchor: string; label: string }) {
  // 站点是 trailingSlash: true：地址必须带尾斜杠，锚点写在斜杠之后。
  const target = `${basePathUrl('/about/')}#${anchor}`

  return (
    <div className="font-sans" data-pagefind-ignore>
      <meta httpEquiv="refresh" content={`0; url=${target}`} />
      <p className="pt-8 text-[15px] leading-[1.8] text-ds-ink-2">
        「{label}」已并入{' '}
        <Link href={`/about/#${anchor}`} className="text-ds-accent-text underline underline-offset-[3px]">
          关于
        </Link>
        。
      </p>
    </div>
  )
}
