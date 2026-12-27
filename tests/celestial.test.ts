import { describe, it, expect } from 'vitest'
import { atlasUV, coordinate, equatorial, rad, tau, telescope } from '../src/celestial'
import { bright, named } from '../src/firmament'
import { measured, lyPerParsec } from '../src/neighbourhood'

describe('J2000 全天星图', () => {
  it('零时在图中央，赤经向左增加，北极在上，跨过贴图接缝仍能取样', () => {
    expect(atlasUV({ ra: 0, dec: 0 })).toEqual({ u: 0.5, v: 0.5 })
    expect(atlasUV({ ra: tau / 4, dec: tau / 4 })).toEqual({ u: 0.25, v: 0 })
    expect(atlasUV({ ra: -tau / 4, dec: -tau / 4 })).toEqual({ u: 0.75, v: 1 })
    expect(atlasUV({ ra: tau / 2, dec: 0 })).toEqual(atlasUV({ ra: -tau / 2, dec: 0 }))
    expect(coordinate({ ra: 359.99 * rad, dec: -23 * rad })).toBe('00ʰ 00ᵐ　−23.00°')
  })
  it('天球和背景沿同一视线绘制，视点背后的星不可见', () => {
    const s = telescope(1024, 768, { ra: 0, dec: 0, fov: Math.PI / 2 })
    expect(s.project(1, 0, 0)).toEqual({ x: 512, y: 384 })
    expect(s.project(1, 0, 1)!.x).toBeCloseTo(128)
    expect(s.project(-1, 0, 0)).toBeNull()
    for (const ra of [-0.01, Math.PI, 266.4171875 * rad]) {
      for (const dec of [-89.999 * rad, 0, 89.999 * rad]) {
        const scope = telescope(900, 540, { ra, dec, fov: 78 * rad })
        for (const [x, y] of [
          [0.5, 0.5],
          [234, 120],
          [450, 270],
          [899.5, 539.5],
        ]) {
          const angle = scope.ray(x, y)
          const p = equatorial(angle.ra, angle.dec)
          const pixel = scope.project(p.x, p.y, p.z)!
          expect(pixel.x).toBeCloseTo(x, 5)
          expect(pixel.y).toBeCloseTo(y, 5)
        }
      }
    }
  })
  it('星表依照视星等筛选，保留名称、编号、缺测与距离', () => {
    expect(bright).toHaveLength(8920)
    expect(named).toHaveLength(17)
    expect(
      bright.every(
        (s) =>
          s.mag <= 6.5 &&
          s.ra >= 0 &&
          s.ra < tau &&
          Math.abs(s.dec) <= tau / 4 &&
          /^(HIP|HR|HYG|HD) [0-9]+$/.test(s.designation),
      ),
    ).toBe(true)
    expect(bright.filter((s) => s.pc === null)).toHaveLength(206)
    expect(bright.filter((s) => s.bv === null)).toHaveLength(40)
    const sirius = named.find((s) => s.name === '天狼星')!
    expect(sirius.designation).toBe('HIP 32349')
    expect(sirius.ra / rad).toBeCloseTo(101.287215, 5)
    expect(sirius.dec / rad).toBeCloseTo(-16.716116, 5)
    expect(sirius.mag).toBe(-1.44)
    expect(sirius.pc! * lyPerParsec).toBeCloseTo(8.6, 1)
  })
  it('以太阳为原点，所有恒星的空间长度都与星表距离一致', () => {
    expect(measured).toHaveLength(8714)
    expect(
      measured.every(
        ({ x, y, z, star, ly }, i) =>
          star.pc &&
          Math.abs(Math.hypot(x, y, z) - star.pc * lyPerParsec) < 1e-8 &&
          (!i || measured[i - 1].ly <= ly),
      ),
    ).toBe(true)
    expect([10, 100, 1000].map((r) => measured.filter((s) => s.ly <= r).length)).toEqual([3, 601, 7696])
  })
})
