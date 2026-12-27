import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import projects from '../content/research-projects.json'
import { seed } from '../src/atlas'
import { primary, provenance } from '../src/corpus'

describe('研究团队与开源项目', () => {
  it('每个条目都对应图谱中的唯一节点，且覆盖当前研究、开放问题和未来设想', () => {
    // JSON 解析会覆盖重名键，因此还需比对原始节点 ID。
    const raw = readFileSync(new URL('../content/research-projects.json', import.meta.url), 'utf8')
    const ids = Array.from(raw.matchAll(/"(ht-[a-z0-9-]+)"\s*:/g), (match) => match[1])
    expect(ids).toEqual(Object.keys(projects))

    const nodes = new Set(seed.nodes.map((node) => node.id))
    const statuses = new Set()
    for (const id of ids) {
      expect(nodes.has(id), id).toBe(true)
      expect(primary(id), id).toBe(id)
      const ref = provenance.get(id)?.find((item) => item.id === id)
      expect(ref, id).toBeDefined()
      expect(ref?.catalogueOnly, id).not.toBe(true)
      statuses.add(ref?.status)
    }
    expect(statuses).toEqual(new Set(['current', 'problem', 'future']))
  })

  it('提供团队名称、项目名称、中文说明和可直接访问的唯一仓库地址', () => {
    const urls = new Set<string>()
    for (const [id, entry] of Object.entries(projects)) {
      for (const field of [entry.team, entry.project, entry.note]) {
        expect(field.trim(), id).not.toBe('')
        expect(field, id).not.toMatch(/[<>\r\n]/)
      }
      expect(entry.note, id).toMatch(/\p{Script=Han}/u)
      expect(entry.url, id).toMatch(/^https:\/\/github\.com\/[\w-]+\/[\w.-]+$/)
      urls.add(entry.url.toLowerCase())
    }
    expect(urls.size).toBe(Object.keys(projects).length)
  })
})
