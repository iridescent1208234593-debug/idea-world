import { resourceGraph, resources } from './resources'
import MiniSearch from 'minisearch'
import { imported, primary, provenance } from './corpus'
import type { Atlas, Idea, Edge, Evidence } from './model'
import { topic, kinds } from './catalog'
import earth from '../content/earth.json'
import society from '../content/society.json'
import bridges from '../content/bridges.json'

export const seed: Atlas = {
  nodes: [...earth.nodes, ...society.nodes, ...imported.nodes, ...resourceGraph.nodes] as Atlas['nodes'],
  edges: [
    ...earth.edges,
    ...society.edges,
    ...bridges,
    ...imported.edges,
    ...resourceGraph.edges,
  ] as Atlas['edges'],
  evidence: [
    ...earth.evidence,
    ...society.evidence,
    ...imported.evidence,
    ...resourceGraph.evidence,
  ] as Atlas['evidence'],
}

const normalize = (s: string) => s.normalize('NFKC').toLowerCase().trim()
function tokens(input: string) {
  const words = normalize(input).match(/[\p{Script=Han}]+|[a-z0-9]+/gu) ?? []
  return words.flatMap((w) =>
    !/\p{Script=Han}/u.test(w) || w.length < 2
      ? [w]
      : Array.from({ length: w.length - 1 }, (_, i) => w.slice(i, i + 2)),
  )
}

export class Index {
  private search = new MiniSearch({ fields: ['title', 'tags', 'body', 'sources'], tokenize: tokens })
  private adjacent = new Map<string, Edge[]>()
  private refs = new Map<string, Evidence[]>()
  private texts: { idea: Idea; title: string; aliases: string; body: string }[] = []
  byId = new Map<string, Idea>()
  constructor(public data: Atlas) {
    for (const n of data.nodes) {
      this.byId.set(n.id, n)
      this.adjacent.set(n.id, [])
      this.refs.set(n.id, [])
    }
    for (const e of data.edges) {
      this.adjacent.get(e.from)!.push(e)
      this.adjacent.get(e.to)!.push(e)
    }
    for (const e of data.evidence) for (const id of e.targets) this.refs.get(id)!.push(e)
    for (const n of data.nodes) {
      const sources = this.sources(n.id)
        .map((e) => e.title + ' ' + e.url)
        .join(' ')
      const body = [n.summary, n.question, n.test, topic[n.domain].label, kinds[n.kind], n.year].join(' ')
      if (!provenance.has(n.id) && !resources.has(n.id))
        this.search.add({ id: n.id, title: n.title, tags: n.tags.join(' '), sources, body })
      this.texts.push({
        idea: n,
        title: normalize(n.title),
        aliases: '|' + normalize(n.tags.join('|')) + '|',
        body: normalize(body + ' ' + sources),
      })
    }
  }
  sources(id: string) {
    return this.refs.get(primary(id)) ?? []
  }
  links(id: string) {
    return this.adjacent.get(primary(id)) ?? []
  }
  find(input: string) {
    const q = normalize(input)
    if (!q) return this.data.nodes
    const scores = new Map(
      this.search
        .search(q, {
          boost: { title: 7, tags: 4, sources: 3 },
          prefix: (t) => t.length >= 3,
          fuzzy: (t) => (t.length >= 6 ? 0.18 : false),
        })
        .map((x) => [String(x.id), x.score]),
    )
    const id = primary(q),
      exactTag = '|' + q + '|'
    const terms = q.split(/\s+/).filter(Boolean).slice(0, 8)
    const hits: { idea: Idea; score: number }[] = []
    for (const { idea, title, aliases, body } of this.texts) {
      const exact =
        idea.id === id
          ? 20000
          : title === q
            ? 10000
            : aliases.includes(exactTag)
              ? 900
              : title.includes(q)
                ? 600
                : aliases.includes(q)
                  ? 300
                  : body.includes(q)
                    ? 20
                    : terms.length > 1 &&
                        terms.every((t) => title.includes(t) || aliases.includes(t) || body.includes(t))
                      ? 10
                      : 0
      const score = exact + (scores.get(idea.id) ?? 0)
      if (score > 0) hits.push({ idea, score })
    }
    return hits.sort((a, b) => b.score - a.score).map((h) => h.idea)
  }
  path(a: string, b: string) {
    a = primary(a)
    b = primary(b)
    if (!this.byId.has(a) || !this.byId.has(b)) return []
    // Edges are unweighted. Reuse the existing undirected adjacency index,
    // visiting each vertex once, with stable tie-breaking in import order.
    const queue = [a]
    const previous = new Map([[a, a]])
    for (let i = 0; i < queue.length && !previous.has(b); i++) {
      const current = queue[i]
      for (const edge of this.adjacent.get(current)!) {
        const next = current === edge.from ? edge.to : edge.from
        if (previous.has(next)) continue
        previous.set(next, current)
        queue.push(next)
        if (next === b) break
      }
    }
    if (!previous.has(b)) return []
    const path: Idea[] = []
    for (let id = b; id !== a; id = previous.get(id)!) path.push(this.byId.get(id)!)
    return [...path, this.byId.get(a)!].reverse()
  }
  destroy() {
    this.search.removeAll()
    this.texts.length = 0
    this.byId.clear()
    this.adjacent.clear()
    this.refs.clear()
  }
}
