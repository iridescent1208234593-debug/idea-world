import { max, standardDeviation, sum } from 'simple-statistics'
import { source } from './catalog'
import type { Evidence } from './model'
import './experiment.css'

// solar-day-v1. One-hour steps, kWh measured on the AC side of the battery.
const demand = [3, 3, 2, 2, 2, 3, 5, 7, 6, 5, 5, 4, 5, 5, 5, 4, 5, 6, 9, 12, 11, 9, 6, 4]
const sunlight = [0, 0, 0, 0, 0, 0, 1, 3, 5, 8, 10, 12, 13, 12, 10, 7, 4, 1, 0, 0, 0, 0, 0, 0]
const efficiency = 0.95
const power = 4
const maxShift = 16
const maxCapacity = 24

export function simulateSolar(shift: number, capacity: number) {
  if (
    !Number.isInteger(shift) ||
    shift < 0 ||
    shift > maxShift ||
    !Number.isInteger(capacity) ||
    capacity < 0 ||
    capacity > maxCapacity
  ) {
    throw new RangeError('移峰电量应为 0 至 16 度的整数，储能容量应为 0 至 24 度的整数')
  }

  let stored = 0
  const hours = demand.map((base, hour) => {
    // Four equal transfers. No task is dropped or counted twice.
    const transfer = hour >= 10 && hour < 14 ? shift / 4 : hour >= 18 && hour < 22 ? -shift / 4 : 0
    const load = base + transfer
    const pv = sunlight[hour]
    const extra = Math.max(0, pv - load)
    const deficit = Math.max(0, load - pv)
    const charge = Math.min(extra, power, (capacity - stored) / efficiency)
    const discharge = Math.min(deficit, power, stored * efficiency)
    stored = Math.max(0, Math.min(capacity, stored + charge * efficiency - discharge / efficiency))
    const loss = charge * (1 - efficiency) + discharge * (1 / efficiency - 1)
    return {
      hour,
      load,
      pv,
      charge,
      discharge,
      stored,
      loss,
      grid: deficit - discharge,
      unused: extra - charge,
    }
  })

  const grid = hours.map((h) => h.grid)
  return {
    shift,
    capacity,
    hours,
    load: sum(demand),
    pv: sum(sunlight),
    purchase: sum(grid),
    peak: max(grid),
    deviation: standardDeviation(grid),
    unused: sum(hours.map((h) => h.unused)),
    loss: sum(hours.map((h) => h.loss)),
  }
}

type SolarDay = ReturnType<typeof simulateSolar>
const fmt = (value: number) => value.toFixed(2)
const parameters = (result: SolarDay) => '移峰 ' + result.shift + ' 度 · 储能 ' + result.capacity + ' 度'

export function solarRecord(result: SolarDay): Omit<Evidence, 'id'> {
  return {
    title: '光伏供需错配 · ' + parameters(result),
    targets: ['solar-mismatch', 'demand-shift', 'community-battery', 'clean-energy'],
    kind: 'inconclusive',
    url: source.replace('/tree/', '/blob/').replace(/\/$/, '') + '/docs/experiment.md',
    note: [
      '合成数据 solar-day-v1，模拟一天，步长 1 小时。',
      parameters(result) + '，充放电各限 4 kW，单向效率均为 95%。',
      `用电 ${result.load} 度，光伏发电 ${result.pv} 度，购电 ${fmt(result.purchase)} 度，`,
      `未用余电 ${fmt(result.unused)} 度，储能损耗 ${fmt(result.loss)} 度。`,
      `购电峰值 ${fmt(result.peak)} kW，购电功率总体标准差 ${fmt(result.deviation)} kW。`,
      '仅供复现实验，未经现场验证，不能作为工程建议。',
    ].join(''),
  }
}

// The lines show hourly averages. A step spans exactly one bar.
function chart(hours: SolarDay['hours']) {
  const y = (value: number) => 150 - value * 10
  const steps = (key: 'load' | 'grid') =>
    hours.map((h, i) => (i === 0 ? 'M0 ' : 'V') + y(h[key]) + 'H' + (i + 1) * 20).join(' ')
  const bars = hours
    .map((h, i) => `<rect x="${i * 20 + 1}" width="18" y="${y(h.pv)}" height="${10 * h.pv}"/>`)
    .join('')
  return `<path d="M0 0H480 M0 50H480 M0 100H480 M0 150H480" stroke="#d5dfe7"/>
    <g fill="var(--pv)" opacity=".72">${bars}</g>
    <path d="${steps('load')}" stroke="var(--load)" stroke-dasharray="5 3"/>
    <path d="${steps('grid')}" stroke="var(--grid-power)"/>`
}

export function experiment(host: HTMLElement, save: (e: Omit<Evidence, 'id'>) => void): void {
  host.innerHTML = `
    <div class="dialog-head"><h2>光伏供需错配</h2>
      <button type="button" data-do="close-modal" class="square" aria-label="关闭弹窗">×</button>
    </div>
    <section class="solar-lab">
      <p>把晚上的用电挪到中午，或把白天的余电存到晚上。试试看，哪种做法更能降低购电峰值？</p>
      <div class="solar-key"><span>光伏发电</span><span>用电需求</span><span>电网购电</span><span>kW</span></div>
      <div class="solar-plot">
        <div aria-hidden="true"><span>15</span><span>10</span><span>5</span><span>0</span></div>
        <svg viewBox="0 0 480 150" preserveAspectRatio="none" role="img" aria-label="24 小时光伏发电、用电与购电功率，数值见逐小时明细"></svg>
        <div aria-hidden="true"><span>0 时</span><span>6</span><span>12</span><span>18</span><span>24</span></div>
      </div>
      <div class="solar-metrics" aria-live="polite" aria-atomic="true"></div>
      <div class="solar-control">
        <label for="solar-shift">移到中午的用电量</label><output for="solar-shift"></output>
        <input id="solar-shift" type="range" min="0" max="${maxShift}" value="8" aria-label="移到中午的用电量，单位度">
      </div>
      <div class="solar-control">
        <label for="solar-capacity">电池容量</label><output for="solar-capacity"></output>
        <input id="solar-capacity" type="range" min="0" max="${maxCapacity}" value="12" aria-label="电池容量，单位度">
      </div>
      <details>
        <summary>模拟规则与逐小时明细</summary>
        <p>用电从 18–22 时均摊至 10–14 时。先用光伏，余电充电，缺电时先放电再购电。充放电上限各 4 kW，单向效率均为 95%。购电波动取全天逐时功率的总体标准差。</p>
        <p class="solar-balance"></p>
        <div class="solar-scroll" tabindex="0" aria-label="逐小时电量表，可滚动">
          <table><caption>每小时电量与时段末存电量（度）</caption>
            <thead><tr><th>起始</th><th>发电</th><th>用电</th><th>购电</th><th>充电</th><th>放电</th><th>存电</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
      </details>
      <p class="solar-note">仅用合成数据演示，未经实测，不能作为工程建议。保存后，记录会关联到 4 个点子，标为「暂无定论」。</p>
      <p role="alert"></p>
      <div class="solar-actions">
        <button type="button" class="ghost">重置</button>
        <button type="button" class="primary">保存实验记录</button>
      </div>
    </section>`
  const lab = host.querySelector<HTMLElement>('.solar-lab')!
  const [shift, capacity] = lab.querySelectorAll('input')
  const [moved, size] = lab.querySelectorAll('output')
  const current = () => simulateSolar(shift.valueAsNumber, capacity.valueAsNumber)
  function update() {
    const r = current()
    moved.value = r.shift + ' 度'
    size.value = r.capacity + ' 度'
    lab.querySelector('svg')!.innerHTML = chart(r.hours)
    lab.querySelector('.solar-metrics')!.innerHTML = `
      <div>全天购电<strong>${fmt(r.purchase)} <small>度</small></strong></div>
      <div>购电峰值<strong>${fmt(r.peak)} <small>kW</small></strong></div>
      <div>购电波动<strong>${fmt(r.deviation)} <small>kW</small></strong></div>`
    lab.querySelector('.solar-balance')!.textContent =
      `全天用电 ${r.load} 度，光伏发电 ${r.pv} 度，未用余电 ${fmt(r.unused)} 度，电池损耗 ${fmt(r.loss)} 度。`
    lab.querySelector('tbody')!.innerHTML = r.hours
      .map(
        (h) =>
          '<tr><th scope="row">' +
          h.hour +
          ' 时</th>' +
          [h.pv, h.load, h.grid, h.charge, h.discharge, h.stored]
            .map((v) => '<td>' + fmt(v) + '</td>')
            .join('') +
          '</tr>',
      )
      .join('')
  }
  lab.addEventListener('input', update)
  lab.querySelector('.ghost')!.addEventListener('click', () => {
    shift.value = shift.defaultValue
    capacity.value = capacity.defaultValue
    update()
  })
  lab.querySelector('.primary')!.addEventListener('click', () => {
    const message = lab.querySelector('[role="alert"]')!
    message.textContent = ''
    try {
      save(solarRecord(current()))
    } catch (error) {
      message.textContent = error instanceof Error ? error.message : '未能保存实验记录，请稍后再试。'
    }
  })
  update()
}
