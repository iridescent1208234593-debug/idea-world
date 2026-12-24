import { expect, it } from 'vitest'
import { seed } from '../src/atlas'
import { provenance } from '../src/corpus'
import { era, eraKeys } from '../src/epochs'
import { domains } from '../src/model'
import { assessment, progressOf, stages } from '../src/progress'
import reviews from '../content/progress.json'

const nodes = new Map(seed.nodes.map((n) => [n.id, n]))
const read = (id: string) => assessment(nodes.get(id)!)

it('五类进展与待核实分开统计，每个具体结论都有可追溯来源', () => {
  expect(Object.values(stages).map((s) => s.label)).toEqual([
    '已经攻克',
    '部分攻克',
    '正在研究',
    '尚未攻克',
    '未来设想',
    '待核实',
  ])
  const keys = new Set()
  for (const n of seed.nodes) {
    const a = assessment(n)
    keys.add(a.key)
    if (progressOf(n) !== a.key || !a.basis || !a.result || !a.limit)
      throw new Error('进展信息不完整 ' + n.id)
    if (a.key !== 'unknown' && (!a.url || new URL(a.url).protocol !== 'https:'))
      throw new Error('缺少可追溯来源 ' + n.id)
  }
  expect(keys).toEqual(new Set(Object.keys(stages)))
})

it('已攻克和部分攻克必须有具体评估，历史案例横跨七个年代和各学科', () => {
  const ids = new Set(reviews.map((r) => r.id))
  expect(ids.size).toBe(reviews.length)
  for (const review of reviews) {
    expect(read(review.id)).toMatchObject({ key: review.key, result: review.result, limit: review.limit })
    if (review.key === 'solved') expect(review.result).toMatch(/\d.*年/)
    if (review.evidence)
      expect(seed.evidence.find((e) => e.id === review.evidence)?.targets).toContain(review.id)
  }
  const breakthroughs = seed.nodes.filter((n) => progressOf(n) === 'solved')
  expect(new Set(breakthroughs.map((n) => era(n.year!)))).toEqual(new Set(eraKeys))
  expect(new Set(breakthroughs.map((n) => n.domain))).toEqual(new Set(domains))
  for (const n of seed.nodes.filter((n) => ['partial', 'solved'].includes(progressOf(n))))
    expect(ids.has(n.id)).toBe(true)
  expect(read('pt-world-wide-web').result).toContain('1990')
  expect(read('clean-energy').key).toBe('partial')
  expect(read('solar-mismatch').limit).toContain('成本')
})

it('来源明确标记的当前研究、开放问题与设想保留原阶段，目录条目不展开', () => {
  for (const [id, refs] of provenance) {
    const a = read(id)
    if (refs.some((r) => r.catalogueOnly)) {
      expect(a.key).toBe('unknown')
      expect(a.url).toBeUndefined()
      continue
    }
    for (const r of refs) {
      if (r.status === 'current') expect(a.key).toBe('research')
      if (r.status === 'problem') expect(a.key).toBe('open')
      if (r.status === 'future') expect(a.key).toBe('future')
    }
  }
  expect(read('tt-agricultural-drones').key).toBe('research')
  expect(read('ht-ai-weather-models').by).toContain('ECMWF')
  expect(read('ht-dark-matter').limit).toContain('组成')
})

it('未来设想只沿原图的有向依赖边回溯，预测年份没有写入年代轴', () => {
  const mars = 'ht-permanent-mars-base'
  expect(read(mars).requires).toContain('ht-humans-on-mars')
  expect(read('ht-all-renewable-energy-supply').requires).toContain('ht-seasonal-energy-storage')
  const edges = new Set(seed.edges.filter((e) => e.type === 'depends_on').map((e) => e.from + ':' + e.to))
  for (const n of seed.nodes.filter((n) => progressOf(n) === 'future')) {
    expect(n.year).toBeUndefined()
    const req = assessment(n).requires ?? []
    expect(req.length).toBe(new Set(req).size)
    for (const id of req) {
      expect(nodes.has(id)).toBe(true)
      expect(edges.has(n.id + ':' + id)).toBe(true)
      expect(provenance.get(id)?.some((r) => r.catalogueOnly)).toBeFalsy()
    }
  }
})

it('提案、授奖、主题、未经核实的历史记录和本地改写不继承突破结论', () => {
  for (const id of ['web-proposal', 'np-physics-2017', 'oa-field-31', 'ht-philosophy'])
    expect(read(id).key).toBe('unknown')
  const pv = nodes.get('silicon-pv')!
  expect(progressOf({ ...pv })).toBe('solved')
  expect(progressOf({ ...pv, id: 'local-copy' })).toBe('unknown')
  expect(assessment({ ...pv, summary: '待验证的本地设想' }).key).toBe('unknown')
})
