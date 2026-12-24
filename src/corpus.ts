import type { Atlas, Domain, Idea, Edge, Relation } from './model'
import matches from '../content/open/matches.json'
import bridges from '../content/open/bridges.json'
import scholarly from '../content/open/connections.json'
import captions from '../content/open/award-zh.json'
import dictionary from '../content/open/keywords.json'
import tt from '../content/open/techtree.json?raw'
import early from '../content/open/tt-early-zh.json'
import late from '../content/open/tt-late-zh.json'
import pt from '../content/open/polytech.json?raw'
import ht from '../content/open/human.json?raw'
import oa from '../content/open/openalex.json?raw'
import wd from '../content/open/inventions.json?raw'
import ke from '../content/open/knowledge.json?raw'
import np from '../content/open/awards.json?raw'

const techTitles: Record<string, string> = { ...early, ...late }
export const providers = {
  tt: [
    'TechTree',
    'TechTree contributors',
    'MIT',
    'https://github.com/yodakohl/techtree',
    '技术演进、研究与未来路线',
  ],
  pt: [
    'Polytech Tree',
    'secwind7 与贡献者',
    'CC BY 4.0',
    'https://github.com/secwind7/polytech-tree',
    '技术、年代与前置关系',
  ],
  ht: [
    'Human Tech Tree',
    'Felix Witte',
    'CC BY 4.0',
    'https://humantechtree.org/about/',
    '历史成果、研究进展、开放问题与未来设想',
  ],
  oa: [
    'OpenAlex',
    'OurResearch',
    'CC0',
    'https://github.com/ourresearch/openalex-topic-classification',
    '学科与研究主题分类',
  ],
  wd: [
    'Inventions Map',
    'Tristan Hotham · Wikidata',
    'CC BY 4.0 / CC0',
    'https://github.com/Tristan-Hotham/inventions-map',
    '发明索引与 Wikidata 名称、简述',
  ],
  ke: [
    'Knowledge Ecosystems',
    'Enkerli',
    'CC0',
    'https://github.com/Enkerli/KnowledgeEcosystems',
    '学术机构、学科演变与知识传播',
  ],
  np: [
    'Nobel Prizes',
    'DataHub · Nobel Prize Outreach, nobelprize.org',
    'CC0 · 另见 API 条款',
    'https://github.com/datasets/nobel-prizes',
    '按年份与奖项汇总的获奖者与授奖理由',
  ],
} as const
export type Source = keyof typeof providers
export const providerOf = (id: string) => id.split('-', 1)[0] as Source
export const sourceCounts = new Map<Source, number>()
export const primary = (id: string): string =>
  Object.hasOwn(matches, id) ? matches[id as keyof typeof matches] : id
export interface Reference {
  id: string
  title: string
  category: string
  year?: number
  en?: string
  dateLabel?: string
  tags?: string[]
  url: string
  catalogueOnly?: boolean
  citation?: string
  summary?: string
  status?: 'history' | 'future' | 'current' | 'problem'
}
interface Snapshot {
  records: Reference[]
  links: [string, string, 'requires' | 'parent' | 'related'][]
}
export const provenance = new Map<string, Reference[]>()
export const browsingGroups = new Map<string, string>()
export const formatYear = (year: number) => (year < 0 ? '公元前' + Math.abs(year) + '年' : year + '年')
export const dateOf = (r: Reference) =>
  r.dateLabel && r.dateLabel !== 'open' ? r.dateLabel : r.year != null ? formatYear(r.year) : ''
export const subject = (r: Reference) => (r.id.startsWith('ht-') ? r.tags![0] : r.category)
export const phase = (r: Reference) =>
  r.status
    ? { history: '历史成果', current: '当前研究', future: '未来设想', problem: '开放问题' }[r.status]
    : r.id.startsWith('oa-')
      ? r.id.startsWith('oa-topic-')
        ? '研究主题'
        : r.id.startsWith('oa-subfield-')
          ? '子学科'
          : '学科分类'
      : r.id.startsWith('np-')
        ? '授奖记录'
        : r.id.startsWith('ke-')
          ? '知识史'
          : r.id.startsWith('wd-')
            ? '发明索引'
            : '技术史'

// Codes are OpenAlex field IDs. These navigation choices are editorial, separate from upstream edges.
const fields: Record<string, number> = {
  数学: 26,
  逻辑与基础: 26,
  算法与计算理论: 17,
  计算系统: 17,
  信息记录与传播: 17,
  物理学: 31,
  化学: 16,
  生命科学与医学: 27,
  地球与天文: 19,
  材料: 25,
  制造与工艺: 22,
  能源与动力: 21,
  建筑与基础设施: 22,
  交通与运载: 22,
  农业与食品: 11,
  军事与安全: 33,
  航天与深海极地探索: 19,
  社会组织与治理: 33,
  经济与金融: 20,
  教育与知识制度: 33,
  文化与艺术媒介: 12,
  日常生活器物: 22,
  文明基础: 12,
  '社会、经济与法律': 33,
  人文与文化: 12,
  化学与材料: 16,
  能源: 21,
  制造与建筑: 22,
  交通与出行: 22,
  电子与计算: 17,
  人工智能与机器人: 17,
  通信与网络: 17,
  生物与遗传: 13,
  医学: 27,
  神经科学与心理学: 28,
  '地球、气候与环境': 19,
  空间与天文: 19,
  计算与通信: 17,
  工具与材料: 25,
  音乐影像与游戏: 12,
  仪器与测量: 22,
  交通运输: 22,
  文字数学与印刷: 12,
  能源与机械: 21,
  健康与医疗: 27,
  家居与生活: 22,
  军事史: 33,
  食物与农业: 11,
  物理学奖: 31,
  化学奖: 16,
  生理学或医学奖: 27,
  经济学奖: 20,
  文学奖: 12,
  和平奖: 33,
  材料与制造: 25,
  交通与物流: 22,
  计算与人工智能: 17,
  通信与媒体: 17,
  医学与生物: 27,
  科学与数学: 26,
  社会与治理: 33,
  金融与商业: 20,
  基础设施与城市: 22,
  安全与防务: 33,
  太空与远景: 19,
  艺术与文化: 12,
  其他: 33,
  知识传播与制度: 33,
  学科演变: 12,
  学术机构: 33,
}
const areas: Record<number, Domain> = {
  1: 'life',
  2: 'society',
  3: 'physics',
  4: 'life',
  11: 'ecology',
  12: 'arts',
  13: 'life',
  14: 'society',
  15: 'physics',
  16: 'physics',
  17: 'computing',
  18: 'math',
  19: 'space',
  20: 'society',
  21: 'energy',
  22: 'engineering',
  23: 'ecology',
  24: 'life',
  25: 'energy',
  26: 'math',
  27: 'life',
  28: 'life',
  29: 'life',
  30: 'life',
  31: 'physics',
  32: 'life',
  33: 'society',
  34: 'life',
  35: 'life',
  36: 'life',
}
const special: Record<string, Domain> = {
  教育与知识制度: 'learning',
  学术机构: 'learning',
  文明基础: 'knowledge',
  知识传播与制度: 'knowledge',
  学科演变: 'knowledge',
  信息记录与传播: 'knowledge',
  文字数学与印刷: 'knowledge',
}
const glossary = new Map(
  Object.entries(dictionary).map(([key, value]) => [key.replace(/[^a-z0-9]+/g, ' '), value]),
)
export function chineseKeywords(text: string) {
  const words = text.toLowerCase().match(/[a-z0-9]+/g) ?? []
  const result = new Set<string>()
  for (let i = 0; i < words.length; i++) {
    for (let k = Math.min(5, words.length - i); k > 0; k--) {
      const label = glossary.get(words.slice(i, i + k).join(' '))
      if (label) {
        result.add(label)
        i += k - 1
        break
      }
    }
  }
  return [...result]
}
const unique = (a: (string | undefined)[]) => [...new Set(a.filter((s): s is string => !!s))]
type GraphRelation = 'requires' | 'parent' | 'related'
const types: Record<GraphRelation, Relation> = {
  requires: 'depends_on',
  parent: 'classified_as',
  related: 'related_to',
}
const labels = {
  requires: '将后者列为理解或发展前者的前提',
  parent: '按学科目录收录',
  related: '标为相关条目',
}
function ingest() {
  const packs = [pt, ht, oa, wd, ke, np, tt].map((text) => JSON.parse(text) as Snapshot)
  const facts: Atlas = { nodes: [], edges: [], evidence: [] }
  const groups = new Map<string, number>()
  const relations = new Map<string, Edge>()
  const fieldNames = new Map<number, string>()
  for (const { records } of packs) {
    sourceCounts.set(providerOf(records[0].id), records.length)
    for (const r of records) {
      const id = primary(r.id)
      if (!provenance.has(id)) provenance.set(id, [])
      provenance.get(id)!.push(r)
      if (r.id.startsWith('oa-field-')) {
        const code = Number(r.id.slice(9))
        fieldNames.set(code, r.title)
        groups.set(r.title, code)
      }
    }
  }
  function add(a: string, b: string, type: Relation, reason: string) {
    const from = primary(a),
      to = primary(b)
    if (from === to) return
    const key = type + ':' + (type === 'related_to' ? [from, to].sort() : [from, to]).join(':')
    const old = relations.get(key)
    if (old) {
      if (!old.reason.includes(reason)) old.reason += ' · ' + reason
    } else relations.set(key, { from, to, type, reason })
  }
  for (const { records, links } of packs) {
    const provider = providerOf(records[0].id)
    for (const [a, b, type] of links)
      add(a, b, types[type], providers[provider][0] + ' · ' + labels[type] + '。')
  }
  for (const [id, all] of provenance) {
    const r = all[0],
      src = providerOf(id),
      cat = subject(r)
    const field =
      src === 'oa'
        ? id.startsWith('oa-field-') || id.startsWith('oa-domain-')
          ? Number(id.split('-')[2])
          : groups.get(cat)!
        : fields[cat]
    const domain = special[cat] ?? areas[field]
    if (!domain) throw new Error('未归类 ' + id + ' / ' + cat)
    const year = all.find((s) => s.year != null)?.year
    const title = techTitles[id] || all.find((v) => /[\u3400-\u9fff]/.test(v.title))?.title || r.title
    const award = captions[id as keyof typeof captions]
    const meaning = all.find((v) => v.summary)?.summary
    const tags = unique(
      all.flatMap((v) => [
        techTitles[v.id],
        v.en,
        v.title,
        ...(v.tags ?? []).filter((_, i) => !v.id.startsWith('pt-') || i !== 1),
        subject(v),
        phase(v),
      ]),
    )
    const ch =
      src === 'oa' && id.startsWith('oa-topic-')
        ? chineseKeywords([r.en ?? r.title, ...(r.tags ?? [])].join(' '))
        : []
    const kind =
      year != null
        ? 'milestone'
        : r.status === 'problem'
          ? 'problem'
          : r.status === 'future'
            ? 'vision'
            : 'topic'
    const trail = unique([
      cat,
      r.tags?.[0],
      phase(r),
      r.en && r.en !== title ? r.en : r.title !== title ? r.title : '',
    ])
    const idea: Idea = {
      id,
      title,
      domain,
      kind,
      summary: award ? award + '\n' + meaning : meaning || trail.join(' · '),
      question: '',
      test: '',
      tags: unique([...tags, ...ch, award]).filter((t) => t !== title),
      ...(year != null ? { year } : {}),
    }
    facts.nodes.push(idea)
    browsingGroups.set(id, cat)
    for (const v of all) {
      const code = providerOf(v.id)
      const [name, , license] = providers[code]
      const note = unique([v.id, subject(v), phase(v), dateOf(v), v.en, v.summary, v.citation]).join(' · ')
      facts.evidence.push({
        id: 'ref-' + v.id,
        title: name + ' · ' + v.title,
        targets: [id],
        note,
        url: v.url,
        kind: 'reference',
        license,
      })
      if (code !== 'oa') {
        const num =
          subject(v) === '信息记录与传播' && v.year !== undefined && v.year < 1840 ? 12 : fields[subject(v)]
        if (!fieldNames.has(num)) throw new Error('缺少研究入口 ' + v.id)
        add(
          id,
          'oa-field-' + num,
          'classified_as',
          '点子世界按「' + subject(v) + '」归入「' + fieldNames.get(num) + '」供浏览。',
        )
      }
    }
  }
  for (const [a, b, reason] of [...bridges, ...scholarly]) add(a, b, 'related_to', reason)
  facts.edges = [...relations.values()]
  return facts
}
export const imported = ingest()
