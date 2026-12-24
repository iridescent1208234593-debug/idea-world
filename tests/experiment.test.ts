import { describe, it, expect } from 'vitest'
import { simulateSolar, solarRecord } from '../src/experiment'
import { append, applyChanges, exportHistory, importHistory } from '../src/contributions'
import { seed } from '../src/atlas'

describe('光伏供需错配 · solar-day-v1', () => {
  it('不移峰且没有电池的逐时购电可直接由供需相减得到', () => {
    const day = simulateSolar(0, 0)
    expect(day).toMatchObject({ load: 128, pv: 86, purchase: 81, peak: 12, unused: 39, loss: 0 })
    expect(day.hours.map((h) => h.grid)).toEqual([
      3, 3, 2, 2, 2, 3, 4, 4, 1, 0, 0, 0, 0, 0, 0, 0, 1, 5, 9, 12, 11, 9, 6, 4,
    ])
    expect(day.deviation).toBeCloseTo(3.5568302836)
  })

  it('只移峰时，仅改动指定的八个时段', () => {
    const base = simulateSolar(0, 0)
    const shifted = simulateSolar(16, 0)
    expect(shifted.hours.map((h, i) => h.load - base.hours[i].load)).toEqual([
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 4, 4, 4, 4, 0, 0, 0, 0, -4, -4, -4, -4, 0, 0,
    ])
    expect(shifted.purchase).toBe(65)
    expect(shifted.loss).toBe(0)
  })

  it('默认实验的电池充满后多余发电留空，放空后由电网供电', () => {
    const day = simulateSolar(8, 12)
    expect(day.hours[14].stored).toBe(12)
    expect(day.hours[14].unused).toBe(5)
    expect(day.hours[20].stored).toBe(0)
    expect(day.hours[20].grid).toBe(9)
    expect(day.purchase).toBeCloseTo(61.6)
    expect(day.peak).toBe(9)
    expect(day.deviation).toBeCloseTo(2.61130023)
    expect(day.loss).toBeCloseTo(12 / 0.95 - 12 * 0.95)
    expect(day).toEqual(simulateSolar(8, 12))
  })

  it('移峰与储能调至上限时仍受充电功率约束', () => {
    const day = simulateSolar(16, 24)
    expect(day.hours[14].charge).toBe(4)
    expect(day.hours[14].unused).toBe(1)
    expect(day.unused).toBe(1)
    expect(day.purchase).toBeCloseTo(45.145)
    expect(day.peak).toBe(6)
  })

  it('全部 425 组参数逐时守恒，满足功率、容量、效率和供电优先级限制', () => {
    const errors: string[] = []
    const near = (x: number, y: number) => Math.abs(x - y) < 1e-9
    for (let shift = 0; shift <= 16; shift++) {
      for (let capacity = 0; capacity <= 24; capacity++) {
        const day = simulateSolar(shift, capacity)
        let stored = 0
        let load = 0
        for (const h of day.hours) {
          const valid =
            Object.values(h).every((v) => Number.isFinite(v) && v >= 0) &&
            h.stored <= capacity &&
            h.charge <= 4 &&
            h.discharge <= 4 &&
            h.charge * h.discharge === 0 &&
            h.grid * h.charge === 0 &&
            h.unused * h.discharge === 0 &&
            near(h.charge, Math.max(0, Math.min(h.pv - h.load, 4, (capacity - stored) / 0.95))) &&
            near(h.discharge, Math.max(0, Math.min(h.load - h.pv, 4, stored * 0.95))) &&
            near(h.stored, stored + h.charge * 0.95 - h.discharge / 0.95) &&
            near(stored + h.pv + h.grid, h.stored + h.load + h.unused + h.loss)
          if (!valid) errors.push([shift, capacity, h.hour].join('/'))
          load += h.load
          stored = h.stored
        }
        expect(load).toBe(128)
        expect(stored).toBeCloseTo(0, 9)
        expect(day.pv + day.purchase).toBeCloseTo(load + day.unused + day.loss, 9)
      }
    }
    expect(errors).toEqual([])
  })

  it.each([
    [-1, 0],
    [17, 12],
    [0, 25],
    [0, -1],
    [0.5, 2],
    [1, 1.5],
    [NaN, 5],
    [5, Infinity],
  ])('拒绝滑杆范围外的输入 %s / %s', (shift, capacity) => {
    expect(() => simulateSolar(shift, capacity)).toThrow(RangeError)
  })

  it('实验记录能以「暂无定论」关联四个节点，导出再导入仍保留参数和结论边界', () => {
    const evidence = solarRecord(simulateSolar(8, 12))
    expect(evidence.kind).toBe('inconclusive')
    expect(evidence.title).toContain('移峰 8 度 · 储能 12 度')
    expect(evidence.note).toContain('solar-day-v1')
    expect(evidence.note).toContain('61.60 度')
    expect(evidence.note).toContain('未经现场验证')
    expect(evidence.url).toMatch(/\/docs\/experiment\.md$/)
    expect(evidence.targets).toEqual(['solar-mismatch', 'demand-shift', 'community-battery', 'clean-energy'])
    const history = append(seed, [], { action: 'evidence', author: '', evidence })
    const restored = importHistory(seed, [], exportHistory(history))
    const result = applyChanges(seed, restored)
    expect(result.nodes).toEqual(seed.nodes)
    expect(result.evidence.at(-1)).toMatchObject(evidence)
  })
})
