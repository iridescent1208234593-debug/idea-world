import { collections, collectionCounts } from './resources'
import { index } from './workspace'
import { light, topic } from './catalog'
import type { Domain } from './model'
import { esc, icon, options } from './ui'
import { colors, constellation, fieldNames, goalOptions, types, type Star } from './constellation'

function item(s: Star, active: string, cloud: boolean) {
  return `<button data-id="${s.n.id}" aria-current="${active === s.n.id}" style="--star:${s.color}"><i></i><span>${esc(s.n.title)}</span><small>${cloud ? topic[s.n.domain].label : types[s.role]}</small></button>`
}
export function frontier(focus: string, domain: Domain | null, active: string) {
  const scene = constellation(index.byId, focus, domain)
  const { stars, cloud } = scene
  const root = stars[0]
  const goals = goalOptions(index.byId)
  if (!cloud) goals.set(focus, root.n)
  const catalog = Object.fromEntries([...collectionCounts].map(([k, v]) => [k, collections[k] + '　' + v]))
  const choose = cloud
    ? `<select id="focus-atlas" aria-label="资源类型">${options({ all: '全部研究资源', ...catalog }, focus)}</select>
   <select id="focus-domain" aria-label="星图学科">${options({ '': '全部学科', ...fieldNames }, domain ?? '')}</select>`
    : `<select id="focus-atlas" aria-label="探索目标">${options(Object.fromEntries([...goals].map(([id, n]) => [id, n.title])), focus)}</select>`
  const legend = cloud
    ? [...new Set(stars.map((s) => s.n.domain))].map(
        (f) =>
          `<button data-domain="${f === domain ? '' : f}" style="--star:${light[f]}"><i></i>${topic[f].label}</button>`,
      )
    : [...new Set(stars.slice(1).map((s) => s.role))].map(
        (k) => `<span style="--star:${colors[k]}"><i></i>${types[k]}</span>`,
      )
  const list = stars.map((s) => item(s, active, cloud)).join('')
  const content = `<section class="frontier-body" aria-label="未来星图">
  <aside class="star-menu">
   <div class="star-heading"><h1>未来星图</h1><small>${stars.length.toLocaleString('zh-CN')} 个节点</small></div>
   <div class="focus-fields">${choose}</div>
   <p>${cloud ? '按学科着色，每个光点对应一条资源记录。' : '实线连向前置技术，虚线连向可用资源。'}</p>
   <button class="toggle-stars" data-do="stars" aria-expanded="false">节点清单 ${icon('List', 15)}</button>
   <div class="star-list">${list || '<p>此类资源暂未覆盖该学科。</p><button data-domain="">查看全部学科</button>'}</div>
  </aside>
  <div class="cosmos">
   <div class="observatory"><canvas tabindex="0" data-count="${stars.length}" aria-label="三维节点。方向键旋转，加减键缩放，数字零复位。也可从节点清单选择。"></canvas>
    ${stars.length ? '' : '<button class="empty-stars" data-domain="">暂无记录，查看全部学科</button>'}
   </div>
   <div class="constellation-key">${legend.join('')}</div>
  </div>
  <div class="orbit-actions">
   <span>拖动旋转　·　滚轮缩放　·　Shift 拖动平移</span>
   <button data-do="out" aria-label="缩小">${icon('Minus')}</button>
   <button class="orbit-scale" data-do="fit" aria-label="重置视角">100%</button>
   <button data-do="in" aria-label="放大">${icon('Plus')}</button>
   <button data-do="fullscreen" aria-label="切换全屏">${icon('Maximize', 16)}</button>
  </div>
 </section>`
  return { scene, content }
}
