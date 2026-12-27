import earth from '../content/sky/earth.jpg?inline'
import night from '../content/sky/night.jpg?inline'
import mars from '../content/sky/mars.jpg?inline'
import { rad, tau } from './celestial'
import { texture } from './firmament'

// The surface normal is the camera ray's intersection with an orthographic
// unit sphere. Geography rotates below a fixed, illustrative light source.
const lightX = -0.766,
  lightY = -0.643
const sat = (n: number) => Math.min(1, Math.max(0, n))
function surface(
  dst: HTMLCanvasElement,
  day: ImageData,
  lights: ImageData | undefined,
  meridian: number,
  tilt: number,
  size: number,
) {
  dst.width = dst.height = size
  const ctx = dst.getContext('2d')!
  const frame = ctx.createImageData(size, size),
    out = frame.data
  const blue = !!lights
  const c = Math.cos(tilt),
    s = Math.sin(tilt)
  for (let j = 0; j < size; j++) {
    const y = ((j + 0.5) * 2) / size - 1
    for (let i = 0; i < size; i++) {
      const x = ((i + 0.5) * 2) / size - 1,
        d2 = x * x + y * y
      if (d2 > 1) continue
      const z = Math.sqrt(1 - d2)
      const lon = 0.5 + (meridian + Math.atan2(x, z * c + y * s)) / tau
      const u = lon - Math.floor(lon)
      const v = Math.min(0.999999, 0.5 - Math.asin(y * -c + z * s) / Math.PI)
      const t = 4 * (Math.floor(v * day.height) * day.width + Math.floor(u * day.width))
      const l = lights
        ? lights.data[4 * (Math.floor(v * lights.height) * lights.width + Math.floor(u * lights.width))]
        : 0
      const incoming = (x * lightX + y * lightY) * 0.96 - 0.28 * z
      const lambert = Math.sqrt(sat(incoming + 0.02))
      const dusk = sat(0.52 - incoming * 4)
      const base = 0.033 + 0.96 * lambert
      const horizon = sat((incoming + 0.28) * 1.8)
      const scatter = (0.055 + 0.945 * horizon) * Math.pow(1 - z, 2.8)
      const edge = Math.exp(-60 * (1 - d2)) * (0.08 + 0.92 * horizon)
      const city = Math.pow(l / 255, 0.95) * dusk * sat(z * 4)
      const sea = blue ? Math.max(0, (day.data[t + 2] - day.data[t]) * 0.012) : 0
      const shine = sea * Math.pow(sat((x * lightX + y * lightY) * 0.8 + 0.6 * z), 55)
      const q = (j * size + i) * 4
      out[q] =
        3 +
        day.data[t] * base * (blue ? 0.91 : 1.32) +
        city * 275 +
        scatter * (blue ? 54 : 240) +
        shine * 140 +
        edge * 150
      out[q + 1] =
        7 +
        day.data[t + 1] * base * (blue ? 1 : 1.05) +
        city * 177 +
        scatter * (blue ? 150 : 122) +
        shine * 156 +
        edge * 175
      out[q + 2] =
        15 +
        day.data[t + 2] * base * (blue ? 1.12 : 0.91) +
        city * 68 +
        scatter * (blue ? 305 : 61) +
        shine * 175 +
        edge * 209
      out[q + 3] = sat(((1 - d2) * size) / 4) * 255
    }
  }
  ctx.putImageData(frame, 0, 0)
}

export function world(isMars: boolean, invalidate: () => void) {
  let day: ImageData | undefined,
    lights: ImageData | undefined,
    disposed = false
  const disk = document.createElement('canvas')
  let stamp = ''
  Promise.all([texture(isMars ? mars : earth), isMars ? undefined : texture(night)])
    .then(([terrain, nightMap]) => {
      if (disposed) return
      day = terrain
      lights = nightMap
      invalidate()
    })
    .catch(() => {
      if (!disposed) invalidate()
    })
  function draw(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    yaw: number,
    pitch: number,
    quick: boolean,
  ) {
    const size = quick ? 220 : Math.min(1190, Math.max(320, Math.round(r * 2.6)))
    const key = [yaw, pitch, size].join(':')
    if (day && stamp !== key) {
      surface(
        disk,
        day,
        lights,
        (isMars ? -32 : 72) * rad - yaw,
        Math.min(1.55, Math.max(-1.55, 0.35 + pitch)),
        size,
      )
      stamp = key
    }
    ctx.save()
    ctx.translate(x, y)
    const tint = isMars ? '#eb7841' : '#518fff'
    const atmosphere = ctx.createRadialGradient(0, 0, r * 0.985, 0, 0, r * 1.45)
    atmosphere.addColorStop(0, tint + 'af')
    atmosphere.addColorStop(0.06, tint + '3c')
    atmosphere.addColorStop(0.22, tint + '15')
    atmosphere.addColorStop(1, tint + '00')
    ctx.fillStyle = atmosphere
    ctx.fillRect(-r * 1.5, -r * 1.5, 3 * r, 3 * r)
    const sx = r * lightX,
      sy = r * lightY
    const dawn = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 1.6)
    dawn.addColorStop(0, '#fffae3')
    dawn.addColorStop(0.055, '#ffdfaaac')
    dawn.addColorStop(0.2, '#eaad694f')
    dawn.addColorStop(0.56, isMars ? '#ff934921' : '#5989d735')
    dawn.addColorStop(1, tint + '00')
    ctx.fillStyle = dawn
    ctx.fillRect(sx - 2 * r, sy - 2 * r, r * 4, r * 4)
    if (day) ctx.drawImage(disk, -r, -r, r * 2, r * 2)
    else {
      ctx.beginPath()
      ctx.arc(0, 0, r, 0, tau)
      ctx.fillStyle = '#050a19'
      ctx.fill()
    }
    ctx.globalCompositeOperation = 'lighter'
    const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 0.49)
    sun.addColorStop(0, '#fffff9')
    sun.addColorStop(0.048, '#fff8d8f5')
    sun.addColorStop(0.2, '#ffcd827a')
    sun.addColorStop(1, '#f8964800')
    ctx.fillStyle = sun
    ctx.fillRect(sx - r * 0.5, sy - r * 0.5, r, r)
    ctx.translate(sx, sy)
    ctx.scale(1, 0.014)
    ctx.fillStyle = dawn
    const line = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.93)
    line.addColorStop(0, '#fffbe7dc')
    line.addColorStop(0.35, '#ffc27833')
    line.addColorStop(1, '#e6833d00')
    ctx.fillStyle = line
    ctx.fillRect(-r, -r, r * 2, r * 2)
    ctx.restore()
    return !!day
  }
  return {
    draw,
    destroy: () => {
      disposed = true
    },
  }
}
