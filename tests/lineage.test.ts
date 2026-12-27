import { expect, it } from 'vitest'
import { seed } from '../src/atlas'
import { lineage } from '../src/lineage'
import type { Domain, Edge, Idea } from '../src/model'

const idea = (id: string, year?: number, domain: Domain = 'math'): Idea => ({
  id,
  year,
  domain,
  title: id,
  kind: year == null ? 'topic' : 'milestone',
  tags: [],
  summary: '',
  question: '',
  test: '',
})
const dependency = (from: string, to: string): Edge => ({ from, to, type: 'depends_on', reason: '前置' })

it('按真实依赖从前置到后续，按跨学科优先、跨度降序排列，跨公元时跳过 0 年', () => {
  const nodes = [idea('a', -1), idea('b', 1, 'life'), idea('c', 20, 'arts'), idea('d', 120), idea('e', -1)]
  const { byId } = lineage(
    nodes,
    ['b', 'd', 'c', 'e'].map((id) => dependency(id, 'a')),
  )
  const links = byId.get('a')!
  expect(links.map((link) => [link.after.id, link.span])).toEqual([
    ['c', 20],
    ['b', 1],
    ['d', 120],
    ['e', 0],
  ])
  expect(links[0].before.id).toBe('a')
  expect(byId.get('c')![0]).toBe(links[0])
})

it('不把前置较晚、缺年、缺端点、仅相关的条目连成时间依赖', () => {
  const nodes = [idea('a', 100), idea('b', 200), idea('c')]
  const { byId } = lineage(nodes, [
    dependency('a', 'b'),
    dependency('a', 'c'),
    dependency('c', 'a'),
    dependency('b', 'd'),
    { ...dependency('b', 'a'), type: 'related_to' },
  ])
  expect(byId.size).toBe(0)
})

it('示例来自当前筛选后的真实跨学科依赖，筛掉任一端时随之消失', () => {
  const { byId, examples } = lineage(seed.nodes, seed.edges)
  expect(examples.map(({ before, after, span }) => [before.id, after.id, span])).toEqual([
    ['ht-eyeglasses', 'ht-the-telescope', 322],
    ['pt-movable-type-printing', 'pt-distance-education', 401],
    ['pt-photography', 'ht-cinema', 56],
    ['ht-theory-of-relativity', 'ht-satellite-navigation-gps', 90],
  ])
  const links = new Set([...byId.values()].flat())
  expect(links.size).toBe(7486)
  expect([...links].filter((link) => link.before.domain !== link.after.domain)).toHaveLength(2608)
  const { before, after } = examples[2]
  expect(lineage([before, after], seed.edges).examples).toHaveLength(1)
  expect(lineage([after], seed.edges).examples).toHaveLength(0)
  expect(lineage([before, after], []).examples).toHaveLength(0)
})
