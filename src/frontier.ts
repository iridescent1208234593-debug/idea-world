import { bright, named } from './firmament'
import { external } from './ui'
import { linkedResources } from './resources'
import { collections, collectionCounts } from './resources'
import { index } from './workspace'
import { light, topic } from './catalog'
import type { Domain } from './model'
import { esc, icon, options } from './ui'
import { colors, constellation, fieldNames, goalOptions, types, type Star } from './constellation'

function item(s: Star, active: string, cloud: boolean) {
  return `<button data-id="${s.n.id}" aria-current="${active === s.n.id}" style="--star:${s.color}"><i></i><span>${esc(s.n.title)}</span><small>${cloud ? topic[s.n.domain].label : types[s.role]}</small></button>`
}

const questions: Record<string, string> = {
  'ht-all-renewable-energy-supply': '夏天多出来的电，怎样留到冬天用？',
  'ht-permanent-mars-base': '火星上，哪里有平坦的地形和可利用的水？',
  'ht-every-language-documented': '怎样把一种语言的日常生活也保存下来？',
  'ht-a-world-without-waste': '今天丢掉的东西，明天能成为谁的原料？',
  'ht-climate-neutral-construction': '建造一栋楼，一生会留下多少碳排放？',
  'ht-earthquake-warnings-in-advance': '怎样把监测站的发现，变成更多人来得及用的预警？',
}
export function skyCredits() {
  return `<div class="info"><p>天空依据 J2000 赤道坐标绘制。全天图与亮星表重合显示。亮星为便于点选而增强。赤经向左增加，赤纬向北增加。</p>
 <p>${external('https://science.nasa.gov/svs/deep-star-maps-2020/', 'Deep Star Maps 2020')} · NASA Goddard Scientific Visualization Studio，Ernie Wright。4K 赤道坐标图转换为 WebP。</p>
 <p>${external('https://www.astronexus.com/projects/hyg', 'HYG v4.1')} · Astronomy Nexus · ${external('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}。亮星表经过筛选、坐标换算和中文标注，改编星表沿用同一许可。</p>
 <p>地球 · NASA Earth Observatory，Blue Marble 2002，Reto Stöckli、Robert Simmon。Black Marble 2016，Miguel Román、Joshua Stevens，Suomi NPP VIIRS。火星 · ${external('https://www.solarsystemscope.com/textures/', 'Solar System Scope')} · ${external('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}。地图按球面显示，光照与昼夜交界为演示效果。</p>
 <p>研究节点、轨道和星系形状表示知识关系。它们没有对应的天体坐标。切换到「真实星空」可收起研究图层，查看恒星的视星等和方向。星图未模拟当地时间和地平线。「星际距离」采用 HYG 距离估算，排除缺测和无效值。以太阳为原点，按 J2000 方向及距离等比例绘制。圆环为赤道平面上的距离刻度，星点大小为辨认而放大。星表按视星等筛选，不能用来推断恒星密度。</p></div>`
}
export function frontier(focus: string, domain: Domain | null, active: string) {
  const scene = constellation(index.byId, focus, domain)
  const { stars, cloud } = scene
  const nearby = focus === 'nearby',
    sky = focus === 'sky' || nearby,
    goal = !sky && !cloud
  const root = goal ? stars[0].n : null
  const goals = goalOptions(index.byId)
  if (root) goals.set(focus, root)
  const catalog = Object.fromEntries([...collectionCounts].map(([k, v]) => [k, collections[k] + '　' + v]))
  const choose = sky
    ? `<label class="sky-select">定位恒星 ${icon('ArrowDown', 14)}<select id="sky-target" aria-label="定位恒星">${options({ '': nearby ? '太阳' : '银心方向', ...Object.fromEntries(named.filter((s) => !nearby || s.pc).map((s) => ['s' + s.id, s.name])) })}</select></label><button class="goal-page" data-aim="${nearby ? 'sky' : 'nearby'}">${nearby ? '返回天球' : '星际距离'} ${icon('Orbit', 15)}</button>`
    : cloud
      ? `<select id="focus-atlas" aria-label="资源类型">${options({ all: '全部研究资源', ...catalog }, focus)}</select>
   <select id="focus-domain" aria-label="星图学科">${options({ '': '全部学科', ...fieldNames }, domain ?? '')}</select>`
      : `<label class="sky-select">切换目标 ${icon('ArrowDown', 14)}<select id="focus-atlas" aria-label="探索目标">${options(Object.fromEntries([...goals].map(([id, n]) => [id, n.title])), focus)}</select></label>`
  const legend = cloud
    ? [...new Set(stars.map((s) => s.n.domain))].map(
        (f) =>
          `<button data-domain="${f === domain ? '' : f}" style="--star:${light[f]}"><i></i>${topic[f].label}</button>`,
      )
    : [...new Set(stars.slice(1).map((s) => s.role))].map(
        (k) => `<span style="--star:${colors[k]}"><i></i>${types[k]}</span>`,
      )
  const list = stars.map((s) => item(s, active, cloud)).join('')
  const title = sky
    ? '银河中心'
    : cloud
      ? domain
        ? topic[domain].label
        : focus === 'all'
          ? '研究星系'
          : collections[focus as keyof typeof collections]
      : root!.title
  const count = stars.length.toLocaleString('zh-CN')
  const text = sky
    ? '转动天球，点选亮星查看位置和亮度。'
    : cloud
      ? count + ' 个资源节点，按学科聚集。'
      : questions[focus] ||
        linkedResources.get(focus)?.[0].question ||
        '从已有的前置技术，寻找可以继续探索的问题。'
  const heading =
    focus === 'ht-all-renewable-energy-supply'
      ? '<span>全面采用</span><span>可再生能源</span>'
      : focus === 'ht-permanent-mars-base'
        ? '<span>火星</span><span>永久基地</span>'
        : esc(title)
  const content = `<section class="frontier-body ${nearby ? 'survey nearby' : sky ? 'survey' : cloud ? 'galaxy' : 'system'}" aria-label="未来星图">
  <canvas class="firmament" aria-hidden="true"></canvas>
  <div class="observatory"><canvas tabindex="0" data-count="${sky ? bright.length : stars.length}" aria-label="${nearby ? '太阳近邻三维星图' : sky ? 'J2000 全天星图' : '三维节点'}。方向键旋转，加减键缩放，数字零复位。"></canvas>
    ${!sky && !stars.length ? '<button class="empty-stars" data-domain="">暂无记录，查看全部学科</button>' : ''}
  </div>
  <aside class="star-menu">
   <div class="star-heading">
    <div class="sky-overline"><i></i>未来星图 <em>/</em> ${nearby ? '星际距离' : sky ? 'J2000' : cloud ? '资源' : topic[root!.domain].label}</div>
    <h1 class="${title.length > 12 ? 'long' : ''}">${heading}</h1>
    <p class="sky-question">${esc(text)}</p>
    ${sky ? `<div class="sky-measure" aria-live="polite"></div>` : ''}
    <div class="focus-fields">${choose}
    ${root ? `<button data-id="${root.id}" class="goal-page">查看目标 ${icon('ArrowUpRight', 14)}</button>` : ''}
    </div>
    ${nearby ? '<div class="sky-radius" aria-label="显示半径"><button data-radius="10">10 光年</button><button data-radius="100">100 光年</button><button data-radius="1000">1,000 光年</button></div>' : ''}
   </div>
   ${
     sky
       ? ''
       : `<button class="toggle-stars" data-do="stars" aria-expanded="false" aria-controls="star-entries">${icon('List', 16)} 节点清单 <b>${count}</b></button>
   <div id="star-entries" class="star-list">${list || '<button data-domain="">查看全部学科</button>'}</div>`
   }
  </aside>
  <div class="stellar-foot"><button data-do="sky-source" aria-label="星图来源与署名">${icon('Globe', 14)} NASA SVS　·　HYG 4.1</button>
  ${sky ? '<output class="sky-readout"></output>' : `<div class="constellation-key">${legend.join('')}</div>`}
  <div class="orbit-actions">
   <button data-do="out" aria-label="缩小">${icon('Minus')}</button>
   <button class="orbit-scale" data-do="fit" aria-label="重置视角" title="重置视角">100%</button>
   <button data-do="in" aria-label="放大">${icon('Plus')}</button>
   <button data-do="fullscreen" aria-label="切换全屏">${icon('Maximize', 16)}</button>
  </div></div>
 </section>`
  return { scene, content }
}
