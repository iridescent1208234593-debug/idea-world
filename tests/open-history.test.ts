import { describe, expect, it } from 'vitest'
import { Index, seed } from '../src/atlas'
import { append, applyChanges, exportHistory, importHistory, type Draft } from '../src/contributions'

describe('原始点子与资料来源的版本', () => {
  const fork: Draft = {
    action: 'fork',
    author: '',
    parents: ['solar-mismatch', 'ht-seasonal-energy-storage'],
    idea: {
      title: '社区全年需求',
      domain: 'energy',
      kind: 'method',
      summary: '逐月整理',
      question: '有无缺口',
      test: '核对十二个月',
      tags: [],
    },
  }
  it('科研工具、指标和仓储与其他开放资料使用一致的来源版本', () => {
    const parents = ['sw-atlite', 'wb-eg-elc-rnew-zs', 'rd-100000001', 'db-opsd']
    const history = append(seed, [], { ...fork, parents })
    expect(history[0].revisions).toEqual(parents.map(() => 'open-2026-12'))
    expect(importHistory(seed, [], exportHistory(history))).toEqual(history)
  })
  it('同一方案可以从旧点子和新资料同时分叉，历史可移交', () => {
    const history = append(seed, [], fork)
    expect(history[0].revisions).toEqual(['atlas-0.2', 'open-2026-12'])
    const rows = importHistory(seed, [], exportHistory(history))
    const graph = applyChanges(seed, rows)
    expect(graph.edges.filter((e) => e.from === history[0].id).map((e) => e.to)).toEqual(fork.parents)
    expect(() => applyChanges(seed, [{ ...history[0], revisions: ['atlas-0.2', 'atlas-0.2'] }])).toThrow(
      /来源版本/,
    )
  })
  it('原始节点的旧记录继续有效，资料本身禁止就地覆盖', () => {
    const old = append(seed, [], { ...fork, parents: ['solar-mismatch'] })
    expect(old[0].revisions).toEqual(['atlas-0.2'])
    expect(importHistory(seed, [], exportHistory(old))).toEqual(old)
    expect(() =>
      append(seed, [], {
        action: 'revise',
        author: '',
        idea: fork.idea,
        reason: '测试',
        target: 'ht-seasonal-energy-storage',
      }),
    ).toThrow(/原始记录/)
  })
  it('别名在搜索、资料、邻接和寻路中指向同一实体', () => {
    const index = new Index(seed)
    try {
      expect(index.find('ht-microscope')[0].id).toBe('pt-microscope')
      expect(index.links('ht-microscope')).toBe(index.links('pt-microscope'))
      expect(index.sources('ht-microscope')).toBe(index.sources('pt-microscope'))
      expect(index.path('ht-microscope', 'oa-field-27')[0].id).toBe('pt-microscope')
    } finally {
      index.destroy()
    }
  })
})
