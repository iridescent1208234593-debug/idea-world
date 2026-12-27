import { resourceFeeds } from './resource-view'
import { collections, collectionOf } from './resources'
import { type Idea, type Domain } from './model'
import {
  dateOf,
  phase,
  providers,
  provenance,
  providerOf,
  subject,
  sourceCounts,
  type Reference,
} from './corpus'
import { esc, icon, options, external } from './ui'
import { index } from './workspace'
import { era, periods } from './epochs'
import { progressOf, stages } from './progress'
import './browse.css'

const sources: Record<string, string> = {
  '': '全部数据源',
  native: '点子世界原创',
  ...collections,
  ...Object.fromEntries(Object.entries(providers).map(([key, v]) => [key, v[0]])),
}
export const pageSize = 50
export const ringSize = 22
export const browse = { feed: '', group: '', era: '', stage: '', axis: '', q: '', p: 0, links: 0, ring: 0 }
export const allPeriods = { ...periods, undated: '未标年' }
export function restoreBrowse(hash = new URLSearchParams()) {
  for (const key of ['feed', 'group', 'era', 'stage', 'axis', 'q'] as const)
    browse[key] = (hash.get(key) || '').slice(0, 180)
  for (const key of ['p', 'links', 'ring'] as const) {
    const value = Number(hash.get(key))
    browse[key] = Number.isSafeInteger(value) && value > 0 && value < 1e5 ? value : 0
  }
  if (!Object.hasOwn(sources, browse.feed)) browse.feed = ''
  if (!Object.hasOwn(allPeriods, browse.era)) browse.era = ''
  if (browse.stage !== 'known' && !Object.hasOwn(stages, browse.stage)) browse.stage = ''
  if (browse.axis !== 'era') browse.axis = ''
  if (!browse.feed) browse.group = ''
}
export function storeBrowse(hash: URLSearchParams, page: string) {
  for (const [key, value] of Object.entries(browse)) {
    if (key === 'links' || key === 'ring') {
      if (value && hash.has('idea')) hash.set(key, String(value))
    } else if (value && ['list', 'timeline', 'tree', 'progress', 'sources'].includes(page))
      hash.set(key, String(value))
  }
}
function accepts(r: Reference) {
  return (!browse.feed || providerOf(r.id) === browse.feed) && (!browse.group || subject(r) === browse.group)
}
export function eligible(n: Idea) {
  const refs = provenance.get(n.id)
  const category = collectionOf(n.id)
  if (category) return !browse.feed || category === browse.feed
  return browse.feed === 'native' ? !refs : !browse.feed || !!refs?.some(accepts)
}
export function scope(domain: Domain | null) {
  const nodes = browse.q ? index.find(browse.q) : index.data.nodes
  return nodes.filter((n) => (!domain || n.domain === domain) && eligible(n))
}
// A selected register may date the same event differently from the default one.
export function dated(n: Idea) {
  const refs = provenance.get(n.id)
  if (!refs || !browse.feed || browse.feed === 'native') return n
  const raw = refs.find(accepts)
  return { ...n, year: raw?.year }
}
export function inScope(n: Idea, period = browse.era) {
  if (browse.stage && collectionOf(n.id)) return false
  const original = index.byId.get(n.id) ?? n
  const match =
    browse.stage === 'known'
      ? progressOf(original) !== 'unknown'
      : !browse.stage || progressOf(original) === browse.stage
  return match && (!period || (n.year === undefined ? 'undated' : era(n.year)) === period)
}
export function stageSelect() {
  const labels = Object.fromEntries(Object.entries(stages).map(([k, v]) => [k, v.label]))
  return (
    '<select aria-label="攻克状态" data-browse="stage">' +
    options({ '': '全部进展', known: '已标注进展', ...labels }, browse.stage) +
    '</select>'
  )
}
export function historical(domain: Domain | null, period = browse.era) {
  return scope(domain)
    .map(dated)
    .filter((n) => n.kind === 'milestone' && n.year !== undefined && inScope(n, period))
    .sort((a, b) => a.year! - b.year!)
}
export function chooseProvider(time = false) {
  const categories = new Set<string>()
  if (browse.feed && browse.feed !== 'native') {
    for (const group of provenance.values())
      for (const row of group) if (providerOf(row.id) === browse.feed) categories.add(subject(row))
  }
  const feed =
    '<select aria-label="数据来源" data-browse="feed">' +
    options(
      time
        ? Object.fromEntries(Object.entries(sources).filter(([key]) => !Object.hasOwn(collections, key)))
        : sources,
      browse.feed,
    ) +
    '</select>'
  const groups = categories.size
    ? '<select aria-label="来源分类" data-browse="group">' +
      options(
        {
          '': '全部分类',
          ...Object.fromEntries([...categories].sort((a, b) => a.localeCompare(b, 'zh')).map((x) => [x, x])),
        },
        browse.group,
      ) +
      '</select>'
    : ''
  const year =
    '<select aria-label="年代" data-browse="era">' +
    options(time ? periods : allPeriods, browse.era) +
    '</select>'
  const query = browse.q
    ? '<button class="query-chip" data-clear="q" aria-label="清除检索">' +
      esc(browse.q) +
      icon('X', 13) +
      '</button>'
    : ''
  const reset =
    browse.era || browse.stage || browse.group || browse.feed || browse.q
      ? '<button data-clear="all">清除筛选</button>'
      : ''
  return '<div class="facets">' + feed + groups + year + stageSelect() + query + reset + '</div>'
}
export function paging(size: number, key: 'p' | 'links' | 'ring' = 'p', limit = pageSize) {
  if (size <= limit) return ''
  const last = Math.ceil(size / limit) - 1
  const i = Math.min(browse[key], last)
  const nums = Array.from(
    { length: last + 1 },
    (_, v) =>
      '<option value="' +
      v +
      '" ' +
      (v === i ? 'selected' : '') +
      '>' +
      (v + 1) +
      ' / ' +
      (last + 1) +
      '</option>',
  ).join('')
  const label = key === 'links' ? '关联页码' : key === 'ring' ? '图谱邻居页码' : '页码'
  const next = key === 'links' ? '下一组关联' : key === 'ring' ? '下一组邻居' : '下一页'
  const prev = key === 'links' ? '上一组关联' : key === 'ring' ? '上一组邻居' : '上一页'
  return (
    '<div class="paging ' +
    key +
    '"><span>' +
    (key === 'ring' ? '邻居 ' : '') +
    (i * limit + 1) +
    '–' +
    Math.min((i + 1) * limit, size) +
    ' / ' +
    size +
    '</span>' +
    '<button data-turn="' +
    key +
    '" data-delta="-1" ' +
    (i ? '' : 'disabled') +
    ' aria-label="' +
    prev +
    '">' +
    icon('ArrowLeft', 15) +
    '</button>' +
    '<select data-browse="' +
    key +
    '" aria-label="' +
    label +
    '">' +
    nums +
    '</select>' +
    '<button data-turn="' +
    key +
    '" data-delta="1" ' +
    (i === last ? 'disabled' : '') +
    ' aria-label="' +
    next +
    '">' +
    icon('ArrowRight', 15) +
    '</button></div>'
  )
}
export function pageOf<T>(items: T[], key: 'p' | 'links' = 'p') {
  const start = Math.min(browse[key], Math.max(0, Math.ceil(items.length / pageSize) - 1)) * pageSize
  return items.slice(start, start + pageSize)
}
export function feedNotes() {
  return (
    resourceFeeds() +
    '<div class="feeds">' +
    [...sourceCounts]
      .map(([code, count]) => {
        const [name, by, licence, url, desc] = providers[code]
        return (
          '<section><button data-feed="' +
          code +
          '">' +
          name +
          icon('ArrowUpRight', 15) +
          '</button><small>' +
          count +
          ' 条 · ' +
          desc +
          '</small><p>' +
          external(url, by) +
          ' · ' +
          licence +
          '</p></section>'
        )
      })
      .join('') +
    '</div><p class="credit">各组来源按原始记录计数，同一节点可有多个来源。名称经过翻译、分类和去重。技术与研究状态沿用来源判断，需结合原始资料复核。' +
    external('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0') +
    ' · ' +
    external('https://creativecommons.org/publicdomain/zero/1.0/', 'CC0') +
    '</p>'
  )
}
export function dossier(idea: Idea, refs: Reference[]) {
  const first = refs.find(accepts) ?? refs[0]
  const label = phase(first)
  const rows = refs
    .map((r) => {
      const [name, author, licence] = providers[providerOf(r.id)]
      return (
        '<section class="ref source-note"><small>' +
        esc([subject(r), phase(r), dateOf(r)].filter(Boolean).join(' · ')) +
        '</small>' +
        external(r.url, name + ' ' + icon('ArrowUpRight', 14)) +
        (r.citation ? external(r.citation, '查看引用资料 ' + icon('ArrowUpRight', 14)) : '') +
        '<p>' +
        esc(r.title) +
        (r.en && r.title !== r.en ? ' · ' + esc(r.en) : '') +
        '</p><small>' +
        author +
        ' · ' +
        licence +
        '</small></section>'
      )
    })
    .join('')
  const related = index.links(idea.id).map((e) => ({
    id: e.from === idea.id ? e.to : e.from,
    label:
      e.type === 'depends_on'
        ? e.from === idea.id
          ? '前置'
          : '后续'
        : e.type === 'classified_as'
          ? e.from === idea.id
            ? '分类'
            : '下属'
          : '相关',
  }))
  related.sort(
    (a, b) =>
      ['前置', '相关', '后续', '分类', '下属'].indexOf(a.label) -
      ['前置', '相关', '后续', '分类', '下属'].indexOf(b.label),
  )
  // Reserve room for a research connection even on nodes with many prerequisites.
  const picks = new Map<string, (typeof related)[number]>()
  for (const item of related) {
    if (item.id.startsWith('oa-topic-')) {
      picks.set(item.id, item)
      break
    }
  }
  for (const row of related) if (picks.size < 4) picks.set(row.id, row)
  const preview = [...picks.values()]
    .map(
      (e) =>
        '<button data-id="' +
        e.id +
        '"><small>' +
        e.label +
        '</small>' +
        esc(index.byId.get(e.id)!.title) +
        icon('ChevronRight', 14) +
        '</button>',
    )
    .join('')
  const notes =
    first.status === 'current' && first.year != null
      ? '所列年份指技术首现时间，来源将其列为新兴研究。'
      : first.catalogueOnly
        ? '仅收录目录信息，可从来源项目核对年代与分类。'
        : first.status === 'future'
          ? '上游列为未来设想，所列时段为预测。'
          : first.status === 'problem'
            ? '这是来源提出的开放问题，研究进展可能已经变化。'
            : first.id.startsWith('np-')
              ? '年份按授奖年记录，相关发现可能更早。'
              : first.id.startsWith('ke-')
                ? '按来源的起始年份排序，知识史条目仍需逐条考证。'
                : refs.length > 1
                  ? '相近名称合并展示，年代与定义请分别核对。'
                  : ''
  const content = refs.some((v) => v.summary)
    ? '<p class="entry-description">' + esc(idea.summary) + '</p>'
    : first.id.startsWith('oa-')
      ? '<p class="entry-description">' + esc(first.en || first.tags?.[0] || first.category) + '</p>'
      : ''

  return (
    '<div class="dossier"><small>' +
    esc(subject(first)) +
    '　/　' +
    label +
    '</small>' +
    content +
    (notes ? '<p class="hint">' + notes + '</p>' : '') +
    (preview
      ? '<section class="jump"><h3>沿图谱探索</h3>' +
        preview +
        '<button data-tab="links">全部关联 · ' +
        related.length +
        icon('ArrowRight', 14) +
        '</button></section>'
      : '') +
    rows +
    '<div class="tags">' +
    idea.tags.map((t) => '<button data-search="' + esc(t) + '">' + esc(t) + '</button>').join('') +
    '</div>' +
    '<div class="inline"><button class="ghost" data-edit="link">' +
    icon('Link2') +
    '关联点子</button><button class="ghost" data-do="path">' +
    icon('Route') +
    '找路径</button></div></div>'
  )
}
