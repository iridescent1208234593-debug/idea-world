import type { Domain, Kind, Relation, Evidence } from './model'
export const light: Record<Domain, string> = {
  ecology: '#76dfc1',
  energy: '#ffb76d',
  space: '#81c7fc',
  society: '#ef9997',
  knowledge: '#beb8ff',
  learning: '#f9d98b',
}
export const topic: Record<Domain, { label: string; root: string; color: string }> = {
  ecology: { label: '自然生态', root: 'biodiversity', color: '#097e69' },
  energy: { label: '能源材料', root: 'clean-energy', color: '#a45411' },
  space: { label: '地球与太空', root: 'earth-observation', color: '#24699f' },
  society: { label: '社会协作', root: 'peace', color: '#a13b48' },
  knowledge: { label: '知识共享', root: 'collab', color: '#6459a7' },
  learning: { label: '教育文化', root: 'learning-access', color: '#8c620c' },
}
export const kinds: Record<Kind, string> = {
  vision: '愿景',
  problem: '问题',
  method: '方案',
  milestone: '里程碑',
}
export const relations: Record<Relation, string> = {
  subgoal_of: '子目标属于',
  depends_on: '依赖',
  derived_from: '衍生自',
  alternative_to: '替代方案',
  related_to: '相关',
}
export const references: Record<Evidence['kind'], string> = {
  reference: '参考资料',
  implementation: '开源与实现',
  supports: '支持',
  challenges: '反例',
  inconclusive: '暂无定论',
  failure: '失败记录',
}
export const repo = 'https://github.com/iridescent1208234593-debug/idea-world'
export const source = import.meta.env?.VITE_SOURCE_URL || repo + '/tree/feat/idea-atlas'
