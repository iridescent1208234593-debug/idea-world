import { era, radiusForYear } from './epochs'
import type { Domain, Idea } from './model'
import type { Link } from './lineage'

// Neighbours around the rim share a hue. Angles stay fixed through every filter.
export const hues: Record<Domain, string> = {
  space: '#81d7fb',
  physics: '#9ca9ff',
  math: '#cba3ff',
  computing: '#f5a6d9',
  engineering: '#ff9386',
  energy: '#ffb368',
  society: '#ffdb77',
  arts: '#e6e58f',
  learning: '#b4e98a',
  knowledge: '#79e2ae',
  ecology: '#4ed5c7',
  life: '#70e3ee',
}
export const disciplines = Object.keys(hues) as Domain[]
export const bearing = (d: Domain) =>
  ((disciplines.indexOf(d) + 0.5) / disciplines.length - 0.25) * Math.PI * 2
export function treeRadius(width: number, height: number) {
  return Math.max(34, Math.min(width / 2 - (width < 500 ? 75 : 116), height / 2 - 52))
}

interface Point {
  x: number
  y: number
}
export interface Leaf extends Point {
  node: Idea
  r: number
  period: string
  weight: number
}
export interface Twig {
  path: Point[]
  depth: number
  domain: Domain
}
function polar(angle: number, r: number) {
  return { x: Math.cos(angle) * r, y: Math.sin(angle) * r }
}
function fraction(id: string) {
  let h = 2166136261
  for (let i = 0; i < id.length; i++) h = Math.imul(h ^ id.charCodeAt(i), 16777619)
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

// Branches are coordinate guides, not dependency edges. Every record gets its actual
// date radius and a stable angular lane, even if many records share the exact year.
export function boughs(nodes: Idea[], byId: Map<string, Link[]>) {
  const twigs: Twig[] = []
  const leaves = new Map<string, Leaf>()
  type Seed = { node: Idea; r: number; lane: number }
  for (const d of disciplines) {
    const axis = bearing(d)
    const seeds: Seed[] = nodes
      .filter((n) => n.domain === d && n.year !== undefined)
      .map((node) => ({ node, r: radiusForYear(node.year!), lane: fraction(node.id) }))
    function grow(group: Seed[], depth: number, key: string, r0: number, a0: number, lo: number, hi: number) {
      if (!group.length) return
      const wobble = fraction(key) - 0.5
      const r1 = depth === 4 ? 1 : [0.24, 0.41, 0.6, 0.8][depth] + 0.116 * wobble
      const width = (hi - lo) * 0.43
      const midpoint = (lo + hi) / 2 + wobble * (hi - lo) * 0.28
      const a1 = axis + (midpoint - 0.5) * 0.43 + (depth === 0 ? 0.047 : 0)
      const swing = (fraction(key + '~') - 0.5) * Math.min(0.15, width * 1.04)
      function angle(t: number) {
        return a0 + (a1 - a0) * (1 - (1 - t) ** 2) + Math.sin(Math.PI * t) * swing
      }
      const last = Math.min(r1, Math.max(...group.map((s) => s.r)))
      const steps = depth < 2 ? 19 : 10
      const path = Array.from({ length: steps + 1 }, (_, i) => {
        const r = r0 + ((last - r0) * i) / steps
        return polar(angle((r - r0) / (r1 - r0)), r)
      })
      twigs.push({ path, depth, domain: d })
      const lower: Seed[] = [],
        upper: Seed[] = []
      const split = (lo + hi) / 2
      for (const s of group) {
        if (s.r > r1) {
          ;(s.lane < split ? lower : upper).push(s)
          continue
        }
        const offset = ((s.lane - lo) / (hi - lo) - 0.5) * Math.min(width * 1.04, 0.064 / s.r)
        const at = angle((s.r - r0) / (r1 - r0)) + offset
        const links = byId.get(s.node.id)?.length || 0
        leaves.set(s.node.id, {
          ...polar(at, s.r),
          node: s.node,
          r: s.r,
          period: era(s.node.year!),
          weight: Math.min(1, Math.sqrt(links) / 4),
        })
      }
      if (depth < 4) {
        grow(lower, depth + 1, key + 'L', r1, a1, lo, split)
        grow(upper, depth + 1, key + 'R', r1, a1, split, hi)
      }
    }
    grow(seeds, 0, d, 0.045, axis - 0.18, 0, 1)
  }
  return { twigs, leaves }
}

const web = [
  'ht-glassmaking-and-glassblowing',
  'ht-eyeglasses',
  'ht-the-telescope',
  'ht-optical-telegraph-chappe',
  'ht-electric-telegraph',
  'pt-telephone',
  'ht-the-internet',
  'pt-world-wide-web',
]
export function webTrail(byId: Map<string, Link[]>) {
  const chain: Link[] = []
  for (let i = 1; i < web.length; i++) {
    const link = byId.get(web[i])?.find((e) => e.before.id === web[i - 1] && e.after.id === web[i])
    if (!link) return []
    chain.push(link)
  }
  return chain
}
