import { at, emptyCamera, projection, shortTitle, type Camera, type Scene, type Star } from './constellation'
type Projected = ReturnType<ReturnType<typeof projection>> & { s: Star; r: number }
type Label = { left: number; top: number; right: number; bottom: number; id: string }
function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fill()
}

function orb(ctx: CanvasRenderingContext2D, p: Projected, large: boolean, hot: boolean) {
  const { x, y, r, s } = p
  const sun = s.role === 'goal'
  ctx.globalAlpha = hot || sun ? 1 : Math.min(1, 0.89 + p.z * 0.24)
  if (large || hot) {
    const outer = r * (sun ? 5.3 : 3.3)
    const glow = ctx.createRadialGradient(x, y, r * 0.5, x, y, outer)
    glow.addColorStop(0, s.color + (sun ? 'ab' : '70'))
    glow.addColorStop(0.35, s.color + (sun ? '38' : '23'))
    glow.addColorStop(1, s.color + '00')
    ctx.fillStyle = glow
    dot(ctx, x, y, outer)
    const g = ctx.createRadialGradient(x - r * 0.32, y - r * 0.42, r * 0.06, x, y, r)
    g.addColorStop(0, '#fffde9')
    g.addColorStop(0.62, s.color)
    g.addColorStop(0.94, sun ? '#efa343' : s.color + 'a1')
    g.addColorStop(1, s.color)
    ctx.fillStyle = g
  } else ctx.fillStyle = s.color
  dot(ctx, x, y, r)
  if (sun || hot) {
    ctx.strokeStyle = hot ? '#fffce2' : '#ffe29a90'
    ctx.beginPath()
    ctx.arc(x, y, r + (sun ? 7 : 4), 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
}

export function attachOrbit(
  view: HTMLElement,
  scene: Scene,
  camera: Camera,
  active: string,
  open: (id: string) => void,
) {
  const canvas = view.querySelector<HTMLCanvasElement>('.observatory canvas')!
  const ctx = canvas.getContext('2d')!
  const output = view.querySelector<HTMLElement>('.orbit-scale')!
  const drawer = view.querySelector<HTMLElement>('.star-list')!
  const stage = canvas.parentElement!
  let w = 0,
    h = 0,
    raf = 0,
    hover = ''
  let points: Projected[] = [],
    labels: Label[] = []
  const dense = scene.stars.length > 36
  function draw() {
    raf = 0
    if (w < 2 || h < 2) return
    ctx.clearRect(0, 0, w, h)
    const project = projection(camera, w, h)
    const small = w < 530 || h < 390
    points = scene.stars
      .map((s) => {
        const p = project(s)
        const r = s.size * p.k * Math.sqrt(camera.zoom) * (small ? 0.78 : 1)
        return { ...p, s, r }
      })
      .sort((a, b) => a.z - b.z)
    const map = new Map(points.map((p) => [p.s.n.id, p]))
    const selected = hover || active
    const highlights = new Set([selected])
    ctx.lineWidth = 1
    for (const track of scene.tracks) {
      ctx.beginPath()
      for (let i = 0; i <= 144; i++) {
        const p = project(at(track, (i * Math.PI) / 72))
        ctx.lineTo(p.x, p.y)
      }
      ctx.strokeStyle = 'rgba(255,230,164,.33)'
      ctx.stroke()
    }
    for (const e of scene.edges) {
      const p = map.get(e.a)!,
        q = map.get(e.b)!
      const hot = selected === e.a || selected === e.b
      if (hot) {
        highlights.add(e.a)
        highlights.add(e.b)
      }
      if (dense && !hot && !e.prerequisite) continue
      ctx.beginPath()
      ctx.setLineDash(e.prerequisite ? [] : [3, 5])
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(q.x, q.y)
      ctx.strokeStyle = hot ? q.s.color : e.prerequisite ? '#8ce8c983' : '#bbebdb3d'
      ctx.stroke()
    }
    ctx.setLineDash([])
    // Diffuse halos are computed once per discipline, not once per record.
    if (scene.cloud && dense) {
      const centers = new Map<string, { x: number; y: number; n: number }>()
      for (const { x, y, s } of points) {
        const c = centers.get(s.color) ?? { x: 0, y: 0, n: 0 }
        c.x += x
        c.y += y
        c.n++
        centers.set(s.color, c)
      }
      for (const [color, c] of centers) {
        const x = c.x / c.n,
          y = c.y / c.n
        const radius = Math.min(w, h) * (0.094 + Math.cbrt(c.n) * 0.026) * camera.zoom
        const g = ctx.createRadialGradient(x, y, 0, x, y, radius)
        g.addColorStop(0, color + '25')
        g.addColorStop(1, color + '00')
        ctx.fillStyle = g
        dot(ctx, x, y, radius)
      }
    }
    for (const p of points) {
      const focused = highlights.has(p.s.n.id)
      orb(ctx, p, !dense || focused || p.s.role === 'goal', p.s.n.id === selected)
    }
    labels = []
    const ordered = [...points].sort((a, b) => rank(b) - rank(a))
    function rank(p: Projected) {
      const id = p.s.n.id
      return (id === selected ? 1000 : p.s.role === 'goal' ? 500 : highlights.has(id) ? 200 : p.s.size) + p.z
    }
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const p of ordered) {
      const id = p.s.n.id,
        hot = id === selected,
        sun = p.s.role === 'goal'
      if (!hot && small && sun && w < 430) continue
      if (
        !hot &&
        (dense || (scene.cloud && scene.stars.length > 16)) &&
        !sun &&
        (!highlights.has(id) || labels.length > 5)
      )
        continue
      if (p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue
      const font = sun ? (small ? 14 : 17) : small ? 11 : 13
      ctx.font = (sun || hot ? '600 ' : '400 ') + font + 'px "Microsoft YaHei",sans-serif'
      const text = hot ? p.s.n.title : shortTitle(p.s)
      const width = Math.min(w - 18, ctx.measureText(text).width + 10)
      const x = Math.min(w - width / 2 - 2, Math.max(2 + width / 2, p.x))
      for (const dir of [1, -1]) {
        const y = p.y + dir * (p.r + (sun ? 24 : 15))
        if (y < 11 || y > h - 11) continue
        const box = { left: x - width / 2, right: x + width / 2, top: y - 11, bottom: y + 11, id }
        if (
          !hot &&
          (labels.some(
            (l) => box.right >= l.left && box.left <= l.right && box.top <= l.bottom && box.bottom >= l.top,
          ) ||
            (!dense &&
              points.some(
                (q) =>
                  q !== p &&
                  q.x + q.r >= box.left &&
                  q.x - q.r <= box.right &&
                  q.y + q.r >= box.top &&
                  q.y - q.r <= box.bottom,
              )))
        )
          continue
        labels.push(box)
        ctx.lineWidth = 3
        ctx.lineJoin = 'round'
        ctx.strokeStyle = '#09251f'
        ctx.strokeText(text, x, y, width - 8)
        ctx.fillStyle = hot ? '#ffffff' : sun ? '#ffe29d' : p.z < -0.3 ? '#c0d9cf' : '#fff8e5'
        ctx.fillText(text, x, y, width - 8)
        break
      }
    }
    output.textContent = Math.round(camera.zoom * 100) + '%'
  }
  function schedule() {
    if (!raf) raf = requestAnimationFrame(draw)
  }
  function resize() {
    w = stage.clientWidth
    h = stage.clientHeight
    const dpi = Math.min(devicePixelRatio, 2.5)
    canvas.width = Math.round(w * dpi)
    canvas.height = Math.round(h * dpi)
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
    schedule()
  }
  function pick(e: PointerEvent) {
    const { left, top } = canvas.getBoundingClientRect()
    const x = e.clientX - left,
      y = e.clientY - top
    let nearest = '',
      best = Infinity
    for (const p of points) {
      const d = Math.hypot(p.x - x, p.y - y) - p.r
      if (d < best && d < (e.pointerType === 'touch' ? 14 : 7)) {
        best = d
        nearest = p.s.n.id
      }
    }
    return nearest || labels.find((l) => x >= l.left && x <= l.right && y >= l.top && y <= l.bottom)?.id || ''
  }
  function light(id = '') {
    if (hover === id) return
    hover = id
    canvas.style.cursor = id ? 'pointer' : 'grab'
    schedule()
  }
  function change(f: number, x = w / 2, y = h / 2) {
    if (!f) Object.assign(camera, emptyCamera())
    else {
      const zoom = Math.min(6, Math.max(0.55, camera.zoom * f))
      const ratio = zoom / camera.zoom
      camera.dx = camera.dx * ratio + (x - w / 2) * (1 - ratio)
      camera.dy = camera.dy * ratio + (y - h / 2) * (1 - ratio)
      camera.zoom = zoom
    }
    schedule()
  }
  const fingers = new Map<number, PointerEvent>()
  let moved = false,
    startX = 0,
    startY = 0
  function separation() {
    const [a, b] = fingers.values()
    return Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY))
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, e)
    moved = fingers.size > 1
    startX = e.clientX
    startY = e.clientY
  }
  canvas.onpointermove = (e) => {
    const old = fingers.get(e.pointerId)
    if (!old) {
      light(pick(e))
      return
    }
    if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) < 4) return
    moved = true
    const dist = fingers.size === 2 ? separation() : 0
    fingers.set(e.pointerId, e)
    light()
    if (dist) {
      change(separation() / dist)
      return
    }
    const dx = e.clientX - old.clientX,
      dy = e.clientY - old.clientY
    if (e.shiftKey) {
      camera.dx += dx
      camera.dy += dy
    } else {
      camera.yaw += dx * 0.008
      camera.pitch -= dy * 0.008
    }
    schedule()
  }
  canvas.onpointerup = (e) => {
    if (fingers.delete(e.pointerId) && !moved) {
      const id = pick(e)
      if (id) open(id)
    }
  }
  canvas.onpointercancel = (e) => {
    fingers.delete(e.pointerId)
    moved = true
  }
  canvas.onpointerleave = () => light()
  canvas.onwheel = (e) => {
    e.preventDefault()
    change(Math.exp(-e.deltaY * 0.0015), e.offsetX, e.offsetY)
    light()
  }
  canvas.onkeydown = (e) => {
    if (e.key === '+' || e.key === '-' || e.key === '0') {
      change(e.key === '0' ? 0 : e.key === '+' ? 1.2 : 1 / 1.2)
      return
    }
    if (!e.key.startsWith('Arrow')) return
    e.preventDefault()
    camera.yaw += e.key === 'ArrowLeft' ? -0.16 : e.key === 'ArrowRight' ? 0.16 : 0
    camera.pitch += e.key === 'ArrowUp' ? -0.16 : e.key === 'ArrowDown' ? 0.16 : 0
    schedule()
  }
  const show = (e: Event) => light((e.target as Element).closest('button')?.dataset.id)
  drawer.onpointerover = show
  drawer.addEventListener('focusin', show)
  drawer.onpointerleave = () => light()
  drawer.addEventListener('focusout', () => light())
  const observer = new ResizeObserver(resize)
  observer.observe(stage)
  resize()
  return {
    change,
    destroy() {
      observer.disconnect()
      cancelAnimationFrame(raf)
    },
  }
}
