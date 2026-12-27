import { resources } from '../src/resources'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Index, seed } from '../src/atlas'
import { kinds, references, relations, topic } from '../src/catalog'
import { provenance } from '../src/corpus'
import { domains, type Edge, type Evidence } from '../src/model'

const byId = new Map(seed.nodes.map((n) => [n.id, n]))
const text = (value: string) => typeof value === 'string' && /\S/.test(value)

describe('图谱数据完整性', () => {
  it('节点和来源共用唯一、可安全引用的 ID', () => {
    const seen = new Set<string>()
    for (const { id } of [...seed.nodes, ...seed.evidence]) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id) || seen.has(id)) throw new Error('ID 格式错误或重复 ' + id)
      seen.add(id)
    }
    expect(seen.size).toBe(seed.nodes.length + seed.evidence.length)
  })

  it('各领域有有效入口，原六组点子保留问题、方案、愿景、里程碑与验证步骤', () => {
    expect(Object.keys(topic).sort()).toEqual([...domains].sort())
    for (const domain of domains) expect(byId.get(topic[domain].root)?.domain, domain).toBe(domain)
    const original = seed.nodes.filter((n) => !provenance.has(n.id) && !resources.has(n.id))
    expect(original).toHaveLength(57)
    for (const domain of ['ecology', 'energy', 'space', 'society', 'knowledge', 'learning']) {
      expect(new Set(original.filter((n) => n.domain === domain).map((n) => n.kind)), domain).toEqual(
        new Set(['vision', 'problem', 'method', 'milestone']),
      )
    }
    expect(new Set(seed.nodes.map((n) => n.kind))).toEqual(new Set(Object.keys(kinds)))
    for (const n of seed.nodes) {
      if (!domains.includes(n.domain) || !Object.hasOwn(kinds, n.kind))
        throw new Error('未知领域或类型 ' + n.id)
      if (n.kind === 'milestone' ? !Number.isInteger(n.year) : n.year !== undefined)
        throw new Error('年份与节点类型不符 ' + n.id)
      // The external index is a reference catalogue. Only original ideas require a test plan.
      const fields = [n.title, n.summary, ...n.tags]
      if (!provenance.has(n.id)) fields.push(n.question, n.test)
      if (!n.tags.length || !fields.every(text)) throw new Error('缺少文本或标签 ' + n.id)
    }
  })

  it('关联具有理由和有效端点，对称关系不重复，同一节点能有多个上层目标', () => {
    const edges = new Set<string>()
    const parents = new Set<string>()
    const shared = new Set<string>()
    for (const { from, to, type, reason } of seed.edges) {
      const pair = [from, to]
      if (type === 'related_to' || type === 'alternative_to') pair.sort()
      const key = [type, ...pair].join(':')
      if (!byId.has(from) || !byId.has(to) || from === to || !Object.hasOwn(relations, type) || !text(reason))
        throw new Error('关联不完整或无效 ' + key)
      if (edges.has(key)) throw new Error('重复关联 ' + key)
      edges.add(key)
      if (type === 'subgoal_of') {
        if (parents.has(from)) shared.add(from)
        parents.add(from)
      }
    }
    expect(shared.size).toBeGreaterThan(0)
    expect(new Set(seed.edges.map((e) => e.type))).toEqual(new Set(Object.keys(relations)))
  })

  it('每个节点有资料可追溯，来源可共用，链接仅用 HTTPS 且无凭据', () => {
    const covered = new Set<string>()
    for (const e of seed.evidence) {
      if (!Object.hasOwn(references, e.kind) || !text(e.title) || !text(e.note))
        throw new Error('缺少来源信息 ' + e.id)
      if (!/^https:\/\/[^/\\\s][^\\\s]*$/.test(e.url)) throw new Error('无效来源地址 ' + e.id)
      const url = new URL(e.url)
      if (url.username || url.password) throw new Error('来源包含凭据 ' + e.id)
      if (!e.targets.length || new Set(e.targets).size !== e.targets.length)
        throw new Error('缺少或重复的来源目标 ' + e.id)
      for (const id of e.targets) {
        if (!byId.has(id)) throw new Error('未知来源目标 ' + e.id + ' → ' + id)
        covered.add(id)
      }
    }
    expect(covered.size).toBe(byId.size)
    expect(seed.evidence.some((e) => e.targets.length > 1)).toBe(true)
  })
})

describe('真实图谱的索引与寻路', () => {
  let index: Index
  beforeAll(() => {
    index = new Index(seed)
  })
  afterAll(() => index?.destroy())

  it('从全球创意协作单次广度优先遍历可达所有节点', () => {
    const seen = new Set(['collab'])
    const queue = ['collab']
    for (let i = 0; i < queue.length; i++) {
      const id = queue[i]
      for (const edge of index.links(id)) {
        const next = edge.from === id ? edge.to : edge.from
        if (!seen.has(next)) {
          seen.add(next)
          queue.push(next)
        }
      }
    }
    expect([...byId.keys()].filter((id) => !seen.has(id)).slice(0, 10)).toEqual([])
    expect(seen.size).toBe(byId.size)
  })

  it('每个节点能按收录顺序反查全部资料与双向关联', () => {
    const links = new Map<string, Edge[]>()
    const sources = new Map<string, Evidence[]>()
    for (const id of byId.keys()) {
      links.set(id, [])
      sources.set(id, [])
    }
    for (const e of seed.edges) {
      links.get(e.from)!.push(e)
      links.get(e.to)!.push(e)
    }
    for (const e of seed.evidence) for (const id of e.targets) sources.get(id)!.push(e)
    const same = <T>(a: T[], b: T[]) => a.length === b.length && a.every((v, i) => v === b[i])
    for (const id of byId.keys()) {
      if (!same(links.get(id)!, index.links(id)) || !same(sources.get(id)!, index.sources(id)))
        throw new Error('索引反查结果有误 ' + id)
    }
    expect(index.byId.size).toBe(byId.size)
  })

  it('多来源 ID 指向同一节点，反查仍能看到四个独立来源', () => {
    const id = 'pt-microscope'
    for (const alias of ['ht-microscope', 'wd-q196538', 'tt-microscope']) {
      expect(index.find(alias)[0]?.id).toBe(id)
      expect(index.sources(alias)).toEqual(index.sources(id))
      expect(index.links(alias)).toEqual(index.links(id))
    }
    expect(index.sources(id)).toHaveLength(4)
  })

  it.each([
    ['载人登陆火星', 'ht-humans-on-mars'],
    ['Humans on Mars', 'ht-humans-on-mars'],
    ['Rainer Weiss', 'np-physics-2017'],
    ['气候变化对农业的影响', 'oa-topic-10439'],
    ['流体动力学', 'oa-topic-10360'],
    ['John Logie Baird', 'wd-q289'],
    ['亚历山大图书馆', 'ke-e3'],
    ['石器', 'pt-stone-tools'],
  ])('跨来源检索「%s」可发现 %s', (query, id) => {
    expect(index.find(query).some((n) => n.id === id)).toBe(true)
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
