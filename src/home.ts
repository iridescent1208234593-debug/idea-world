import { esc, icon } from './ui'
import { index } from './workspace'
import { topic } from './catalog'
import './home.css'
const featured = [
  'lights-out',
  'solar-mismatch',
  'missing-voices',
  'cloud-gaps',
  'reproduction',
  'offline-classroom',
]
let step = 0
export function question(delta = 0) {
  step = (step + delta + featured.length) % featured.length
  const n = index.byId.get(featured[step])!
  return `<div class="prompt-index"><button data-step="-1" aria-label="上一个问题">${icon('ArrowLeft', 16)}</button>
   <span>0${step + 1} <i></i> 06</span>
   <button data-step="1" aria-label="下一个问题">${icon('ArrowRight', 16)}</button></div>
   <button class="question" data-id="${n.id}"><small>${topic[n.domain].label}　/　${esc(n.title)}</small><span>${esc(n.question)} ${icon('ArrowUpRight', 15)}</span></button>`
}
export function cover() {
  return `<section class="cover">
  <div class="intro">
   <div class="overline">IDEA WORLD</div>
   <h1>点子世界</h1>
   <p>想法在这里分岔，也在这里相遇。</p>
   <div class="doors"><button data-page="map">进入图谱 ${icon('ArrowRight', 19)}</button><button data-page="list">浏览点子库 ${icon('BookOpen', 16)}</button></div>
  </div>
  <div class="suggestion">${question()}</div>
  <div class="cover-notes"><button data-page="frontier">${icon("Orbit",16)}未来星图</button><button data-do="about">关于</button><button data-do="fullscreen" aria-label="切换全屏">${icon('Maximize', 17)}</button></div>
 </section>`
}
