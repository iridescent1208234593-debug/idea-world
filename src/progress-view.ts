import { resources, collections, collectionOf } from './resources'
import { assessment, progressOf, stages } from './progress'
import { domains, type Domain, type Idea } from './model'
import { browse, allPeriods } from './browse'
import { eraKeys } from './epochs'
import { topic } from './catalog'
import { layout, summarize, outcomes, periodOf } from './flows'
import './progress.css'
import { esc, external, icon } from './ui'
import { formatYear } from './corpus'
import { index } from './workspace'
import projects from '../content/research-projects.json'

type Project = (typeof projects)[keyof typeof projects]
const teams = new Map<string, Project>(Object.entries(projects))

export function statusMark(n: Idea) {
  const category = collectionOf(n.id)
  if (category) return `<b class="status-mark" style="--tint:#28776a">${collections[category]}</b>`
  const key = progressOf(n)
  return key === 'unknown'
    ? ''
    : `<b class="status-mark" style="--tint:${stages[key].color}">${stages[key].label}</b>`
}

export function progressNote(n: Idea) {
  const info = assessment(n)
  const { key, url, by, basis, result, limit } = info
  if (key === 'unknown')
    return '<details class="not-assessed"><summary>进展待核实</summary><p>' + esc(limit) + '</p></details>'
  const project = teams.get(n.id)
  const related = new Set(info.requires)
  const steps = [...related].flatMap((id) => index.byId.get(id) ?? [])
  return `<section class="progress-note" style="--tint:${stages[key].color}">
 <div>${statusMark(n)}${n.year !== undefined ? '<time>' + formatYear(n.year) + ' · 图谱年代' + '</time>' : ''}</div>
 <p>${esc(result)}</p>
 ${by ? '<small>' + esc(by) + '</small>' : ''}
 ${project ? `<section><small>${esc(project.team)}</small>${external(project.url, esc(project.project) + ' ' + icon('ArrowUpRight', 14))}<p>${esc(project.note)}</p></section>` : ''}
 <p class="limits">${esc(limit)}</p>
 ${key === 'future' ? `<h4>前置技术</h4>${steps.length ? steps.map((s) => `<button data-id="${esc(s.id)}">${esc(s.title)} ${icon('ChevronRight', 14)}</button>`).join('') : '<small>图谱尚未记录前置技术。</small>'}` : ''}
 ${url ? external(url, esc(basis) + ' ' + icon('ArrowUpRight', 13), 'progress-basis') : esc(basis)}
 </section>`
}

const rowNames: Record<string, string> = {
  ...allPeriods,
  ...Object.fromEntries(domains.map((d) => [d, topic[d].label])),
}
const fmt = (n: number) => n.toLocaleString('en-US')
const picks = [
  'pt-world-wide-web',
  'clean-energy',
  'ht-ai-weather-models',
  'ht-seasonal-energy-storage',
  'ht-permanent-mars-base',
]
function feature(n: Idea) {
  return picks.includes(n.id) ? 0 : teams.has(n.id) ? 1 : assessment(n).basis.startsWith('专题') ? 2 : 3
}

function readingList(nodes: Idea[], active: string) {
  const ranked = nodes.slice().sort((a, b) => feature(a) - feature(b))
  const first = new Map(outcomes.map((key) => [key, ranked.find((n) => progressOf(n) === key)]))
  const featured = [...new Set([...first.values(), ...ranked].filter((n): n is Idea => !!n))].slice(0, 5)
  return featured
    .map((n) => {
      const stage = stages[progressOf(n)]
      const subtitle =
        teams.get(n.id)?.project || (n.year != null ? formatYear(n.year) : topic[n.domain].label)
      return `<button data-id="${esc(n.id)}" aria-current="${active === n.id}" style="--tint:${stage.color}">
      <span><small>${stage.label}</small>　${esc(subtitle)}</span>
      <strong>${esc(n.title)}</strong>${icon('ArrowUpRight', 16)}
    </button>`
    })
    .join('')
}

export function progressView(domain: Domain | null, active: string) {
  const temporal = browse.axis === 'era'
  const row = temporal ? browse.era : domain
  const rows = temporal ? [...eraKeys, 'undated'] : domains
  const { streams, unknown } = summarize(
    index.data.nodes.filter((n) => !resources.has(n.id)),
    temporal,
  )
  const stage = outcomes.find((s) => s === browse.stage)
  const total = streams.reduce((n, s) => n + s.nodes.length, 0)
  const selected = streams
    .filter((s) => (!row || s.row === row) && (!stage || s.key === stage))
    .flatMap((s) => s.nodes)
  const unseen = unknown.filter((n) =>
    temporal ? !row || periodOf(n) === row : !row || n.domain === row,
  ).length
  const title = [row && rowNames[row], stage && stages[stage].label].filter(Boolean).join(' · ')
  const chart = layout(streams, rows)
    .map(({ row: id, key, nodes, a, b, width }) => {
      const d = `M0 ${a} C272 ${a} 310 ${b} 600 ${b} v${width} C310 ${b + width} 272 ${a + width} 0 ${a + width} Z`
      const tip = rowNames[id] + ' · ' + stages[key].label + '　' + fmt(nodes.length) + ' 条'
      const highlight = (!row || row === id) && (!stage || key === stage)
      return `<path data-row="${id}" data-stage="${key}" data-tip="${tip}" d="${d}" class="${highlight ? 'lit' : 'dim'}" fill="url(#stream-${key})"/>`
    })
    .join('')
  const names = rows
    .map((id) => {
      const n = streams
        .filter((s) => s.row === id && (!stage || s.key === stage))
        .reduce((v, s) => v + s.nodes.length, 0)
      return `<button data-row="${id}" aria-pressed="${id === row}" data-tip="${rowNames[id]} · ${stage ? stages[stage].label : '已标注进展'}　${n} 条" ${n || row === id ? '' : 'disabled'}>
      <span>${rowNames[id]}</span><small>${fmt(n)}</small></button>`
    })
    .join('')
  const labels = outcomes
    .map((key) => {
      const { color, label, description } = stages[key]
      const n = streams
        .filter((s) => s.key === key && (!row || s.row === row))
        .reduce((v, s) => v + s.nodes.length, 0)
      return `<button data-stage="${key}" style="--tint:${color}" aria-pressed="${key === stage}" data-tip="${description}" ${n || stage === key ? '' : 'disabled'}>
      <strong>${label}</strong><small>${fmt(n)}</small></button>`
    })
    .join('')
  return `<article class="page flow-page" aria-label="进展图谱">
  <div class="flow-body">
    <section class="flow-main">
      <div class="flow-heading">
        <div><h1>进展图谱</h1><p>已标注 ${fmt(total)} 条　·　${index.data.nodes.length.toLocaleString('en-US')} 条记录</p></div>
        <div class="flow-tabs" role="group" aria-label="进展分组"><button data-axis="" aria-pressed="${!temporal}">按学科</button><button data-axis="era" aria-pressed="${temporal}">按年代</button></div>
      </div>
      <div class="streams">
        <div class="stream-rows">${names}</div>
        <svg viewBox="0 0 600 600" preserveAspectRatio="none" aria-hidden="true"><defs>
          ${outcomes.map((key) => `<linearGradient id="stream-${key}"><stop stop-color="${stages[key].color}" stop-opacity=".57"/><stop offset=".48" stop-color="${stages[key].color}" stop-opacity=".7"/><stop offset="1" stop-color="${stages[key].color}"/></linearGradient>`).join('')}
        </defs>${chart}</svg>
        <div class="stream-stages">${labels}</div>
      </div>
      <div class="flow-caption"><span>选择${temporal ? '年代' : '学科'}或进展查看条目 · 线宽取条目数的平方根</span>
        <button data-drill="unknown">待核实 ${fmt(unseen)} ${icon('ArrowUpRight', 14)}</button>
      </div>
    </section>
    <section class="flow-side" aria-label="进展选读">
      <div class="flow-selection"><h2>${title || '进展选读'}</h2>${title ? '<button data-clear="flow">重置</button>' : ''}</div>
      <div class="flow-reading">${readingList(selected, active) || '<p>此处还没有已标注的记录。</p>'}</div>
      <button class="flow-visit" data-drill="list" ${selected.length ? '' : 'disabled'}>在点子库查看 ${fmt(selected.length)} 条 ${icon('ArrowRight', 16)}</button>
    </section>
  </div>
  </article>`
}

export function attachFlows(view: HTMLElement, select: (row: string, stage: string) => void) {
  const chart = view.querySelector<HTMLElement>('.streams')!
  const paths = chart.querySelectorAll<SVGPathElement>('path[data-row]')
  const legend = view.querySelector<HTMLElement>('.flow-caption span')!
  const initial = legend.textContent
  function highlight(el?: HTMLElement | SVGPathElement) {
    const { row, stage, tip } = el?.dataset ?? {}
    for (const p of paths) {
      const hit = (!row || p.dataset.row === row) && (!stage || p.dataset.stage === stage)
      p.classList.toggle('focused', !!el && hit)
      p.classList.toggle('muted', !!el && !hit)
    }
    legend.textContent = tip || initial
  }
  for (const el of chart.querySelectorAll<HTMLElement | SVGPathElement>('[data-tip]')) {
    if (el.matches(':disabled')) continue
    el.addEventListener('pointerenter', () => highlight(el))
    el.addEventListener('pointerleave', () => highlight())
    el.addEventListener('focus', () => highlight(el))
    el.addEventListener('blur', () => highlight())
  }
  for (const p of paths) p.addEventListener('click', () => select(p.dataset.row!, p.dataset.stage!))
}
