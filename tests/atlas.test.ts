import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Index, seed } from '../src/atlas'
import { kinds, references, relations, topic } from '../src/catalog'
import { domains } from '../src/model'

const nodeIds = new Set(seed.nodes.map((n) => n.id))

describe('图谱数据完整性', () => {
  it('节点和来源共用唯一、可安全引用的 ID', () => {
    const seen = new Set<string>()
    for (const { id } of [...seed.nodes, ...seed.evidence]) {
      expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      expect(seen.has(id), id).toBe(false)
      seen.add(id)
    }
  })

  it('所有专题都有入口、问题、方案、愿景和带年份的里程碑', () => {
    for (const domain of domains) {
      const entries = seed.nodes.filter((n) => n.domain === domain)
      expect(entries.map((n) => n.id)).toContain(topic[domain].root)
      expect(new Set(entries.map((n) => n.kind)), domain).toEqual(new Set(Object.keys(kinds)))
    }
    for (const n of seed.nodes) {
      expect(domains, n.id).toContain(n.domain)
      expect(Object.hasOwn(kinds, n.kind), n.id).toBe(true)
      if (n.kind === 'milestone') expect(Number.isInteger(n.year), n.id).toBe(true)
      else expect(n.year, n.id).toBeUndefined()
      expect(n.tags.length, n.id).toBeGreaterThan(0)
      for (const field of [n.title, n.summary, n.question, n.test, ...n.tags]) {
        expect(field, n.id).toMatch(/\S/)
      }
    }
  })

  it('关联具有理由和有效端点，对称关系不重复；同一节点能有多个上层目标', () => {
    const edges = new Set<string>()
    const parents = new Set<string>()
    const shared = new Set<string>()
    for (const { from, to, type, reason } of seed.edges) {
      expect(nodeIds).toContain(from)
      expect(nodeIds).toContain(to)
      expect(from).not.toBe(to)
      expect(Object.hasOwn(relations, type), type).toBe(true)
      expect(reason, from + ' → ' + to).toMatch(/\S/)
      const pair = [from, to]
      if (type === 'related_to' || type === 'alternative_to') pair.sort()
      const key = [type, ...pair].join(':')
      expect(edges.has(key), key).toBe(false)
      edges.add(key)
      if (type === 'subgoal_of') {
        if (parents.has(from)) shared.add(from)
        parents.add(from)
      }
    }
    expect(shared.size).toBeGreaterThan(0)
  })

  it('每个节点有资料可追溯，来源可共用，链接仅用 HTTPS 且无凭据', () => {
    const covered = new Set<string>()
    for (const e of seed.evidence) {
      expect(Object.hasOwn(references, e.kind), e.id).toBe(true)
      expect(e.title, e.id).toMatch(/\S/)
      expect(e.note, e.id).toMatch(/\S/)
      expect(e.url, e.id).toMatch(/^https:\/\/[^/\\\s][^\\\s]*$/)
      const url = new URL(e.url)
      expect(url.username + url.password, e.id).toBe('')
      expect(e.targets.length, e.id).toBeGreaterThan(0)
      expect(new Set(e.targets).size, e.id).toBe(e.targets.length)
      for (const id of e.targets) {
        expect(nodeIds, e.id).toContain(id)
        covered.add(id)
      }
    }
    expect(covered).toEqual(nodeIds)
    expect(seed.evidence.some((e) => e.targets.length > 1)).toBe(true)
  })
})

describe('真实图谱的索引与寻路', () => {
  let index: Index
  beforeAll(() => {
    index = new Index(seed)
  })
  afterAll(() => index?.destroy())

  it('每个节点可从全球创意协作抵达，且能反查全部资料和双向关系', () => {
    for (const { id } of seed.nodes) {
      expect(index.path('collab', id).at(-1)?.id, id).toBe(id)
      expect(index.sources(id)).toEqual(seed.evidence.filter((e) => e.targets.includes(id)))
      expect(index.links(id)).toEqual(seed.edges.filter((e) => e.from === id || e.to === id))
    }
  })

  it.each([
    ['food', 'pollinator-count'],
    ['earth-observation', 'search'],
    ['offline-classroom', 'clean-energy'],
  ])('跨领域路径 %s 到 %s 逐段有据，反向距离相同', (from, to) => {
    const path = index.path(from, to)
    expect(path[0]?.id).toBe(from)
    expect(path.at(-1)?.id).toBe(to)
    expect(path[0].domain).not.toBe(path.at(-1)?.domain)
    expect(new Set(path.map((n) => n.id)).size).toBe(path.length)
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1].id
      const b = path[i].id
      expect(
        index.links(a).some((e) => e.from === b || e.to === b),
        a + ' → ' + b,
      ).toBe(true)
    }
    expect(index.path(to, from)).toHaveLength(path.length)
  })

  it('未知端点不会给出代替路径', () => {
    expect(index.path('missing-id', 'collab')).toEqual([])
    expect(index.path('peace', 'missing-id')).toEqual([])
  })

  // docs/open-solution-pathways.md 中的已知查询，仅作回归检查。
  it.each([
    ['公平食品供应', 'food'],
    ['food distribution', 'food'],
    ['equitable access to meals', 'food'],
    ['世界和平', 'peace'],
    ['world peace', 'peace'],
    ['prevent armed conflict', 'peace'],
    ['公共协商', 'dialogue'],
    ['public deliberation', 'dialogue'],
    ['集体讨论形成共识', 'dialogue'],
    ['全球创意协作', 'collab'],
    ['global idea collaboration', 'collab'],
    ['相似创意检索', 'search'],
    ['semantic duplicate detection', 'search'],
    ['AI 创意检索', 'search'],
  ])('旧版检索样本「%s」首位为 %s', (query, id) => {
    expect(index.find(query)[0]?.id).toBe(id)
  })

  it('空白列出全部，兼容全角和大小写，并可按 ID 和资料标题检索', () => {
    expect(index.find('　 \t')).toEqual(seed.nodes)
    expect(index.find('  ＷＯＲＬＤ Peace ')[0]?.id).toBe('peace')
    expect(index.find('pollinator-count')[0]?.id).toBe('pollinator-count')
    expect(index.find('Berners-Lee').map((n) => n.id)).toContain('web-proposal')
  })

  it.each(['芒果千层蛋糕', 'xqzvjkhr', '🧁？！'])('无关查询「%s」不返回候选', (query) => {
    expect(index.find(query)).toEqual([])
  })
})
