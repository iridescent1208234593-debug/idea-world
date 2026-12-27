import './database.css'
import { chooseProvider, pageOf, paging, scope as selectScope, browse, inScope, dated } from './browse'
import { statusMark } from './progress-view'
import { kinds, topic } from './catalog'
import { domains, type Domain, type Idea, type Kind } from './model'
import { esc, icon } from './ui'
import { index } from './workspace'

const columns = {
  title: '点子',
  domain: '领域',
  kind: '类型',
  links: '直接关联',
  evidence: '证据',
}
type Column = keyof typeof columns
type Entry = { idea: Idea; links: number; evidence: number }
const symbols = {
  topic: 'BookOpen',
  vision: 'Globe',
  problem: 'CircleHelp',
  method: 'SlidersHorizontal',
  milestone: 'CalendarRange',
} as const
const typeOrder = Object.keys(kinds) as Kind[]
const names = new Intl.Collator('zh-CN', { numeric: true })
let column: Column = 'domain'
let descending = false

export function sortBy(key: string) {
  if (!Object.hasOwn(columns, key)) return
  descending = key === column ? !descending : key === 'links' || key === 'evidence'
  column = key as Column
}

function compare(a: Entry, b: Entry) {
  switch (column) {
    case 'title':
      return names.compare(a.idea.title, b.idea.title)
    case 'domain':
      return domains.indexOf(a.idea.domain) - domains.indexOf(b.idea.domain)
    case 'kind':
      return typeOrder.indexOf(a.idea.kind) - typeOrder.indexOf(b.idea.kind)
    default:
      return a[column] - b[column]
  }
}

function columnButton([key, label]: [string, string]) {
  const active = column === key
  const direction = active ? (descending ? '降序' : '升序') : ''
  const help = key === 'evidence' ? '，含参考资料和项目' : ''
  return `<button data-sort="${key}" aria-pressed="${active}"
    aria-label="按${label}排序${direction ? '，当前' + direction : ''}"
    title="${label}${help}" class="${(active ? descending : key === 'links' || key === 'evidence') ? 'db-desc' : ''}">
    <span>${key === 'links' ? '<span class="db-wide">直接</span>关联' : label}</span>
    <i aria-hidden="true"></i>
  </button>`
}

function item({ idea: n, links, evidence }: Entry, selected: string, boundary: boolean) {
  const { color, label } = topic[n.domain]
  return `<button class="db-row${boundary ? ' db-break' : ''}" data-id="${esc(n.id)}"
      aria-current="${n.id === selected}" aria-describedby="summary-${esc(n.id)}"
      aria-label="${esc(n.title)}，${label}，${kinds[n.kind]}，${links} 条关联，${evidence} 项证据">
    <span class="db-idea">
      <strong>${esc(n.title)}</strong>
      <span id="summary-${esc(n.id)}">${statusMark(n)}${esc(n.summary)}</span>
    </span>
    <span class="db-domain"><i style="background:${color}"></i>${label}</span>
    <span class="db-kind">${icon(symbols[n.kind], 15)}${kinds[n.kind]}</span>
    <span class="db-number" title="直接关联">${icon('Link2', 14)}${links}</span>
    <span class="db-number" title="证据与资料">${icon('FileText', 14)}${evidence}</span>
  </button>`
}

export function database(filter: Domain | null, kind: Kind | '', selected: string): string {
  const { nodes, edges, evidence } = index.data
  const scope = selectScope(filter).filter((n) => inScope(dated(n)))
  const entries = new Map<string, Entry>()
  for (const idea of scope) {
    if (!kind || kind === idea.kind) entries.set(idea.id, { idea, links: 0, evidence: 0 })
  }

  // Include connections outside the active filter, as in the detail panel.
  for (const { from, to } of edges) {
    const start = entries.get(from)
    const end = entries.get(to)
    if (start) start.links++
    if (end) end.links++
  }
  for (const source of evidence) {
    for (const id of source.targets) {
      const entry = entries.get(id)
      if (entry) entry.evidence++
    }
  }

  const rows = [...entries.values()]
  if (!browse.q || column !== 'domain') rows.sort((a, b) => (descending ? compare(b, a) : compare(a, b)))
  const tabs = Object.entries({ '': '全部', ...kinds }).map(([key, label]) => {
    const count = key ? scope.filter((n) => n.kind === key).length : scope.length
    return `<button data-kind="${key}" aria-pressed="${key === kind}">${label}<span>${count}</span></button>`
  })
  const shown = pageOf(rows)
  const body = shown.map((entry, i) =>
    item(entry, selected, column === 'domain' && i > 0 && entry.idea.domain !== shown[i - 1].idea.domain),
  )

  return `<article class="page database" aria-label="点子库">
    <div class="db-toolbar">
      <h1>点子库<small>${rows.length}${rows.length !== nodes.length ? ' / ' + nodes.length : ''}</small></h1>
      <div class="db-types" role="group" aria-label="按类型筛选">${tabs.join('')}</div>
    </div>
    <div class="db-refine">${chooseProvider()}${paging(rows.length)}</div>
    <div class="db-columns" role="group" aria-label="排列顺序">
      ${Object.entries(columns).map(columnButton).join('')}
    </div>
    ${body.join('') || '<div class="db-empty">当前筛选下没有点子。<button data-kind="">显示全部类型</button></div>'}
  </article>`
}
