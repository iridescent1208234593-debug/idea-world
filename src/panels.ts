import { resources, collectionCounts } from './resources'
import { resourceNote } from './resource-view'
import { dated, chooseProvider, historical, paging, pageOf, feedNotes, dossier } from './browse'
import { provenance, formatYear, sourceCounts } from './corpus'
import { kinds, topic, relations, references } from './catalog'
import { esc, icon, external } from './ui'
import type { Idea, Domain, Edge } from './model'
import { nodePicker, verbs, heading } from './editor'
import { type Change } from './contributions'
import { index, records, loadProblem } from './workspace'
import { progressNote, statusMark } from './progress-view'

export function changeTarget(c: Change) {
  switch (c.action) {
    case 'revise':
      return c.target
    case 'link':
      return c.edge.from
    case 'evidence':
      return c.evidence.targets[0]
    default:
      return c.id
  }
}
function historyRow(c: Change) {
  const title = 'idea' in c ? c.idea.title : c.action === 'evidence' ? c.evidence.title : c.edge.reason
  return `<div class="change">
   <button data-id="${changeTarget(c)}"><small>${verbs[c.action]} · ${esc(c.author || '匿名')} · ${esc(new Date(c.createdAt).toLocaleString('zh-CN', { hour12: false }))}</small>
   <strong>${esc(title)}</strong></button>
   <button class="ghost" data-preview="${c.id}">预览提案 ${icon('ArrowUpRight', 15)}</button>
 </div>`
}
export function contributions() {
  return `<article class="page work"><div class="heading"><h1>我的贡献 <small>${records.length}</small></h1><div class="inline">
 <button class="ghost" data-do="import">${icon('Upload')}导入</button>
 <button class="ghost" data-do="export" ${!records.length && !loadProblem ? 'disabled' : ''}>${icon('Download')}导出 JSON</button>
 </div></div><p>保存在当前浏览器。导出文件包含全部本地记录及署名，分享前请核对隐私。</p>
 ${loadProblem ? `<p role="alert">${loadProblem}</p>` : ''}
 ${
   records.length
     ? `<div class="changes">${records.slice().reverse().map(historyRow).join('')}</div><button class="ghost" data-do="undo">${icon('Undo2')}撤销最后一条记录</button>`
     : `<div class="empty">${icon('GitBranch', 36)}<h2>还没有本地贡献</h2><p>选中图谱中的点子，就能分叉方案、修订或补充证据。</p><button class="primary" data-page="map">探索图谱 ${icon('ArrowRight')}</button></div>`
 }
 </article>`
}

export function row(n: Idea, full = false) {
  const { color, label } = topic[n.domain]
  return `<button class="result" data-id="${n.id}" style="--color:${color}">
 <i class="dot"></i><span><strong>${esc(n.title)}</strong>
 ${full ? `<p>${statusMark(n)}${esc(n.summary.split('\n')[0])}</p>` : ''}</span>
 <small>${label} · ${kinds[n.kind]}</small>${icon('ChevronRight', 16)}</button>`
}
export function timeline(filter: Domain | null) {
  const nodes = historical(filter)
  return `<article class="page chronicle"><div class="heading"><h1>文明时间线 <small>${nodes.length}</small></h1></div>
   <p>按来源标注的年份排序。史前年代含估值，奖项按授奖年排列。</p>
   <div class="db-refine">${chooseProvider(true)}${paging(nodes.length)}</div>
   <div class="history-lines">${
     pageOf(nodes)
       .map((n) => `<div><time>${formatYear(n.year!)}</time>${row(n, true)}</div>`)
       .join('') || '<p>本次筛选下暂无带年份的条目。</p>'
   }</div></article>`
}
const reverse = {
  subgoal_of: '子目标',
  depends_on: '作为前提',
  derived_from: '衍生方案',
  alternative_to: '替代方案',
  related_to: '相关',
  classified_as: '下属条目',
}
function edgeText(edge: Edge, origin: string) {
  return edge.from === origin ? relations[edge.type] : reverse[edge.type]
}

export function detail(n: Idea, tab: string, page: string, context = '') {
  const { color, label } = topic[n.domain],
    sources = index.sources(n.id).slice().reverse(),
    edges = index.links(n.id).slice().reverse()
  const history = records
    .filter(
      (c) =>
        changeTarget(c) === n.id ||
        (c.action === 'evidence' && c.evidence.targets.includes(n.id)) ||
        (c.action === 'fork' && c.parents.includes(n.id)) ||
        (c.action === 'link' && c.edge.to === n.id),
    )
    .reverse()
  // Keep user links and research connections above the broad browsing categories.
  const priority = (e: Edge) =>
    e.type === 'classified_as' ? (e.reason.startsWith('OpenAlex') ? 2 : 3) : e.type === 'depends_on' ? 1 : 0
  edges.sort((a, b) => priority(a) - priority(b))
  const refs = provenance.get(n.id)
  const year = page === 'timeline' || page === 'tree' ? dated(n).year : n.year
  const tabs = {
    idea: resources.has(n.id) ? '资源' : refs ? '条目' : '构想',
    links: '关联 ' + edges.length,
    evidence: '证据 ' + sources.length,
    log: '记录 ' + history.length,
  }
  const lab = ['solar-mismatch', 'demand-shift', 'community-battery', 'clean-energy'].includes(n.id)
  let body = ''
  if (tab === 'idea') {
    body = refs
      ? dossier(n, refs)
      : `<p>${esc(n.summary)}</p>
   <section class="prompt"><h3>${icon('CircleHelp')}待验证问题</h3><p>${esc(n.question)}</p></section>
   <section><h3>${icon('Focus')}最小验证步骤</h3><p>${esc(n.test)}</p></section>
   ${lab ? `<button data-do="lab" class="lab">${icon('SlidersHorizontal')} 试一试光伏移峰实验 ${icon('ArrowUpRight')}</button>` : ''}
   <div class="tags">${n.tags.map((tag) => `<button data-search="${esc(tag)}"># ${esc(tag)}</button>`).join('')}</div>
   <div class="inline">${resources.has(n.id) ? '' : `<button class="ghost" data-edit="revise">${icon('Pencil')}修订</button>`}<button class="ghost" data-edit="link">${icon('Link2')}关联点子</button><button class="ghost" data-do="path">${icon('Route')}找路径</button></div>`
  } else if (tab === 'links') {
    body =
      `<button class="ghost" data-edit="link">${icon('Link2')}关联点子</button>` +
      paging(edges.length, 'links') +
      pageOf(edges, 'links')
        .map((e) => {
          const other = index.byId.get(e.from === n.id ? e.to : e.from)!
          return `<button class="link-card" data-id="${other.id}"><small style="color:${topic[other.domain].color}">${edgeText(e, n.id)} · ${topic[other.domain].label}</small><strong>${esc(other.title)} ${icon('ArrowRight', 15)}</strong><p>${esc(e.reason)}</p></button>`
        })
        .join('')
  } else if (tab === 'evidence') {
    body =
      '<p class="hint">链接与实验记录可供查证。收录不代表结论已经验证。</p>' +
      sources
        .map(
          (e) => `<section class="ref">
    <small>${references[e.kind]} · ${esc(e.license || '仅引用，许可待核对')}</small>
    ${external(e.url, esc(e.title) + ' ' + icon('ArrowUpRight', 16))}<p>${esc(e.note)}</p>
    <div class="tags">${e.targets
      .filter((t) => t !== n.id)
      .map((t) => `<button data-id="${t}">${esc(index.byId.get(t)?.title)}</button>`)
      .join('')}</div>
    </section>`,
        )
        .join('')
  } else {
    body =
      history.map(historyRow).join('') +
      (/^local-[a-f0-9]{32}$/.test(n.id)
        ? ''
        : refs || resources.has(n.id)
          ? '<p class="hint">开放数据 · open-2026-12</p>'
          : '<p class="hint">初始图谱 · atlas-0.2</p>')
  }
  return `<aside class="detail" style="--color:${color}" aria-label="点子详情">
    <div class="topline"><span><i class="dot"></i>${label}　/　${kinds[n.kind]}${year !== undefined ? ' · ' + formatYear(year) : ''}</span>
    <div class="inline">${page !== 'map' ? '<button class="square" data-do="locate" title="在图谱定位" aria-label="在图谱定位">' + icon('Orbit') + '</button>' : ''}<button class="square" data-do="share" aria-label="复制点子链接或查看 ID">${icon('Link2')}</button><button class="square" data-do="close" aria-label="关闭详情">${icon('X', 20)}</button></div></div>
    <h2>${esc(n.title)}</h2>
    <div class="detail-tabs">${Object.entries(tabs)
      .map(([k, v]) => `<button data-tab="${k}" class="${tab === k ? 'on' : ''}">${v}</button>`)
      .join('')}</div>
    <div class="detail-body">${tab === 'idea' ? context + (resources.has(n.id) ? '' : progressNote(n)) + resourceNote(n.id) : ''}${body}</div>
    <footer><button data-edit="fork" class="primary">${icon('GitFork')}分叉方案</button><button data-edit="evidence" class="ghost">${icon('FilePlus2')}补充证据</button></footer>
 </aside>`
}
export function routes(start: string, end: string) {
  const path = index.path(start, end)
  return `${heading('查找关联路径')}<div class="pair route-select">${nodePicker('start', start)}${nodePicker('end', end)}</div>
 <p class="hint">沿已有关系双向查找最短路径。${path.length ? '途经 ' + (path.length - 1) + ' 条关系，不表示因果。' : '暂时没有相连的路径。'}</p>
 <div class="route-list">${path
   .map((n, i) => {
     const prev = path[i - 1],
       edge = prev ? index.links(prev.id).find((e) => e.from === n.id || e.to === n.id) : null
     return (
       (edge ? `<p><b>${edgeText(edge, prev.id)}</b>　${esc(edge.reason)}</p>` : '') +
       `<button data-id="${n.id}"><i class="dot" style="--color:${topic[n.domain].color}"></i>${esc(n.title)} ${icon('ArrowUpRight', 15)}</button>`
     )
   })
   .join('')}</div>`
}

export function library(filter: Domain | null, category: string) {
  const sources = index.data.evidence.filter((e) =>
    e.targets.some((t) => !filter || filter === index.byId.get(t)?.domain),
  )
  const items = sources.filter((e) =>
    category === 'other' ? e.kind !== 'implementation' && e.kind !== 'reference' : e.kind === category,
  )
  const tabs = { implementation: '项目与实现', reference: '参考资料', other: '实验与证据', feeds: '开放数据' }
  return `<article class="page library"><div class="heading"><h1>项目与资料 <small>${category === 'feeds' ? sourceCounts.size + collectionCounts.size : items.length}</small></h1>
 <div class="tabs">${Object.entries(tabs)
   .map(([k, v]) => `<button data-source-kind="${k}" class="${k === category ? 'on' : ''}">${v}</button>`)
   .join('')}</div></div>
 <button class="open-frontier" data-page="frontier">${icon('Orbit')} 未来星图 · 三维浏览 ${resources.size.toLocaleString('zh-CN')} 个研究资源 ${icon('ArrowUpRight', 15)}</button>
 ${category === 'feeds' ? feedNotes() : '<p>点击相关条目进入详情。外部项目与资料按各自许可使用。</p>' + paging(items.length)}
 ${
   category === 'feeds'
     ? ''
     : pageOf(items)
         .map(
           (
             e,
           ) => `<section class="ref"><small>${esc(new URL(e.url).hostname)} · ${esc(e.license || '仅引用，许可待核对')}</small>
 ${external(e.url, esc(e.title) + ' ' + icon('ArrowUpRight', 16))}
 <p>${esc(e.note)}</p>
 <div class="tags">${e.targets.map((id) => `<button data-id="${id}">${icon('Orbit', 14)} ${esc(index.byId.get(id)?.title)}</button>`).join('')}</div>
 </section>`,
         )
         .join('') || '<div class="empty">本分类还没有记录。可以从清洁能源普及进入光伏实验。</div>'
 }</article>`
}
