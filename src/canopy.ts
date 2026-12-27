import { boughs, bearing, hues, treeRadius, type Leaf, type Twig } from './boughs'
import { eraKeys, ringRadius } from './epochs'
import { topic } from './catalog'
import { formatYear } from './corpus'
import { stages, progressOf } from './progress'
import type { Link } from './lineage'
import type { Domain } from './model'
import type { Tree } from './tree'

type XY = { x: number; y: number }
type Pen = CanvasRenderingContext2D
const tau = Math.PI * 2
const gold = '#ffdf92'

function circle(c: Pen, x: number, y: number, r: number) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
}
function shine(c: Pen, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, color + 'bd')
  g.addColorStop(0.36, color + '45')
  g.addColorStop(1, color + '00')
  c.fillStyle = g
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

// Taper each fork along its local normal. A translucent wash underneath keeps the
// smaller filaments legible without a shadow or blur for each individual record.
function stroke(c: Pen, t: Twig, size: number) {
  const { path, depth, domain } = t
  const w = [0.011, 0.0058, 0.0033, 0.0019, 0.0011][depth]
  const base = path[0],
    end = path[path.length - 1]
  if (depth === 0) {
    const fade = c.createLinearGradient(base.x, base.y, end.x, end.y)
    fade.addColorStop(0, '#fff2b0')
    fade.addColorStop(0.45, gold)
    fade.addColorStop(1, hues[domain])
    c.fillStyle = fade
  } else c.fillStyle = hues[domain]
  c.beginPath()
  for (const side of [1, -1]) {
    for (let j = 0; j < path.length; j++) {
      const i = side > 0 ? j : path.length - 1 - j
      const p = path[i],
        prev = path[Math.max(0, i - 1)],
        next = path[Math.min(path.length - 1, i + 1)]
      const dx = next.x - prev.x,
        dy = next.y - prev.y
      const width =
        (Math.max(0.29 / size, w * (1 - (i / (path.length - 1)) * 0.65)) * side) / (Math.hypot(dx, dy) || 1)
      c.lineTo(p.x + dy * width, p.y - dx * width)
    }
  }
  c.fill()
}

function baseLayer(
  c: Pen,
  twigs: Twig[],
  leaves: Map<string, Leaf>,
  size: number,
  domain: Domain | null,
  period: string,
) {
  c.save()
  c.scale(size, size)
  const ring = eraKeys.indexOf(period)
  if (ring >= 0) {
    c.strokeStyle = '#ffda7826'
    c.lineWidth = ringRadius(1) - ringRadius(0)
    circle(c, 0, 0, ringRadius(ring + 0.5))
    c.stroke()
  }
  c.lineWidth = 0.85 / size
  for (let i = 0; i <= 7; i++) {
    const lit = ring >= 0 && (i === ring || i === ring + 1)
    c.strokeStyle = lit ? '#ffdf92b0' : i === 7 ? '#bfe2d155' : '#bddecb52'
    c.setLineDash(lit || i === 7 ? [] : [2 / size, 4 / size])
    circle(c, 0, 0, ringRadius(i))
    c.stroke()
  }
  c.setLineDash([])
  for (const t of twigs) {
    c.globalAlpha =
      (domain && domain !== t.domain ? 0.09 : period ? 0.32 : 1) * [1, 0.9, 0.8, 0.73, 0.6][t.depth]
    stroke(c, t, size)
  }
  c.restore()
  const scale = Math.min(1.7, Math.max(0.65, Math.sqrt(size / 304)))
  for (const p of leaves.values()) {
    const x = p.x * size,
      y = p.y * size
    const shade = hues[p.node.domain]
    const match = (!domain || p.node.domain === domain) && (!period || period === p.period)
    const emphasis = match && !!(period || domain)
    const radius = scale * (0.62 + p.weight ** 2 * 1.7) * (emphasis ? 1.55 : 1)
    c.globalAlpha = match ? (emphasis ? 1 : 0.63 + p.weight * 0.37) : 0.085
    if (match && (p.weight > 0.94 || (emphasis && p.weight > 0.6))) shine(c, x, y, 4.1 * radius, shade)
    c.fillStyle = p.weight > 0.93 && match ? '#fff8d9' : shade
    if (p.r > 0.44 && p.weight >= 0.5 && p.weight < 0.94) {
      const tilt = Math.atan2(y, x) + (Math.abs(p.x * 713) % 1 > 0.5 ? 0.62 : -0.62)
      c.beginPath()
      c.ellipse(x, y, radius * 2.25, radius * 0.88, tilt, 0, tau)
    } else circle(c, x, y, radius)
    c.fill()
  }
  c.globalAlpha = 1
  const core = size * 0.055
  shine(c, 0, 0, core * 3.8, '#fcba52')
  circle(c, 0, 0, core)
  c.fillStyle = '#553f20'
  c.fill()
  c.lineWidth = 1
  c.strokeStyle = gold
  c.stroke()
  shine(c, 0, 0, core * 1.75, '#ffc65d')
  c.fillStyle = '#fff5c6'
  c.beginPath()
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * tau,
      r = core * (i % 2 ? 0.2 : i % 4 ? 0.44 : 0.82)
    c.lineTo(r * Math.cos(a), r * Math.sin(a))
  }
  c.fill()
  if (size >= 200) {
    c.font = '11px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (let i = 0; i < 7; i++) {
      const y = -size * ringRadius(i + 0.5)
      c.lineWidth = 3
      c.strokeStyle = '#0b2529'
      c.strokeText('0' + (i + 1), 0, y)
      c.fillStyle = i === ring ? gold : '#c5d6cb'
      c.fillText('0' + (i + 1), 0, y)
    }
  }
}

export function attachTree(root: HTMLElement, tree: Tree, open: (id: string) => void) {
  const stage = root.querySelector<HTMLElement>('.tree-stage')!
  const canvas = stage.querySelector('canvas')!
  const ctx = canvas.getContext('2d')!
  const backing = document.createElement('canvas')
  const labels = Array.from(stage.querySelectorAll<HTMLButtonElement>('[data-branch]'))
  const tip = stage.querySelector<HTMLElement>('.tree-tip')!
  const percent = root.querySelector('#percent')!
  const { twigs, leaves } = boughs(tree.nodes, tree.byId)
  const pinned = tree.active ? tree.focus : tree.trail ? tree.chain : []
  const highlighted = new Set(pinned.flatMap((e) => [e.before.id, e.after.id]))
  if (tree.active) highlighted.add(tree.active)
  let width = 0,
    height = 0,
    dpr = 1,
    zoom = 1,
    dx = 0,
    dy = 0,
    radius = 1,
    frame = 0,
    dirty = true
  let domain = tree.domain,
    period = tree.period
  let preview: Link[] | undefined, hot: Leaf | undefined
  const point = (p: XY) => ({ x: p.x * radius, y: p.y * radius })
  function schedule(base = false) {
    dirty ||= base
    if (!frame) frame = requestAnimationFrame(draw)
  }
  function resize() {
    width = stage.clientWidth
    height = stage.clientHeight
    if (!width || !height) return
    dpr = Math.min(window.devicePixelRatio, 2)
    canvas.width = backing.width = Math.round(width * dpr)
    canvas.height = backing.height = Math.round(height * dpr)
    schedule(true)
  }
  function paint() {
    const base = backing.getContext('2d')!
    base.setTransform(dpr, 0, 0, dpr, 0, 0)
    base.clearRect(0, 0, width, height)
    base.translate(width / 2 + dx, height / 2 + dy)
    baseLayer(base, twigs, leaves, radius, domain, period)
    for (const el of labels) {
      const a = bearing(el.dataset.branch as Domain)
      const compact = width < 500
      const offset = compact ? 12 : 31
      const centre = Math.abs(Math.cos(a)) < 0.4
      const left =
        width / 2 +
        dx +
        Math.sign(Math.cos(a)) * Math.max(centre ? 33 : 0, Math.abs(Math.cos(a)) * (radius + offset))
      const top = height / 2 + dy + Math.sin(a) * (radius + (compact ? (centre ? 30 : 22) : offset))
      el.style.left = left + 'px'
      el.style.top = top + 'px'
      el.style.setProperty('--align', centre ? '-50%' : Math.cos(a) < 0 ? '-100%' : '0%')
      el.hidden =
        zoom > 1 || dx || dy ? left < 85 || left > width - 85 || top < 22 || top > height - 22 : false
    }
    percent.textContent = Math.round(zoom * 100) + '%'
  }
  function draw() {
    frame = 0
    if (!width || !height) return
    radius = treeRadius(width, height) * zoom
    dx = Math.max(-radius, Math.min(radius, dx))
    dy = Math.max(-radius, Math.min(radius, dy))
    if (dirty) {
      paint()
      dirty = false
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    const ox = width / 2 + dx,
      oy = height / 2 + dy
    ctx.setTransform(dpr, 0, 0, dpr, ox * dpr, oy * dpr)
    const links =
      preview ?? (hot && !highlighted.size ? (tree.byId.get(hot.node.id) ?? []).slice(0, 4) : pinned)
    const pins = new Set<Leaf>()
    const chosen = hot ?? leaves.get(tree.active)
    if (chosen) pins.add(chosen)
    ctx.globalAlpha = chosen || links.length ? 0.36 : 1
    ctx.drawImage(backing, -ox, -oy, backing.width / dpr, backing.height / dpr)
    ctx.globalAlpha = 1
    for (const link of links) {
      const a = leaves.get(link.before.id)!,
        b = leaves.get(link.after.id)!
      pins.add(a)
      pins.add(b)
      const start = point(a),
        end = point(b)
      const x = (start.x + end.x) * 0.43 + (end.y - start.y) * 0.17
      const y = (start.y + end.y) * 0.43 - (end.x - start.x) * 0.17
      ctx.beginPath()
      ctx.moveTo(start.x, start.y)
      ctx.quadraticCurveTo(x, y, end.x, end.y)
      ctx.lineWidth = 1.7
      ctx.strokeStyle = gold
      ctx.stroke()
      if (Math.hypot(end.x - start.x, end.y - start.y) > 36) {
        ctx.save()
        ctx.translate((start.x + 2 * x + end.x) / 4, (start.y + 2 * y + end.y) / 4)
        ctx.rotate(Math.atan2(end.y - start.y, end.x - start.x))
        ctx.fillStyle = gold
        ctx.beginPath()
        ctx.moveTo(5, 0)
        ctx.lineTo(-4, 3.8)
        ctx.lineTo(-4, -3.8)
        ctx.fill()
        ctx.restore()
      }
    }
    const taken: XY[] = []
    for (const p of pins) {
      const { x, y } = point(p)
      shine(ctx, x, y, 17, hues[p.node.domain])
      circle(ctx, x, y, p === chosen ? 7 : 4.5)
      ctx.fillStyle = hues[p.node.domain]
      ctx.fill()
      ctx.strokeStyle = '#fff4d8'
      ctx.lineWidth = 1.6
      ctx.stroke()
      if (hot === p || width < 440 || x + ox < 0 || x + ox > width || y + oy < 0 || y + oy > height) continue
      const str = p.node.title.length > 10 ? p.node.title.slice(0, 9) + '…' : p.node.title
      ctx.font = '13px "Microsoft YaHei",sans-serif'
      const half = ctx.measureText(str).width / 2
      const left = Math.min(width - ox - half - 6, Math.max(-ox + half + 6, x))
      for (const offset of [-17, 22, -37, 42]) {
        const top = y + offset
        if (
          top < -oy + 10 ||
          top > height - oy - 10 ||
          taken.some((v) => Math.abs(v.x - left) < 130 && Math.abs(v.y - top) < 19) ||
          [...pins].some((q) => Math.abs(q.x * radius - left) < half + 7 && Math.abs(q.y * radius - top) < 14)
        )
          continue
        taken.push({ x: left, y: top })
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.lineWidth = 4
        ctx.lineJoin = 'round'
        ctx.strokeStyle = '#082126'
        ctx.strokeText(str, left, top)
        ctx.fillStyle = '#fff6dc'
        ctx.fillText(str, left, top)
        break
      }
    }
    tip.hidden = !hot
    if (hot) {
      const { x, y } = point(hot),
        n = hot.node
      tip.textContent =
        formatYear(n.year!) +
        ' · ' +
        topic[n.domain].label +
        ' · ' +
        stages[progressOf(n)].label +
        '　' +
        n.title
      tip.style.left = Math.max(2, Math.min(width - tip.offsetWidth - 2, ox + x + 12)) + 'px'
      tip.style.top = Math.max(2, Math.min(height - tip.offsetHeight - 2, oy + y - 42)) + 'px'
    }
  }

  function closest(x: number, y: number, distance = 8) {
    let found: Leaf | undefined
    const candidates = highlighted.size ? Array.from(highlighted, (id) => leaves.get(id)!) : leaves.values()
    for (const p of candidates) {
      if (!highlighted.size && ((domain && p.node.domain !== domain) || (period && period !== p.period)))
        continue
      const dist = Math.hypot(x - width / 2 - dx - p.x * radius, y - height / 2 - dy - p.y * radius)
      if (dist < distance) {
        found = p
        distance = dist
      }
    }
    return found
  }
  function change(factor: number, x = width / 2, y = height / 2) {
    const next = factor ? Math.max(1, Math.min(9, zoom * factor)) : 1
    dx = next === 1 ? 0 : ((dx + width / 2 - x) * next) / zoom + x - width / 2
    dy = next === 1 ? 0 : ((dy + height / 2 - y) * next) / zoom + y - height / 2
    zoom = next
    hot = undefined
    schedule(true)
  }
  canvas.onwheel = (e) => {
    e.preventDefault()
    change(e.deltaY < 0 ? 1.16 : 1 / 1.16, e.offsetX, e.offsetY)
  }
  const pointers = new Map<number, XY>()
  let moved = false
  function gap() {
    const [a, b] = pointers.values()
    return b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY })
    moved = pointers.size > 1
  }
  canvas.onpointermove = (e) => {
    const current = pointers.get(e.pointerId)
    if (!current) {
      if (e.pointerType === 'touch') return
      const next = closest(e.offsetX, e.offsetY)
      if (hot !== next) {
        hot = next
        canvas.style.cursor = hot ? 'pointer' : 'grab'
        schedule()
      }
      return
    }
    const x = e.offsetX - current.x,
      y = e.offsetY - current.y
    if (!moved && Math.hypot(x, y) < 5) return
    moved = true
    hot = undefined
    const prev = gap()
    current.x = e.offsetX
    current.y = e.offsetY
    if (pointers.size === 2 && prev > 0) {
      const [a, b] = pointers.values()
      change(gap() / prev, (a.x + b.x) / 2, (a.y + b.y) / 2)
    } else {
      dx += x
      dy += y
      schedule(true)
    }
  }
  canvas.onpointerup = (e) => {
    if (!pointers.delete(e.pointerId) || moved) return
    const leaf = closest(e.offsetX, e.offsetY, e.pointerType === 'touch' ? 16 : 9)
    if (leaf) open(leaf.node.id)
  }
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    pointers.delete(e.pointerId)
  }
  canvas.onpointerleave = () => {
    hot = undefined
    schedule()
  }
  canvas.onkeydown = (e) => {
    if (e.key === 'Home') change(0)
    if (e.key === '+' || e.key === '=') change(1.25)
    if (e.key === '-') change(0.8)
    if (e.key.startsWith('Arrow')) {
      e.preventDefault()
      dx += e.key === 'ArrowLeft' ? 30 : e.key === 'ArrowRight' ? -30 : 0
      dy += e.key === 'ArrowUp' ? 30 : e.key === 'ArrowDown' ? -30 : 0
      schedule(true)
    }
  }
  for (const el of root.querySelectorAll<HTMLButtonElement>(
    '[data-branch],[data-era],.tree-stories button,.tree-context button',
  )) {
    el.onpointerenter = el.onfocus = () => {
      const { branch, era, id, from, trail } = el.dataset
      if (branch) domain = branch as Domain
      if (era) period = era
      if (trail) preview = tree.chain
      if (id) {
        const links = tree.byId.get(id) ?? []
        if (from || tree.active)
          preview = links.filter((l) => l.before.id === (from || tree.active) || l.after.id === tree.active)
        else hot = leaves.get(id)
      }
      schedule(!!(era || branch))
    }
    el.onpointerleave = el.onblur = () => {
      preview = hot = undefined
      domain = tree.domain
      period = tree.period
      schedule(true)
    }
  }
  const ro = new ResizeObserver(resize)
  ro.observe(stage)
  resize()
  return {
    change,
    destroy() {
      ro.disconnect()
      cancelAnimationFrame(frame)
    },
  }
}
