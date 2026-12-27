import type { Domain, Idea } from './model'
import { domains } from './model'
import { primary } from './corpus'
import { light, topic } from './catalog'
import { collectionOf, collections, linkedResources, resources } from './resources'
import { assessment, progressOf } from './progress'

export const firstGoal = 'ht-all-renewable-energy-supply'
export const keys = ['all', ...Object.keys(collections)]
export const types = { goal: '探索目标', requires: '前置技术', ...collections }
export type Role = keyof typeof types
export const colors: Record<Role, string> = {
  goal: '#ffd071',
  requires: '#83eac2',
  db: '#69d9fc',
  wb: '#d1b4ff',
  sw: '#ff9976',
  rd: '#92c6c5',
}
export type Point = { x: number; y: number; z: number }
export type Star = Point & { n: Idea; role: Role; color: string; size: number }
export type Orbit = { radius: number; tilt: number; twist: number }
export interface Scene {
  stars: Star[]
  tracks: Orbit[]
  edges: { a: string; b: string; prerequisite: boolean }[]
  cloud: boolean
}
export const emptyCamera = () => ({ yaw: 0, pitch: 0, zoom: 1, dx: 0, dy: 0 })
export type Camera = ReturnType<typeof emptyCamera>

export function at(t: Orbit, a: number): Point {
  const x = t.radius * Math.cos(a),
    z = t.radius * Math.sin(a)
  const y = z * Math.sin(t.tilt)
  return {
    x: x * Math.cos(t.twist) - y * Math.sin(t.twist),
    y: x * Math.sin(t.twist) + y * Math.cos(t.twist),
    z: z * Math.cos(t.tilt),
  }
}
export function projection(c: Camera, w: number, h: number) {
  const scale = Math.min(w * 0.401, h * 0.477) * c.zoom
  const sy = Math.sin(c.yaw),
    cy = Math.cos(c.yaw),
    sp = Math.sin(c.pitch),
    cp = Math.cos(c.pitch)
  return (p: Point) => {
    const z = p.z * cy - p.x * sy
    const depth = z * cp + p.y * sp
    const k = 3.9 / (3.9 - depth)
    return {
      x: w * 0.5 + c.dx + (p.x * cy + p.z * sy) * scale * k,
      y: h * 0.5 + c.dy + (p.y * cp - z * sp) * scale * k,
      z: depth,
      k,
    }
  }
}
export function goalOptions(nodes: Map<string, Idea>) {
  const goals = new Map<string, Idea>()
  for (const id of [
    firstGoal,
    'ht-permanent-mars-base',
    'ht-every-language-documented',
    'ht-a-world-without-waste',
    'ht-climate-neutral-construction',
    'ht-earthquake-warnings-in-advance',
    ...linkedResources.keys(),
  ]) {
    const n = nodes.get(primary(id))
    if (
      n &&
      collectionOf(linkedResources.get(n.id)?.[0]?.id ?? '') !== 'rd' &&
      (linkedResources.has(n.id) || assessment(n).requires?.length)
    )
      goals.set(n.id, n)
  }
  for (const n of nodes.values())
    if (progressOf(n) === 'future' && assessment(n).requires?.length) goals.set(n.id, n)
  return goals
}
export function constellation(nodes: Map<string, Idea>, focus: string, domain: Domain | null): Scene {
  const cloud = keys.includes(focus)
  const stars: Star[] = [],
    tracks: Orbit[] = [],
    edges: Scene['edges'] = []
  if (cloud) {
    const byField = domains
      .map((d) =>
        [...resources.values()].filter(
          (r) =>
            nodes.get(r.id)?.domain === d &&
            (!domain || domain === d) &&
            (focus === 'all' || collectionOf(r.id) === focus),
        ),
      )
      .filter((g) => g.length)
    // Give the largest field the central volume. The other fields share
    // the outer ring in proportion to the radii of their point clouds.
    byField.sort((a, b) => b.length - a.length)
    const weights = byField.map((group, i) => (i ? 1.8 + Math.cbrt(group.length) : 0))
    const sum = weights.reduce((a, b) => a + b, 0) || 1
    let angle = -Math.PI * 0.54
    byField.forEach((group, i) => {
      const arc = (2 * Math.PI * weights[i]) / sum
      const a = angle + arc / 2
      angle += arc
      const radius = i === 0 ? 0 : 0.708
      const spread = byField.length === 1 ? 0.92 : i === 0 ? 0.39 : Math.min(0.279, arc * 0.29)
      group.forEach(({ id }, j) => {
        const n = nodes.get(id)!
        const t = (j + 0.5) / group.length,
          phi = Math.acos(1 - 2 * t),
          theta = j * 2.39996323
        const r = spread * Math.cbrt(0.13 + 0.87 * ((j * 0.754877666) % 1))
        stars.push({
          n,
          role: collectionOf(id)!,
          color: light[n.domain],
          size: group.length > 45 ? 2.5 : 4.4,
          x: Math.cos(a) * radius + r * Math.sin(phi) * Math.cos(theta),
          y: Math.sin(a) * radius + r * Math.cos(phi),
          z: Math.sin(2 * a) * radius * 0.37 + r * Math.sin(phi) * Math.sin(theta),
        })
      })
    })
    return { cloud, stars, edges, tracks }
  }
  const root = nodes.get(focus)!
  const prereqs = new Set(assessment(root).requires)
  stars.push({ n: root, x: 0, y: 0, z: 0, size: 22, role: 'goal', color: colors.goal })
  const satellites = new Set<string>()
  for (const parent of [root.id, ...prereqs]) {
    if (parent !== root.id) edges.push({ a: root.id, b: parent, prerequisite: true })
    for (const r of linkedResources.get(parent) ?? []) {
      satellites.add(r.id)
      edges.push({ a: parent, b: r.id, prerequisite: false })
    }
  }
  function ring(ids: Set<string>, orbit: Orbit, phase: number) {
    if (!ids.size) return
    tracks.push(orbit)
    let i = 0
    for (const id of ids) {
      const n = nodes.get(id)!
      const role = collectionOf(id) ?? 'requires'
      const pos = at(orbit, phase + (i++ / ids.size) * Math.PI * 2)
      stars.push({
        ...pos,
        n,
        role,
        color: colors[role],
        size: role === 'requires' ? 10 : ids.size > 40 ? 3.4 : 7,
      })
    }
  }
  ring(prereqs, { radius: satellites.size ? 0.48 : 0.76, tilt: 0.73, twist: -0.36 }, 0.93)
  ring(satellites, { radius: 0.98, tilt: 0.83, twist: -0.28 }, -0.2)
  return { cloud, stars, tracks, edges }
}
export function shortTitle(star: Star) {
  const t = star.role === 'sw' ? star.n.title.split(' · ')[0] : star.n.title
  return t.length > 20 ? t.slice(0, 18) + '…' : t
}
export const fieldNames = Object.fromEntries(domains.map((d) => [d, topic[d].label]))
