import { resourceGraph } from '../src/resources'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import bridges from '../content/open/bridges.json'
import scholarly from '../content/open/connections.json'
import early from '../content/open/tt-early-zh.json'
import late from '../content/open/tt-late-zh.json'
import matches from '../content/open/matches.json'
import captions from '../content/open/award-zh.json'
import { seed } from '../src/atlas'
import {
  browsingGroups,
  chineseKeywords,
  dateOf,
  formatYear,
  imported,
  phase,
  primary,
  provenance,
  providerOf,
  providers,
  sourceCounts,
  subject,
  type Reference,
} from '../src/corpus'

// Snapshot counts are deliberately fixed. Review any upstream release before updating.
const files = {
  pt: 'polytech',
  ht: 'human',
  oa: 'openalex',
  wd: 'inventions',
  ke: 'knowledge',
  np: 'awards',
  tt: 'techtree',
}
const expected = { pt: 3862, ht: 1181, tt: 1658, oa: 4796, wd: 1443, ke: 487, np: 639 }
const byId = new Map(imported.nodes.map((n) => [n.id, n]))
const refs = new Map(imported.evidence.map((e) => [e.id, e]))
const kinds = { requires: 'depends_on', parent: 'classified_as', related: 'related_to' }
const pair = (a: string, b: string) => [a, b].sort().join(':')
const related = new Map(
  imported.edges.filter((e) => e.type === 'related_to').map((e) => [pair(e.from, e.to), e.reason]),
)
const directed = new Map(
  imported.edges
    .filter((e) => e.type !== 'related_to')
    .map((e) => [[e.type, e.from, e.to].join(':'), e.reason]),
)

function counts(labels: string[]) {
  const result: Record<string, number> = {}
  for (const label of labels) result[label] = (result[label] ?? 0) + 1
  return result
}

describe('开放资料索引', () => {
  it('七份资料的原始条数、归并后条数及完整图谱规模与快照一致', () => {
    expect(Object.fromEntries(sourceCounts)).toEqual(expected)
    expect(Object.keys(providers).sort()).toEqual(Object.keys(expected).sort())
    expect(provenance.size).toBe(13544)
    expect(byId.size).toBe(provenance.size)
    expect(refs.size).toBe(14066)
    expect(counts(imported.nodes.map((n) => n.kind))).toEqual({
      milestone: 7265,
      topic: 5839,
      problem: 104,
      vision: 336,
    })
    expect(counts(imported.edges.map((e) => e.type))).toEqual({
      depends_on: 8623,
      classified_as: 13707,
      related_to: 11212,
    })
    expect([seed.nodes.length, seed.edges.length, seed.evidence.length]).toEqual([
      13601 + resourceGraph.nodes.length,
      33639 + resourceGraph.edges.length,
      14121 + resourceGraph.evidence.length,
    ])
  })

  it('逐条核对独立的原始文件，保留标题、出处、授权和全部原始关系的方向', () => {
    const seen = new Set<string>()
    for (const [code, file] of Object.entries(files)) {
      const bytes = readFileSync(new URL('../content/open/' + file + '.json', import.meta.url), 'utf8')
      const pack = JSON.parse(bytes) as {
        records: Reference[]
        links: [string, string, keyof typeof kinds][]
      }
      const [provider, author, license, url] = providers[code as keyof typeof providers]
      expect([provider, author, license].every((value) => value.trim().length > 0)).toBe(true)
      expect(new URL(url).protocol).toBe('https:')
      const ids = new Set<string>()
      for (const row of pack.records) {
        const key = primary(row.id),
          item = byId.get(key),
          ref = refs.get('ref-' + row.id)
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(row.id) || seen.has(row.id) || providerOf(row.id) !== code)
          throw new Error('来源标识冲突 ' + row.id)
        ids.add(row.id)
        seen.add(row.id)
        if (
          !item ||
          !browsingGroups.get(key) ||
          !row.title.trim() ||
          !row.category.trim() ||
          !provenance
            .get(key)
            ?.some((raw) => raw.id === row.id && raw.title === row.title && raw.year === row.year)
        )
          throw new Error('来源未收录 ' + row.id)
        if (
          !ref ||
          ref.targets.length !== 1 ||
          ref.targets[0] !== key ||
          ref.url !== row.url ||
          ref.license !== license ||
          !ref.title.includes(provider) ||
          !ref.title.includes(row.title) ||
          !ref.note.includes(row.id) ||
          !ref.note.includes(phase(row)) ||
          !ref.note.includes(subject(row)) ||
          !ref.note.includes(dateOf(row))
        )
          throw new Error('缺失出处、许可或时间信息 ' + row.id)
        for (const name of [row.title, row.en]) {
          if (name && name !== item.title && !item.tags.includes(name))
            throw new Error('未保留检索别名 ' + name)
        }
      }
      for (const [a, b, type] of pack.links) {
        const from = primary(a),
          to = primary(b)
        const label =
          type === 'related' ? related.get(pair(from, to)) : directed.get([kinds[type], from, to].join(':'))
        if (!ids.has(a) || !ids.has(b) || !label?.includes(provider))
          throw new Error('缺失或颠倒上游关系 ' + [code, type, a, b].join(' '))
      }
    }
    expect(seen.size).toBe(refs.size)
  })

  it('技术树的中文名称、目录与来源链接完整', () => {
    const local: Record<string, string> = { ...early, ...late }
    const rows = [...provenance.values()].flat().filter((r) => r.id.startsWith('tt-'))
    expect(Object.keys(local)).toHaveLength(1591)
    expect(rows.filter((r) => r.catalogueOnly)).toHaveLength(67)
    for (const r of rows) {
      if (!r.catalogueOnly && !local[r.id]) throw new Error('缺技术名 ' + r.id)
      if (r.citation) {
        const url = new URL(r.citation)
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error('不合规来源 ' + r.id)
      }
      if (r.status === 'future' && r.year !== undefined) throw new Error('前景被标为历史 ' + r.id)
    }
  })
  it('只进行明示的一步匹配，保留各来源独立的日期和引用', () => {
    const aliases = Object.entries(matches)
    expect(aliases).toHaveLength(522)
    for (const [alias, main] of aliases) {
      if (
        primary(alias) !== main ||
        primary(main) !== main ||
        byId.has(alias) ||
        !byId.has(main) ||
        !refs.has('ref-' + alias) ||
        !refs.has('ref-' + main) ||
        providerOf(alias) === providerOf(main)
      )
        throw new Error('无效归并 ' + alias + ' → ' + main)
    }
    expect(counts([...provenance.values()].map((rows) => String(rows.length)))).toEqual({
      '1': 13091,
      '2': 396,
      '3': 45,
      '4': 12,
    })
    expect(provenance.get('pt-microscope')?.map((r) => [r.id, r.year])).toEqual([
      ['pt-microscope', 1620],
      ['ht-microscope', 1665],
      ['wd-q196538', undefined],
      ['tt-microscope', 1590],
    ])
    expect(primary('toString')).toBe('toString')
    expect(primary('not-in-collection')).toBe('not-in-collection')
  })

  it('日期保留估值、区间和预测限定，开放问题与未来设想不会成为历史里程碑', () => {
    expect(formatYear(-300)).toBe('公元前300年')
    expect(dateOf(provenance.get('pt-fire')![0])).toContain('取时代起点')
    expect(dateOf(provenance.get('ke-e3')![0])).toBe('公元前300年')
    expect(dateOf(provenance.get('ht-permanent-mars-base')![0])).toBe('2040s?')
    expect(dateOf(provenance.get('ht-humans-on-mars')![0])).toBe('')
    expect(byId.get('ht-ai-agents')).toMatchObject({ title: 'AI 智能体', kind: 'topic' })
    expect(byId.get('ht-humans-on-mars')).toMatchObject({ title: '载人登陆火星', kind: 'problem' })
    expect(byId.get('ht-permanent-mars-base')?.kind).toBe('vision')
    const status: string[] = []
    for (const [id, rows] of provenance) {
      for (const row of rows) {
        if (providerOf(row.id) !== 'ht') continue
        if (!row.status || !row.en || !row.dateLabel) throw new Error('缺少来源状态、译名或日期 ' + row.id)
        status.push(row.status)
        if (row.status !== 'history' && (row.year !== undefined || byId.get(id)?.year !== undefined))
          throw new Error('误标为历史年份 ' + row.id)
      }
    }
    expect(counts(status)).toEqual({ history: 880, current: 100, problem: 104, future: 97 })
  })

  it('学科树各非根节点恰有一个上级，分类不混入技术先修关系', () => {
    const hierarchy: Record<string, string> = {
      topic: 'subfield',
      subfield: 'field',
      field: 'domain',
    }
    const parents = new Set<string>()
    const oa = imported.nodes.filter((n) => n.id.startsWith('oa-'))
    expect(counts(oa.map((n) => n.id.split('-')[1]))).toEqual({
      domain: 4,
      field: 26,
      subfield: 250,
      topic: 4516,
    })
    for (const edge of imported.edges) {
      if (edge.type !== 'classified_as') continue
      const { from, to } = edge
      if (!from.startsWith('oa-')) {
        if (!to.startsWith('oa-field-')) throw new Error('外部条目指向了错误的学科层级 ' + from)
        continue
      }
      const level = from.split('-')[1]
      if (parents.has(from) || !hierarchy[level] || !to.startsWith('oa-' + hierarchy[level] + '-'))
        throw new Error('学科树层级有误 ' + from + ' → ' + to)
      parents.add(from)
    }
    expect(parents.size).toBe(oa.length - 4)
  })

  it('跨库关联保留手写理由，历史、问题和奖项可以连接到当代研究', () => {
    expect(bridges).toHaveLength(50)
    expect(scholarly).toHaveLength(97)
    expect(counts(scholarly.map(([id]) => providerOf(id)))).toEqual({ ht: 47, pt: 27, np: 23 })
    const unique = new Set<string>()
    for (const [a, b, reason] of [...bridges, ...scholarly]) {
      const key = pair(primary(a), primary(b))
      if (unique.has(key) || !reason.trim() || !related.get(key)?.includes(reason))
        throw new Error('关联重复或未保留原因 ' + key)
      unique.add(key)
    }
    for (const [id, topic] of scholarly) {
      if (!topic.startsWith('oa-topic-') || (id.startsWith('ht-') && byId.get(id)?.kind !== 'problem'))
        throw new Error('研究主题与来源不匹配 ' + id + ' → ' + topic)
    }
    expect(related.get(pair('solar-mismatch', 'ht-seasonal-energy-storage'))).toContain('跨季节')
    expect(related.get(pair('np-physics-2017', 'oa-topic-10463'))).toContain('引力波')
  })

  it('关键词优先采用完整词组，奖项的中文说明和原始授奖理由同时保留', () => {
    expect(chineseKeywords('3D Printing, 3D printing / fluid dynamics')).toEqual(['三维打印', '流体动力学'])
    expect(chineseKeywords('xqzvjkhr')).toEqual([])
    for (const [key, caption] of Object.entries(captions)) {
      const original = provenance.get(key)?.[0]?.summary
      const node = byId.get(key)
      if (
        !caption.trim() ||
        !key.startsWith('np-') ||
        !original ||
        !node?.summary.includes(original) ||
        !node.summary.includes(caption) ||
        !node.tags.includes(caption)
      )
        throw new Error('授奖理由或中文标题缺失 ' + key)
    }
    expect(byId.get('np-physics-2017')?.summary).toContain('gravitational waves')
  })
})
