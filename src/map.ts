import type { Domain, Atlas } from './model'
import { light, kinds } from './catalog'
import { esc } from './ui'
import { layout, projector, trails } from './sky'
import './map.css'

const camera = { yaw: 0, pitch: 0, zoom: 1, cx: 0, cy: 0 }
export function resetCamera() {
  Object.assign(camera, { yaw: 0, pitch: 0, zoom: 1, cx: 0, cy: 0 })
}
export function attachMap(host: HTMLElement, atlas: Atlas, focus: Domain | null, active: string, offset = 0) {
  const plane = host.querySelector<HTMLElement>('.plane')!
  const canvas = host.querySelector('canvas')!,
    ctx = canvas.getContext('2d')!
  const points = layout(atlas, focus, active, offset),
    edges = trails(atlas, points)
  const view = active || focus ? { yaw: 0, pitch: 0, zoom: 1, cx: 0, cy: 0 } : camera
  const buttons = Array.from(points.values())
    .map((p) => {
      const button = document.createElement('button')
      button.dataset.id = p.n.id
      button.className = 'anchor' + (p.root ? ' major' : '') + (active === p.n.id ? ' current' : '')
      button.style.setProperty('--color', light[p.n.domain])
      button.setAttribute('aria-label', p.n.title)
      button.title = p.n.title + ' · ' + kinds[p.n.kind] + ' · ' + p.links + ' 条关联'
      button.innerHTML = '<i></i><span>' + esc(p.n.title) + '</span>'
      plane.appendChild(button)
      return { button, p }
    })
    .sort((a, b) => Number(b.p.root) - Number(a.p.root) || b.p.links - a.p.links)
  let hot = '',
    raf = 0,
    moved = false,
    drag: { x: number; y: number; pan: boolean } | undefined
  const percent = document.getElementById('percent')!
  function draw() {
    raf = 0
    const w = host.clientWidth,
      h = host.clientHeight,
      dpr = Math.min(2, window.devicePixelRatio)
    if (!w || !h) return
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, w, h)
    const project = projector(w, h, view.yaw, view.pitch, view.zoom, view.cx, view.cy)
    const neighbours = new Set<string>()
    for (const { a, b, trace, dust, color } of edges) {
      const lit = hot === a.n.id || hot === b.n.id
      if (lit) {
        neighbours.add(a.n.id)
        neighbours.add(b.n.id)
      }
      ctx.globalAlpha = lit ? 0.8 : hot ? 0.08 : active || focus ? 0.48 : 0.2
      ctx.strokeStyle = lit ? '#ffda86' : color
      ctx.lineWidth = lit ? 1.35 : 0.8
      ctx.beginPath()
      for (const v of trace) {
        const { x, y } = project(v)
        ctx.lineTo(x, y)
      }
      ctx.stroke()
      ctx.fillStyle = color
      ctx.globalAlpha = lit ? 0.62 : hot ? 0.12 : 0.37
      for (let i = 0; i < dust.length; i++) {
        const { x, y, scale } = project(dust[i])
        const size = Math.min(1.9, (0.58 + (i % 10) * 0.078) * Math.sqrt(scale))
        ctx.fillRect(x, y, size, size)
      }
    }
    const occupied: number[][] = []
    const pinned = buttons.find((item) => item.p.n.id === hot)
    if (pinned) {
      const { x, y } = project(pinned.p)
      occupied.push([x, y + (pinned.p.root ? 34 : 21), Math.min(7, pinned.p.n.title.length * 0.5) * 17 + 9])
    }
    for (const { button, p } of buttons) {
      const { x, y, depth } = project(p)
      const color = light[p.n.domain]
      const r = (p.root ? 7 : 2.4 + Math.min(Math.sqrt(p.links), 5) * 0.48) * (1 + depth * 0.2)
      const dim = !!hot && p.n.id !== hot && !neighbours.has(p.n.id)
      ctx.globalAlpha = dim ? 0.08 : p.root ? 0.64 : 0.32
      const halo = ctx.createRadialGradient(x, y, 0, x, y, r * 8)
      halo.addColorStop(0, color)
      halo.addColorStop(0.28, color + '50')
      halo.addColorStop(1, color + '00')
      ctx.fillStyle = halo
      ctx.fillRect(x - r * 8, y - r * 8, r * 16, r * 16)
      button.style.left = x + 'px'
      button.style.top = y + 'px'
      button.style.setProperty('--size', 2 * r + 'px')
      button.style.zIndex = String(
        hot === p.n.id ? 500 : Math.max(1, Math.round(50 + depth * 30) + Number(p.root) * 60),
      )
      button.classList.toggle('faint', dim)
      const half = Math.min(7, p.n.title.length * 0.5) * (p.root ? 17 : 12) + 6
      const below = y + (p.root ? 34 : 21),
        above = y - (p.root ? 34 : 21)
      const free = (row: number) =>
        occupied.every(([a, b, hw]) => Math.abs(row - b) > 25 || Math.abs(x - a) > half + hw)
      const up = p.n.id !== hot && (!free(below) || below > h) && free(above)
      const named =
        hot === p.n.id || ((up || free(below)) && (p.root || !!focus || !!active || view.zoom > 1.23))
      button.classList.toggle('above', up)
      if (named) occupied.push([x, up ? above : below, half])
      button.classList.toggle('named', named)
    }
    percent.textContent = Math.round(100 * view.zoom) + '%'
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(draw)
  }
  function change(f: number) {
    if (!f) Object.assign(view, { yaw: 0, pitch: 0, zoom: 1, cx: 0, cy: 0 })
    else view.zoom = Math.max(0.55, Math.min(5, view.zoom * f))
    schedule()
  }
  const ro = new ResizeObserver(schedule)
  ro.observe(host)
  host.onwheel = (e) => {
    e.preventDefault()
    change(e.deltaY < 0 ? 1.13 : 1 / 1.13)
  }
  host.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return
    drag = { x: e.clientX, y: e.clientY, pan: e.shiftKey }
    moved = false
  }
  host.onpointermove = (e) => {
    if (!drag || !e.isPrimary) return
    const dx = e.clientX - drag.x,
      dy = e.clientY - drag.y
    if (!moved && Math.hypot(dx, dy) < 4) return
    if (!moved) host.setPointerCapture(e.pointerId)
    moved = true
    hot = ''
    if (drag.pan) {
      view.cx += dx
      view.cy += dy
    } else {
      view.yaw += dx * 0.006
      view.pitch += dy * 0.006
    }
    drag.x = e.clientX
    drag.y = e.clientY
    schedule()
  }
  host.onpointerup = host.onpointercancel = () => {
    drag = undefined
  }
  host.onclick = (e) => {
    if (moved && e.detail > 0) {
      e.stopPropagation()
      moved = false
    }
  }
  for (const { button, p } of buttons) {
    button.onpointerenter = button.onfocus = () => {
      if (!drag) {
        hot = p.n.id
        schedule()
      }
    }
    button.onpointerleave = button.onblur = () => {
      hot = ''
      schedule()
    }
  }
  host.onkeydown = (e) => {
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    view.yaw += e.key === 'ArrowLeft' ? -0.14 : e.key === 'ArrowRight' ? 0.14 : 0
    view.pitch += e.key === 'ArrowUp' ? -0.14 : e.key === 'ArrowDown' ? 0.14 : 0
    schedule()
  }
  draw()
  return {
    change,
    destroy: () => {
      ro.disconnect()
      cancelAnimationFrame(raf)
    },
  }
}
