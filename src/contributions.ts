import { z } from 'zod'
import { kinds, references, relations, repo, topic } from './catalog'
import { domains, type Atlas, type Edge, type Evidence, type Idea } from './model'

export type Draft = { author: string } & (
  | { action: 'create' | 'fork'; idea: Omit<Idea, 'id'>; parents: string[] }
  | { action: 'revise'; target: string; idea: Omit<Idea, 'id'>; reason: string }
  | { action: 'link'; edge: Edge }
  | { action: 'evidence'; evidence: Omit<Evidence, 'id'> }
)

// Revisions follow the order of referenced IDs. A parent can keep evolving
// without silently moving a fork or an earlier observation to its latest state.
export type Change = Draft & { id: string; createdAt: string; revisions: string[] }

const seed = 'atlas-0.2'
const collection = 'open-2026-12'
const original = (id: string) => (/^(pt|ht|oa|ke|np|wd|tt|rd|db|sw|wb)-/.test(id) ? collection : seed)
const maxBytes = 4 * 1024 * 1024
const maxChanges = 1000
const format = 'idea-world/history@1'
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,119}$/)
const changeId = z.string().regex(/^local-[a-f0-9]{32}$/)

// Check the cap *before* validating each entry, even for malformed files.
function bounded<T extends z.ZodType>(item: T, max: number, min = 0) {
  return z.preprocess(
    (value) => (Array.isArray(value) && value.length > max ? null : value),
    z.array(item).min(min),
  )
}
const targets = bounded(id, 12, 1)
const text = (limit = 1200, min = 1) =>
  z
    .string()
    .trim()
    .min(min)
    .max(limit)
    .regex(/^[^\x00-\x08\x0b\x0c\x0e-\x1f\x7f\u202a-\u202e\u2066-\u2069\ud800-\udfff]*$/u)
const url = text(2048).refine((value) => {
  if (!/^https?:\/\/[^/\\\s]/i.test(value) || /[\\\s]/.test(value)) return false
  try {
    const parsed = new URL(value)
    return !parsed.username && !parsed.password
  } catch {
    return false
  }
})
const idea = z
  .strictObject({
    title: text(80),
    domain: z.enum(domains),
    kind: z.enum(['vision', 'problem', 'method', 'milestone']),
    summary: text(),
    question: text(),
    test: text(),
    tags: bounded(text(40), 20),
    year: z.int().min(-4_600_000_000).max(9999).optional(),
  })
  .refine((value) => (value.kind === 'milestone') === (value.year !== undefined), { path: ['year'] })
const edge = z.strictObject({
  from: id,
  to: id,
  reason: text(),
  type: z.enum(['subgoal_of', 'depends_on', 'derived_from', 'alternative_to', 'related_to']),
})
const evidence = z.strictObject({
  title: text(80),
  targets,
  note: text(),
  url,
  kind: z.enum(['implementation', 'reference', 'supports', 'challenges', 'inconclusive', 'failure']),
  license: text(120, 0).optional(),
})
const metadata = {
  id: changeId,
  author: text(80, 0),
  createdAt: z.iso.datetime(),
  revisions: bounded(z.union([z.literal(seed), z.literal(collection), changeId]), 12),
}
const change = z.discriminatedUnion('action', [
  z.strictObject({ ...metadata, action: z.literal('create'), idea, parents: bounded(id, 0) }),
  z.strictObject({ ...metadata, action: z.literal('fork'), idea, parents: targets }),
  z.strictObject({ ...metadata, action: z.literal('revise'), target: id, idea, reason: text() }),
  z.strictObject({ ...metadata, action: z.literal('link'), edge }),
  z.strictObject({ ...metadata, action: z.literal('evidence'), evidence }),
])
const changes = bounded(change, maxChanges)
const bundle = z.strictObject({ format: z.literal(format), changes })

const hints: Record<string, string> = {
  title: '标题需为 1–80 字',
  summary: '简介需为 1–1200 字',
  question: '待验证问题需为 1–1200 字',
  test: '验证方法需为 1–1200 字',
  reason: '理由需为 1–1200 字',
  note: '证据说明需为 1–1200 字',
  year: '仅历史成果需要填写整数年份',
  tags: '最多 20 个标签，每个 1–40 字',
  author: '署名最长 80 字',
  license: '许可说明最长 120 字',
  url: '请输入有效的 HTTP 或 HTTPS 链接，不能包含登录凭据',
  parents: '分叉需要 1–12 个来源，新建请清空来源',
  targets: '请选择 1–12 个证据关联节点',
  revisions: '记录所用版本与当前图谱不兼容',
  changes: '本地贡献最多 1000 条',
}
function parse<T>(schema: z.ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input)
  if (result.success) return result.data
  const path = result.error.issues[0].path
  const key = typeof path.at(-1) === 'number' ? undefined : (path.at(-1) as string | undefined)
  throw new Error((key && hints[key]) || '记录格式不正确，请检查字段和版本')
}

function referenced(c: Draft): string[] {
  switch (c.action) {
    case 'create':
    case 'fork':
      return c.parents
    case 'revise':
      return [c.target]
    case 'link':
      return [c.edge.from, c.edge.to]
    case 'evidence':
      return c.evidence.targets
  }
}

function validateEdge(edges: Edge[], next: Edge) {
  const { from, to, type } = next
  const symmetric = type === 'related_to' || type === 'alternative_to'
  if (
    edges.some(
      (e) =>
        e.type === type &&
        ((e.from === from && e.to === to) || (symmetric && e.from === to && e.to === from)),
    )
  )
    throw new Error('这条关系已存在')
  if (type !== 'derived_from') return
  const parents = new Map<string, string[]>()
  for (const e of edges) {
    if (e.type !== type) continue
    if (!parents.has(e.from)) parents.set(e.from, [])
    parents.get(e.from)!.push(e.to)
  }
  const ancestors = new Set([to])
  for (const node of ancestors) {
    if (node === from) throw new Error('衍生关系不能形成循环')
    for (const ancestor of parents.get(node) ?? []) ancestors.add(ancestor)
  }
}

function replay(base: Atlas, history: Change[]) {
  const nodes = new Map(base.nodes.map((n) => [n.id, n]))
  const edges = [...base.edges]
  const evidence = [...base.evidence]
  const used = new Set([...nodes.keys(), ...evidence.map((e) => e.id)])
  const heads = new Map<string, string>(base.nodes.map((n) => [n.id, original(n.id)]))
  const owners = new Map<string, string>()

  for (const c of history) {
    if (used.has(c.id)) throw new Error('记录 ID 重复或与图谱冲突')
    used.add(c.id)
    const refs = referenced(c)
    if (new Set(refs).size !== refs.length) throw new Error('请选择不同的关联节点')
    if (refs.length !== c.revisions.length) throw new Error('来源版本数量不符')
    refs.forEach((ref, i) => {
      const revision = c.revisions[i]
      if (!nodes.has(ref)) throw new Error('找不到关联节点，请检查来源和导入顺序')
      if (
        revision === seed || revision === collection
          ? owners.has(ref) || revision !== original(ref)
          : owners.get(revision) !== ref
      )
        throw new Error('找不到该节点对应的来源版本')
    })

    switch (c.action) {
      case 'create':
      case 'fork':
      case 'revise': {
        const node = c.action === 'revise' ? c.target : c.id
        if (c.action === 'revise' && original(node) === collection)
          throw new Error('请从开放资料分叉，保留原始记录')
        if (c.action === 'revise' && heads.get(node) !== c.revisions[0])
          throw new Error('修订发生冲突，请保留两份记录并将其中一个方案改为分叉')
        nodes.set(node, { ...c.idea, id: node })
        heads.set(node, c.id)
        owners.set(c.id, node)
        if (c.action === 'fork') {
          for (const to of c.parents)
            edges.push({ from: node, to, type: 'derived_from', reason: c.idea.summary })
        }
        break
      }
      case 'link':
        validateEdge(edges, c.edge)
        edges.push(c.edge)
        break
      case 'evidence':
        evidence.push({ ...c.evidence, id: c.id })
        break
    }
  }
  return { atlas: { nodes: [...nodes.values()], edges, evidence }, heads }
}

export function applyChanges(base: Atlas, history: Change[]): Atlas {
  return replay(base, parse(changes, history)).atlas
}

export function append(base: Atlas, history: Change[], draft: Draft): Change[] {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  const id = 'local-' + Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  const next = parse(change, { ...draft, id, createdAt: new Date().toISOString(), revisions: [] })
  const prior = parse(changes, history)
  const { heads } = replay(base, prior)
  next.revisions = referenced(next).map((ref) => heads.get(ref) ?? seed)
  const result = [...prior, next]
  serialize(result)
  replay(base, result)
  return result
}

function checkSize(json: string) {
  if (json.length > maxBytes || new TextEncoder().encode(json).length > maxBytes)
    throw new Error('贡献记录超过 4 MiB，请缩小文件')
}

function serialize(history: Change[]): string {
  if (history.length > maxChanges) throw new Error(hints.changes)
  const json = JSON.stringify({ format, changes: history })
  checkSize(json)
  return json
}

export function exportHistory(history: Change[]): string {
  return serialize(parse(changes, history))
}

export function importHistory(base: Atlas, history: Change[], json: string): Change[] {
  checkSize(json)
  let raw: unknown
  try {
    raw = JSON.parse(json)
  } catch {
    throw new Error('文件不是有效的 JSON')
  }
  const incoming = parse(bundle, raw).changes
  const merged = parse(changes, history)
  const seen = new Map(merged.map((c) => [c.id, c]))
  for (const c of incoming) {
    const old = seen.get(c.id)
    if (old && JSON.stringify(old) !== JSON.stringify(c))
      throw new Error('同一记录 ID 对应不同内容，已取消导入')
    if (!old) merged.push(c)
    seen.set(c.id, c)
  }
  serialize(merged)
  replay(base, merged)
  return merged
}

const actions = {
  create: '新建点子',
  fork: '分叉方案',
  revise: '修订点子',
  link: '关联点子',
  evidence: '补充证据',
}

// User text is indented as literal Markdown, including every subsequent line.
export function issueBody(c: Change, atlas: Atlas): string {
  const sections = ['## ' + actions[c.action]]
  const field = (label: string, value: string) =>
    sections.push('### ' + label, '    ' + value.replace(/\r\n?|\n/g, '\n    '))
  const refs = referenced(c).map((ref, i) => {
    const name = atlas.nodes.find((n) => n.id === ref)?.title || '未知节点'
    return name + ' (' + ref + ' @ ' + c.revisions[i] + ')'
  })
  if (refs.length) field('关联节点（当前名称）与来源版本', refs.join('\n'))
  if ('idea' in c) {
    const n = c.idea
    field('点子名称', n.title)
    field(
      '领域、类型与标签',
      [topic[n.domain].label, kinds[n.kind], n.year, ...n.tags].filter((v) => v !== undefined).join(' · '),
    )
    field('目标与构想', n.summary)
    field('待验证问题', n.question)
    field('最小验证步骤', n.test)
    if (c.action === 'revise') field('修订理由', c.reason)
  } else if (c.action === 'link') {
    field('关系（第一项指向第二项）', relations[c.edge.type])
    field('理由', c.edge.reason)
  } else {
    const e = c.evidence
    field('证据与结果', references[e.kind] + ' · ' + e.title)
    field('来源', e.url)
    field('说明与局限', e.note)
    field('来源许可（自填）', e.license || '未知，仅引用')
  }
  field('署名与记录', [c.author || '匿名', c.createdAt, c.id].join('\n'))
  sections.push('请在公开前核对授权和隐私。上述内容有待审查。')
  return sections.join('\n\n')
}

export function issueUrl(c: Change, atlas: Atlas): string {
  const title =
    'idea' in c ? c.idea.title : c.action === 'evidence' ? c.evidence.title : c.edge.reason.slice(0, 60)
  const url = new URL(repo + '/issues/new')
  url.searchParams.set('title', '[Idea] ' + actions[c.action] + ' · ' + title.replace(/\s+/g, ' '))
  url.searchParams.set('body', issueBody(c, atlas))
  if (url.href.length > 7500) url.searchParams.delete('body')
  return url.href
}
