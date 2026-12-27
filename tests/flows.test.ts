import { expect, it } from 'vitest'
import { seed } from '../src/atlas'
import { era, eraKeys } from '../src/epochs'
import { layout, outcomes, periodOf, summarize } from '../src/flows'
import { domains, type Idea } from '../src/model'
import { progressOf } from '../src/progress'

const axes = [
  { name: '学科', temporal: false, rows: domains },
  { name: '年代', temporal: true, rows: [...eraKeys, 'undated'] },
]
const ids = (nodes: Idea[]) => nodes.map((n) => n.id).sort()

it('按学科和年代统计时，五类进展和待核实各自包含相同条目，合计恰好覆盖全库一次', () => {
  expect(outcomes).toEqual(['solved', 'partial', 'research', 'open', 'future'])
  const unreviewed = seed.nodes.filter((n) => progressOf(n) === 'unknown')
  for (const { temporal } of axes) {
    const { streams, unknown } = summarize(seed.nodes, temporal)
    expect(ids(unknown)).toEqual(ids(unreviewed))
    expect(new Set(streams.map((s) => s.row + ':' + s.key)).size).toBe(streams.length)
    for (const key of outcomes) {
      const nodes = streams.filter((s) => s.key === key).flatMap((s) => s.nodes)
      expect(ids(nodes)).toEqual(ids(seed.nodes.filter((n) => progressOf(n) === key)))
    }
    expect(unknown.length + streams.reduce((sum, s) => sum + s.nodes.length, 0)).toBe(seed.nodes.length)
    for (const { nodes, row } of streams) {
      expect(nodes.every((n) => (temporal ? periodOf(n) : n.domain) === row)).toBe(true)
    }
  }
})

it('未标年的已评估条目有独立一行，待核实条目不生成流带', () => {
  const { streams, unknown } = summarize(seed.nodes, true)
  const undated = streams.filter((s) => s.row === 'undated').flatMap((s) => s.nodes)
  expect(undated.length).toBeGreaterThan(0)
  expect(ids(undated)).toEqual(
    ids(seed.nodes.filter((n) => n.year === undefined && progressOf(n) !== 'unknown')),
  )
  for (const n of seed.nodes) {
    const expected = n.year === undefined ? 'undated' : era(n.year)
    if (periodOf(n) !== expected) throw new Error('所属年代错误 ' + n.id)
  }
  expect(unknown.length).toBeGreaterThan(0)
  expect(summarize(unknown, true).streams).toEqual([])
  expect(layout([], eraKeys)).toEqual([])
})

it.each(axes)('按$name绘制时，左右端点不越过各自分区，共享端点的流带互不重叠', ({ temporal, rows }) => {
  const { streams } = summarize(seed.nodes, temporal)
  const paths = layout(streams, rows)
  expect(paths).toHaveLength(streams.length)
  for (const path of paths) {
    expect(rows).toContain(path.row)
    expect(outcomes).toContain(path.key)
    expect(path.width).toBeGreaterThan(0)
  }

  // 两端都在 600 单位高的画布上均分。按对岸顺序检查，避免同组流带在途中交叉。
  const rowOrder: readonly string[] = rows
  for (const side of ['a', 'b'] as const) {
    const bank = side === 'a' ? rows : outcomes
    const slot = 600 / bank.length
    bank.forEach((id, index) => {
      const ribbons = paths.filter((p) => (side === 'a' ? p.row : p.key) === id)
      ribbons.sort((p, q) =>
        side === 'a'
          ? outcomes.indexOf(p.key) - outcomes.indexOf(q.key)
          : rowOrder.indexOf(p.row) - rowOrder.indexOf(q.row),
      )
      let end = index * slot
      for (const ribbon of ribbons) {
        expect(ribbon[side], id).toBeGreaterThanOrEqual(end - 1e-9)
        end = ribbon[side] + ribbon.width
      }
      expect(end, id).toBeLessThanOrEqual((index + 1) * slot + 1e-9)
    })
  }
})
