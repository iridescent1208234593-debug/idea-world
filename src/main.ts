import './style.css'
import { type Domain, domains, type Kind } from './model'
import { topic, source, light } from './catalog'
import { esc, icon, external, toast, options } from './ui'
import { index, records, loadProblem, commit, save, download, readFile, errorText } from './workspace'
import { type Draft, type Change } from './contributions'
import { editor, verbs, heading, toDraft, preview, domainLabels } from './editor'
import { attachMap, resetCamera } from './map'
import { cover, question } from './home'
import { database, sortBy } from './database'
import { library, detail, timeline, contributions, changeTarget, row, routes } from './panels'
import { experiment } from './experiment'
import mark from './brand.svg?raw'
import agpl from '../LICENSE?raw'
import reserved from '../LICENSE.md?raw'
import thirdParty from '../THIRD-PARTY.txt?raw'
const logo = 'data:image/svg+xml,' + encodeURIComponent(mark)

document.querySelector<HTMLLinkElement>('#favicon')!.href = logo
type Page = 'home' | 'sources' | 'map' | 'list' | 'timeline' | 'work'
const app = document.querySelector<HTMLElement>('#app')!
const modal = document.querySelector<HTMLDialogElement>('#modal')!
let page: Page = 'home',
  domain: Domain | null = null,
  kind: Kind | '' = '',
  active = '',
  tab = 'idea'
let map: ReturnType<typeof attachMap> | undefined
let sourceFilter = 'implementation'
let pending: Change[] | null = null

app.innerHTML = `
<header>
 <button data-page="home" class="brand" aria-label="点子世界首页">${mark}<span>iridescently</span></button>
 <nav>
  <button data-page="map">点子图谱</button>
  <button data-page="list">点子库</button>
  <button data-page="timeline">文明时间线</button>
  <button data-page="sources">项目与资料</button>
  <button data-page="work">我的贡献<span id="total"></span></button>
 </nav>
 <div class="header-actions">
  ${external(source, icon('CodeXml', 19) + '<span>源代码</span>', 'source')}
  <button class="primary" data-edit="create">${icon('Plus', 19)}新建点子</button>
 </div>
</header>
<main>

 <div id="view"></div>
 <input hidden id="file" type="file" accept=".json,application/json">
</main>`

const view = document.querySelector<HTMLElement>('#view')!
const picker = document.querySelector<HTMLInputElement>('#file')!

function toolbar() {
  return `<div class="toolbar">
  <div class="search">${icon('Search', 19)}<input id="search" aria-label="搜索图谱" placeholder="搜索点子、问题或开源项目" autocomplete="off"><kbd>/</kbd>
    <div class="matches" hidden></div>
  </div>
  <div class="tools">
   <button data-do="path" class="ghost path" aria-label="查找关联路径">${icon('Route', 18)}<span>找路径</span></button>
   ${page !== 'map' ? '' : `<button class="ghost path" data-mode="list" aria-label="列表">${icon('List')}<span>列表</span></button>`}
  </div>
 </div>`
}
function filters() {
  return `<div class="filters">
 <div class="filter-title">按领域筛选</div>
 <button class="${!domain ? 'selected' : ''}" data-domain="">${icon('Layers', 16)}全部领域<small>${index.data.nodes.length}</small></button>
 ${domains.map((d) => `<button class="${domain === d ? 'selected' : ''}" style="--color:${page === 'map' ? light[d] : topic[d].color}" data-domain="${d}"><i class="dot"></i>${topic[d].label}<small>${index.data.nodes.filter((n) => n.domain === d).length}</small></button>`).join('')}
 </div>
 <select id="mobile-filter" aria-label="领域">${options({ '': '全部领域', ...domainLabels }, domain || '')}</select>`
}

function rememberView() {
  const state = new URLSearchParams()
  if (page !== 'home') state.set('view', page)
  if (active) state.set('idea', active)
  if (domain) state.set('domain', domain)
  if (tab !== 'idea' && active) state.set('tab', tab)
  if (kind && page === 'list') state.set('kind', kind)
  if (page === 'sources' && sourceFilter !== 'implementation') state.set('sources', sourceFilter)
  const hash = state.size ? '#' + state.toString() : ''
  if (location.hash !== hash) history.pushState(null, '', location.href.split('#')[0] + hash)
}
function restore() {
  const state = new URLSearchParams(location.hash.slice(1))
  const id = state.get('idea') || ''
  active = index.byId.has(id) ? id : ''
  const next = state.get('view') as Page
  page = ['map', 'list', 'timeline', 'work', 'sources'].includes(next) ? next : active ? 'map' : 'home'
  if (active && page === 'work') page = 'map'
  const group = state.get('domain') as Domain
  domain = domains.includes(group) ? group : null
  const type = state.get('kind') as Kind
  kind = ['method', 'problem', 'vision', 'milestone'].includes(type) ? type : ''
  const category = state.get('sources') || ''
  sourceFilter = ['reference', 'other'].includes(category) ? category : 'implementation'
  const pane = state.get('tab') || ''
  tab = ['links', 'evidence', 'log'].includes(pane) ? pane : 'idea'
  modal.close()
  render(false)
  if (id && !active) toast('这台设备没有该点子的记录，可先导入对应的 JSON。')
}
window.onpopstate = restore
function render(track = true) {
  if (track) rememberView()
  const oldList = view.querySelector('.page')?.scrollTop ?? 0
  const samePage = view.classList.contains(page)
  app.classList.toggle('landing', page === 'home')
  app.querySelector('.brand span')!.textContent = page === 'home' ? 'iridescently' : '点子世界'

  map?.destroy()
  map = undefined
  document
    .querySelectorAll('nav button')
    .forEach((b) => b.classList.toggle('active', b.getAttribute('data-page') === page))
  document.querySelector('#total')!.textContent = records.length ? String(records.length) : ''
  if (page === 'home') {
    view.className = 'home'
    view.innerHTML = cover()
    return
  }
  const n = index.byId.get(active)
  const effective = page === 'map' && n ? null : domain
  const board = `<div class="map" tabindex="0" aria-label="三维点子关系图，方向键旋转，按住 Shift 拖动平移"><canvas></canvas><div class="plane"></div></div>
    ${n ? `<button class="back ghost" data-do="reset">${icon('ArrowLeft')}完整图谱</button>` : ''}
    <div class="map-controls"><button aria-label="缩小" data-do="out">${icon('Minus')}</button>
    <button id="percent" data-do="fit" aria-label="重置缩放">100%</button>
    <button aria-label="放大" data-do="in">${icon('Plus')}</button><i></i><button aria-label="居中" data-do="fit">${icon('Maximize')}</button></div>
    <div class="map-hint">${icon('MousePointer2', 14)}拖动旋转　·　按住 Shift 拖动平移　·　滚轮缩放</div>`
  view.className = page + (n ? ' has-detail' : '')
  view.innerHTML = `<div class="workspace">
 ${
   page === 'work'
     ? contributions()
     : toolbar() +
       (page === 'map' && n ? '' : filters()) +
       (page === 'map'
         ? board
         : page === 'timeline'
           ? timeline(domain)
           : page === 'sources'
             ? library(domain, sourceFilter)
             : database(domain, kind, active))
 }
 <button class="about" data-do="about">${icon('CircleHelp', 16)} <span>关于点子世界</span></button>
 </div>${n ? detail(n, tab, page) : ''}`
  const list = view.querySelector<HTMLElement>('.page')
  if (list && samePage) list.scrollTop = oldList
  if (list && active)
    list.querySelector<HTMLElement>('[data-id="' + active + '"]')?.scrollIntoView({ block: 'nearest' })
  if (page === 'map')
    map = attachMap(view.querySelector<HTMLElement>('.workspace .map')!, index.data, effective, active)
  const input = document.querySelector<HTMLInputElement>('#search')
  if (input) {
    input.oninput = input.onfocus = () => showResults(input.value)
    input.onkeydown = (e) => {
      if (!e.isComposing && (e.key === 'Enter' || e.key === 'ArrowDown')) {
        e.preventDefault()
        const first = document.querySelector<HTMLButtonElement>('.matches:not([hidden]) button')
        if (e.key === 'Enter') first?.click()
        else first?.focus()
      }
    }
  }
}

function showResults(value: string) {
  const box = document.querySelector<HTMLElement>('.matches')!
  box.hidden = false
  const found = value.trim()
    ? index.find(value)
    : ['solar-mismatch', 'pollinator-count', 'dialogue', 'search', 'offline-classroom'].map((k) =>
        index.byId.get(k)!,
      )
  box.innerHTML =
    `<small>${value.trim() ? found.length + ' 个相关点子' : '推荐探索'}</small>` +
    found.map((n) => row(n)).join('') +
    (found.length ? '' : '<p>没有匹配项。试试其他关键词，或新建点子。</p>')
  box.scrollTop = 0
}
function hideSearch() {
  const box = document.querySelector<HTMLElement>('.matches')
  if (box) box.hidden = true
}
function openIdea(id: string, nextTab = 'idea') {
  if (!index.byId.has(id)) return
  modal.close()
  active = id
  tab = nextTab
  if (page === 'work' || page === 'home') page = 'map'
  const node = index.byId.get(active)!
  if (page === 'list') {
    if (domain && domain !== node.domain) domain = null
    if (kind && kind !== node.kind) kind = ''
  }
  render()
}
function reset() {
  resetCamera()
  domain = null
  active = ''
  kind = ''
  render()
}
function dialog(content: string) {
  modal.innerHTML = content
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function about() {
  dialog(
    heading('关于点子世界') +
      `
 <div class="info"><p>点子可以像代码一样分叉。选一个问题，提出另一条路线，再把验证结果或失败记录留给下一个人。</p>
 <p>当前有 ${index.data.nodes.length} 个点子、${index.data.edges.length} 条关系和 ${index.data.evidence.length} 项来源及证据。每种颜色代表一个领域。点的大小反映关联数量，选中点子可以查看具体关系与依据。</p>
 <p>个人操作保存在这台设备的浏览器中。导出 JSON 可离线交换记录。GitHub 提案需由你手动确认。</p>
 <button class="lab" data-do="lab">${icon('SlidersHorizontal')} 试一试光伏移峰实验 ${icon('ArrowUpRight')}</button>
 <p>© 2026 佳霖 · iridescently 和贡献者。原创代码 AGPL-3.0-only，原创图谱文字 ${external('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}。品牌标识等保留权利的内容受作品使用声明约束。外部材料各自授权，软件按原样提供。</p>
 ${external(source, '查看对应源代码 ' + icon('ArrowUpRight'), 'ghost')}
 <details><summary>AGPL-3.0-only</summary><pre>${esc(agpl)}</pre></details>
 <details><summary>iridescently 作品使用声明</summary><pre>${esc(reserved)}</pre></details>
 <details><summary>第三方开源许可</summary><pre>${esc(thirdParty)}</pre></details></div>`,
  )
}
function pathDialog(a = active || 'collab', b = a === 'pollinator-count' ? 'peace' : 'pollinator-count') {
  dialog(routes(a, b))
}
function record(draft: Draft) {
  const entry = commit(draft)
  openIdea(
    changeTarget(entry),
    entry.action === 'evidence' ? 'evidence' : entry.action === 'link' ? 'links' : 'idea',
  )
  toast('已保存到本地，可在「我的贡献」中导出或预览提案。')
}
function run(action: string) {
  switch (action) {
    case 'fullscreen':
      if (document.fullscreenElement) document.exitFullscreen()
      else document.documentElement.requestFullscreen().catch(() => toast('当前浏览器不支持全屏。'))
      break
    case 'share':
      if (location.protocol === 'file:' || /^local-[a-f0-9]{32}$/.test(active)) {
        dialog(
          heading('点子定位') +
            '<p>同一份图谱中可按此 ID 检索。分享本地点子需要一并导出贡献记录。</p><input readonly value="' +
            esc(active) +
            '">',
        )
      } else if (navigator.clipboard)
        navigator.clipboard
          .writeText(location.href)
          .then(() => toast('已复制点子链接。仅能在能访问该站点的设备上打开。'))
          .catch(() => toast('请复制地址栏链接。'))
      else toast('请复制地址栏链接。')
      break
    case 'close':
      active = ''
      render()
      break
    case 'close-modal':
      modal.close()
      break
    case 'reset':
      reset()
      break
    case 'locate':
      page = 'map'
      domain = null
      render()
      break
    case 'in':
      map?.change(1.2)
      break
    case 'out':
      map?.change(1 / 1.2)
      break
    case 'fit':
      map?.change(0)
      break
    case 'path':
      pathDialog()
      break
    case 'about':
      about()
      break
    case 'import':
      picker.click()
      break
    case 'export':
      download()
      break
    case 'copy': {
      const area = modal.querySelector<HTMLTextAreaElement>('#body')!
      area.select()
      navigator.clipboard
        ?.writeText(area.value)
        .then(() => toast('正文已复制'))
        .catch(() => toast('请复制选中的正文'))
      break
    }
    case 'lab': {
      dialog('')
      experiment(modal, (evidence) => record({ action: 'evidence', evidence, author: '' }))
      break
    }
    case 'undo': {
      const c = records.at(-1)!
      pending = records.slice(0, -1)
      dialog(
        heading('撤销最后一条记录') +
          `<p>将移除「${verbs[c.action]} · ${esc('idea' in c ? c.idea.title : c.action === 'evidence' ? c.evidence.title : c.edge.reason)}」。可先导出备份。</p>
    <footer><button class="ghost" data-do="export">导出备份</button><button class="primary" data-do="apply">确认撤销</button></footer>`,
      )
      break
    }
    case 'apply':
      if (pending) {
        save(pending)
        pending = null
        modal.close()
        render()
        toast('本地记录已更新。')
      }
      break
  }
}

document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement
  if (!target.closest('.search')) hideSearch()
  const b = target.closest('button')
  if (!b) return
  const d = b.dataset
  try {
    if (d.page) {
      page = d.page as Page
      sourceFilter = 'implementation'
      reset()
    } else if (d.step) {
      document.querySelector('.suggestion')!.innerHTML = question(Number(d.step))
    } else if (d.sort) {
      sortBy(d.sort)
      render()
    } else if (d.mode) {
      page = d.mode as Page
      active = ''
      render()
    } else if (d.id) openIdea(d.id)
    else if (d.domain !== undefined) {
      domain = (d.domain as Domain) || null
      active = ''
      render()
    } else if (d.kind !== undefined) {
      kind = d.kind as Kind
      render()
    } else if (d.sourceKind !== undefined) {
      sourceFilter = d.sourceKind
      render()
    } else if (d.tab) {
      tab = d.tab
      render()
    } else if (d.edit)
      dialog(
        editor(
          d.edit as Draft['action'],
          index.data,
          d.edit === 'create' ? undefined : index.byId.get(active),
          domain || undefined,
        ),
      )
    else if (d.preview)
      dialog(
        preview(
          records.find((c) => c.id === d.preview)!,
          index.data,
        ),
      )
    else if (d.search) {
      const input = document.querySelector<HTMLInputElement>('#search')!
      if (innerWidth <= 850) {
        active = ''
        render()
      }
      const field = input.isConnected ? input : document.querySelector<HTMLInputElement>('#search')!
      field.value = d.search
      field.focus()
      showResults(field.value)
    } else if (d.do) run(d.do)
  } catch (err) {
    toast(errorText(err))
  }
})

document.addEventListener('change', (e) => {
  const el = e.target as HTMLSelectElement
  if (el.id === 'mobile-filter') {
    domain = (el.value as Domain) || null
    active = ''
    render()
  }
  if (el.id === 'idea-kind') {
    const year = modal.querySelector<HTMLInputElement>('[name="year"]')!
    year.required = el.value === 'milestone'
    year.disabled = !year.required
    modal.querySelector<HTMLElement>('#year-row')!.hidden = !year.required
  }
  if (el.id === 'start' || el.id === 'end') {
    pathDialog(
      modal.querySelector<HTMLSelectElement>('#start')!.value,
      modal.querySelector<HTMLSelectElement>('#end')!.value,
    )
    modal.querySelector<HTMLElement>('#' + el.id)?.focus()
  }
})
modal.addEventListener('submit', (e) => {
  e.preventDefault()
  const form = e.target as HTMLFormElement
  try {
    record(toDraft(form))
  } catch (err) {
    form.querySelector('[role=alert]')!.textContent = errorText(err)
  }
})
picker.onchange = async () => {
  const file = picker.files?.[0]
  picker.value = ''
  if (!file) return
  try {
    pending = await readFile(file)
    const count = pending.length - records.length
    if (!count) {
      toast('没有新记录。')
      return
    }
    dialog(
      heading('合并本地记录') +
        `<p>新文件有 ${count} 条未导入记录。合并后将保留原有记录和署名，请只接受可信来源。</p>
 <footer><button class="ghost" data-do="close-modal">取消</button><button class="primary" data-do="apply">确认导入</button></footer>`,
    )
  } catch (err) {
    toast(errorText(err))
  }
}
document.addEventListener('keydown', (e) => {
  if (modal.open) return
  if (e.key === 'Escape') {
    if (document.querySelector('.matches:not([hidden])')) {
      hideSearch()
      ;(document.activeElement as HTMLElement)?.blur()
    } else if (active) {
      active = ''
      render()
    } else if (domain) reset()
  }
  if (
    e.key === '/' &&
    !e.ctrlKey &&
    !e.metaKey &&
    !(e.target instanceof HTMLInputElement) &&
    page !== 'work'
  ) {
    e.preventDefault()
    if (page === 'home') {
      page = 'list'
      render()
    }
    if (innerWidth <= 850 && active) {
      active = ''
      render()
    }
    document.querySelector<HTMLInputElement>('#search')?.focus()
  }
  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && (e.target as Element).closest('.matches')) {
    e.preventDefault()
    const next =
      e.key === 'ArrowUp'
        ? (e.target as Element).previousElementSibling
        : (e.target as Element).nextElementSibling
    if (next instanceof HTMLButtonElement) next.focus()
    else document.querySelector<HTMLInputElement>('#search')?.focus()
  }
})
restore()
if (loadProblem) toast(loadProblem)
