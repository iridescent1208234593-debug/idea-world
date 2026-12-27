import { expect, it } from 'vitest'
import { seed } from '../src/atlas'
import { era, eraKeys, periods, radiusForYear, ringRadius } from '../src/epochs'

it('年表与世界树共用年代键，跨时代时从下一圈的内缘开始', () => {
  expect(eraKeys).toEqual(['ancient', 'early', 'modern', 'industrial', 'first', 'second', 'today'])
  expect(Object.keys(periods)).toEqual(['', ...eraKeys])
  expect(periods['']).toBe('全部年代')
  const starts = [-3300000, 1, 1500, 1800, 1900, 1950, 2000]
  starts.forEach((year, i) => {
    expect(era(year)).toBe(eraKeys[i])
    expect(radiusForYear(year)).toBe(ringRadius(i))
    expect(ringRadius(i + 1) - ringRadius(i)).toBeCloseTo((1 - 0.105) / 7, 10)
    if (i > 0) {
      expect(era(year - 1)).toBe(eraKeys[i - 1])
      expect(radiusForYear(year - 1)).toBeLessThan(ringRadius(i))
    }
  })
  expect(era(-1)).toBe('ancient')
  expect(radiusForYear(-1)).toBeLessThan(radiusForYear(0))
})

it('公元前保留史前和古代的间距，超出快照的日期停在边缘', () => {
  expect(radiusForYear(-5000000)).toBe(0.105)
  expect(radiusForYear(-10000) - radiusForYear(-1000000)).toBeGreaterThan(0.03)
  expect(radiusForYear(-500) - radiusForYear(-10000)).toBeGreaterThan(0.02)
  expect(radiusForYear(2026)).toBe(1)
  expect(radiusForYear(2200)).toBe(1)
  expect(era(2200)).toBe('today')
})

it('全部有年代的里程碑按时间向外排列，数量与年表一致', () => {
  const years = seed.nodes.flatMap((n) => (n.kind === 'milestone' && n.year !== undefined ? [n.year] : []))
  expect(years).toHaveLength(7276)
  const counts = eraKeys.map(() => 0)
  let previous = 0
  for (const year of years.sort((a, b) => a - b)) {
    const i = eraKeys.indexOf(era(year))
    counts[i]++
    const radius = radiusForYear(year)
    if (!(radius >= previous && radius >= ringRadius(i) && radius <= ringRadius(i + 1)))
      throw new Error('年份对应的年轮位置错误 ' + year)
    previous = radius
  }
  expect(counts).toEqual([898, 554, 627, 1167, 1251, 2052, 727])
})
