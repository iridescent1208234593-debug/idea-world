import type { Atlas, Domain, Idea } from './model'
import { primary } from './corpus'
import { topic } from './catalog'
import catalogues from '../content/open/catalogs.json?raw'
import projects from '../content/open/software.json?raw'
import indicators from '../content/open/metrics.json?raw'
import registry from '../content/open/re3data.json?raw'

export const collections = {
  db: '精选数据库',
  sw: '开源软件',
  wb: '世界发展指标',
  rd: '科研数据仓储',
} as const
export type Collection = keyof typeof collections
export interface Resource {
  id: string
  domain: Domain
  title: string
  en?: string
  tags: string[]
  summary: string
  question: string
  test: string
  url: string
  by: string
  license: string
  citation?: string
  links: { id: string; reason: string }[]
  series?: [number, number][]
  unit?: string
}
export const resources = new Map<string, Resource>()
export const collectionOf = (id: string) =>
  resources.has(id) ? (id.split('-', 1)[0] as Collection) : undefined
export const collectionCounts = new Map<Collection, number>()
export const linkedResources = new Map<string, Resource[]>()
export const resourceGraph: Atlas = { nodes: [], edges: [], evidence: [] }

function add(entry: Resource) {
  const id = entry.id
  if (resources.has(id)) throw new Error('重复资源 ' + id)
  resources.set(id, entry)
  const category = collectionOf(id)!
  collectionCounts.set(category, (collectionCounts.get(category) ?? 0) + 1)
  const n: Idea = {
    id,
    domain: entry.domain,
    title: entry.title,
    summary: entry.summary,
    kind: category === 'sw' ? 'method' : 'topic',
    tags: [
      ...new Set(
        [collections[category], entry.en, entry.by, ...entry.tags].filter(
          (s): s is string => !!s && s !== entry.title,
        ),
      ),
    ],
    question: entry.question,
    test: entry.test,
  }
  resourceGraph.nodes.push(n)
  const seen = new Set<string>()
  for (const link of entry.links) {
    const to = primary(link.id)
    if (seen.has(to)) continue
    seen.add(to)
    resourceGraph.edges.push({
      from: id,
      to,
      type: category === 'rd' ? 'classified_as' : 'related_to',
      reason: link.reason,
    })
    if (!linkedResources.has(to)) linkedResources.set(to, [])
    linkedResources.get(to)!.push(entry)
  }
  resourceGraph.evidence.push({
    id: 'ref-' + id,
    title: entry.title,
    targets: [id],
    kind: category === 'sw' ? 'implementation' : 'reference',
    url: entry.url,
    note: entry.by + ' · ' + entry.summary,
    license: entry.license,
  })
}
for (const pack of [catalogues, projects, indicators])
  for (const item of JSON.parse(pack) as Resource[]) add(item)

type DirectoryRow = [number, string, Domain, number, string, string[], string[]]
for (const [code, title, domain, field, label, subjects, modes] of JSON.parse(registry) as DirectoryRow[]) {
  const destination = 'oa-field-' + field
  const labelText =
    modes.length > 1
      ? '部分内容开放，另有' + modes.filter((m) => m !== '开放').join('、') + '的记录。'
      : '目录标记含开放数据，具体许可请以数据集页面为准。'
  add({
    id: 'rd-' + code,
    title,
    domain,
    tags: [label, ...subjects, 're3data', 'r3d' + code],
    summary: label + ' · ' + topic[domain].label + '。' + labelText,
    by: 're3data.org',
    license: 'CC0 仅适用于目录元数据，库内数据另有条款',
    url: 'https://www.re3data.org/repository/r3d' + code,
    question: '这座仓储收录了哪些能用于验证「' + label + '」相关问题的观测或记录？',
    test: '选取一份有明确许可的公开数据，记录版本、样本范围、字段与缺失值，再检查它能否回答你的问题。',
    links: [{ id: destination, reason: '根据 re3data 的 DFG 学科「' + label + '」映射到本图谱的学科入口。' }],
  })
}
