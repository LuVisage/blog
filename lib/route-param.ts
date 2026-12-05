/**
 * 静态导出的动态路由参数到页面里仍是百分号编码的。
 *
 * Next 把 generateStaticParams 里的「AI Agent」写成 /categories/AI%20Agent/，
 * 页面拿到的 `params.category` 就是「AI%20Agent」——直接拿去和文章 frontmatter
 * 比对会一条都对不上。分类 / 标签 / 系列详情页此前因此整片 404：名字带空格或汉字的
 * 16 条路由一条都命中不了，只有纯 ASCII 的那 18 条侥幸能用。
 *
 * 放在这里而不是各页面各写一遍：三个详情页必须用同一套解码口径。
 */
export function decodeRouteParam(value: string): string {
  try {
    return decodeURIComponent(value)
  } catch {
    // 名字里真带一个裸 % 时 decodeURIComponent 会抛：原样返回，别把整页打挂。
    return value
  }
}
