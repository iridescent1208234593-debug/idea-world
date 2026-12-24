import cytoscape from 'cytoscape'
import MiniSearch from 'minisearch'
import type { Atlas, Idea } from './model'
import { topic, kinds } from './catalog'
import earth from '../content/earth.json'
import society from '../content/society.json'
import bridges from '../content/bridges.json'

export const seed: Atlas = {
  nodes: [...earth.nodes, ...society.nodes] as Atlas['nodes'],
  edges: [...earth.edges, ...society.edges, ...bridges] as Atlas['edges'],
  evidence: [...earth.evidence, ...society.evidence] as Atlas['evidence'],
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
  private graph: cytoscape.Core
  byId = new Map<string, Idea>()
  constructor(public data: Atlas) {
    this.graph = cytoscape({
      headless: true,
      elements: [
        ...data.nodes.map((n) => ({ data: { id: n.id } })),
        ...data.edges.map((e, i) => ({ data: { id: 'edge:' + i, source: e.from, target: e.to } })),
      ],
    })
    for (const n of data.nodes) {
      this.byId.set(n.id, n)
      this.search.add({
        id: n.id,
        title: n.title,
        tags: n.tags.join(' '),
        sources: this.sources(n.id)
          .map((s) => s.title + ' ' + s.url)
          .join(' '),
        body: [n.summary, n.question, n.test, topic[n.domain].label, kinds[n.kind], n.year].join(' '),
      })
    }
  }
  sources(id: string) {
    return this.data.evidence.filter((e) => e.targets.includes(id))
  }
  links(id: string) {
    return this.data.edges.filter((e) => e.from === id || e.to === id)
  }
  find(input: string) {
    const q = normalize(input)
    if (!q) return this.data.nodes
    const scores = new Map(
      this.search
        .search(q, {
          boost: { title: 7, tags: 4, sources: 3 },
          prefix: (term) => term.length >= 3,
          fuzzy: (term) => (term.length >= 6 ? 0.18 : false),
        })
        .map((x) => [String(x.id), x.score]),
    )
    return this.data.nodes
      .map((n) => {
        const title = normalize(n.title)
        const exact =
          title === q || n.id === q
            ? 10000
            : title.includes(q)
              ? 500
              : n.tags.some((t) => normalize(t) === q)
                ? 400
                : 0
        return { n, score: exact + (scores.get(n.id) ?? 0) }
      })
      .filter((row) => row.score > 0)
      .sort((a, b) => b.score - a.score)
      .map((row) => row.n)
  }
  path(a: string, b: string) {
    if (!this.byId.has(a) || !this.byId.has(b)) return []
    const route = this.graph
      .elements()
      .aStar({ root: this.graph.getElementById(a), goal: this.graph.getElementById(b), directed: false })
    if (!route.found) return []
    return route.path.nodes().map((n) => this.byId.get(n.id())!)
  }
  destroy() {
    this.graph.destroy()
  }
}
