import './picker.css'
import { topic } from './catalog'
import type { Idea } from './model'
import { esc, icon } from './ui'
import { index } from './workspace'

const pageSize = 80
const maxTargets = 12
const labels = { start: '起点', end: '终点', to: '目标点子' }
const searches = { start: '查找出发点', end: '查找到达点', to: '查找关联候选' }

function search(name: string, label: string) {
  return `<div class="pick-search">${icon('Search', 15)}
    <input type="search" aria-label="${label}" aria-controls="${name}" placeholder="搜索名称或 ID"
      autocomplete="off" enterkeyhint="search" maxlength="120">
    </div>`
}

export function nodePicker(name: keyof typeof labels, selected = '', except = '') {
  return `<div class="node-pick" data-selected="${esc(selected)}" data-except="${esc(except)}">
    <label for="${name}">${labels[name]}</label>
    ${search(name, searches[name])}
    <select id="${name}" name="${name}" required></select>
    <small class="pick-status" aria-live="polite"></small>
  </div>`
}

export function multiPicker(action: 'fork' | 'evidence', selected = '') {
  return `<details class="node-pick pick-many" data-selected="${esc(selected)}" open>
    <summary>${action === 'fork' ? '从哪些点子分叉' : '证据关联哪些点子'}<small class="pick-count"></small></summary>
    ${search('pick-results', action === 'fork' ? '搜索分叉来源' : '搜索关联点子')}
    <div class="pick-list" id="pick-results"></div>
    <small class="pick-status" aria-live="polite"></small>
  </details>`
}

function checkbox(idea: Idea, checked: boolean) {
  return `<label>
    <input type="checkbox" name="targets" value="${esc(idea.id)}" ${checked ? 'checked' : ''}>
    <span>${esc(idea.title)}</span><small>${topic[idea.domain].label}</small>
  </label>`
}

function option(idea: Idea, selected: boolean) {
  return `<option value="${esc(idea.id)}" ${selected ? 'selected' : ''}>${topic[idea.domain].label} · ${esc(idea.title)}</option>`
}

// Rebind only the controls in the newly rendered dialog. The native fields
// remain the source of truth for FormData and the route change handler.
export function bindPickers(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>('.node-pick').forEach(bind)
}

function bind(box: HTMLElement) {
  const field = box.querySelector<HTMLInputElement>('input[type="search"]')!
  const status = box.querySelector<HTMLElement>('.pick-status')!
  const select = box.querySelector<HTMLSelectElement>('select')
  const list = box.querySelector<HTMLElement>('.pick-list')
  const count = box.querySelector<HTMLElement>('.pick-count')
  const { selected, except } = box.dataset
  const chosen = new Set(selected && index.byId.has(selected) ? [selected] : [])
  let first: Idea | undefined

  function updateChecks() {
    if (!list || !count) return
    count.textContent = `已选 ${chosen.size} / ${maxTargets}`
    let tabbable = true
    list.querySelectorAll<HTMLInputElement>('input').forEach((el) => {
      el.disabled = !el.checked && chosen.size >= maxTargets
      el.tabIndex = !el.disabled && tabbable ? 0 : -1
      if (!el.disabled) tabbable = false
    })
  }

  function draw() {
    const q = field.value.trim()
    const pinned = [...chosen].map((id) => index.byId.get(id)!)
    const matches = q ? index.find(q) : index.data.nodes
    const rows: Idea[] = []
    let limited = false
    const cap = pageSize - (select ? 1 : chosen.size)
    first = matches.find((n) => n.id !== except)
    for (const idea of matches) {
      if (idea.id === except || chosen.has(idea.id)) continue
      if (rows.length >= cap) {
        limited = true
        break
      }
      rows.push(idea)
    }
    status.textContent =
      !rows.length && q ? '没有其他匹配项' : limited ? '仅列出前 80 项，可继续输入关键词' : ''
    if (list) {
      list.innerHTML =
        pinned.map((n) => checkbox(n, true)).join('') + rows.map((n) => checkbox(n, false)).join('')
      list.scrollTop = 0
      updateChecks()
    }
    if (select) {
      const current = pinned.length
        ? option(pinned[0], true)
        : '<option value="" disabled selected>请选择点子</option>'
      select.innerHTML = current + rows.map((n) => option(n, false)).join('')
      if (q && rows.length) select.size = Math.min(rows.length + 1, 5)
      else select.removeAttribute('size')
    }
  }

  if (list) {
    list.onkeydown = (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
      event.preventDefault()
      const items = [...list.querySelectorAll<HTMLInputElement>('input:enabled')]
      const next = items.indexOf(event.target as HTMLInputElement) + (event.key === 'ArrowDown' ? 1 : -1)
      if (next < 0) field.focus()
      else items[next]?.focus()
    }
    list.onchange = (event) => {
      const el = event.target as HTMLInputElement
      if (el.checked) chosen.add(el.value)
      else chosen.delete(el.value)
      updateChecks()
    }
  }
  if (select) {
    select.onchange = () => {
      chosen.clear()
      chosen.add(select.value)
      field.value = ''
      draw()
    }
  }
  field.addEventListener('input', (event) => {
    if (!(event as InputEvent).isComposing) draw()
  })
  field.addEventListener('compositionend', draw)
  field.onkeydown = (event) => {
    if (event.isComposing || (event.key !== 'Enter' && event.key !== 'ArrowDown')) return
    event.preventDefault()
    if (event.key === 'ArrowDown') {
      const target = select ?? list?.querySelector<HTMLInputElement>('input:not(:checked):enabled')
      target?.focus()
      return
    }
    if (!field.value.trim() || !first) return
    if (select) {
      select.value = first.id
      select.dispatchEvent(new Event('change', { bubbles: true }))
    } else {
      if (chosen.has(first.id)) return
      const checkbox = list?.querySelector<HTMLInputElement>('input:not(:checked):enabled')
      if (checkbox) {
        checkbox.click()
        field.value = ''
        draw()
      }
    }
  }
  draw()
}
