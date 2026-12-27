import './style.css'
import {
  browse,
  restoreBrowse,
  storeBrowse,
  feedNotes,
  paging,
  ringSize,
  dated,
  eligible,
  historical,
  inScope,
  pageSize,
} from './browse'
import { era } from './epochs'
import { primary } from './corpus'
import { type Domain, domains, type Kind } from './model'
import { topic, source, light } from './catalog'
import { esc, icon, external, toast, options } from './ui'
import { index, records, loadProblem, commit, save, download, readFile, errorText } from './workspace'
import { type Draft, type Change } from './contributions'
import { bindPickers, editor, verbs, heading, toDraft, preview, domainLabels } from './editor'
import { attachMap, resetCamera } from './map'
import { worldTree } from './tree'
import { attachTree } from './canopy'
import { cover, question } from './home'
import { database, sortBy } from './database'
import { progressView, attachFlows } from './progress-view'
import { library, detail, timeline, contributions, changeTarget, row, routes } from './panels'
import { experiment } from './experiment'
import mark from './brand.svg?raw'
import agpl from '../docs/licenses/AGPL-3.0-only.txt?raw'
import reserved from '../LICENSE.md?raw'
import techLicense from '../docs/licenses/TechTree-MIT.txt?raw'
import thirdParty from '../THIRD-PARTY.txt?raw'
import './spirit.css'
import { frontier, skyCredits } from './frontier'
import { firstGoal, keys, emptyCamera } from './constellation'
import { attachOrbit } from './orbit'
import { bright, findStars, type CatalogStar } from './firmament'
import { linkedResources } from './resources'
import './frontier.css'
const logo = 'data:image/svg+xml,' + encodeURIComponent(mark)

document.querySelector<HTMLLinkElement>('#favicon')!.href = logo
type Page = 'frontier' | 'home' | 'sources' | 'map' | 'list' | 'timeline' | 'tree' | 'progress' | 'work'
const app = document.querySelector<HTMLElement>('#app')!
const modal = document.querySelector<HTMLDialogElement>('#modal')!
let page: Page = 'home',
  domain: Domain | null = null,
  kind: Kind | '' = '',
  active = '',
  tab = 'idea'
let map: ReturnType<typeof attachMap> | undefined
let focus = firstGoal,
  lastGoal = firstGoal
let targetStar: CatalogStar | undefined
const camera = emptyCamera()
let webRoute = false
let from = ''
let sourceFilter = 'implementation'
let pending: Change[] | null = null

app.innerHTML = `
<header>
 <button data-page="home" class="brand" aria-label="点子世界首页">${mark}<span>iridescently</span></button>
 <nav>
  <button data-page="map">点子图谱</button>
  <button data-page="list">点子库</button>
  <button data-page="tree">文明时间线</button>
  <button data-page="progress">进展图谱</button>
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
  <div class="search">${icon('Search', 19)}<input id="search" aria-label="搜索图谱" placeholder="${page === 'tree' || page === 'timeline' ? '搜索发明与学科' : page === 'frontier' ? '搜索星名、编号或点子' : '搜索点子、学科、发明或项目'}" autocomplete="off"><kbd>/</kbd>
    <div class="matches" hidden></div>
  </div>
  <div class="tools">
  ${page === 'frontier' ? `<div class="switch-orbits"><button data-aim="${esc(lastGoal)}" aria-pressed="${!keys.includes(focus)}">探索目标</button><button data-aim="all" aria-pressed="${focus !== 'sky' && focus !== 'nearby' && keys.includes(focus)}">全部资源</button><button data-aim="sky" aria-pressed="${focus === 'sky' || focus === 'nearby'}">真实星空</button></div>` : ''}
  ${page === 'map' ? `<button class="path ghost" data-page="frontier" aria-label="未来星图">${icon('Orbit', 18)}<span>未来星图</span></button>` : ''}
   ${
     page === 'timeline' || page === 'tree'
       ? `<div class="tabs mode">
     <button data-time-view="tree" aria-pressed="${page === 'tree'}" class="${page === 'tree' ? 'on' : ''}">${icon('GitBranch', 16)}世界树</button>
     <button data-time-view="timeline" aria-pressed="${page === 'timeline'}" class="${page === 'timeline' ? 'on' : ''}">${icon('List', 16)}年表</button></div>`
       : ''
   }
   <button data-do="path" class="ghost path" aria-label="查找关联路径">${icon('Route', 18)}<span>找路径</span></button>
   ${page !== 'map' ? '' : `<button class="ghost path" data-mode="tree" aria-label="世界树">${icon('GitBranch')}<span>世界树</span></button><button class="ghost path" data-mode="list" aria-label="列表">${icon('List')}<span>列表</span></button>`}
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

function rememberView(replace = false) {
  const state = new URLSearchParams()
  if (page !== 'home') state.set('view', page)
  if (active) state.set('idea', active)
  if (page === 'frontier') state.set('focus', focus)
  if (page === 'frontier' && (focus === 'nearby' || focus === 'sky') && targetStar)
    state.set('star', targetStar.designation)
  if (domain) state.set('domain', domain)
  if (page === 'tree' && webRoute) state.set('trail', 'web')
  if (page === 'tree' && active && from) state.set('from', from)
  if (tab !== 'idea' && active) state.set('tab', tab)
  if (kind && page === 'list') state.set('kind', kind)
  if (page === 'sources' && sourceFilter !== 'implementation') state.set('sources', sourceFilter)
  storeBrowse(state, page)
  const hash = state.size ? '#' + state.toString() : ''
  if (location.hash !== hash)
    history[replace ? 'replaceState' : 'pushState'](null, '', location.href.split('#')[0] + hash)
}
function restore() {
  const state = new URLSearchParams(location.hash.slice(1))
  restoreBrowse(state)
  const id = primary(state.get('idea') || '')
  active = index.byId.has(id) ? id : ''
  const next = state.get('view') as Page
  page = ['map', 'list', 'timeline', 'tree', 'progress', 'work', 'sources', 'frontier'].includes(next)
    ? next
    : active
      ? 'map'
      : 'home'
  webRoute = page === 'tree' && state.get('trail') === 'web'
  from = state.get('from') || ''
  if (page === 'frontier') {
    const key = state.get('focus') || firstGoal
    focus =
      keys.includes(key) ||
      (index.byId.has(key) &&
        (linkedResources.has(key) || index.links(key).some((e) => e.type === 'depends_on' && e.from === key)))
        ? key
        : firstGoal
    const designation = state.get('star')
    targetStar =
      designation && (focus === 'sky' || focus === 'nearby')
        ? bright.find((s) => s.designation === designation && (focus !== 'nearby' || s.pc))
        : undefined
    if (!keys.includes(focus)) lastGoal = focus
    Object.assign(camera, emptyCamera())
  }
  if (active && page === 'work') page = 'map'
  const group = state.get('domain') as Domain
  domain = domains.includes(group) && (page !== 'frontier' || keys.includes(focus)) ? group : null
  if (page === 'progress') {
    if (browse.stage === 'unknown' || browse.stage === 'known') browse.stage = ''
    if (browse.axis === 'era') domain = null
    else browse.era = ''
    browse.q = browse.feed = browse.group = ''
  } else if (page !== 'list' && browse.era === 'undated') browse.era = ''
  const type = state.get('kind') as Kind
  kind = ['method', 'problem', 'vision', 'milestone', 'topic'].includes(type) ? type : ''
  const category = state.get('sources') || ''
  sourceFilter = ['reference', 'other', 'feeds'].includes(category) ? category : 'implementation'
  const pane = state.get('tab') || ''
  tab = ['links', 'evidence', 'log'].includes(pane) ? pane : 'idea'
  modal.close()
  render(false)
  if (id && !active) toast('这台设备没有该点子的记录，可先导入对应的 JSON。')
}
window.onpopstate = restore
// A visible dependency can lead outside the current ring, discipline, or source.
// Keep every filter whose result still includes the destination.
function reconcileTree() {
  const n = index.byId.get(active)
  if (!n) return
  if (n.year === undefined) {
    page = 'map'
    domain = null
    restoreBrowse()
    return
  }
  if (domain !== n.domain) domain = null
  if (browse.q && !index.find(browse.q).some((item) => item.id === active)) browse.q = ''
  if (browse.group && !eligible(n)) browse.group = ''
  if (!eligible(n) || dated(n).year === undefined) browse.feed = browse.group = ''
  if (browse.era && era(dated(n).year!) !== browse.era) browse.era = ''
  if (!inScope(n, '')) browse.stage = ''
}
function render(track = true, top = false) {
  if (page === 'tree') reconcileTree()
  if (track) rememberView()
  const prevFilters = view.querySelector('.filters')?.scrollTop ?? 0
  const oldList = view.querySelector('.page')?.scrollTop ?? 0
  const samePage = view.classList.contains(page)
  app.classList.toggle('landing', page === 'home')
  app.querySelector('.brand span')!.textContent = page === 'home' ? 'iridescently' : '点子世界'

  map?.destroy()
  map = undefined
  document
    .querySelectorAll('nav button')
    .forEach((b) =>
      b.classList.toggle(
        'active',
        b.getAttribute('data-page') === (page === 'frontier' ? 'map' : page === 'timeline' ? 'tree' : page),
      ),
    )
  document.querySelector('#total')!.textContent = records.length ? String(records.length) : ''
  if (page === 'home') {
    view.className = 'home'
    view.innerHTML = cover()
    return
  }
  const n = index.byId.get(active)
  const effective = page === 'map' && n ? null : domain
  const neighbours =
    n && page === 'map' ? new Set(index.links(n.id).map((e) => (e.to === n.id ? e.from : e.to))).size : 0
  const board = `<div class="map" tabindex="0" aria-label="三维点子关系图，方向键旋转，按住 Shift 拖动平移"><canvas></canvas><div class="plane"></div></div>
    ${n ? `<button class="back ghost" data-do="reset">${icon('ArrowLeft')}完整图谱</button>` : ''}
    ${neighbours ? paging(neighbours, 'ring', ringSize) : '<div class="map-caption">' + (domain ? '领域选读' : '学科总览') + ' · ' + index.data.nodes.filter((v) => !domain || v.domain === domain).length + ' 条记录</div>'}
    <div class="map-controls"><button aria-label="缩小" data-do="out">${icon('Minus')}</button>
    <button id="percent" data-do="fit" aria-label="重置缩放">100%</button>
    <button aria-label="放大" data-do="in">${icon('Plus')}</button><i></i><button aria-label="居中" data-do="fit">${icon('Maximize')}</button></div>
    <div class="map-hint">${icon('MousePointer2', 14)}拖动旋转　·　按住 Shift 拖动平移　·　滚轮缩放</div>`
  view.className = page + (n ? ' has-detail' : '')
  const space = page === 'frontier' ? frontier(focus, domain, active) : null
  const oldStars = samePage && !top ? view.querySelector('.star-list')?.scrollTop : 0
  const tree = page === 'tree' ? worldTree(domain, active, webRoute, from) : null
  view.innerHTML = `<div class="workspace">
 ${
   tree
     ? toolbar() + tree.content
     : space
       ? toolbar() + space.content
       : page === 'progress'
         ? toolbar() + progressView(domain, active)
         : page === 'work'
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
 </div>${n ? detail(n, tab, page, tree?.context) : ''}`
  if (space) {
    const stars = view.querySelector('.star-list')
    if (stars) stars.scrollTop = oldStars ?? 0
    map = attachOrbit(view, space.scene, camera, active, openIdea, targetStar, (star) => {
      if (star !== targetStar) {
        targetStar = star
        rememberView(true)
      }
    })
  }
  if (tree) map = attachTree(view, tree, openIdea)
  if (page === 'progress') attachFlows(view, selectFlow)
  const side = view.querySelector<HTMLElement>('.filters')
  if (samePage && side) side.scrollTop = prevFilters
  const list = view.querySelector<HTMLElement>('.page')
  if (list && samePage && !top) list.scrollTop = oldList
  if (list && active)
    list.querySelector<HTMLElement>('[data-id="' + active + '"]')?.scrollIntoView({ block: 'nearest' })
  if (page === 'map')
    map = attachMap(
      view.querySelector<HTMLElement>('.workspace .map')!,
      index.data,
      effective,
      active,
      Math.min(browse.ring, Math.max(0, Math.ceil(neighbours / ringSize) - 1)) * ringSize,
    )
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
  const stars = page === 'frontier' ? findStars(value) : []
  const suggestions = stars
    .map(
      (star) =>
        `<button class="result" data-star="${star.id}">${icon('Orbit', 16)} <strong>${esc(star.name || star.designation)}</strong><small>${star.name ? star.designation : '真实星空'}</small></button>`,
    )
    .join('')
  box.innerHTML =
    (suggestions ? '<small>真实星空</small>' + suggestions : '') +
    (stars.length && !found.length
      ? ''
      : `<small>${value.trim() ? found.length + ' 个相关点子' : '推荐探索'}</small>`) +
    found
      .slice(0, 60)
      .map((n) => row(n))
      .join('') +
    (value.trim() && found.length
      ? '<button class="see-all" data-query="' +
        esc(value.trim()) +
        '">在点子库浏览全部 ' +
        found.length +
        ' 条结果 ' +
        icon('ArrowRight', 15) +
        '</button>'
      : '') +
    (found.length || stars.length ? '' : '<p>没有匹配项。试试其他关键词，或新建点子。</p>')
  box.scrollTop = 0
}
function hideSearch() {
  const box = document.querySelector<HTMLElement>('.matches')
  if (box) box.hidden = true
}
function openIdea(id: string, nextTab = 'idea', via = '') {
  if (!index.byId.has(id)) return
  modal.close()
  if (active !== id) browse.links = browse.ring = 0
  from =
    via ||
    (page === 'tree' &&
    index.links(active).some((e) => e.type === 'depends_on' && (e.from === id || e.to === id))
      ? active
      : '')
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
function explore(key: string, star = targetStar) {
  targetStar = key === 'sky' || (key === 'nearby' && star?.pc) ? star : undefined
  modal.close()
  page = 'frontier'
  focus = key
  if (!keys.includes(key)) lastGoal = key
  Object.assign(camera, emptyCamera())
  reset()
}
function reset() {
  resetCamera()
  webRoute = false
  from = ''
  restoreBrowse()
  domain = null
  active = ''
  kind = ''
  render()
}
function dialog(content: string) {
  modal.innerHTML = content
  bindPickers(modal)
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
function about() {
  dialog(
    heading('关于点子世界') +
      `
 <div class="info"><p>点子可以像代码一样分叉。选一个问题，提出另一条路线，再把验证结果或失败记录留给下一个人。</p>
 <p>当前有 ${index.data.nodes.length} 个节点、${index.data.edges.length} 条关系和 ${index.data.evidence.length} 项来源及证据。点子图谱按领域着色。未来星图可从目标追到前置技术和可用资源，也可以按学科查看全部研究资源。</p>
 <p>个人操作保存在这台设备的浏览器中。导出 JSON 可离线交换记录。GitHub 提案需由你手动确认。</p>
 <button class="lab" data-do="lab">${icon('SlidersHorizontal')} 试一试光伏移峰实验 ${icon('ArrowUpRight')}</button>
 <p>© 2026 佳霖 · iridescently 和贡献者。原创代码按 AGPL-3.0-only 开源，原创图谱文字按 ${external('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')} 开放，均允许依许可商用。品牌和个人标识另行保留，第三方资料遵循各自许可。</p>
 ${external(source, '查看对应源代码 ' + icon('ArrowUpRight'), 'ghost')}
 <details><summary>开放数据与署名</summary>${feedNotes()}</details>
 <details><summary>代码许可 · AGPL-3.0-only</summary><pre>${esc(agpl)}</pre></details>
 <details><summary>iridescently 作品使用声明</summary><pre>${esc(reserved)}</pre></details>
 <details><summary>TechTree · MIT</summary><pre>${esc(techLicense)}</pre></details>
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
    case 'sky-source':
      dialog(heading('星图来源与署名') + skyCredits())
      break
    case 'stars': {
      const drawer = view.querySelector('.star-menu')!
      const shown = drawer.classList.toggle('expanded')
      drawer.querySelector('.toggle-stars')!.setAttribute('aria-expanded', String(shown))
      break
    }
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

function selectFlow(row: string, stage: string) {
  if (browse.axis === 'era') browse.era = row
  else domain = (row as Domain) || null
  browse.stage = stage
  active = ''
  render()
}
document.addEventListener('click', (e) => {
  const target = e.target as HTMLElement
  if (!target.closest('.search')) hideSearch()
  const b = target.closest('button')
  if (!b) return
  const d = b.dataset
  try {
    if (d.star !== undefined) {
      const star = bright[Number(d.star)]
      if (star) explore(focus === 'nearby' && star.pc ? 'nearby' : 'sky', star)
    } else if (d.aim || d.page === 'frontier') explore(d.aim || lastGoal)
    else if (d.page) {
      page = d.page as Page
      sourceFilter = 'implementation'
      reset()
    } else if (d.drill) {
      const stage = browse.stage
      if (d.drill === 'progress') {
        restoreBrowse()
        page = 'progress'
        if (stage !== 'known' && stage !== 'unknown') browse.stage = stage
      } else {
        page = 'list'
        browse.stage = d.drill === 'unknown' ? 'unknown' : stage || 'known'
        browse.axis = ''
      }
      kind = ''
      active = ''
      webRoute = false
      render(true, true)
    } else if (d.axis !== undefined) {
      if (browse.axis !== d.axis) {
        browse.axis = d.axis
        browse.era = ''
        domain = null
        active = ''
        render()
      }
    } else if (d.stage || d.row || d.clear === 'flow') {
      const row = browse.axis === 'era' ? browse.era : domain || ''
      selectFlow(
        d.clear ? '' : d.row === undefined ? row : row === d.row ? '' : d.row,
        d.clear ? '' : d.stage === undefined ? browse.stage : d.stage === browse.stage ? '' : d.stage,
      )
    } else if (d.timeView) {
      if (page === d.timeView) return
      page = d.timeView as Page
      if (active && page === 'timeline') {
        const i = historical(domain).findIndex((n) => n.id === active)
        browse.p = Math.max(0, Math.floor(i / pageSize))
      }
      webRoute = false
      render()
    } else if (d.trail !== undefined) {
      webRoute = d.trail === 'web'
      active = ''
      render()
    } else if (d.era !== undefined) {
      webRoute = false
      browse.era = browse.era === d.era ? '' : d.era
      browse.p = 0
      active = ''
      render()
    } else if (d.query || d.feed) {
      modal.close()
      restoreBrowse()
      page = 'list'
      domain = null
      kind = ''
      active = ''
      browse.q = d.query || ''
      browse.feed = d.feed || ''
      render(true, true)
    } else if (d.clear) {
      if (d.clear === 'q') {
        browse.q = ''
        browse.p = 0
      } else {
        restoreBrowse()
        kind = ''
        domain = null
      }
      active = ''
      render(true, true)
    } else if (d.turn) {
      const key = d.turn as 'p' | 'links' | 'ring'
      browse[key] += Number(d.delta)
      if (key === 'p') active = ''
      render(true, key === 'p')
    } else if (d.step) {
      document.querySelector('.suggestion')!.innerHTML = question(Number(d.step))
    } else if (d.sort) {
      sortBy(d.sort)
      browse.p = 0
      render(true, true)
    } else if (d.mode) {
      restoreBrowse()
      page = d.mode as Page
      if (page !== 'tree' || index.byId.get(active)?.year === undefined) active = ''
      webRoute = false
      render()
    } else if (d.id) {
      if (page === 'tree' && b.closest('.matches')) webRoute = false
      openIdea(d.id, 'idea', d.from)
    } else if (d.domain !== undefined) {
      webRoute = false
      if (page === 'frontier') Object.assign(camera, emptyCamera())
      domain = (d.domain as Domain) || null
      active = ''
      browse.p = 0
      render(true, true)
    } else if (d.kind !== undefined) {
      kind = d.kind as Kind
      active = ''
      browse.p = 0
      render(true, true)
    } else if (d.sourceKind !== undefined) {
      sourceFilter = d.sourceKind
      browse.p = 0
      active = ''
      render(true, true)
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
  if (el.id === 'focus-atlas') {
    explore(el.value)
    return
  }
  if (el.id === 'focus-domain') {
    domain = (el.value as Domain) || null
    Object.assign(camera, emptyCamera())
    active = ''
    render(true, true)
    return
  }
  if (el.dataset.browse) {
    const key = el.dataset.browse as 'feed' | 'group' | 'era' | 'stage' | 'links' | 'p' | 'ring'
    if (key === 'era' || key === 'stage') webRoute = false
    if (key === 'links' || key === 'ring' || key === 'p') browse[key] = Number(el.value)
    else {
      browse[key] = el.value
      if (key === 'feed') browse.group = ''
      browse.p = 0
    }
    if (key !== 'links' && key !== 'ring') active = ''
    render(true, key !== 'links' && key !== 'ring')
    return
  }
  if (el.id === 'mobile-filter') {
    domain = (el.value as Domain) || null
    active = ''
    browse.p = 0
    render(true, true)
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
    } else if (page === 'frontier' && view.querySelector('.star-menu.expanded')) {
      run('stars')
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
