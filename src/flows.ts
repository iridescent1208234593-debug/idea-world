import type { Idea } from './model'
import { era } from './epochs'
import { progressOf, stages, type ProgressKey } from './progress'

export const outcomes = (Object.keys(stages) as ProgressKey[]).filter((k) => k !== 'unknown')
type Outcome = (typeof outcomes)[number]
export type Stream = { row: string; key: Outcome; nodes: Idea[] }
export const periodOf = (n: Idea) => (n.year === undefined ? 'undated' : era(n.year))

export function summarize(nodes: Idea[], temporal: boolean) {
  const cells = new Map<string, Stream>()
  const unknown: Idea[] = []
  for (const n of nodes) {
    const key = progressOf(n)
    if (key === 'unknown') {
      unknown.push(n)
      continue
    }
    const row = temporal ? periodOf(n) : n.domain
    const id = row + '-' + key
    if (!cells.has(id)) cells.set(id, { row, key, nodes: [] })
    cells.get(id)!.nodes.push(n)
  }
  return { streams: [...cells.values()], unknown }
}

// Left and right use independent slots. Within a slot, keep the opposite bank's
// order, so ribbons that share an endpoint never cross one another.
export function layout(streams: Stream[], rows: readonly string[]) {
  const paths = streams
    .slice()
    .sort(
      (a, b) =>
        rows.indexOf(a.row) - rows.indexOf(b.row) || outcomes.indexOf(a.key) - outcomes.indexOf(b.key),
    )
  const left = new Map<string, number>(),
    right = new Map<string, number>()
  const weight = (s: Stream) => Math.sqrt(s.nodes.length)
  for (const s of paths) {
    left.set(s.row, (left.get(s.row) ?? 0) + weight(s))
    right.set(s.key, (right.get(s.key) ?? 0) + weight(s))
  }
  const scale = Math.min(
    36,
    440 / rows.length / Math.max(1, ...left.values()),
    380 / outcomes.length / Math.max(1, ...right.values()),
  )
  const position = (group: Map<string, number>, ids: readonly string[]) => {
    ids.forEach((id, i) => group.set(id, ((i + 0.5) * 600) / ids.length - ((group.get(id) ?? 0) * scale) / 2))
  }
  position(left, rows)
  position(right, outcomes)
  return paths.map((s) => {
    const a = left.get(s.row)!,
      b = right.get(s.key)!,
      width = weight(s) * scale
    left.set(s.row, a + width)
    right.set(s.key, b + width)
    return { ...s, a, b, width }
  })
}
