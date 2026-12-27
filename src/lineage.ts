import type { Edge, Idea } from './model'

export interface Link {
  before: Idea
  after: Idea
  span: number
}

const featured = [
  ['ht-eyeglasses', 'ht-the-telescope'],
  ['pt-movable-type-printing', 'pt-distance-education'],
  ['pt-photography', 'ht-cinema'],
  ['ht-theory-of-relativity', 'ht-satellite-navigation-gps'],
]
const crossDomain = (link: Link) => Number(link.before.domain !== link.after.domain)

export function lineage(nodes: Idea[], edges: Edge[]) {
  const lookup = new Map(nodes.map((n) => [n.id, n]))
  const byId = new Map<string, Link[]>()
  for (const { type, from, to } of edges) {
    if (type !== 'depends_on') continue
    // A depends_on edge points back to its prerequisite. The tree reads forward in time.
    const before = lookup.get(to)
    const after = lookup.get(from)
    if (before?.year == null || after?.year == null || before.year > after.year) continue
    const span = after.year - before.year - (before.year < 0 && after.year > 0 ? 1 : 0)
    const link = { before, after, span }
    for (const id of [to, from]) {
      if (!byId.has(id)) byId.set(id, [])
      byId.get(id)!.push(link)
    }
  }
  for (const links of byId.values()) links.sort((a, b) => crossDomain(b) - crossDomain(a) || b.span - a.span)
  const examples: Link[] = []
  for (const [before, after] of featured) {
    const match = byId.get(before)?.find((link) => link.after.id === after && crossDomain(link))
    if (match) examples.push(match)
  }
  return { byId, examples }
}
