import { bright, starlight, type CatalogStar, type Target } from './firmament'
import { projection, type Camera } from './constellation'
import { tau } from './celestial'

export const lyPerParsec = 3.26156
export const measured = bright
  .flatMap((star) => {
    const { pc, x, y, z } = star
    if (!pc || pc <= 0 || pc >= 100000) return []
    const ly = pc * lyPerParsec
    return [{ star, ly, x: x * ly, y: -y * ly, z: z * ly }]
  })
  .sort((a, b) => a.ly - b.ly)

export function neighbourhood(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
  camera: Camera,
  selected?: CatalogStar,
) {
  const w = canvas.clientWidth,
    h = canvas.clientHeight
  const radius = 100 / camera.zoom
  const projectionOf = projection(
    { ...camera, pitch: camera.pitch - 0.44, yaw: camera.yaw + 0.64, zoom: 1, dx: 0, dy: 0 },
    w,
    h,
  )
  const origin = projectionOf({ x: 0, y: 0, z: 0 })
  const points = []
  for (const entry of measured) {
    if (entry.ly > radius) break
    const { x, y, z, star } = entry
    const p = projectionOf({ x: x / radius, y: y / radius, z: z / radius })
    points.push({ ...p, star })
  }
  points.sort((a, b) => a.z - b.z)
  ctx.save()
  ctx.font = '12px "Microsoft YaHei",sans-serif'
  ctx.textBaseline = 'middle'
  let labelX = 0,
    labelY = 0
  for (const ratio of [0.25, 0.5, 1]) {
    ctx.beginPath()
    for (let i = 0; i <= 240; i++) {
      const angle = (tau * i) / 240
      const p = projectionOf({ x: ratio * Math.cos(angle), y: 0, z: ratio * Math.sin(angle) })
      ctx.lineTo(p.x, p.y)
      if (ratio === 1 && p.x > labelX) {
        labelX = p.x
        labelY = p.y
      }
    }
    ctx.lineWidth = 1
    ctx.strokeStyle = ratio === 1 ? '#93bcdf63' : '#93bcdf38'
    ctx.stroke()
  }
  ctx.fillStyle = '#afc5e0'
  ctx.textAlign = 'right'
  ctx.fillText(
    radius.toLocaleString('zh-CN', { maximumFractionDigits: 1 }) + ' 光年',
    Math.min(w - 4, labelX + 12),
    labelY + 18,
  )
  const density = Math.min(1.75, Math.max(0.68, Math.pow(700 / Math.max(1, points.length), 0.25)))
  const chosen = points.find((p) => p.star.id === selected?.id)
  for (const p of points) {
    const { x, y, k, z, star } = p
    const color =
      star.bv === null
        ? '#ebf0ff'
        : star.bv < 0.25
          ? '#acceff'
          : star.bv < 0.7
            ? '#fff7df'
            : star.bv < 1.15
              ? '#ffdfa1'
              : '#fca578'
    const r = (0.65 + Math.pow((6.6 - star.mag) / 8, 2.6) * 2.2) * density * k
    ctx.globalAlpha = Math.min(1, (0.67 + 0.34 * z) * (0.66 + (6.6 - star.mag) * 0.18))
    starlight(ctx, x, y, r, color, r > 2.1)
  }
  ctx.globalAlpha = 1
  ctx.textAlign = 'left'
  if (chosen) {
    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y)
    ctx.lineTo(chosen.x, chosen.y)
    ctx.lineWidth = 1
    ctx.strokeStyle = '#edc47ceb'
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(chosen.x, chosen.y, 10, 0, tau)
    ctx.stroke()
  }
  starlight(ctx, origin.x, origin.y, 5, '#ffba60', true)
  const occupied: { x: number; y: number }[] = []
  const label = (x: number, y: number, text: string, hot: boolean) => {
    const sx = Math.max(8, Math.min(x, w - ctx.measureText(text).width - 8))
    if (!hot && occupied.some((p) => Math.abs(p.x - sx) < 68 && Math.abs(p.y - y) < 20)) return
    occupied.push({ x: sx, y })
    ctx.lineWidth = 4
    ctx.strokeStyle = '#040c1e'
    ctx.strokeText(text, sx, y)
    ctx.fillStyle = hot ? '#ffe6a9' : '#d4e5ff'
    ctx.fillText(text, sx, y)
  }
  label(origin.x + 13, origin.y + 15, '太阳', true)
  if (chosen) label(chosen.x + 13, chosen.y - 12, chosen.star.name || chosen.star.designation, true)
  for (const p of points)
    if (p.star.name && p !== chosen && occupied.length < (w < 510 ? 5 : 10))
      label(p.x + 10, p.y - 8, p.star.name, false)
  ctx.restore()
  return points as Target[]
}
