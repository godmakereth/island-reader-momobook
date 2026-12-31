import { JournalReader } from './sections'
import { designs } from '../studies/device'
import { art, icon, symbol } from '../studies/graphics'
import { books } from '../studies/books'
import { shadeHTML, updateLevel, type ShadeState } from './shade'
import { almanac, edition, saying, shortClock } from './today'

// The standalone reader has its own copy of the design catalogue.
designs[3][0]='島讀'
const backgrounds=[
  {id:'coast',label:'虎踞山海',asset:'coast'},
  {id:'guardian',label:'虎爺守島',asset:'guardian'},
  {id:'island',label:'台灣山海',asset:'island'},
  {id:'arch',label:'島讀窗景',asset:'arch'},
  {id:'cream',label:'奶油素面',asset:'tiger'}
] as const
// Keep the keys used by the approved morning preview across the rename.
const backgroundPreferenceName='hiyori.morning.standby.v1'
function savedBackground(){
  try{
    const id=localStorage.getItem(backgroundPreferenceName)
    return backgrounds.find(style=>style.id===id)??backgrounds[0]
  }catch{return backgrounds[0]}
}

class IslandReader extends JournalReader {
  quoteOffset = 0
  background = savedBackground()
  key(){ return 'hiyori.morning.reading.v1' }
  sleep(){
    const {id,label,asset}=this.background
    return `<button data-go="back" class="poster tiger-poster ${id}"
      aria-label="${label}，順遂 TAIWAN，點一下退出待機">
      ${art(asset)}
      ${id!=='cream'?'<span class="paper-end" aria-hidden="true">'+symbol(3)+'</span>':''}
    </button>`
  }
  home(){
    const date=new Date()
    const month=String(date.getMonth()+1).padStart(2,'0')
    const day=String(date.getDate()).padStart(2,'0')
    const week='日一二三四五六'[date.getDay()]
    const book=books[this.id]
    return `${this.header()}<div class="diary">
      <div class="date-art">
        <div><small>${edition(date)}</small><b>${month}<i>/</i>${day}</b><span>星期${week}</span></div>
        <button data-go="sleep" title="看順遂虎爺待機圖" aria-label="看順遂虎爺待機圖">${art('cafe')}</button>
      </div>
      ${almanac(date,this.quoteOffset)}
      <button data-go="resume" class="daily-book"><span class="cover">${art('book'+this.id)}</span>
        <div class="journal-book"><small>${this.resume}</small><b>${book.title}</b>
        <span>${book.author}　·　${this.pct(this.id)}%</span></div><i>${icon('arrow')}</i>
      </button></div>${this.nav()}`
  }
  header(){
    const status = this.view==='home'?icon('wifi'):'<time>'+shortClock(new Date())+'</time>'
    return `<div class="top">${this.title()}<div class="spacer"></div>
      <button class="pull" data-act="shade" aria-label="下拉控制中心" title="下拉控制中心">${status}${icon('down')}</button>
      <button class="tool" data-go="prefs" aria-label="閱讀設定" title="閱讀設定">${icon('prefs')}</button>
      <button class="tool" data-go="sleep" aria-label="待機" title="待機">${icon('moon')}</button></div>`
  }
}

const reader = new IslandReader(3)
const paper = document.querySelector<HTMLElement>('#paper')!
const page = document.querySelector<HTMLElement>('#page')!
const overlay = document.querySelector<HTMLElement>('#overlay')!
const notice = document.querySelector<HTMLElement>('#notice')!
const rail = document.querySelector<HTMLElement>('#rail')!
const controls = [
  ['home','day','手帳'],['shade','down','控制中心'],['sleep','moon','待機'],['mono','radio','灰階']
]
rail.innerHTML = controls.map(([k,g,l])=>`<button data-act="${k}">${icon(g)}${l}</button>`).join('')

const shadePreferenceName = 'hiyori.morning.shade.v1'
const state:ShadeState = {wifi:true,bluetooth:false,mode:0,rotate:false,power:false,levels:[21,9,2]}
let mono = false
try{
  const data = JSON.parse(localStorage.getItem(shadePreferenceName)||'null') as (ShadeState & {mono:boolean}) | null
  if(data){
    for(const k of ['wifi','bluetooth','rotate','power'] as const){
      if(typeof data[k]==='boolean')state[k]=data[k]
    }
    if([0,1,2].includes(data.mode))state.mode=data.mode
    state.levels = state.levels.map((v,i)=>{
      const n=data.levels?.[i]
      return Number.isInteger(n) && n>=0 && n<=[32,32,15][i] ? n : v
    })
    mono=data.mono===true
  }
}catch{}
let opened=false
let timer=0
function tell(message=''){
  clearTimeout(timer)
  notice.textContent=message
  if(message)timer=window.setTimeout(()=>{notice.textContent=''},2450)
}
function apply(){
  page.classList.toggle('offline',!state.wifi)
  const [light,warmth]=state.levels
  page.style.setProperty('--view',`brightness(${1+(light-21)*.012}) sepia(${Math.max(0,warmth-9)*.023}) hue-rotate(${Math.min(0,warmth-9)*1.6}deg) grayscale(${mono?1:0})`)
  for(const btn of Array.from(rail.querySelectorAll('button'))){
    const k=btn.dataset.act
    btn.setAttribute('aria-pressed',String(k==='mono'?mono:k==='shade'?opened:!opened&&k===reader.view))
  }
}
function save(){
  apply()
  try{localStorage.setItem(shadePreferenceName,JSON.stringify({...state,mono}))}catch{}
}
function clock(){
  const t=new Date()
  const time=page.querySelector('time')
  if(time)time.textContent=shortClock(t)
  const panel=overlay.querySelector('time')
  if(panel)panel.textContent=shortClock(t)
}
function toggleShade(on:boolean){
  opened=on
  page.inert=on
  overlay.innerHTML=on?'<button class="outside" data-act="dismiss" aria-label="收起控制中心"></button>'+shadeHTML(state):''
  tell()
  apply()
  clock()
}
function sizeDate(){
  const date=page.querySelector<HTMLElement>('.date-art b')
  const box=page.querySelector<HTMLElement>('.date-art button')
  if(!date||!box)return
  date.style.removeProperty('font-size')
  const allowed=box.getBoundingClientRect().left-date.getBoundingClientRect().left
  const width=date.getBoundingClientRect().width
  if(width>allowed)date.style.fontSize=11.9*allowed/width+'cqw'
}
function paint(){
  page.innerHTML=reader.render()
  const art=page.querySelector<HTMLImageElement>('.date-art img')
  if(art){
    art.alt='晨光照進拱窗，虎爺捧著順遂牌，身旁有盆栽、書堆和咖啡'
    sizeDate()
  }
  page.querySelector('[data-go="goal10"]')?.closest('.setting')?.remove()
  const picker=page.querySelector('.prefs [data-go="tiger"]')?.closest('.choices')
  if(picker){
    picker.closest('.setting')?.classList.add('standby-setting')
    picker.classList.add('backgrounds')
    picker.innerHTML=backgrounds.map(option=>
      `<button data-act="poster-${option.id}" aria-pressed="${reader.background===option}">${option.label}</button>`
    ).join('')
  }
  apply()
}
new ResizeObserver(sizeDate).observe(paper)
function go(key:string){
  if(opened)toggleShade(false)
  tell()
  if(key==='sleep'&&reader.view==='sleep')key='back'
  reader.act(key)
  paint()
  if(key==='search'&&reader.input)page.querySelector('input')?.focus()
}
function act(key:string){
  if(key.startsWith('poster-')){
    const selected=backgrounds.find(style=>style.id===key.slice(7))
    if(!selected)return
    reader.background=selected
    try{localStorage.setItem(backgroundPreferenceName,selected.id)}catch{}
    paint()
  }else if(key==='quote'){
    const line=page.querySelector('.quote span')
    if(line)line.textContent=saying(new Date(),++reader.quoteOffset)
  }else if(key==='shade'){
    if(reader.view==='sleep')go('back')
    toggleShade(!opened)
  }else if(key==='dismiss'){
    toggleShade(false)
  }else if(key==='home'||key==='sleep'||key==='prefs'){
    go(key)
  }else if(key==='mono'||key==='colour'){
    if(opened)toggleShade(false)
    if(reader.view==='sleep')go('back')
    mono=!mono
    save()
    tell(mono?'灰階預覽':'彩色預覽')
  }else if(key==='refresh'){
    toggleShade(false)
    paper.classList.remove('flashing')
    void paper.offsetHeight
    paper.classList.add('flashing')
    tell('全刷效果預覽')
  }else if(key==='sync'){
    tell('立即同步尚未連接，沒有傳送書籍。')
  }else if(key==='boost'){
    tell('加速功能需在閱讀器上使用。')
  }else if(key.startsWith('minus')||key.startsWith('plus')){
    const n=Number(key.slice(-1))
    const input=overlay.querySelector<HTMLInputElement>('[data-level="'+n+'"]')!
    if(key.startsWith('minus'))input.stepDown()
    else input.stepUp()
    updateLevel(input)
    state.levels[n]=input.valueAsNumber
    save()
  }else{
    if(key==='mode')state.mode=(state.mode+1)%3
    else if(key==='bt')state.bluetooth=!state.bluetooth
    else if(key==='wifi'||key==='rotate'||key==='power')state[key]=!state[key]
    else return
    save()
    toggleShade(true)
  }
}

let start:{x:number;y:number;id:number;before:number[]}|null=null
let suppressClick=false
document.addEventListener('pointerdown',e=>{
  suppressClick=false
  if(!e.isPrimary||e.button!==0||reader.view==='sleep')return
  const el=e.target as Element
  if(!paper.contains(el)||el.closest('input:not([type=range])'))return
  const rect=paper.getBoundingClientRect()
  if(opened||e.clientY-rect.top<rect.height*.105)start={x:e.clientX,y:e.clientY,id:e.pointerId,before:state.levels.slice()}
})
document.addEventListener('pointercancel',()=>{start=null})
document.addEventListener('pointerup',e=>{
  if(!start||e.pointerId!==start.id)return
  const dy=e.clientY-start.y,dx=e.clientX-start.x
  const before=start.before
  start=null
  if(Math.abs(dy)<Math.max(24,paper.clientHeight*.047)||Math.abs(dx)>Math.abs(dy))return
  if(opened?dy<0:dy>0){
    suppressClick=true
    if(opened){state.levels=before;save()}
    toggleShade(!opened)
  }
})
document.addEventListener('click',e=>{
  if(suppressClick&&e.detail){e.preventDefault();suppressClick=false;return}
  const btn=(e.target as Element).closest<HTMLButtonElement>('button')
  if(!btn||btn.disabled)return
  if(btn.dataset.go)go(btn.dataset.go)
  if(btn.dataset.act)act(btn.dataset.act)
  if(!e.detail&&!btn.isConnected){
    const active=opened?overlay:page
    const key=btn.dataset.act?'[data-act="'+btn.dataset.act+'"]':'[data-go="'+btn.dataset.go+'"]'
    const focus=active.querySelector<HTMLElement>(key)||active.querySelector<HTMLElement>('button')
    if(!page.querySelector('input:focus'))focus?.focus({preventScroll:true})
  }
})
paper.addEventListener('input',e=>{
  const input=e.target as HTMLInputElement
  if(input.type==='range'){
    state.levels[Number(input.dataset.level)]=input.valueAsNumber
    updateLevel(input)
    save()
  }else if(input.type==='search'){
    reader.keyword=input.value
    reader.markPage=0
    const results=page.querySelector('.section-results')
    if(results)results.innerHTML=reader.results()
  }
})
page.addEventListener('change',e=>{
  const input=e.target as HTMLInputElement
  if(input.type==='file'){
    reader.pending=Array.from(input.files||[]).map(f=>f.name).filter(x=>/\.(pdf|epub)$/i.test(x))
    paint()
  }
})
document.addEventListener('keydown',e=>{
  if(e.isComposing)return
  if(e.key==='Escape'){
    if(opened)toggleShade(false)
    else if(reader.view==='apps'&&reader.app>=0)go('closeApp')
    else if(reader.input&&reader.view==='shelf')go('search')
    else if(reader.view!=='home')go('back')
    return
  }
  if((e.target as HTMLElement).matches('input')||opened)return
  if(reader.view==='read'){
    if(['ArrowRight','PageDown'].includes(e.key))go('next')
    if(['ArrowLeft','PageUp'].includes(e.key))go('prev')
  }
})
setInterval(()=>{
  const today=new Date().toDateString()
  if(reader.state.day!==today){
    reader.state.day=today
    reader.state.count=0
    reader.quoteOffset=0
    if(reader.view==='home')paint()
  }
  clock()
},10000)
paint()
