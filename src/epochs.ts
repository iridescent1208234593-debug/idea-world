// The list and tree share the same inclusive start years and URL keys.
const bands = [
  ['ancient', '公元前', -3300000],
  ['early', '1–1499 年', 1],
  ['modern', '1500–1799 年', 1500],
  ['industrial', '1800–1899 年', 1800],
  ['first', '1900–1949 年', 1900],
  ['second', '1950–1999 年', 1950],
  ['today', '2000 年至今', 2000],
] as const

export const eraKeys: string[] = bands.map(([key]) => key)
export const periods: Record<string, string> = {
  '': '全部年代',
  ...Object.fromEntries(bands.map(([key, label]) => [key, label])),
}
const bandIndex = (year: number) =>
  Math.max(
    0,
    bands.findLastIndex(([, , start]) => year >= start),
  )
export const era = (year: number): string => eraKeys[bandIndex(year)]

const core = 0.105
export const ringRadius = (boundary: number) => core + (1 - core) * (boundary / bands.length)

// Compress deep prehistory, keeping the last few centuries BCE close to linear.
const ancientScale = (year: number) => Math.log1p((1 - year) / 250)
const earliest = ancientScale(bands[0][2])
const snapshotYear = 2026
export function radiusForYear(year: number): number {
  if (year <= bands[0][2]) return core
  if (year >= snapshotYear) return 1
  const i = bandIndex(year)
  const start = bands[i][2]
  const end = bands[i + 1]?.[2] ?? snapshotYear
  const fraction = i === 0 ? 1 - ancientScale(year) / earliest : (year - start) / (end - start)
  return ringRadius(i + fraction)
}
