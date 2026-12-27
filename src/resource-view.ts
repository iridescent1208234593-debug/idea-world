import {
  collections,
  collectionCounts,
  collectionOf,
  linkedResources,
  resources,
  type Resource,
} from './resources'
import { primary } from './corpus'
import { index } from './workspace'
import { esc, external, icon } from './ui'

const number = new Intl.NumberFormat('zh-CN', { maximumSignificantDigits: 5 })

export function trend(r: Resource) {
  if (!r.series?.length) return ''
  const values = r.series
  const first = values[0][0],
    [year, latest] = values.at(-1)!
  const low = Math.min(...values.map((v) => v[1])),
    high = Math.max(...values.map((v) => v[1]))
  const x = (yr: number) => 6 + (288 * (yr - first)) / Math.max(1, year - first)
  const y = (v: number) => (high === low ? 44 : 76 - (66 * (v - low)) / (high - low))
  const line = values
    .map(
      ([yr, v], i) =>
        (i && values[i - 1][0] === yr - 1 ? 'L' : 'M') + x(yr).toFixed(2) + ' ' + y(v).toFixed(2),
    )
    .join(' ')
  const caption = '全球 · ' + year + ' 年 · ' + number.format(latest) + ' ' + r.unit
  return `<section class="observations">
 <small>世界银行　/　全球 WLD　·　${values.length} 年有记录</small>
 <div><b>${number.format(latest)}</b> ${esc(r.unit)}　·　${year} 年</div>
 <svg viewBox="0 0 300 90" role="img" aria-label="${esc(caption)}">
 <path d="M6 10H294 M6 43H294 M6 76H294" stroke="currentColor" opacity=".15" fill="none"/>
 <path d="${line}" fill="none" stroke="currentColor" stroke-width="1.8"/>
 ${values.map(([yr, v]) => `<circle cx="${x(yr)}" cy="${y(v)}" r="${yr === year ? 3.5 : 1.7}" fill="currentColor"><title>${yr}　${v}</title></circle>`).join('')}
 </svg>
 <div class="extent"><span>${first} 年</span><span>${number.format(low)} – ${number.format(high)}</span><span>${year} 年</span></div>
 <details><summary>查看各年原值 · 缺年断线</summary>
 <table><thead><tr><th>年份</th><th>${esc(r.unit)}</th></tr></thead><tbody>${values
   .slice()
   .reverse()
   .map(([yr, v]) => `<tr><td>${yr}</td><td>${v}</td></tr>`)
   .join('')}</tbody></table></details></section>`
}

export function resourceNote(id: string) {
  const r = resources.get(id)
  if (!r) {
    const linked = linkedResources.get(id)
    if (!linked?.length) return ''
    const rd = collectionOf(linked[0].id) === 'rd'
    const sample = linked.slice(0, 4)
    return `<section class="resource-links">
   <h3>${rd ? '同学科仓储' : '研究资源'} · ${linked.length}</h3>
   ${sample.map((s) => `<button data-id="${s.id}"><span>${esc(index.byId.get(s.id)?.title)}</span><small>${collections[collectionOf(s.id)!]}</small></button>`).join('')}
   <button data-aim="${esc(id)}">${icon('Orbit')} 在未来星图中展开 ${icon('ArrowUpRight')}</button></section>`
  }
  const group = collectionOf(id)!
  const labels = { db: '访问数据库', sw: '打开代码仓库', rd: '查看 re3data 条目', wb: '查看指标来源' }
  return `<section class="resource-source"><small>${esc(r.by)}</small>
 <div>${external(r.url, labels[group] + icon('ArrowUpRight', 14))} ${r.citation && r.citation !== r.url ? external(r.citation, '来源说明' + icon('ArrowUpRight', 14)) : ''}</div>
 <small>${esc(r.license)}</small></section>${trend(r)}
 <section class="resource-links"><h3>${group === 'rd' ? '学科入口' : '用于哪些问题'}</h3>
 ${r.links.map((l) => `<button data-id="${esc(primary(l.id))}">${esc(index.byId.get(primary(l.id))?.title)} ${icon('ChevronRight', 14)}</button><small>${esc(l.reason)}</small>`).join('')}</section>`
}

export function resourceFeeds() {
  const notes = {
    db: '领域数据入口，许可按各库说明',
    sw: '开源科学软件，代码许可见项目仓库',
    wb: '世界银行 WDI 全球年度序列，注明各指标来源',
    rd: 're3data 目录元数据采用 CC0，库内数据另行授权',
  }
  return (
    '<div class="feeds resource-feeds">' +
    [...collectionCounts]
      .map(
        ([k, size]) =>
          `<section><button data-feed="${k}">${collections[k]} ${icon('ArrowUpRight', 15)}</button><small>${size} 条 · ${notes[k]}</small><p><button data-aim="${k}">${icon('Orbit', 15)} 三维浏览</button></p></section>`,
      )
      .join('') +
    '</div>'
  )
}
