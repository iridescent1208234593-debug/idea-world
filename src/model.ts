export const domains = [
  'ecology',
  'energy',
  'space',
  'society',
  'knowledge',
  'learning',
  'math',
  'physics',
  'life',
  'computing',
  'engineering',
  'arts',
] as const
export type Domain = (typeof domains)[number]
export type Kind = 'vision' | 'problem' | 'method' | 'milestone' | 'topic'
export type Relation =
  'subgoal_of' | 'depends_on' | 'derived_from' | 'alternative_to' | 'related_to' | 'classified_as'
export interface Idea {
  id: string
  title: string
  domain: Domain
  kind: Kind
  summary: string
  question: string
  test: string
  tags: string[]
  year?: number
}
export interface Edge {
  from: string
  to: string
  type: Relation
  reason: string
}
export interface Evidence {
  id: string
  targets: string[]
  title: string
  url: string
  note: string
  kind: 'implementation' | 'reference' | 'supports' | 'challenges' | 'inconclusive' | 'failure'
  license?: string
}
export interface Atlas {
  nodes: Idea[]
  edges: Edge[]
  evidence: Evidence[]
}
