import { expect, it } from 'vitest'
import { seed } from '../src/atlas'
import { boughs, disciplines, webTrail } from '../src/boughs'
import { radiusForYear } from '../src/epochs'
import { lineage } from '../src/lineage'
import { domains } from '../src/model'

const dated = seed.nodes.filter((n) => n.kind === 'milestone' && n.year !== undefined)
const { byId } = lineage(dated, seed.edges)
it('每个带年份的节点都在对应学科，筛选不改变节点位置', () => {
  const { twigs, leaves } = boughs(dated, byId)
  expect(new Set(disciplines)).toEqual(new Set(domains))
  expect(leaves.size).toBe(dated.length)
  expect(twigs.filter((t) => !t.depth)).toHaveLength(domains.length)
  for (const leaf of leaves.values()) {
    if (Math.abs(Math.hypot(leaf.x, leaf.y) - radiusForYear(leaf.node.year!)) > 1e-9)
      throw new Error('年代距离有误 ' + leaf.node.id)
  }
  const subset = dated.filter((_, i) => i % 127 === 0)
  const filtered = boughs(subset, byId).leaves
  for (const n of subset) expect(filtered.get(n.id)).toEqual(leaves.get(n.id))
})

it('玻璃到万维网跨四个学科，缺少环节时不会补造关系', () => {
  const chain = webTrail(byId)
  expect(chain).toHaveLength(7)
  expect(chain.reduce((sum, e) => sum + e.span, 0)).toBe(2038)
  expect(new Set(chain.flatMap((e) => [e.before.domain, e.after.domain])).size).toBe(4)
  const missing = new Map(byId)
  missing.delete('ht-the-telescope')
  expect(webTrail(missing)).toEqual([])
})
