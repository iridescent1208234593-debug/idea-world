import { at, emptyCamera, projection, shortTitle, type Camera, type Scene, type Star } from './constellation'
import { coordinate, rad, tau } from './celestial'
import { attachFirmament, newSight, starlight, bright, type Target, type CatalogStar } from './firmament'
import { neighbourhood, lyPerParsec, measured } from './neighbourhood'
import { world } from './globe'

type Projected = ReturnType<ReturnType<typeof projection>> & { s: Star; r: number }
type Label = { left: number; top: number; right: number; bottom: number; id: string }
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(v, max))
const inBounds = (p: Projected, w: number, h: number) => p.x >= 0 && p.x <= w && p.y >= 0 && p.y <= h
function intersects(a: Label, b: Label) {
  return a.right >= b.left && a.left <= b.right && a.bottom >= b.top && a.top <= b.bottom
}
function node(ctx: CanvasRenderingContext2D, p: Projected, hot: boolean, dense: boolean) {
  const { s, x, y, r } = p
  const main = s.role === 'requires'
  ctx.globalAlpha = hot ? 1 : clamp(0.86 + p.z * 0.26, 0.51, 1)
  if (dense && !hot) {
    ctx.fillStyle = s.color
    ctx.beginPath()
    ctx.arc(x, y, r, 0, tau)
    ctx.fill()
    if (r > 3) starlight(ctx, x, y, r * 0.73, s.color, false)
  } else {
    starlight(ctx, x, y, r, s.color, main || hot)
    ctx.lineWidth = hot ? 1.35 : 1
    ctx.strokeStyle = s.color + (hot ? 'ff' : main ? 'ce' : '95')
    ctx.beginPath()
    ctx.arc(x, y, r + (hot ? 7 : main ? 5 : 3), 0, tau)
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
  targetStar: CatalogStar | undefined,
  rememberStar: (star?: CatalogStar) => void,
) {
  const canvas = view.querySelector<HTMLCanvasElement>('.observatory canvas')!
  const ctx = canvas.getContext('2d')!
  const output = view.querySelector<HTMLElement>('.orbit-scale')!
  const drawer = view.querySelector<HTMLElement>('.star-list')!
  const stage = canvas.parentElement!
  const survey = !!view.querySelector('.survey')
  const heading = view.querySelector<HTMLElement>('.star-heading h1')!
  const measure = view.querySelector<HTMLElement>('.sky-measure')
  const readout = view.querySelector<HTMLElement>('.sky-readout')
  const selector = view.querySelector<HTMLSelectElement>('#sky-target')
  const question = view.querySelector<HTMLElement>('.sky-question')!
  const dense = scene.stars.length > 36
  const nearby = !!view.querySelector('.nearby')
  const ranges = view.querySelectorAll<HTMLButtonElement>('[data-radius]')
  const origin = survey ? { ...newSight(), ra: 266.4171875 * rad, dec: -29.0078444 * rad } : newSight()
  let w = 0,
    h = 0,
    raf = 0,
    timer = 0,
    hover = '',
    quick = false
  let selected: CatalogStar | undefined
  let points: Projected[] = [],
    labels: Label[] = [],
    visible: Target[] = []
  const firmament = attachFirmament(
    view.querySelector<HTMLCanvasElement>('.firmament')!,
    survey && !nearby,
    schedule,
  )
  const planet = survey || scene.cloud ? null : world(scene.stars[0].n.id.includes('mars'), schedule)
  const observer = new ResizeObserver(resize)

  function schedule() {
    if (!raf) raf = requestAnimationFrame(draw)
  }
  function moving() {
    quick = true
    clearTimeout(timer)
    timer = window.setTimeout(() => {
      quick = false
      schedule()
    }, 125)
    schedule()
  }
  function draw() {
    raf = 0
    if (w < 2 || h < 2) return
    const aim = {
      ra: origin.ra + camera.yaw * (survey ? 1 : 0.27),
      dec: clamp(origin.dec + camera.pitch * (survey ? 1 : 0.23), -Math.PI / 2, Math.PI / 2),
      fov: clamp(origin.fov / Math.pow(camera.zoom, survey ? 1 : 0.23), rad * 6, rad * 108),
    }
    visible = firmament.display(
      nearby ? newSight() : aim,
      quick && !nearby,
      nearby ? -1 : (selected?.id ?? -1),
    )
    output.textContent = Math.round(camera.zoom * 100) + '%'
    ctx.clearRect(0, 0, w, h)
    if (nearby) {
      const radius = 100 / camera.zoom
      visible = neighbourhood(canvas, ctx, camera, selected)
      canvas.dataset.count = String(visible.length)
      output.textContent = '复位'
      for (const button of ranges)
        button.setAttribute('aria-pressed', String(Math.abs(Number(button.dataset.radius) - radius) < 0.001))
      readout!.textContent =
        '半径 ' +
        radius.toLocaleString('zh-CN', { maximumFractionDigits: 1 }) +
        ' 光年　·　' +
        visible.length.toLocaleString('zh-CN') +
        ' 条亮星记录'
      return
    }
    if (survey) {
      if (!selected)
        heading.textContent =
          Math.abs(camera.yaw) < 0.0001 && Math.abs(camera.pitch) < 0.0001 ? '银河中心' : '赤道星空'
      readout!.textContent = coordinate(aim) + '　·　视场 ' + Math.round(aim.fov / rad) + '°'
      return
    }
    const project = projection(camera, w, h),
      small = w < 540 || h < 400
    const scale = Math.min(w * 0.394, h * 0.425)
    const globeRadius = scale * 0.413 * camera.zoom
    points = scene.stars
      .map((s) => {
        const p = project(s)
        const size =
          s.role === 'requires' ? 4.4 : s.role === 'goal' ? globeRadius : scene.cloud ? s.size * 0.8 : 2.7
        const r = s.role === 'goal' ? globeRadius : size * p.k * Math.sqrt(camera.zoom) * (small ? 0.8 : 1)
        return { ...p, s, r }
      })
      .sort((a, b) => a.z - b.z)
    const map = new Map(points.map((p) => [p.s.n.id, p]))
    const focus = hover || active
    const highlights = new Set([focus])
    const center = map.get(scene.stars[0]?.n.id)
    if (scene.cloud && dense) {
      const p = project({ x: 0, y: 0, z: 0 })
      ctx.save()
      ctx.translate(p.x, p.y)
      ctx.rotate(-0.33)
      ctx.scale(1, 0.58)
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, scale * camera.zoom)
      g.addColorStop(0, '#ffe5b46b')
      g.addColorStop(0.3, '#90c0f931')
      g.addColorStop(1, '#82beff00')
      ctx.fillStyle = g
      ctx.fillRect(-w * 6, -h * 6, w * 12, h * 12)
      ctx.restore()
    }
    function paths(front: boolean) {
      for (const orbit of scene.tracks) {
        ctx.beginPath()
        let drawing = false
        for (let i = 0; i <= 180; i++) {
          const p = project(at(orbit, (i * Math.PI) / 90))
          if (front !== p.z > 0) {
            drawing = false
            continue
          }
          if (!drawing) ctx.moveTo(p.x, p.y)
          else ctx.lineTo(p.x, p.y)
          drawing = true
        }
        ctx.strokeStyle = front ? '#cfdffe61' : '#e8e8dc44'
        ctx.lineWidth = 0.82
        ctx.stroke()
      }
    }
    paths(false)
    for (const e of scene.edges) {
      const p = map.get(e.a)!,
        q = map.get(e.b)!
      const hot = focus === e.a || focus === e.b
      if (hot) {
        highlights.add(e.a)
        highlights.add(e.b)
      }
      if (!hot && !e.prerequisite) continue
      ctx.beginPath()
      ctx.setLineDash(e.prerequisite ? [] : [4, 5])
      ctx.moveTo(p.x, p.y)
      ctx.lineTo(q.x, q.y)
      ctx.strokeStyle = hot ? q.s.color + 'bf' : '#a4c8e84a'
      ctx.lineWidth = hot ? 1.2 : 0.75
      ctx.stroke()
    }
    ctx.setLineDash([])
    function stars(front: boolean) {
      for (const p of points) {
        if (p.s.role === 'goal' || front !== p.z > 0 || !inBounds(p, w, h)) continue
        node(ctx, p, highlights.has(p.s.n.id), dense)
      }
    }
    stars(false)
    if (planet && center) {
      const ready = planet.draw(ctx, center.x, center.y, globeRadius, camera.yaw, camera.pitch, quick)
      canvas.dataset.surface = ready ? 'ready' : 'loading'
    }
    paths(true)
    stars(true)
    if (planet && center) {
      // Keep the near hemisphere interactive. Do not pick through a solid body.
      points = points.filter((p) => p.z >= 0 || Math.hypot(p.x - center.x, p.y - center.y) > globeRadius)
    }
    labels = []
    const ordered = [...points].sort((a, b) => rank(b) - rank(a))
    function rank(p: Projected) {
      const id = p.s.n.id
      return (id === focus ? 1000 : highlights.has(id) ? 200 : p.s.role === 'requires' ? 100 : p.r) + p.z
    }
    ctx.textBaseline = 'middle'
    for (const p of ordered) {
      const id = p.s.n.id,
        hot = id === focus,
        main = p.s.role === 'requires'
      if (p.s.role === 'goal' || !inBounds(p, w, h)) continue
      if (
        !hot &&
        !highlights.has(id) &&
        ((dense && camera.zoom < 2.4) || (!main && labels.length >= (small ? 5 : 10)))
      )
        continue
      if (!hot && labels.length >= (small ? 7 : 16)) continue
      const font = main || hot ? (small ? 12 : 15) : small ? 11 : 12
      ctx.font = (hot ? '600 ' : '400 ') + font + 'px "Microsoft YaHei",sans-serif'
      const name = hot ? p.s.n.title : shortTitle(p.s)
      const text = name.length > 32 ? name.slice(0, 31) + '…' : name
      const width = Math.min(w - 16, ctx.measureText(text).width + 10)
      const sign = p.x >= w * 0.5 ? 1 : -1
      const outward = p.y > h * 0.5 ? 1 : -1
      for (const [side, along] of [
        [sign, 0],
        [0, outward],
        [0, -outward],
        [sign, outward],
        [sign, -outward],
        [-sign, 0],
      ]) {
        const x = clamp(p.x + side * (p.r + 12 + width / 2), width / 2 + 3, w - 3 - width / 2)
        const y = p.y + along * (p.r + 18)
        if (y < 12 || y > h - 12) continue
        const box = { left: x - width / 2, right: x + width / 2, top: y - 11, bottom: y + 11, id }
        const cross = (t: Projected, r: number) =>
          Math.hypot(t.x - clamp(t.x, box.left, box.right), t.y - clamp(t.y, box.top, box.bottom)) < r
        if (side && cross(p, p.r + 4)) continue
        if (
          !hot &&
          (labels.some((l) => intersects(box, l)) ||
            (!dense && points.some((q) => q !== p && cross(q, q.r + 5))))
        )
          continue
        labels.push(box)
        ctx.textAlign = 'center'
        ctx.lineWidth = 3.5
        ctx.lineJoin = 'round'
        ctx.strokeStyle = '#030817e8'
        ctx.strokeText(text, x, y, width - 7)
        ctx.fillStyle = hot ? '#ffdf99' : main ? '#fff6df' : p.z < -0.3 ? '#bfcee3' : '#dce7f8'
        ctx.fillText(text, x, y, width - 7)
        break
      }
    }
    canvas.dataset.chart = 'ready'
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
    const touch = e.pointerType === 'touch'
    if (survey) {
      for (const p of visible) {
        const d = Math.hypot(p.x - x, p.y - y)
        const score = d + Math.max(0, p.star.mag - 1) * 0.95
        if (d < (touch ? 18 : 10) && score < best) {
          best = score
          nearest = 's' + p.star.id
        }
      }
      return nearest
    }
    let globe = ''
    for (const p of points) {
      const d = Math.hypot(p.x - x, p.y - y) - p.r
      if (p.s.role === 'goal') {
        if (d <= 0) globe = p.s.n.id
        continue
      }
      if (d < best && d < (touch ? 14 : 8)) {
        best = d
        nearest = p.s.n.id
      }
    }
    return (
      nearest || labels.find((l) => x >= l.left && x <= l.right && y >= l.top && y <= l.bottom)?.id || globe
    )
  }
  function light(id = '') {
    if (hover === id) return
    hover = id
    canvas.style.cursor = id ? 'pointer' : 'grab'
    schedule()
  }
  let travel = 0
  function stopTravel() {
    cancelAnimationFrame(travel)
    travel = 0
    quick = false
    clearTimeout(timer)
  }
  function flyTo(target: Camera, animate = true) {
    stopTravel()
    if (!animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      Object.assign(camera, target)
      schedule()
      return
    }
    const start = performance.now()
    const from = { ...camera }
    const yaw = target.yaw - from.yaw
    const delta = Math.atan2(Math.sin(yaw), Math.cos(yaw))
    const frame = (now: number) => {
      const progress = clamp((now - start) / 740, 0, 1)
      const t = progress * progress * (3 - 2 * progress)
      camera.yaw = from.yaw + delta * t
      camera.pitch = from.pitch + (target.pitch - from.pitch) * t
      camera.zoom = from.zoom * (target.zoom / from.zoom) ** t
      quick = progress < 1
      travel = quick ? requestAnimationFrame(frame) : 0
      if (!quick) Object.assign(camera, target)
      schedule()
    }
    travel = requestAnimationFrame(frame)
  }
  function describe(star?: CatalogStar) {
    selected = star
    rememberStar(star)
    heading.classList.toggle('long', Boolean(star && !star.name))
    heading.textContent = star ? star.name || star.designation : nearby ? '太阳近邻' : '银河中心'
    question.textContent = nearby
      ? '拖动旋转视角，比较恒星到太阳的距离。'
      : star
        ? '赤经 · 赤纬　/　J2000'
        : '转动天球，点选亮星查看位置和亮度。'
    selector!.querySelector('[data-current]')?.remove()
    if (star && !star.name) {
      const option = new Option(star.designation, 's' + star.id)
      option.dataset.current = ''
      selector!.add(option)
    }
    selector!.value = star ? 's' + star.id : ''
    const distance = star?.pc
      ? '距太阳约 ' + (star.pc * lyPerParsec).toLocaleString('zh-CN', { maximumFractionDigits: 1 }) + ' 光年'
      : '距离未知'
    if (star) {
      const fields = [
        ...(star.name ? [star.designation] : []),
        ...(nearby ? [] : [coordinate(star), '视星等 ' + star.mag.toFixed(2)]),
        distance,
      ]
      measure!.replaceChildren(
        ...fields.map((t) => {
          const span = document.createElement('span')
          span.textContent = t
          return span
        }),
      )
    } else
      measure!.textContent = nearby
        ? measured.length.toLocaleString('zh-CN') + ' 条可用测距记录'
        : bright.length.toLocaleString('zh-CN') + ' 条亮星记录'
  }
  function locate(star?: CatalogStar, animate = true, keepView = false) {
    describe(star)
    const target = emptyCamera()
    if (star) {
      if (nearby && star.pc) {
        target.yaw = star.ra - 0.64
        target.pitch = 0
        target.zoom = 100 / clamp(star.pc * lyPerParsec * 1.4, 10, 3334)
      } else {
        target.yaw = star.ra - origin.ra
        target.pitch = star.dec - origin.dec
        target.zoom = 1.65
      }
    }
    if (!keepView) flyTo(target, animate)
    else schedule()
  }
  if (selector) {
    locate(nearby && !targetStar?.pc ? undefined : targetStar, false)
    selector.onchange = () => locate(selector.value ? bright[Number(selector.value.slice(1))] : undefined)
  }
  for (const button of ranges) {
    button.onclick = () => {
      const radius = Number(button.dataset.radius)
      if (selected?.pc && selected.pc * lyPerParsec > radius) describe()
      flyTo({ ...camera, zoom: 100 / radius })
    }
  }
  function change(f: number, x = w / 2, y = h / 2) {
    stopTravel()
    if (!f) {
      if (survey) return locate()
      else Object.assign(camera, emptyCamera())
    } else {
      const zoom = clamp(
        camera.zoom * f,
        nearby ? 100 / 3334 : survey ? 0.723 : 0.46,
        nearby ? 10 : survey ? 13 : 6,
      )
      if (nearby && selected?.pc && selected.pc * lyPerParsec > 100 / zoom) describe()
      if (!survey) {
        const ratio = zoom / camera.zoom
        camera.dx = camera.dx * ratio + (x - w / 2) * (1 - ratio)
        camera.dy = camera.dy * ratio + (y - h / 2) * (1 - ratio)
      }
      camera.zoom = zoom
    }
    moving()
  }
  function rotate(x: number, y: number) {
    stopTravel()
    camera.yaw += x
    camera.pitch =
      survey && !nearby
        ? clamp(camera.pitch + y, -Math.PI / 2 - origin.dec, Math.PI / 2 - origin.dec)
        : camera.pitch + y
    moving()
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
    if (e.shiftKey && !survey) {
      camera.dx += dx
      camera.dy += dy
      moving()
    } else if (survey && !nearby) {
      const k = 1.58 / Math.min(w, h) / camera.zoom
      rotate((dx * k) / Math.max(0.12, Math.cos(origin.dec + camera.pitch)), dy * k)
    } else rotate(dx * 0.006, -dy * 0.006)
  }
  canvas.onpointerup = (e) => {
    if (fingers.delete(e.pointerId) && !moved) {
      const id = pick(e)
      if (id) {
        if (survey) locate(bright[Number(id.slice(1))], true, nearby)
        else open(id)
      }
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
    rotate(
      e.key === 'ArrowLeft' ? -0.16 : e.key === 'ArrowRight' ? 0.16 : 0,
      e.key === 'ArrowUp' ? -0.16 : e.key === 'ArrowDown' ? 0.16 : 0,
    )
  }
  if (drawer) {
    const show = (e: Event) => light((e.target as Element).closest('button')?.dataset.id)
    drawer.onpointerover = show
    drawer.addEventListener('focusin', show)
    drawer.onpointerleave = () => light()
    drawer.addEventListener('focusout', () => light())
  }
  observer.observe(stage)
  resize()
  return {
    change,
    destroy() {
      stopTravel()
      observer.disconnect()
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      firmament.destroy()
      planet?.destroy()
    },
  }
}
