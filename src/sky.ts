import { resources } from './resources'
import type { Atlas, Domain, Idea } from './model'
import { topic, light } from './catalog'

export interface Vec {
  x: number
  y: number
  z: number
}
export interface Anchor extends Vec {
  n: Idea
  links: number
  root: boolean
}
const tau = Math.PI * 2
const centres: Record<Domain, Vec> = {
  energy: { x: -0.68, y: -0.52, z: 0.06 },
  ecology: { x: 0.14, y: -0.66, z: -0.3 },
  computing: { x: 0.73, y: -0.49, z: 0.08 },
  physics: { x: -0.26, y: -0.35, z: 0.08 },
  life: { x: 0.37, y: -0.2, z: 0.19 },
  society: { x: 0.81, y: 0.12, z: 0.02 },
  knowledge: { x: -0.08, y: 0.02, z: 0.08 },
  math: { x: -0.82, y: 0.07, z: -0.19 },
  engineering: { x: -0.39, y: 0.27, z: 0.24 },
  learning: { x: 0.49, y: 0.51, z: 0.14 },
  space: { x: -0.68, y: 0.59, z: -0.2 },
  arts: { x: 0.02, y: 0.64, z: -0.02 },
}
// Global view is a directory. Domain views rank landmarks and branches;
// focused views keep the node and one page of its immediate neighbours.
export function layout(atlas: Atlas, domain: Domain | null, active: string, offset = 0) {
  const degree = new Map<string, number>(),
    neighbours = new Set<string>()
  for (const edge of atlas.edges) {
    if (edge.from === active) neighbours.add(edge.to)
    if (edge.to === active) neighbours.add(edge.from)
    for (const id of [edge.from, edge.to]) degree.set(id, (degree.get(id) || 0) + 1)
  }
  const clusters = new Map<Domain, Idea[]>()
  const nodes: Idea[] = []
  const roots = new Set(Object.values(topic).map((t) => t.root))
  if (active) {
    const window = new Set([...neighbours].slice(offset, offset + 22))
    nodes.push(...atlas.nodes.filter((n) => n.id === active || window.has(n.id)))
  } else {
    for (const n of atlas.nodes) {
      if (resources.has(n.id) || (domain && domain !== n.domain)) continue
      if (!clusters.has(n.domain)) clusters.set(n.domain, [])
      clusters.get(n.domain)!.push(n)
    }
    for (const group of clusters.values()) {
      const score = (n: Idea) =>
        roots.has(n.id)
          ? 1e6
          : n.id.startsWith('local-')
            ? 9e5
            : n.id.startsWith('oa-field-')
              ? 8e5
              : n.id.startsWith('oa-')
                ? 0
                : n.id.startsWith('ht-') && n.kind === 'problem'
                  ? 180
                  : n.id.match(/^(pt|ht|wd|np|ke|tt)-/)
                    ? degree.get(n.id) || 0
                    : 350
      nodes.push(...group.sort((a, b) => score(b) - score(a)).slice(0, domain ? 23 : 7))
    }
  }
  const grouped = new Map<Domain, Idea[]>()
  for (const n of nodes) {
    if (!grouped.has(n.domain)) grouped.set(n.domain, [])
    grouped.get(n.domain)!.push(n)
  }
  const focused = active || (domain ? topic[domain].root : '')
  const ring = nodes.filter((n) => n.id !== focused)
  const result = new Map<string, Anchor>()
  for (const n of nodes) {
    const root = focused ? n.id === focused : topic[n.domain].root === n.id
    const c = focused ? { x: 0, y: 0, z: 0 } : centres[n.domain]
    const group = focused ? ring : grouped.get(n.domain)!.filter((v) => v.id !== topic[n.domain].root)
    const i = group.indexOf(n)
    const angle =
      focused && group.length > 12
        ? (((i % 11) + 0.47 * Math.floor(i / 11)) * tau) / 11
        : group.length > 0
          ? ((i + 0.16) * tau) / Math.min(group.length, 12) + c.x
          : 0
    const radius = root
      ? 0
      : (focused ? (group.length > 12 ? (i < 11 ? 0.49 : 0.87) : 0.75) : 0.165) *
        (1 + 0.08 * Math.sin(i * 13.2))
    result.set(n.id, {
      n,
      root,
      links: degree.get(n.id) || 0,
      x: c.x + Math.cos(angle) * radius,
      y: c.y + Math.sin(angle) * radius * 0.86,
      z: c.z + Math.sin(angle * 2 + 1) * radius * 0.24,
    })
  }
  return result
}

export function projector(
  w: number,
  h: number,
  yaw: number,
  pitch: number,
  zoom: number,
  cx: number,
  cy: number,
) {
  const sy = Math.sin(yaw),
    cosY = Math.cos(yaw),
    sp = Math.sin(pitch),
    cosP = Math.cos(pitch)
  const az = w < h * 0.87 ? 0.95 : 1
  return (v: Vec) => {
    const x = v.x * cosY - v.z * sy,
      z = v.z * cosY + v.x * sy
    const y = v.y * cosP + z * sp
    const depth = z * cosP - v.y * sp
    const scale = (zoom * 3.6) / (3.6 - depth)
    return {
      x: w / 2 + cx + scale * x * w * 0.421,
      y: h / 2 + cy + (scale * y * h * 0.484) / az,
      scale,
      depth,
    }
  }
}

// Fine particles trace existing curves. Only labelled anchors represent records.
export function trails(atlas: Atlas, points: Map<string, Anchor>) {
  let state = 7909
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const normal = () => random() + random() + random() - 1.5
  const visible = atlas.edges.filter((e) => points.has(e.from) && points.has(e.to))
  return visible.flatMap((e) => {
    const a = points.get(e.from),
      b = points.get(e.to)
    if (!a || !b) return []
    const height = (random() - 0.51) * 0.48
    const bend = (random() - 0.5) * 0.56
    const point = (t: number) => {
      const s = t * (1 - t) * 4
      return {
        x: a.x + (b.x - a.x) * t + bend * s * (b.y - a.y),
        y: a.y + (b.y - a.y) * t - bend * s * (b.x - a.x),
        z: a.z + (b.z - a.z) * t + s * height,
      }
    }
    const trace = Array.from({ length: 21 }, (_, i) => point(i / 20))
    const dust = Array.from({ length: Math.min(380, Math.ceil(21000 / visible.length)) }, () => {
      const t = random(),
        v = point(t),
        s = (0.02 + 0.14 * random() ** 3) * (0.25 + Math.sin(t * Math.PI))
      return { x: v.x + normal() * s, y: v.y + normal() * s, z: v.z + normal() * s }
    })
    return [{ a, b, trace, dust, color: light[a.n.domain] }]
  })
}
