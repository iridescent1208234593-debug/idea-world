import mapUrl from '../content/sky/starmap.webp?inline'
import records from '../content/sky/stars.json?raw'
import { rad, tau, atlasUV, equatorial, telescope, type BrightStar, type Sightline } from './celestial'

export const bright = (JSON.parse(records) as BrightStar[]).map(
  ([alpha, delta, mag, bv, name, pc, designation], id) => {
    const ra = alpha * rad,
      dec = delta * rad
    return { id, ra, dec, mag, bv, name, pc, designation, ...equatorial(ra, dec) }
  },
)
export const named = bright.filter((s) => s.name)
export type CatalogStar = (typeof bright)[number]
export type Target = { x: number; y: number; star: CatalogStar }
export function findStars(query: string) {
  const q = query.replace(/\s/g, '').toUpperCase()
  if (!q) return []
  const normalize = (s: CatalogStar) => s.designation.replace(' ', '')
  const matches = bright.filter((s) => s.name.includes(q) || normalize(s).startsWith(q))
  return matches.sort((a, b) => Number(normalize(b) === q) - Number(normalize(a) === q)).slice(0, 8)
}

export function newSight(): Sightline {
  return { ra: 273 * rad, dec: -29 * rad, fov: 78 * rad }
}
const images = new Map<string, Promise<ImageData>>()
export function texture(src: string) {
  if (!images.has(src))
    images.set(
      src,
      (async () => {
        const image = new Image()
        image.src = src
        await image.decode()
        const canvas = document.createElement('canvas')
        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight
        const ctx = canvas.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(image, 0, 0)
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
        canvas.width = canvas.height = 1
        return pixels
      })(),
    )
  return images.get(src)!
}

// Sample the equirectangular SVS field along perspective camera rays.
// Interpolate longitude on the unwrapped grid. Exact sampling near the poles
// avoids seams where the 0h meridian intersects the viewport.
function field(ctx: CanvasRenderingContext2D, sky: ImageData, view: Sightline, space: boolean) {
  const { width: w, height: h } = ctx.canvas
  const frame = ctx.createImageData(w, h)
  const out = frame.data,
    pixels = sky.data,
    sw = sky.width,
    sh = sky.height
  const { ray } = telescope(w, h, view)
  const smooth = space && (view.fov * sw) / tau < Math.min(w, h) * 0.8
  const step = 8
  function row(y: number) {
    const samples = []
    for (let x = 0; x <= w + step; x += step) samples.push(ray(x + 0.5, y + 0.5))
    return samples
  }
  let top = row(0)
  const light = space ? 1.12 : 0.77
  for (let y = 0; y < h; y += step) {
    const bottom = row(y + step)
    for (let x = 0; x < w; x += step) {
      const i = x / step,
        a = top[i],
        b = top[i + 1],
        c = bottom[i],
        d = bottom[i + 1]
      const pole =
        Math.abs(a.ra - b.ra) > 0.25 || Math.abs(c.ra - d.ra) > 0.25 || Math.abs(a.ra - c.ra) > 0.25
      for (let v = 0; v < step && y + v < h; v++) {
        const f = v / step
        const west = a.ra + (c.ra - a.ra) * f,
          north = a.dec + (c.dec - a.dec) * f
        const dx = (b.ra + (d.ra - b.ra) * f - west) / step,
          dy = (b.dec + (d.dec - b.dec) * f - north) / step
        for (let u = 0; u < step && x + u < w; u++) {
          const precise = pole ? ray(x + u + 0.5, y + v + 0.5) : null
          const uv = atlasUV(precise ?? { ra: west + u * dx, dec: north + u * dy })
          const sx = uv.u * sw - (smooth ? 0.5 : 0)
          const sy = Math.min(sh - 1, Math.max(0, uv.v * sh - (smooth ? 0.5 : 0)))
          const col = Math.floor(sx),
            row = Math.floor(sy)
          const p = 4 * (row * sw + (col < 0 ? sw - 1 : col)),
            q = 4 * ((y + v) * w + x + u)
          let r = pixels[p],
            g = pixels[p + 1],
            bl = pixels[p + 2]
          if (smooth) {
            // Four adjacent map samples at high magnification. Wrap only longitude.
            const right = 4 * (row * sw + ((col + 1) % sw))
            const below = row === sh - 1 ? 0 : 4 * sw
            const fx = sx - col,
              fy = sy - row
            const a = (1 - fx) * (1 - fy),
              b = fx * (1 - fy),
              c = (1 - fx) * fy,
              d = fx * fy
            r = r * a + pixels[right] * b + pixels[p + below] * c + pixels[right + below] * d
            g = g * a + pixels[right + 1] * b + pixels[p + below + 1] * c + pixels[right + below + 1] * d
            bl = bl * a + pixels[right + 2] * b + pixels[p + below + 2] * c + pixels[right + below + 2] * d
          }
          const k = light * (0.37 + Math.min(0.74, g / 135))
          out[q] = 3 + k * r
          out[q + 1] = 8 + k * g * 1.04
          out[q + 2] = 18 + k * bl * 1.27
          out[q + 3] = 255
        }
      }
    }
    top = bottom
  }
  ctx.putImageData(frame, 0, 0)
}

export function starlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  rays: boolean,
) {
  if (r > 1.05) {
    const halo = r * 6
    const g = ctx.createRadialGradient(x, y, 0, x, y, halo)
    g.addColorStop(0, color + 'b0')
    g.addColorStop(0.2, color + '4b')
    g.addColorStop(1, color + '00')
    ctx.fillStyle = g
    ctx.fillRect(x - halo, y - halo, halo * 2, halo * 2)
  }
  if (rays) {
    const extent = r * 5
    ctx.fillStyle = color + '99'
    ctx.beginPath()
    ctx.moveTo(x - extent, y)
    ctx.lineTo(x - r * 0.46, y - r * 0.46)
    ctx.lineTo(x, y - extent * 0.72)
    ctx.lineTo(x + r * 0.46, y - r * 0.46)
    ctx.lineTo(x + extent, y)
    ctx.lineTo(x + r * 0.46, y + r * 0.46)
    ctx.lineTo(x, y + extent * 0.72)
    ctx.lineTo(x - r * 0.46, y + r * 0.46)
    ctx.fill()
  }
  ctx.fillStyle = r > 1.5 ? '#fffef5' : color
  ctx.beginPath()
  ctx.arc(x, y, r, 0, tau)
  ctx.fill()
}

export function attachFirmament(canvas: HTMLCanvasElement, space: boolean, render: () => void) {
  const ctx = canvas.getContext('2d', { alpha: false })!
  let sky: ImageData | undefined,
    disposed = false,
    stamp = ''
  let points: Target[] = []
  texture(mapUrl)
    .then((p) => {
      if (disposed) return
      sky = p
      canvas.dataset.field = 'ready'
      render()
    })
    .catch(() => {
      if (!disposed) canvas.dataset.field = 'catalog-only'
    })
  function display(view: Sightline, quick: boolean, selected: number) {
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return []
    const dpi = Math.min(devicePixelRatio, Math.sqrt((quick ? 230000 : 2600000) / (w * h)), 2)
    const key = [w, h, dpi, view.ra, view.dec, view.fov, selected, !!sky].join('/')
    if (stamp === key) return points
    stamp = key
    canvas.width = Math.max(1, Math.round(w * dpi))
    canvas.height = Math.max(1, Math.round(h * dpi))
    if (sky) field(ctx, sky, view, space)
    else {
      ctx.fillStyle = '#040a14'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
    }
    const scope = telescope(w, h, view)
    points = []
    ctx.setTransform(dpi, 0, 0, dpi, 0, 0)
    for (let i = bright.length - 1; i >= 0; i--) {
      const s = bright[i]
      if (!space && s.mag > 5.35) continue
      const p = scope.project(s.x, s.y, s.z)
      if (!p || p.x < 0 || p.x > w || p.y < 0 || p.y > h) continue
      if (space) points.push({ ...p, star: s })
      const size = 0.42 + Math.pow((6.6 - s.mag) / 8, 2.4) * (space ? 2.9 : 2.4)
      const tint =
        s.bv === null
          ? '#f1f4ff'
          : s.bv > 1.2
            ? '#ffb678'
            : s.bv > 0.55
              ? '#ffe2b3'
              : s.bv > 0.1
                ? '#f6f9ff'
                : '#abd7ff'
      ctx.globalAlpha = Math.min(1, 0.39 + (6.5 - s.mag) * 0.14)
      starlight(ctx, p.x, p.y, size, tint, s.mag < 1.75)
    }
    ctx.globalAlpha = 1
    if (space) {
      const labels: { x: number; y: number }[] = []
      ctx.font = '13px "Microsoft YaHei",sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      for (const p of [...points]
        .reverse()
        .sort((a, b) => Number(b.star.id === selected) - Number(a.star.id === selected))) {
        const { x, y, star } = p
        const hot = star.id === selected
        if (hot) {
          ctx.strokeStyle = '#f8d28b'
          ctx.lineWidth = 1.2
          ctx.beginPath()
          ctx.arc(x, y, 11, 0, tau)
          ctx.stroke()
        }
        if (!star.name && !hot) continue
        if (y < 76 || y > h - 82 || (w < 751 ? y < Math.min(220, h * 0.4) : x < w * 0.31)) continue
        if (!hot && labels.some((l) => Math.abs(l.x - x) < 84 && Math.abs(l.y - y) < 24)) continue
        labels.push(p)
        ctx.fillStyle = hot ? '#ffe3a5' : '#e7edf8'
        const text = star.name || star.designation
        const width = ctx.measureText(text).width
        ctx.fillText(text, x + width + 22 > w ? x - width - 17 : x + 17, y)
      }
    }
    return points
  }
  return {
    display,
    destroy: () => {
      disposed = true
    },
  }
}
