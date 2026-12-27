// ICRF/J2000. Right ascension increases to the observer's left.
export const rad = Math.PI / 180
export const tau = Math.PI * 2
export type LongitudeLatitude = { ra: number; dec: number }
export type Sightline = LongitudeLatitude & { fov: number }
export type BrightStar = [
  ra: number,
  dec: number,
  magnitude: number,
  bv: number | null,
  name: string,
  pc: number | null,
  designation: string,
]

export function equatorial(ra: number, dec: number) {
  const c = Math.cos(dec)
  return { x: Math.cos(ra) * c, y: Math.sin(dec), z: Math.sin(ra) * c }
}

export function telescope(w: number, h: number, view: Sightline) {
  const { ra, dec, fov } = view
  const ca = Math.cos(ra),
    sa = Math.sin(ra),
    cd = Math.cos(dec),
    sd = Math.sin(dec)
  const f = (Math.min(w, h) * 0.5) / Math.tan(fov * 0.5)
  function project(x: number, y: number, z: number) {
    const m = x * ca + z * sa
    const depth = m * cd + y * sd
    if (depth <= 0) return null
    return { x: w * 0.5 + (f * (x * sa - z * ca)) / depth, y: h * 0.5 - (f * (y * cd - m * sd)) / depth }
  }
  function ray(x: number, y: number) {
    const u = (x - w * 0.5) / f,
      v = (h * 0.5 - y) / f
    return {
      ra: ra - Math.atan2(u, cd - v * sd),
      dec: Math.asin(Math.max(-1, Math.min(1, (sd + v * cd) / Math.sqrt(1 + u * u + v * v)))),
    }
  }
  return { project, ray, f }
}
export function atlasUV(p: LongitudeLatitude) {
  const u = 0.5 - p.ra / tau
  return { u: u - Math.floor(u), v: 0.5 - p.dec / Math.PI }
}
export function coordinate(p: LongitudeLatitude) {
  const minutes = Math.round((p.ra * 1440) / tau)
  const t = ((minutes % 1440) + 1440) % 1440
  const two = (n: number) => n.toString().padStart(2, '0')
  return (
    two(Math.floor(t / 60)) +
    'ʰ ' +
    two(t % 60) +
    'ᵐ　' +
    (p.dec >= 0 ? '+' : '−') +
    Math.abs(p.dec / rad).toFixed(2) +
    '°'
  )
}
