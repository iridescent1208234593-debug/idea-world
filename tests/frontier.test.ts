import { describe, it, expect } from 'vitest'
import { seed } from '../src/atlas'
import { primary } from '../src/corpus'
import { domains } from '../src/model'
import { assessment } from '../src/progress'
import { resources, collectionCounts, collectionOf, resourceGraph, linkedResources } from '../src/resources'
import { constellation, projection, emptyCamera, firstGoal, goalOptions } from '../src/constellation'

const nodes = new Map(seed.nodes.map((n) => [n.id, n]))
describe('研究资源和可追溯的未来星图', () => {
  it('每个资源都有独立编号、可回溯的来源和带理由的映射', () => {
    expect(Object.fromEntries(collectionCounts)).toEqual({ db: 30, sw: 74, wb: 37, rd: 1040 })
    expect(resourceGraph.evidence.length).toBe(resources.size)
    expect(resourceGraph.edges.length).toBe(1317)
    for (const [id, r] of resources) {
      expect(
        [r.by, r.license, r.summary, r.question, r.test].every((v) => v.trim().length > 0),
        id,
      ).toBe(true)
      expect(new URL(r.url).protocol).toBe('https:')
      if (r.citation) expect(new URL(r.citation).protocol).toBe('https:')
      expect(r.links.length).toBeGreaterThan(0)
      for (const link of r.links) {
        expect(nodes.has(primary(link.id)) && !!link.reason.trim(), id).toBeTruthy()
        expect(linkedResources.get(primary(link.id))?.includes(r)).toBe(true)
      }
    }
    for (const e of resourceGraph.edges) {
      expect(e.type).toBe(collectionOf(e.from) === 'rd' ? 'classified_as' : 'related_to')
      if (e.type === 'classified_as') expect(e.to).toMatch(/^oa-field-/)
    }
  })
  it('指标仅含按年递增的实际观测，保留全球汇总值的小数精度', () => {
    let count = 0
    for (const [id, r] of resources) {
      if (collectionOf(id) !== 'wb') continue
      expect(r.unit).toBeTruthy()
      const series = r.series!
      expect(series.length).toBeGreaterThan(1)
      expect(
        series.every(
          ([year, value], i) =>
            Number.isInteger(year) && Number.isFinite(value) && (!i || year > series[i - 1][0]),
        ),
        id,
      ).toBe(true)
      count += series.length
    }
    expect(count).toBe(1416)
    expect(resources.get('wb-eg-elc-accs-zs')!.series!.find((v) => v[0] === 2024)?.[1]).toBeCloseTo(
      91.927707906267,
      8,
    )
  })
  it('所有目标均有真实邻居，前置关系与用途分开', () => {
    const goals = goalOptions(nodes)
    expect(goals.size).toBeGreaterThan(90)
    for (const [id, n] of goals) {
      const scene = constellation(nodes, id, null)
      const ids = new Set(scene.stars.map((s) => s.n.id))
      expect(ids.size, id).toBeGreaterThan(1)
      expect(ids.size).toBe(scene.stars.length)
      expect(scene.edges.every((e) => ids.has(e.a) && ids.has(e.b))).toBe(true)
      expect(scene.edges.filter((e) => e.prerequisite).map((e) => e.b)).toEqual(assessment(n).requires ?? [])
    }
    const energy = constellation(nodes, firstGoal, null)
    expect(energy.stars.map((s) => s.n.id)).toEqual(
      expect.arrayContaining(['ht-seasonal-energy-storage', 'wb-eg-elc-rnew-zs', 'sw-atlite', 'db-ember']),
    )
    expect(constellation(nodes, 'ht-permanent-mars-base', null).stars.some((s) => s.n.id === 'db-pds')).toBe(
      true,
    )
  })
  it('每条记录在三维总览中仅出现一次，学科与资源分类交叉过滤', () => {
    const all = constellation(nodes, 'all', null)
    expect(new Set(all.stars.map((s) => s.n.id))).toEqual(new Set(resources.keys()))
    expect(all.stars.length).toBe(resources.size)
    expect(all.edges).toHaveLength(0)
    for (const key of collectionCounts.keys()) {
      const groups = domains.map((d) => constellation(nodes, key, d))
      expect(groups.reduce((n, g) => n + g.stars.length, 0)).toBe(collectionCounts.get(key))
      expect(groups.every((g, i) => g.stars.every((s) => s.n.domain === domains[i] && s.role === key))).toBe(
        true,
      )
    }
  })
  it('旋转会改变三维深度，透视投影使近侧节点更大', () => {
    const camera = emptyCamera(),
      p = { x: 1, y: 0, z: 0 }
    const project = projection(camera, 960, 640)
    expect(project({ ...p, z: 1 }).k).toBeGreaterThan(project({ ...p, z: -1 }).k)
    camera.yaw = Math.PI / 2
    const side = projection(camera, 960, 640)(p)
    expect(side.z).toBeCloseTo(-1)
    expect(side.x).toBeCloseTo(480)
  })
})
