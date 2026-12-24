import { describe, expect, it } from 'vitest'
import {
  append,
  applyChanges,
  exportHistory,
  importHistory,
  issueBody,
  issueUrl,
  type Draft,
} from '../src/contributions'
import type { Atlas, Evidence, Idea } from '../src/model'

const idea: Omit<Idea, 'id'> = {
  title: '社区微气候观测',
  domain: 'ecology',
  kind: 'method',
  tags: ['热岛'],
  summary: '记录街角温度',
  question: '树荫是否改变午间温度？',
  test: '记录相邻样地午间温差',
}
const base: Atlas = {
  nodes: [
    { ...idea, id: 'a' },
    { ...idea, id: 'b', title: '开放地图' },
  ],
  edges: [],
  evidence: [],
}
const author = '参与者🌱'
const create: Draft = { action: 'create', parents: [], idea, author: '' }
const fork: Draft = { action: 'fork', parents: ['a', 'b'], idea, author }
const revise = (target: string, title: string): Draft => ({
  action: 'revise',
  author,
  target,
  reason: '缩小验证范围',
  idea: { ...idea, title },
})
const observation: Omit<Evidence, 'id'> = {
  title: '第一次试验',
  kind: 'failure',
  targets: ['a', 'b'],
  url: 'https://example.org/record?x=1&y=2',
  note: '传感器时钟不同步，数据不可用',
}
const source: Draft = { action: 'evidence', author, evidence: observation }
const link: Draft = {
  action: 'link',
  author,
  edge: { from: 'a', to: 'b', type: 'related_to', reason: '共用地图' },
}
const child = append(base, [], fork)

describe('本地贡献与版本', () => {
  it('重放创建、修订和多父分叉，保留旧版和原始图谱', () => {
    const original = structuredClone(base)
    const first = append(base, [], create)
    const id = first[0].id
    const second = append(base, first, revise(id, '另一种选址'))
    const third = append(base, second, { ...fork, parents: [id, 'a'] })
    const graph = applyChanges(base, third)
    expect(first).toHaveLength(1)
    expect(second[1].revisions).toEqual([id])
    expect(third[2].revisions[0]).toBe(second[1].id)
    expect(graph.nodes.map((n) => n.id)).toEqual(['a', 'b', id, third[2].id])
    expect(graph.nodes[2].title).toBe('另一种选址')
    expect(applyChanges(base, first).nodes[2].title).toBe(idea.title)
    expect(graph.edges).toEqual(
      [id, 'a'].map((to) => ({
        from: third[2].id,
        to,
        type: 'derived_from',
        reason: idea.summary,
      })),
    )
    graph.nodes[2].tags.push('新标签')
    expect(applyChanges(base, third).nodes[2].tags).toEqual(['热岛'])
    expect(base).toEqual(original)
  })

  it('同一证据支持关联多个节点，失败与反例独立记录，不改点子本身', () => {
    const failed = append(base, [], source)
    const both = append(base, failed, { ...source, evidence: { ...observation, kind: 'challenges' } })
    const graph = applyChanges(base, both)
    expect(graph.nodes).toEqual(base.nodes)
    expect(graph.evidence.map((e) => e.kind)).toEqual(['failure', 'challenges'])
    expect(graph.evidence[0]).toEqual({ ...observation, id: failed[0].id })
    expect(issueBody(failed[0], graph)).toContain('未知，仅引用')
  })

  it('可省略许可，空白许可和署名按未知和匿名处理', () => {
    const [record] = append(base, [], {
      ...source,
      author: '   ',
      evidence: { ...observation, license: '　' },
    })
    expect(record.author).toBe('')
    expect(issueBody(record, base)).toContain('未知，仅引用')
    expect(issueBody(record, base)).toContain('匿名')
  })

  it('可跨领域关联，拒绝对称重复、自链和衍生环', () => {
    const one = append(base, [], link)
    expect(applyChanges(base, one).edges).toEqual([link.edge])
    expect(() => append(base, one, { ...link, edge: { ...link.edge, from: 'b', to: 'a' } })).toThrow('已存在')
    expect(() => append(base, [], { ...link, edge: { ...link.edge, to: 'a' } })).toThrow('不同')
    expect(() =>
      append(base, child, {
        ...link,
        edge: { ...link.edge, type: 'derived_from', to: child[0].id },
      }),
    ).toThrow('循环')
  })

  it('拒绝缺失、越界或伪造的版本指针', () => {
    const draft = append(base, [], create)
    const descendant = append(base, draft, { ...fork, parents: [draft[0].id] })
    expect(() => applyChanges(base, descendant.slice(1))).toThrow('找不到关联节点')
    expect(() => applyChanges(base, [{ ...child[0], revisions: [] }])).toThrow('数量')
    const forged = { ...descendant[1], revisions: [child[0].revisions[0]] }
    expect(() => applyChanges(base, [...draft, forged])).toThrow('来源版本')
    expect(() =>
      applyChanges(base, [...draft, { ...child[0], revisions: [draft[0].id, draft[0].id] }]),
    ).toThrow('来源版本')
  })
})

describe('交换贡献文件', () => {
  it('共享祖先的两个离线分叉可合并，反复导入不重复', () => {
    const left = append(base, child, { ...fork, parents: [child[0].id, 'a'] })
    const right = append(base, child, { ...fork, parents: [child[0].id, 'b'] })
    const json = exportHistory(right)
    const merged = importHistory(base, left, json)
    expect(merged).toEqual([...left, right[1]])
    expect(importHistory(base, merged, json)).toEqual(merged)
    expect(importHistory(base, [], exportHistory(merged))).toEqual(merged)
  })

  it('允许引用历史版本的独立分叉，拒绝同一节点的并行覆盖，导入失败不修改原历史', () => {
    const left = append(base, [], revise('a', '本地'))
    const right = append(base, child, revise('a', '收到的修订'))
    const prior = structuredClone(left)
    expect(importHistory(base, left, exportHistory(child))).toEqual([...left, ...child])
    expect(() => importHistory(base, left, exportHistory(right))).toThrow('修订发生冲突')
    expect(left).toEqual(prior)
    const forged = [{ ...left[0], author: '替换作者' }]
    expect(() => importHistory(base, left, exportHistory(forged))).toThrow('不同内容')
  })

  it('拒绝非法结构、原型污染键、非法日期、过大 JSON，以及历史格式不兼容', () => {
    const valid = exportHistory(child)
    for (const invalid of [
      '{',
      '{}',
      JSON.stringify(child),
      valid.replace('history@1', 'history@2'),
      valid.replace('{"format"', '{"__proto__":{"foo":"x"},"format"'),
      valid.replace(child[0].createdAt, '昨天'),
      valid.replace(child[0].id, '../../x'),
      valid.replace('"idea":{', '"idea":{"x":0,'),
      '😀'.repeat(1_048_577),
    ])
      expect(() => importHistory(base, [], invalid)).toThrow()
  })

  it('各自合法但合并后记录数量或 UTF-8 体积超限时拒绝整次导入', () => {
    const block = '录'.repeat(1200)
    const [record] = append(base, [], create)
    function batch(count: number, large: boolean) {
      return Array.from({ length: count }, (_, i) => ({
        ...record,
        id: 'local-' + i.toString(16).padStart(32, '0'),
        idea: large ? { ...idea, test: block, summary: block, question: block } : idea,
      }))
    }
    const many = batch(1001, false)
    const large = batch(400, true)
    expect(() => importHistory(base, many.slice(0, 900), exportHistory(many.slice(900)))).toThrow('1000')
    expect(() => importHistory(base, large.slice(0, 200), exportHistory(large.slice(200)))).toThrow('4 MiB')
    expect(() =>
      importHistory(
        base,
        [],
        JSON.stringify({
          format: 'idea-world/history@1',
          changes: Array(10001).fill(null),
        }),
      ),
    ).toThrow('1000')
  })

  it.each([
    'javascript:alert(1)',
    'data:text/html,bad',
    'file:///foo',
    '//example.org',
    'https://user:pass@example.org',
    'http://',
    'https://bad\nexample.org',
  ])('拒绝非公开网页链接 %s', (url) => {
    expect(() => append(base, [], { ...source, evidence: { ...observation, url } })).toThrow('链接')
  })

  it('校验导入时的证据链接、关联、必填字段、年份与边界', () => {
    const json = exportHistory(append(base, [], source))
    expect(() => importHistory(base, [], json.replace(observation.url, 'javascript:alert(1)'))).toThrow(
      '链接',
    )
    const invalid: Draft[] = [
      { ...fork, parents: [] },
      { ...create, parents: ['a'] },
      { ...fork, parents: ['a', 'a'] },
      { ...fork, parents: ['no-such-node'] },
      { ...source, evidence: { ...observation, targets: [] } },
      { ...create, idea: { ...idea, title: ' ' } },
      { ...create, idea: { ...idea, summary: 'x'.repeat(1201) } },
      { ...create, idea: { ...idea, kind: 'milestone' } },
      { ...create, idea: { ...idea, year: 1900 } },
    ]
    for (const draft of invalid) expect(() => append(base, [], draft)).toThrow()
  })
})

describe('GitHub 提案', () => {
  it('只预填一条记录，保留 Markdown 原文和多父版本，防止注入额外参数', () => {
    const title = '记录 &labels=x#fragment'
    const summary = '普通文字\n\n![点](https://example.org/pixel)\n@someone'
    const record = append(base, [], { ...fork, idea: { ...idea, title, summary } })[0]
    const url = new URL(issueUrl(record, base))
    expect(url.origin + url.pathname).toBe(
      'https://github.com/iridescent1208234593-debug/idea-world/issues/new',
    )
    expect([...url.searchParams.keys()]).toEqual(['title', 'body'])
    expect(url.searchParams.get('title')).toContain(title)
    const body = issueBody(record, base)
    expect(url.searchParams.get('body')).toBe(body)
    for (const part of ['(a @ ', '(b @ ', author, record.createdAt, '\n    ![点]', '\n    @someone']) {
      expect(body).toContain(part)
    }
  })

  it('超长正文不截断内容，链接仅预填标题', () => {
    const record = append(base, [], { ...create, idea: { ...idea, summary: '汉'.repeat(1200) } })[0]
    const query = new URL(issueUrl(record, base)).searchParams
    expect(query.has('body')).toBe(false)
    expect(query.has('title')).toBe(true)
    expect(issueBody(record, base)).toContain('汉'.repeat(1200))
  })
})
