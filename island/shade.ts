import { art, icon, symbol } from '../studies/graphics'

export interface ShadeState {
  wifi: boolean
  bluetooth: boolean
  mode: number
  rotate: boolean
  power: boolean
  levels: number[]
}

// Coordinates are relative to each 108-unit button circle.
const paths = {
  wifi: '<path d="M21 44Q54 16 87 44M33 55Q54 38 75 55M43 66Q54 57 65 66"/><circle cx="54" cy="79" r="3" fill="currentColor" stroke="none"/>',
  bt: '<path d="M35 40 54 54V26L73 38 35 69M54 68V83L73 69 63 61"/>',
  refresh: '<path d="M25 39 30 50 41 45M30 50a25.7 25.7 0 1 1 3 18"/>',
  mode: '<path d="M34 35A27 27 0 0 1 81 54V37M74 73A27 27 0 0 1 27 54v16"/>',
  rotate: '<rect x="28" y="46" width="39" height="35" rx="3"/><path d="M82 53A28 28 0 0 0 57 28m10-5-10 5 6 10"/>',
  power: '<rect x="37.5" y="31" width="33" height="50" rx="2"/><path d="M46 30v-3h16v3M54 47v14M47 54h14"/>',
  boost: '<path d="M37 69V48q0-11 17-23 17 12 17 23v21ZM37 56l-8 7v6h8m34-13 8 7v6h-8M39 79v4m15-4v4m15-4v4"/><circle cx="54" cy="47.5" r="7"/>',
  colour: '<path d="M47 88C16 84 12 40 37 25c24-15 51 1 49 27-1 7-9 8-17 9-14 1-11 11-13 20-1 6-4 8-9 7Z"/><circle cx="41" cy="44" r="5"/><circle cx="61" cy="37" r="5"/><circle cx="43" cy="66" r="5"/>',
  prefs: '<path d="M48 25h12l1.4 5.6 8 4.4 6-2 6 10-5 5v10l5 5-6 10-6-2-8 5-1.4 6H48l-1.4-6-8-5-6 2-6-10 5-5V48l-5-5 6-10 6 2 8-4.4Z"/><circle cx="54" cy="53" r="11"/>',
  sync: '<path stroke-width="4" stroke-linecap="butt" d="M34 47a21 21 0 0 1 37-5M74 61a21 21 0 0 1-37 5"/><path stroke="none" fill="currentColor" d="m77 40-2 10-10-3zm-46 28 2-10 10 3z"/>'
}

const drawing = (content:string, size:number, weight:number, cls='') =>
  `<svg aria-hidden="true" class="${cls}" viewBox="0 0 ${size} ${size}" fill="none" stroke="currentColor" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`

type Tile = [keyof typeof paths,string,boolean?]
const modes = ['普通','清晰','快刷']
function tile([act,label,on]:Tile, mode:string){
  const glyph = paths[act]
    + (on===false?'<path d="M24 77 83 34" stroke="#fff9e9" stroke-width="11"/><path d="M24 77 83 34"/>':'')
    + (act==='mode'?`<text x="54" y="65" text-anchor="middle" fill="currentColor" stroke="none" font-size="29" font-weight="650">${mode.charAt(0)}</text>`:'')
  const pressed = on===undefined?'':` aria-pressed="${on}"`
  return `<button data-act="${act}"${pressed}><i>${drawing(glyph,108,4.5)}</i><span>${label}</span></button>`
}

const levels = [
  ['亮度',32,'<circle cx="24" cy="24" r="11"/><path d="M24 3v4m0 34v4M3 24h4m34 0h4M9 9l3 3m24 24 3 3M9 39l3-3m24-24 3-3"/>'],
  ['色溫',32,'<path d="M18 26V9a6 6 0 0 1 12 0v17a11 11 0 1 1-12 0Z"/><path d="M24 10v21"/><circle cx="24" cy="35" r="4"/>'],
  ['音量',15,'<path d="M10 25a14 14 0 0 1 28 0M10 27H6q-3 0-3 3v6q0 3 3 3h4Zm28 0h4q3 0 3 3v6q0 3-3 3h-4Z"/>']
] as const

function levelRow(n:number, value:number){
  const [label,max,glyph] = levels[n]
  const v = Math.max(0,Math.min(max,Math.round(value)))
  return `<div class="shade-level">
    <label for="shade-level-${n}">${drawing(glyph,48,3.4)}<span>${label}</span></label>
    <output for="shade-level-${n}">${v}</output>
    <button data-act="minus${n}" aria-label="降低${label}">${drawing('<path d="M11 24h26"/>',48,3.8)}</button>
    <div class="shade-rail" style="--position:${100*v/max}%">
      <span class="shade-knob"></span>
      <input type="range" id="shade-level-${n}" data-level="${n}" min="0" max="${max}" step="1" value="${v}">
    </div>
    <button data-act="plus${n}" aria-label="增加${label}">${drawing('<path d="M11 24h26M24 11v26"/>',48,3.8)}</button>
  </div>`
}

export function updateLevel(el:HTMLInputElement):void {
  const rail = el.closest<HTMLElement>('.shade-rail')
  if(!rail)return
  rail.style.setProperty('--position',100*el.valueAsNumber/Number(el.max)+'%')
  const output = rail.closest('.shade-level')?.querySelector('output')
  if(output)output.value=el.value
}

export function shadeHTML(s:ShadeState):string {
  const mode=modes[s.mode]??modes[0]
  const tiles:Tile[] = [
    ['wifi','Wi-Fi',s.wifi],
    ['bt','藍牙',s.bluetooth],
    ['refresh','全刷'], ['mode',mode+'模式'], ['rotate','自動旋轉',s.rotate],
    ['power','省電模式',s.power],
    ['boost','加速'], ['colour','色彩調整'], ['prefs','設定'], ['sync','立即同步']
  ]
  const status=(s.wifi?icon('wifi'):'')+
    drawing('<rect x="2" y="12" width="39" height="24" rx="4"/><path d="M46 21v6"/><rect x="6" y="16" width="26" height="16" rx="1.4" fill="#405b40" stroke="none"/>',48,3)
  return `<section class="shade" aria-label="下拉控制中心">
    <header>${symbol(3)}<h2>控制中心</h2><time></time><div class="shade-status">${status}</div></header>
    <div class="shade-tiles">${tiles.map(t=>tile(t,mode)).join('')}</div>
    <div class="shade-sliders">${levels.map((_,i)=>levelRow(i,s.levels[i])).join('')}</div>
    <footer>
      <span class="shade-hint">音訊需透過外接裝置播放</span>
      <button class="fold" data-act="dismiss" aria-label="收起控制中心">${icon('down')}</button>
      <button class="peek" data-act="dismiss" aria-label="收起控制中心">${art('peek')}</button>
    </footer>
  </section>`
}
