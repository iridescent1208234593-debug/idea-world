import { browse, historical, stageSelect } from './browse'
import { topic } from './catalog'
import { formatYear, providers } from './corpus'
import { era, eraKeys, periods } from './epochs'
import { lineage, type Link } from './lineage'
import { disciplines, hues, webTrail } from './boughs'
import type { Domain, Idea } from './model'
import { esc, icon, options } from './ui'
import { index } from './workspace'
import './tree.css'

const num = (v: number) => v.toLocaleString('zh-CN')
const date = (n: Idea) => formatYear(n.year!)
const label = (n: Idea) => topic[n.domain].label

function step(n: Idea) {
  return `<button data-id="${n.id}" style="--hue:${hues[n.domain]}">
   <small>${date(n)}</small><span>${esc(n.title)}</span>${icon('ChevronRight', 14)}</button>`
}

function routes(examples: Link[], chain: Link[], trail: boolean) {
  if (trail) {
    const steps = [chain[0].before, ...chain.map((e) => e.after)]
    const span = chain.reduce((total, e) => total + e.span, 0)
    return `<button class="tree-return" data-trail="">${icon('ArrowLeft', 14)} 跨学科路线</button>
     <h2>从玻璃到万维网</h2>
     <p>${num(span)} 年 · ${new Set(steps.map((n) => n.domain)).size} 个学科</p>
     <div class="tree-steps">${steps.map((n) => step(n)).join('')}</div>`
  }
  return `<h2>${icon('GitBranch', 17)} 跨学科路线</h2>
  <div class="tree-examples">
  ${chain.length ? `<button data-trail="web"><small>${date(chain[0].before)} — ${date(chain.at(-1)!.after)}</small><strong>从玻璃到万维网 ${icon('ArrowUpRight', 16)}</strong></button>` : ''}
  ${examples
    .filter((e) => !chain.includes(e))
    .map(
      (e) => `<button data-id="${e.after.id}" data-from="${e.before.id}">
    <small>${date(e.before)} — ${date(e.after)} · ${num(e.span)} 年</small>
    <strong>${esc(e.before.title)} ${icon('ArrowRight', 15)} ${esc(e.after.title)}</strong>
  </button>`,
    )
    .join('')}</div>`
}

function selection(nodes: Idea[], byId: Map<string, Link[]>, domain: Domain | null) {
  const items = nodes
    .slice()
    .sort((a, b) => (byId.get(b.id)?.length || 0) - (byId.get(a.id)?.length || 0))
    .slice(0, 6)
  return `<h2>${items.length ? (domain ? topic[domain].label : periods[browse.era] || '筛选结果') : '这个范围暂无带年份的记录'}</h2>
  ${items.length ? '<p>按前置和后续关系数选读</p>' : ''}
  <div class="tree-steps">${items
    .sort((a, b) => a.year! - b.year!)
    .map((n) => step(n))
    .join('')}</div>
  ${items.length ? `<button data-time-view="timeline" class="tree-list">查阅年表 · ${num(nodes.length)} ${icon('ArrowRight', 15)}</button>` : '<button data-drill="progress" class="tree-list">查看未标年进展 ' + icon('ArrowRight', 15) + '</button>'}`
}

function connectionList(id: string, focus: Link[], related: Link[]) {
  if (!focus.length) return ''
  const rows = (links: Link[]) =>
    links
      .map(({ before, after, span }) => {
        const earlier = id === after.id,
          other = earlier ? before : after
        return `<button data-id="${other.id}">
      <small>${earlier ? '前置' : '后续'} · ${label(other)} · ${span ? '相隔 ' + num(span) + ' 年' : '同年'}</small>
      <span>${date(other)}　${esc(other.title)} ${icon('ChevronRight', 14)}</span></button>`
      })
      .join('')
  const rest = related.filter((link) => !focus.includes(link))
  return `<section class="tree-context"><h3>${icon('GitBranch', 16)} 年代与学科</h3>
    ${rows(focus)}
    ${rest.length ? `<details><summary>其余 ${rest.length} 条前置与后续</summary>${rows(rest)}</details>` : ''}
  </section>`
}

export function worldTree(domain: Domain | null, active: string, showWeb: boolean, from: string) {
  const nodes = historical(null, '')
  const { byId, examples } = lineage(nodes, index.data.edges)
  const chain = webTrail(byId)
  const selected = nodes.filter(
    (n) => (!domain || domain === n.domain) && (!browse.era || era(n.year!) === browse.era),
  )
  const filtered = !!(domain || browse.era || browse.q || browse.feed || browse.stage)
  const trail = showWeb && !filtered && chain.length > 0
  const related = byId.get(active) ?? []
  const priorities = related.filter(
    (l) => l.before.id === from || l.after.id === from || (trail && chain.includes(l)),
  )
  // Always leave room for both directions on a busy branch.
  const focus = [
    ...new Set([
      ...priorities,
      ...related.filter((l) => l.before.id === active).slice(0, 1),
      ...related.filter((l) => l.after.id === active).slice(0, 1),
      ...related.filter((l) => examples.includes(l)),
      ...related,
    ]),
  ].slice(0, 4)
  const source =
    browse.feed === 'native' ? '点子世界原创' : providers[browse.feed as keyof typeof providers]?.[0]
  const note = [source, browse.group, browse.q].filter(Boolean).join(' · ')
  const periodCounts = new Map<string, number>(),
    domainCounts = new Map<Domain, number>()
  for (const n of nodes) {
    const key = era(n.year!)
    if (!domain || domain === n.domain) periodCounts.set(key, (periodCounts.get(key) || 0) + 1)
    if (!browse.era || browse.era === key) domainCounts.set(n.domain, (domainCounts.get(n.domain) || 0) + 1)
  }
  const top = Math.max(1, ...periodCounts.values())
  const content = `<div class="tree-field">
    <section class="tree-index">
      <div class="tree-title"><h1>文明世界树</h1>
      <p aria-live="polite">${num(selected.length)} 条记录　·　${new Set(selected.map((n) => n.domain)).size} 个学科</p>
      <small class="tree-direction">年代由内向外 · 分段刻度</small></div>
      ${filtered ? `<button data-clear="all" aria-label="清除筛选" class="tree-clear">${icon('X', 14)} <span>${esc(note || '清除筛选')}</span></button>` : ''}
      <div class="tree-scale"><h2>时间由内向外</h2>
        ${eraKeys
          .map((key, i) => {
            const count = periodCounts.get(key) || 0
            return `<button data-era="${key}" aria-pressed="${key === browse.era}" style="--bar:${(count / top) * 100}%">
          <i>0${i + 1}</i><span>${periods[key]}</span><b>${num(count)}</b></button>`
          })
          .join('')}
      </div>
      <select class="tree-period" data-browse="era" aria-label="年代">${options(periods, browse.era)}</select>
      <div class="tree-progress">${stageSelect()}<button data-drill="progress">含未标年 ${icon('ArrowUpRight', 13)}</button></div>
    </section>
    <div class="tree-stage">
      <canvas tabindex="0" aria-label="文明世界树，七圈年代由内向外，方向键平移，加减键缩放。可切换年表逐条查阅。"></canvas>
      ${disciplines
        .map(
          (
            d,
          ) => `<button data-domain="${domain === d ? '' : d}" data-branch="${d}" style="--hue:${hues[d]}" aria-pressed="${domain === d}" aria-label="${topic[d].label}，${domainCounts.get(d) || 0} 条记录">
      <span>${topic[d].label}</span><small>${num(domainCounts.get(d) || 0)}</small></button>`,
        )
        .join('')}
      <div class="tree-tip" hidden></div>
    </div>
    ${active ? '' : `<section class="tree-stories">${filtered ? selection(selected, byId, domain) : routes(examples, chain, trail)}</section>`}
   </div>
   <div class="tree-key"><span>分段年轮 · 史前年代为估值</span><span>点选记录查看前置与后续</span></div>
   <div class="map-controls"><button aria-label="缩小" data-do="out">${icon('Minus')}</button>
     <button id="percent" data-do="fit" aria-label="重置缩放">100%</button>
     <button aria-label="放大" data-do="in">${icon('Plus')}</button><i></i><button aria-label="切换全屏" data-do="fullscreen">${icon('Maximize', 16)}</button>
   </div>`
  return {
    content,
    context: connectionList(active, focus, related),
    nodes,
    domain,
    active,
    byId,
    chain,
    focus,
    trail,
    period: browse.era,
  }
}
export type Tree = ReturnType<typeof worldTree>
