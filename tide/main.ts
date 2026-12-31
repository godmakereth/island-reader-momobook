export {}
type View = 'home'|'shelf'|'apps'|'prefs'|'read'|'sleep'
type Book = {title:string, author:string, subtitle:string, texts:string[]}
const books:Book[] = [
  {title:'慢車去海邊',author:'林千嶼',subtitle:'潮聲入窗',texts:[
    '清晨五點，車站賣報紙的人還沒來。月台有一隻白色的狗，鼻子抵著前腳，把第一聲鐘響睡了過去。',
    '過了第三條隧道，窗框的顏色忽然亮了。靠海那一排的乘客，像約好了一樣，悄悄把頭轉向窗外。',
    '列車沿著山腳慢了下來。潮水從石縫裡退去，留下小塊小塊的天空。一個孩子隔著玻璃問，那些光會一路跟著我們嗎？',
    '我在小站下車。從車站走到海邊只要七分鐘，路上經過一家唱片行、一座廢棄的冰廠，還有一整牆曬乾的漁網。',
    '回程時我仍坐在靠海的那一邊。海已經看不見了，車窗上倒映著一盞盞暖黃的燈，浮在黑色的浪裡。']},
  {title:'霧裡的山徑',author:'江以森',subtitle:'山林散記',texts:[
    '走進柳杉林的時候，霧從溪谷爬了上來。鞋底踩過一層舊葉，發出翻書的聲音。',
    '父親走在前面，每過一個彎就停下來，讓身後的腳步聲追上自己。',
    '一頭山羌從林間跳了出去。我們都沒有說話，怕驚動牠留在原地的那一小片寂靜。',
    '山徑到了盡頭，雲從中間分開。村子的第一縷炊煙，正筆直地升向我們。']},
  {title:'橘子的季節',author:'葉澄',subtitle:'小島食記',texts:[
    '外婆用指甲在橘皮上劃了一道，冬天就從那裡冒出來。桌面上落滿細小的、發亮的油點。',
    '市場口的阿姨總會多塞兩顆小的。她說，長得最慢的那幾顆，常常把一年份的陽光都收了進去。',
    '我把橘皮排在窗臺上。一隻麻雀飛來，歪著頭看了許久，又匆匆飛走。',
    '那天傍晚，廚房的燈壞了。我們圍坐在一盤橘子旁邊，等最後一點天光退去。',
    '好多年後，我還是習慣在吃完一顆橘子之後，把手指湊到鼻尖，慢慢地吸一口氣。']},
  {title:'夜航日誌',author:'周牧',subtitle:'星空觀察',texts:[
    '離港以後，岸上的光一盞接一盞地熄滅。船長把一張薄薄的星圖壓在玻璃底下。',
    '海上沒有路標，只有星星在頭頂緩緩移動。船艏向北，指著一點幾乎不動的光。',
    '兩點十七分，甲板上的貓換了個位置。牠似乎比我們更早聽見了浪裡的魚。',
    '天快亮的時候，所有人都來到甲板上。第一座島是灰藍色的，看起來像剛剛乾透的水彩。']},
  {title:'漁港的午後',author:'方南',subtitle:'島上來信',texts:['港邊的修船廠掛了一只老時鐘。分針不動，秒針卻走得很勤。','船匠說，這裡的時間要看水線。海水漲到牆上那道白痕，他就收工回家。','我買了一瓶冰涼的汽水，坐在岸邊，等水線慢慢升高。']},
  {title:'聽雨的人',author:'初夏',subtitle:'巷弄隨筆',texts:['屋簷的鐵皮上，先是響起兩三個清亮的音。接著整條街都加入了。','午後沒有人來買花。母親從水桶裡挑出一枝彎了腰的百合，放進我書桌上的空瓶子。','夜裡雨停了。翻開作業簿，紙上還留著幾圈淺淺的水痕。']}
]
const apps = [
  ['讀','讀墨','彩色機已有閱讀紀錄。沒有 Google 服務時，登入方式需另測。'],
  ['誠','誠品電子書','有 Android 版。待實機測試登入、授權和離線閱讀。'],
  ['博','博客來','有改機裝置遭拒的紀錄。另可測試網頁書櫃。'],
  ['K','Kobo','已有使用者回報。待測試網路登入及翻頁。'],
  ['H','HyRead 3','已有使用紀錄。部分系統網頁元件可能造成繪本閃退。'],
  ['閱','KOReader','適合自己的 EPUB 和 PDF，可優先測試直排與注音。'],
  ['m','momoBOOK','規劃保留原廠書城，驗證能否正常回到首頁。'],
  ['圖','雲端書庫','已有使用紀錄，待核對圖書館登入與借閱。']
]
const d:Record<string,string>={
 home:'M3 10 12 3l9 7v10H3V10Zm6 10v-7h6v7',shelf:'M4 3h5v17H4zM9 5h5v15H9M16 4l5 15-4 1-4-14zM4 16h5',
 apps:'M3 4h7v7H3zM14 4h7v7h-7zM3 15h7v6H3zM14 15h7v6h-7z',
 prefs:'M2 6h6m5 0h9M2 18h10m5 0h5M13 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm4 12a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
 sleep:'M20 14A9 9 0 0 1 10 4 9 9 0 1 0 20 14ZM18 3v6m-3-3h6',
 read:'M12 6C8 3 4 4 2 4v15q5-1 10 2 5-3 10-2V4q-5-1-10 2v15',
 next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',arrow:'M3 12h17m-6-6 6 6-6 6',check:'m4 12 5 5L20 6',
 mark:'M6 3h12v18l-6-5-6 5Z',close:'m5 5 14 14M5 19 19 5',sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2',
}
const icon=(k:string)=>`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="${d[k]}"/></svg>`
const brand=`<span class="brand"><svg viewBox="0 0 48 40" aria-hidden="true"><circle fill="#cb5230" cx="31" cy="10" r="8"/><path fill="#153c3b" d="M1 10q13 0 23 11 10-11 23-11v14Q33 25 24 36 15 25 1 24Z"/><path d="M1 17q10 0 23 11 13-11 23-11" fill="none" stroke="#fff8e7" stroke-width="2"/><path d="M1 30q12 0 20 9M47 30q-12 0-20 9" fill="none" stroke="#153c3b" stroke-width="3"/></svg>汐頁</span>`
const svg=(art:string,bg:string)=>`<svg viewBox="0 0 144 192" style="background:${bg}" aria-hidden="true">${art}</svg>`
const repeat=(n:number,fn:(i:number)=>string)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const coast=document.querySelector<HTMLTemplateElement>('#coast')!.innerHTML
const coverArt=[
  svg('<circle cx="74" cy="76" r="45" fill="#e67145"/>'+repeat(9,i=>`<path d="M0 ${102+i*10}q48 -15 95 0T180 97" fill="none" stroke="#23575e" stroke-width="6"/>`),'#eae2bf'),
  svg(`<circle cx="31" cy="74" r="17" fill="#da6539"/><path d="M0 126 89 74l55 28v90H0Z" fill="#a5b092"/><path d="M0 124l59-29 85 34v63H0Z" fill="#577168"/><path d="M0 142l144-31v81H0Z" fill="#254c48"/>${repeat(39,i=>`<path d="M-7 0 0-39 8 0Z" transform="translate(${i*53%144} ${152+i*17%50}) scale(${.4+(i*7%19)/12})" fill="${['#113430','#0a2526','#527468'][i%3]}"/>`)}<path d="M62 192q-41-13 9-31t7-26q36 6 0 23t6 34" fill="#f8ecd0"/>`,'#e8e4c7'),
  svg(`<path fill="#fff2c8" d="M0 0h144v192H0Z"/><path d="M-5 81q65 19 118 106M43 98l55-22M83 139l-9 40" fill="none" stroke="#264937" stroke-width="3"/>${repeat(5,i=>`<g transform="translate(${[24,92,60,132,14][i]} ${[96,105,155,158,185][i]}) rotate(${i*66})"><ellipse rx="29" ry="27" fill="${i%2?'#e69b33':'#d35329'}"/><path d="M0-23Q-32-56-48-42q18 24 48 19" fill="#32634a"/><path d="M0-22q20-27 45-14-20 16-45 14" fill="#174036"/><path d="M-19 10l5 3m0 3 4 2M-22 4l3 1" stroke="#fff0be" stroke-width="2"/></g>`)}`,'#f9eaca'),
  svg(`${repeat(44,i=>`<circle cx="${i*47%147}" cy="${i*i*13%152}" r="${i%3===0?1.4:.7}" fill="#fcecc1"/>`)}<circle cx="72" cy="94" r="30" fill="#f5da8e"/><circle cx="82" cy="85" r="27" fill="#243e5a"/><path d="M0 134l49 11 95-27v74H0" fill="#496584"/><path d="M0 141l93 22 51-19v50H0" fill="#102a3c"/><path fill="#fff2c7" d="M53 145l18-43v43zm22-32 12 32H75zM50 148h43l-7 5H59Z"/>${repeat(8,i=>`<path d="M${60+i*3%7} ${158+i*5}h${12+i*2}" stroke="#e9be6e"/>`)}`,'#243e5a'),
  svg(`<circle cx="48" cy="100" r="33" fill="#f2bb68"/><path fill="#a64225" d="M0 104 39 72l42 39v81H0Z"/><path fill="#194e53" d="M0 133l144-45v104H0Z"/><path d="M43 128h79l-16 19H62zM60 110h30v15H60Z" fill="#fcf1d4"/>`,'#e8d5aa'),
  svg(`${repeat(33,i=>`<path d="M${i*21%151} ${i*53%116}l-4 16" stroke="#c1d5c3" stroke-width="2"/>`)}<path d="M0 145a69 64 0 0 1 138 0Z" fill="#dc7757"/><path d="M69 80v102" stroke="#faf6df" stroke-width="3"/>`,'#374f52')
]

const views=['home','shelf','apps','prefs'] as const
const labels=['首頁','書櫃','書城','設定']
const paper=document.querySelector<HTMLElement>('#paper')!
const storage='tideleaf-demo.v1'
let view:View='home',previous:View='home',from:View='home',selected=-1,filter=0
let state={order:[0,1,2,3,4,5],pages:[2,1,3,0,-1,-1],marks:[-1,-1,-1,-1,-1,-1],size:1,mono:false,vertical:false,originalPoster:false}
try{
  const saved=JSON.parse(localStorage.getItem(storage)||'null') as typeof state|null
  if(saved && typeof saved==='object' && Number.isInteger(saved.size) && saved.size>=0&&saved.size<=2 &&
    [saved.order,saved.pages,saved.marks].every(a=>Array.isArray(a)&&a.length===books.length&&a.every(Number.isInteger)) &&
    saved.order.slice().sort().join()==='0,1,2,3,4,5' &&
    [saved.pages,saved.marks].every(a=>a.every((n,i)=>n>=-1&&n<books[i].texts.length)) && saved.pages[saved.order[0]]>=0)
    state={...saved,originalPoster:saved.originalPoster===true}
}catch{}
const progress=(id:number)=>Math.round((state.pages[id]+1)*100/books[id].texts.length)
const strip=(id:number)=>`<span class="progress"><span><b style="width:${progress(id)}%"></b></span>${progress(id)?progress(id)+'%':'未讀'}</span>`
const tile=(id:number)=>`<button class="tile" data-do="b${id}" aria-label="閱讀${books[id].title}"><span class="cover c${id}">${coverArt[id]}<strong>${books[id].title}</strong>${state.marks[id]>=0?'<b class="ribbon"></b>':''}</span>${strip(id)}</button>`
const stamp=(i:number)=>`<button class="stamp s${i}" data-do="a${i}"><span>${apps[i][0]}</span>${apps[i][1]}</button>`
const group=(title:string,link:string,go:string)=>`<div class="row"><h2>${title}</h2><button data-do="${go}">${link}${icon('next')}</button></div>`
const action=(key:string,label:string,img:string)=>`<button class="round" data-do="${key}" aria-label="${label}" title="${label}">${icon(img)}</button>`
const back=()=>action('back','返回','prev')
function header(){
  const now=new Date()
  const date=`${now.getMonth()+1} 月 ${now.getDate()} 日　週${'日一二三四五六'[now.getDay()]}`
  const time=now.toTimeString().slice(0,5)
  return `<header>${brand}<span class="date">${date}</span><time>${time}</time>${action('mono',state.mono?'彩色顯示':'灰階預覽','sun')}${action('sleep','待機預覽','sleep')}</header>`
}
function home(){
  const id=state.order[0],b=books[id]
  return `<div class="hero">${coast}<div class="current"><small>接續閱讀</small><h1>${b.title}</h1>
    <p>${b.author}<i></i>已讀 ${progress(id)}%</p>
    <button class="primary" data-do="b${id}">${icon('read')}${progress(id)===100?'再讀一次':'繼續閱讀'}${icon('arrow')}</button></div></div>
    <section class="s1">${group('最近翻閱','全部書櫃','shelf')}<div class="covers">${state.order.slice(1,4).map(tile).join('')}</div></section>
    <section class="s2">${group('常用書城','全部應用','apps')}<div class="stamps">${repeat(5,stamp)}</div></section>`
}
function shelf(){
  const items=state.order.filter(i=>filter===0||(filter===1&&progress(i)>0&&progress(i)<100)||(filter===2&&state.marks[i]>=0))
  return `<section class="panel"><h1>我的書櫃</h1><div class="choices">${['全部','閱讀中','有書籤'].map((s,i)=>choice('f'+i,s,filter===i)).join('')}</div>
    <div class="covers">${items.map(tile).join('')}</div>${!items.length?'<p class="hint">還沒有符合的書。閱讀時按右上角的書籤，就可以從這裡找到那本書。</p>':''}</section>`
}
function catalog(){
  return `<section class="panel"><h1>書城與應用</h1><p class="hint">桌面預覽 · 選擇一項查看相容狀態，尚未連接閱讀器。</p><div class="allapps">${repeat(apps.length,stamp)}</div>
  <div class="note" role="status">${selected<0?'首頁保留五個常用入口。實機驗收時，會逐一檢查登入、試讀、下載和離線開書。':`<h2>${apps[selected][1]}</h2><p>${apps[selected][2]}</p>`}</div></section>`
}
const choice=(key:string,label:string,on:boolean)=>`<button data-do="${key}" aria-pressed="${on}">${label}</button>`
const sizes=()=>`<div class="choices">${['小','中','大'].map((s,i)=>choice('z'+i,s,state.size===i)).join('')}</div>`
const orientation=()=>`<div class="choices">${choice('h','橫排',!state.vertical)}${choice('v','直排',state.vertical)}</div>`
function settings(){
  return `<section class="panel"><h1>閱讀設定</h1>
  <div class="setting">畫面顯示<div class="choices">${choice('full','彩色',!state.mono)}${choice('gray','灰階',state.mono)}</div></div>
  <div class="setting">內文字級${sizes()}</div>
  <div class="setting">文字方向${orientation()}</div>
  <div class="setting">待機畫面<div class="choices">
    ${choice('tiger','順遂',!state.originalPoster)}${choice('coast','原款',state.originalPoster)}
    <button data-do="sleep">預覽${icon("next")}</button></div></div>
  <p class="hint">汐頁 · 海線版　01<br>書籍與進度為本機範例。設定僅套用於本預覽，未改動閱讀器或書城 App。</p></section>`
}
function read(){
  const i=state.order[0],b=books[i],p=state.pages[i],last=p===b.texts.length-1
  return `<div class="reader"><header>${back()}<b>${b.title}</b><button data-do="mark" class="round" aria-pressed="${state.marks[i]===p}" aria-label="本頁書籤">${icon('mark')}</button></header>
   <article class="${state.vertical?'vertical':''} size${state.size}"><div><h2>${b.subtitle}</h2><p>${b.texts[p]}</p></div></article>
   <div class="readerOptions">${orientation()}${sizes()}</div>
   ${state.marks[i]>=0?`<button class="bookmark" data-do="jump">${icon('mark')}前往書籤 · 第 ${state.marks[i]+1} 頁</button>`:''}
   <footer><button data-do="prev" ${p===0?'disabled':''}>${icon('prev')}上一頁</button><strong>${p+1} / ${b.texts.length}</strong><button data-do="${last?'home':'next'}">${last?'回首頁':'下一頁'}${icon('next')}</button></footer></div>`
}
function sleep(){
  if(!state.originalPoster)return '<button aria-label="結束待機預覽" class="poster tiger" data-do="back"></button>'
  return `<button aria-label="結束待機預覽" class="poster" data-do="back">${brand}<div class="print"><b>沿海慢行</b><span>海 線　・　壹</span>${coast}</div><div class="poem">下一站，在書裡相見。</div><small>臺灣海線　／　汐頁藏書</small></button>`
}
function render(){
  const nav=`<nav>${views.map((x,i)=>`<button data-do="${x}" aria-current="${view===x?'page':'false'}">${icon(x)}${labels[i]}</button>`).join('')}</nav>`
  paper.className=(state.mono?'mono ':'')+view
  paper.innerHTML=view==='sleep'?sleep():view==='read'?read():header()+({home,shelf,apps:catalog,prefs:settings})[view]()+nav
  if(view==='sleep'&&!state.originalPoster){
    const tiger=document.querySelector<HTMLTemplateElement>('#tiger')!
    paper.querySelector('.tiger')!.append(tiger.content.cloneNode(true))
  }
  if(view==='apps'&&selected>=0)paper.querySelector(`.s${selected}`)?.setAttribute('aria-pressed','true')
}
function act(key:string){
  const i=state.order[0],n=Number(key.slice(1))
  if(key==='back'){view=view==='sleep'?previous:view==='read'?from:'home'}
  else if(key==='mono'||key==='full'||key==='gray')state.mono=key==='mono'?!state.mono:key==='gray'
  else if(key==='sleep'){previous=view;view='sleep'}
  else if(key==='coast'||key==='tiger')state.originalPoster=key==='coast'
  else if(key==='h'||key==='v')state.vertical=key==='v'
  else if(key==='mark')state.marks[i]=state.marks[i]===state.pages[i]?-1:state.pages[i]
  else if(key==='jump')state.pages[i]=state.marks[i]
  else if(key==='next')state.pages[i]=Math.min(books[i].texts.length-1,state.pages[i]+1)
  else if(key==='prev')state.pages[i]=Math.max(0,state.pages[i]-1)
  else if(views.some(v=>v===key)){view=key as View;filter=0;selected=-1}
  else if(key.startsWith('b')){
    if(view==='shelf'&&filter===2)state.pages[n]=state.marks[n]
    else if(progress(n)===100||state.pages[n]===-1)state.pages[n]=0
    state.order=[n,...state.order.filter(j=>j!==n)]
    from=view;view='read'
  }else if(key.startsWith('a')){view='apps';selected=n}
  else if(key.startsWith('z'))state.size=n
  else if(key.startsWith('f'))filter=n
  try{localStorage.setItem(storage,JSON.stringify(state))}catch{}
  render()
}
paper.addEventListener('click',e=>{
  const b=(e.target as Element).closest<HTMLButtonElement>('button[data-do]')
  if(!b||b.disabled)return
  const key=b.dataset.do!,old=view
  act(key)
  if(old!==view)window.scrollTo(0,0)
  else if(e.detail===0)paper.querySelector<HTMLElement>(`[data-do="${key}"]`)?.focus()
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')act('back')
  if(view==='read' && ['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(e.key)){
    e.preventDefault()
    act(['ArrowRight','PageDown'].includes(e.key)?'next':'prev')
  }
})
render()
setInterval(()=>{
  const time=paper.querySelector('time')
  const text=new Date().toTimeString().slice(0,5)
  if(!document.hidden&&time&&time.textContent!==text){
    time.textContent=text
    const now=new Date(),date=paper.querySelector('.date')
    if(date)date.textContent=now.getMonth()+1+' 月 '+now.getDate()+' 日　週'+'日一二三四五六'[now.getDay()]
  }
},15000)
