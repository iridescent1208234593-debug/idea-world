import { seed } from './atlas'
import { phase, provenance, providerOf, providers, type Reference } from './corpus'
import type { Idea } from './model'
import reviews from '../content/progress.json'

export type ProgressKey = 'solved' | 'partial' | 'research' | 'open' | 'future' | 'unknown'

export const stages: Record<ProgressKey, { label: string; color: string; description: string }> = {
  solved: { label: '已经攻克', color: '#69e2a1', description: '有记录可查的具体突破和发生时间。' },
  partial: { label: '部分攻克', color: '#ffce63', description: '已有可行办法，仍受条件或规模限制。' },
  research: { label: '正在研究', color: '#69baff', description: '来源记录的研究方向、团队与项目。' },
  open: { label: '尚未攻克', color: '#fff9e9', description: '来源列出的开放问题，仍缺关键证据或方案。' },
  future: { label: '未来设想', color: '#c59aff', description: '依赖前置技术的设想，时间预测仅供参考。' },
  unknown: { label: '待核实', color: '#889f9f', description: '现有资料不足以判断进展。' },
}

export interface Assessment {
  key: ProgressKey
  basis: string
  result: string
  limit: string
  url?: string
  by?: string
  requires?: string[]
}

type Review = Pick<Assessment, 'result' | 'limit' | 'by'> & {
  id: string
  key: Exclude<ProgressKey, 'unknown'>
  evidence?: string
  source?: string
  url?: string
}

const originals = new Map(seed.nodes.map((n) => [n.id, n]))
const findings = new Map<string, Assessment>()
const restricted = new Set<string>()

function attribution(r: Reference) {
  return providers[providerOf(r.id)][0] + ' · ' + phase(r)
}

// A source's phase can flag an ongoing topic, but a year or a history entry alone
// cannot say which problem was solved. Only scoped reviews can make that claim.
function reported(r: Reference, title: string): Assessment | undefined {
  const source = { basis: attribution(r), url: r.url }
  switch (r.status) {
    case 'current':
      return {
        ...source,
        key: 'research',
        result: '来源将「' + title + '」列入当前研究。',
        limit: '具体团队、实验结果和最新进展需查阅项目记录。',
      }
    case 'problem':
      return {
        ...source,
        key: 'open',
        result: '来源将「' + title + '」列为开放问题。',
        limit: '可能已有局部成果。判断是否解决，还需核对适用条件和验证结果。',
      }
    case 'future':
      return {
        ...source,
        key: 'future',
        result: '来源提出的设想是「' + title + '」。',
        limit: '实现条件和可行性仍待验证，预测年份不能当作完成日期。',
      }
  }
}

for (const [id, refs] of provenance) {
  if (refs.some((r) => r.catalogueOnly)) {
    restricted.add(id)
    continue
  }
  const phases = refs.filter((r) => r.status)
  if (!phases.length || phases.some((r) => r.status !== phases[0].status)) continue
  const finding = reported(phases[0], originals.get(id)!.title)
  if (finding) findings.set(id, finding)
}

const evidence = new Map(seed.evidence.map((e) => [e.id, e]))
for (const { id, key, result, limit, by, evidence: ref, source, url } of reviews as Review[]) {
  if (!originals.has(id) || restricted.has(id)) throw new Error('无法评估该节点 ' + id)
  const item = ref && evidence.get(ref)
  const record = provenance.get(id)?.find((r) => 'ref-' + r.id === ref)
  const basis = source || (record ? attribution(record) : item && item.title)
  const link = url || (item && item.url)
  if (!basis || !link || (item && !item.targets.includes(id))) throw new Error('缺少对应依据 ' + id)
  findings.set(id, { key, result, limit, basis: '专题核对 · ' + basis, url: link, ...(by && { by }) })
}

// Only directed prerequisite edges qualify. Related topics, chronology and
// classification links do not imply that one innovation depends on another.
for (const { type, from, to } of seed.edges) {
  if (type !== 'depends_on' || restricted.has(to)) continue
  const finding = findings.get(from)
  if (finding?.key === 'future') (finding.requires ??= []).push(to)
}

function unchanged(n: Idea) {
  const original = originals.get(n.id)
  return (
    original === n ||
    (original &&
      original.title === n.title &&
      original.kind === n.kind &&
      original.domain === n.domain &&
      original.year === n.year &&
      original.summary === n.summary &&
      original.question === n.question &&
      original.test === n.test)
  )
}

export function progressOf(n: Idea): ProgressKey {
  return (unchanged(n) && findings.get(n.id)?.key) || 'unknown'
}

export function assessment(n: Idea): Assessment {
  const original = unchanged(n)
  const finding = original && findings.get(n.id)
  if (finding) return finding
  const ref = original && !restricted.has(n.id) && provenance.get(n.id)?.[0]
  return {
    key: 'unknown',
    basis: ref ? attribution(ref) : restricted.has(n.id) ? '仅收录目录' : '尚无进展评估',
    result: ref ? '来源收录了「' + n.title + '」，尚未核对具体进展。' : '这条记录还没有可核对的进展结论。',
    limit: '判断进展需要明确的目标、实现条件和验证记录。年代、奖项或提案本身不足以确定结论。',
    ...(ref && { url: ref.url }),
  }
}
