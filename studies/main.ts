import { Reader, designs, esc, viewNames, views } from './device'
import { art, icon, logo } from './graphics'

type Mode='all'|'single'|'pair'|'full'
const root=document.getElementById('gallery')!
const toast=document.getElementById('toast')!
const letters='ABCD'
const readers=designs.map((_,i)=>new Reader(i))
let mode:Mode='all'
let current=0, pair=[0,1], monochrome=false
let focused=0, last:Mode='all'
let liked:boolean[]=[false,false,false,false], notes=['','','','']
const prefKey='reader.studies.shortlist.1'
try{
  const prefs=JSON.parse(localStorage.getItem(prefKey) || 'null') as {liked:boolean[],notes:string[]} | null
  if(prefs && prefs.liked.length===4 && prefs.notes.length===4 && prefs.notes.every(s=>typeof s==='string')){
    liked=prefs.liked;notes=prefs.notes
  }
}catch{}
let timer=0
function message(str:string){
  toast.innerText=str;toast.classList.add('visible')
  clearTimeout(timer)
  timer=window.setTimeout(()=>toast.classList.remove('visible'),2600)
}
function save(){
  try{localStorage.setItem(prefKey,JSON.stringify({liked,notes}))}
  catch{message('瀏覽器未開放儲存，暫存在這個分頁。')}
}
const control=(cmd:string,body:string,cls='',attrs='')=>`<button class="${cls}" data-cmd="${cmd}" ${attrs}>${body}</button>`
const tool=(cmd:string,g:string,label:string,cls='',on=false)=>control(cmd,icon(g,on),'ico-btn '+cls,`title="${label}" aria-label="${label}"`+(g==='heart'?' aria-pressed="'+on+'"':''))
const tag=(i:number)=>`<b class="letter">${letters[i]}</b>`
const heart=(i:number)=>tool('like'+i,'heart',(liked[i]?'取消收藏':'收藏')+designs[i][0],'heart',liked[i])
const visible=()=>mode==='all'?[0,1,2,3]:mode==='pair'?pair:[current]
function screens(){
  return views.map((v,n)=>control('view'+n,viewNames[n],'tab',`aria-pressed="${visible().every(i=>readers[i].view===v)}"`)).join('')
}
function displayOptions(){
  const ids=visible()
  if(ids.every(i=>readers[i].view==='sleep')){
    const option=(key:string,title:string,tiger:boolean)=>control(key,title,'',
      `aria-pressed="${ids.every(i=>readers[i].state.tiger===tiger)}"`)
    return `<div class="poster-choice" role="group" aria-label="設定畫面中各款的待機圖">
      待機圖${option('tiger','順遂',true)}${option('original','原款',false)}</div>`
  }
  return `<div class="helper">${mode==='all'?'點選畫面，展開試用':mode==='pair'?'兩側可分開操作，也能一起切換畫面':'點選畫面操作，按 Esc 返回'}</div>`
}
function boardHeader(){
  const modes=[['all','grid','總覽'],['pair','pair','雙款比較'],['single','single','單款試用']]
  return `<header class="mast"><div class="identity">${logo}<h1>閱讀桌面選集</h1><span>momoBOOK　7 吋彩色版</span></div>
    <div class="modes">${modes.map(([k,g,t])=>control(k,icon(g)+t,'',`aria-pressed="${mode===k}"`)).join('')}</div>
    <div class="board-tools">${control('mono',icon('radio')+(monochrome?'回彩色':'灰階'),'mono-switch',`aria-pressed="${monochrome}"`)}
      <span></span>${control('review',icon('heart',liked.some(Boolean))+'偏好'+(liked.some(Boolean)?' '+liked.filter(Boolean).length:''),'review')}</div></header>
    <div class="control-row"><div class="tabs">${screens()}</div>
      <div class="display-options">${displayOptions()}</div></div>`
}
function frame(i:number){
  return `<div class="frame" data-id="${i}"${mode==='all'?' inert':''}>${readers[i].render()}</div>`
}
function study(i:number){
  const t=designs[i]
  return `<section class="study">
    <div class="preview">${frame(i)}${control('open'+i,'','overlay',`aria-label="試用${t[0]}"`)}</div>
    <div class="label-row">${control('open'+i,tag(i)+'<strong>'+t[0]+'</strong><span>'+t[1]+'</span>','caption')}${heart(i)}</div>
  </section>`
}
function paired(i:number,slot:number){
  return `<section class="study"><div class="paired-head">
    <label>${tag(i)}${designs[i][0]}${icon('down')}<select data-pick="${slot}" aria-label="第 ${slot+1} 款">
    ${designs.map((t,n)=>`<option value="${n}" ${n===i?'selected':''}>${letters[n]}　${t[0]} · ${t[1]}</option>`).join('')}</select></label>
    <span>${designs[i][1]}</span>${heart(i)}${tool('full'+i,'expand','放大'+designs[i][0])}</div>${frame(i)}</section>`
}
function memo(i:number){
  return `<textarea maxlength="420" data-note="${i}" aria-label="${designs[i][0]}的試用筆記" placeholder="例如，保留這款的書櫃，搭配日和的待機畫面。">${esc(notes[i])}</textarea>`
}
function single(i:number){
  const t=designs[i]
  return `<section class="try">${frame(i)}</section>
    <aside class="inspector">
    <div class="switcher">${designs.map((v,j)=>control('open'+j,letters[j]+' '+v[0],'',`aria-pressed="${i===j}"`)).join('')}</div>
    <div class="name"><h2>${t[0]}</h2><span>${t[1]}</span>${heart(i)}</div>
    <h3>${t[2]}</h3><p>${t[3]}</p>
    <div class="inspect-tools">${control('full'+i,icon('expand')+'放大畫面')}${control('pair',icon('pair')+'並排比較')}</div>
    <label class="memo">試用筆記${memo(i)}</label><small>筆記與愛心只儲存在這台裝置的瀏覽器。</small></aside>`
}
function footer(){
  return `<footer class="board-foot"><a href="./汐頁・閱讀桌面.html" target="_blank" rel="noopener">${art('tide')}<span>原稿</span>汐頁 ${icon('leave')}</a>
    <span>離線互動原型　·　書籍、進度及應用皆為示範</span></footer>`
}
function render(){
  const body=mode==='all'?visible().map(study).join(''):mode==='pair'?pair.map(paired).join(''):mode==='single'?single(current):frame(current)
  root.className=mode+(monochrome?' mono':'')
  const exitFull=mode==='full' && !location.hash ? control('exit',icon('back')+'返回比較','exit-full') : ''
  root.innerHTML=mode==='full'?exitFull+body:`${boardHeader()}<main class="stage">${body}</main>${footer()}<dialog id="review"></dialog>`
  focused=visible().includes(focused)?focused:visible()[0]
}
function replaceScreen(i:number,focus?:string){
  const box=root.querySelector<HTMLElement>('[data-id="'+i+'"]')!
  box.innerHTML=readers[i].render()
  const tabs=root.querySelector('.tabs')
  if(tabs)tabs.innerHTML=screens()
  const options=root.querySelector('.display-options')
  if(options)options.innerHTML=displayOptions()
  if(focus)box.querySelector<HTMLElement>(focus)?.focus({preventScroll:true})
}
function showReview(){
  const dialog=root.querySelector<HTMLDialogElement>('dialog')!
  dialog.innerHTML=`<div class="review-head"><h2>我的偏好</h2>${tool('close','close','關閉')}</div><p>點愛心保留候選款，記下想搭配的細節。可複製後貼回對話。</p>
    <div class="choices-grid">${designs.map(([name,desc],i)=>`<section><div class="label-row">${tag(i)}<b>${name}</b><span>${desc}</span>${heart(i)}</div>${memo(i)}</section>`).join('')}</div>
    <div class="bottom-actions">${control('pairLiked',icon('pair')+'比較收藏','',liked.filter(Boolean).length===2?'':'disabled title="請先收藏兩款"')}${control('copy',icon('copy')+'複製偏好','primary')}</div>`
  if(!dialog.open)dialog.showModal()
}
async function copy(){
  const str=designs.map(([name],i)=>liked[i]||notes[i].trim()?`${letters[i]} ${name}${liked[i]?'（喜歡）':''}　${notes[i].trim()}`:'').filter(Boolean).join('\n')
  const dialog=root.querySelector('dialog')!
  const b=dialog.querySelector('button.primary')!
  if(!str){b.textContent='先點愛心或填寫筆記';return}
  try{await navigator.clipboard.writeText(str);b.textContent='已複製'}
  catch{
    const area=document.createElement('textarea')
    area.value=str;area.readOnly=true;dialog.append(area);area.select()
    try{if(document.execCommand('copy')){area.remove();b.textContent='已複製';return}}catch{}
    b.textContent='請複製下方文字'
  }
}
function startPair(picks:number[]){
  if(picks.length===2)pair=picks
  else if(!pair.includes(current))pair=[current,pair[0]]
  else if(pair[1]===current)pair.reverse()
  mode='pair'
}
function command(k:string){
  const n=Number(k.slice(-1))
  const isDialog=!!root.querySelector('dialog[open]')
  if(k==='exit'){mode=last;render();return}
  if(k==='review'){showReview();return}
  if(k==='close'){root.querySelector('dialog')!.close();return}
  if(k==='copy'){void copy();return}
  if(k.startsWith('like')){
    liked[n]=!liked[n];save()
    if(isDialog){
      root.querySelector('dialog')!.close()
      render();showReview();return
    }
  }
  else if(k==='mono')monochrome=!monochrome
  else if(k==='tiger'||k==='original')visible().forEach(i=>readers[i].act(k))
  else if(k.startsWith('view')){
    visible().forEach(i=>readers[i].go(views[n]))
  }else if(k.startsWith('open')){
    current=n;mode='single'
  }else if(k.startsWith('full')){
    last=mode;mode='full';current=n
  }else if(k==='all'||k==='single')mode=k
  else if(k==='pair'||k==='pairLiked'){
    const picks=liked.flatMap((v,i)=>v?[i]:[])
    startPair(k==='pairLiked'||mode==='all'?picks:[])
  }
  render()
}
root.addEventListener('click',e=>{
  const el=e.target as HTMLElement
  const cmd=el.closest<HTMLElement>('[data-cmd]')?.dataset.cmd
  if(cmd){command(cmd);return}
  if(mode==='full'&&el===root){mode=last;render();return}
  const id=el.closest<HTMLElement>('[data-id]')?.dataset.id
  if(id===undefined||mode==='all')return
  focused=Number(id)
  const key=el.closest<HTMLButtonElement>('button[data-go]')?.dataset.go
  if(!key)return
  const reader=readers[focused]
  reader.act(key)
  replaceScreen(focused,key==='search'&&reader.input?'input':e.detail===0?'[data-go="'+key+'"]':undefined)
})
root.addEventListener('input',e=>{
  const el=e.target as HTMLInputElement
  if(el.dataset.note!==undefined){notes[Number(el.dataset.note)]=el.value;save();return}
  if(el.type==='search'){
    const i=Number(el.closest<HTMLElement>('[data-id]')!.dataset.id)
    readers[i].keyword=el.value
    // Keep the original search field and IME composition alive while updating results.
    const temp=document.createElement('template')
    temp.innerHTML=readers[i].render()
    const panel=el.closest('.panel')!
    panel.querySelectorAll('.covers,.lines,.empty').forEach(o=>o.remove())
    panel.append(...Array.from(temp.content.querySelectorAll('.covers,.lines,.empty')))
  }
})
root.addEventListener('change',e=>{
  const el=e.target as HTMLInputElement
  if(el.dataset.pick!==undefined){
    const n=Number(el.dataset.pick),v=Number(el.value)
    if(pair[1-n]===v)pair.reverse()
    else pair[n]=v
    current=v;focused=v;render()
  }else if(el.type==='file'){
    const i=Number(el.closest<HTMLElement>('[data-id]')!.dataset.id)
    readers[i].pending=Array.from(el.files||[]).map(f=>f.name).filter(f=>/\.(epub|pdf)$/i.test(f))
    replaceScreen(i)
  }
})
document.addEventListener('keydown',e=>{
  if(root.querySelector('dialog[open]')||e.isComposing||(e.target as HTMLElement)?.matches('input,textarea,select'))return
  const r=readers[focused]
  if(e.key==='Escape'){
    if(mode==='full' && (r.view==='home'||!location.hash)){mode=last;render()}
    else if(mode!=='all' && r.view!=='home'){r.act('back');replaceScreen(focused)}
    else if(mode!=='all'){mode='all';render()}
  }else if(mode!=='all'&&r.view==='read'&&['ArrowRight','ArrowLeft','PageDown','PageUp'].includes(e.key)){
    e.preventDefault();r.act(['ArrowRight','PageDown'].includes(e.key)?'next':'prev');replaceScreen(focused)
  }
})
function init(){
  const letter=location.hash.slice(1)
  if(/^[ABCD]$/.test(letter)){current=letters.indexOf(letter);mode='full'}
  else mode='all'
  render()
}
window.addEventListener('hashchange',init)
init()
setInterval(()=>root.querySelectorAll('time').forEach(el=>{
  const text=new Date().toTimeString().slice(0,5)
  if(el.textContent!==text)el.textContent=text
}),15000)
