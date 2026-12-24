import { append, applyChanges, exportHistory, importHistory, type Change, type Draft } from './contributions'
import { Index, seed } from './atlas'
import { toast } from './ui'

const key = 'idea-world:contributions:v1'
let original: string | null = null
export let records: Change[] = []
export let loadProblem = ''
try {
  original = localStorage.getItem(key)
  if (original !== null) records = importHistory(seed, [], original)
} catch {
  loadProblem = '无法读取本地记录。已暂停写入，原记录会保留。请检查浏览器的存储设置。'
}
export let index = new Index(applyChanges(seed, records))

export function save(next: Change[]) {
  if (loadProblem) throw new Error(loadProblem)
  const nextAtlas = applyChanges(seed, next)
  const raw = exportHistory(next)
  if (localStorage.getItem(key) !== original) throw new Error('其他标签页已更新记录，请重新载入页面再编辑。')
  try {
    localStorage.setItem(key, raw)
  } catch {
    throw new Error('存储不足或浏览器禁止写入，未保存。请先导出已有记录。')
  }
  original = raw
  records = next
  index.destroy()
  index = new Index(nextAtlas)
}
export function commit(draft: Draft) {
  save(append(seed, records, draft))
  return records.at(-1)!
}
export function download() {
  const blob = new Blob([loadProblem && original ? original : exportHistory(records)], {
    type: 'application/json',
  })
  const a = document.createElement('a')
  a.download = 'idea-world-' + new Date().toISOString().slice(0, 10) + '.json'
  a.href = URL.createObjectURL(blob)
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 1000)
}
export async function readFile(file: File) {
  if (file.size > 4 * 1024 * 1024) throw new Error('文件超过 4 MiB')
  return importHistory(seed, records, await file.text())
}
export function errorText(e: unknown) {
  return e instanceof Error ? e.message : '操作未完成'
}
window.addEventListener('storage', (e) => {
  if (e.key === key) toast('其他标签页已更新记录，请重新载入页面。')
})
