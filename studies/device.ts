import { books } from './books'
import { art, geometric, icon, symbol, tileSymbol } from './graphics'

export const designs = [
  ['墨嶺','山水直排','打開就能接著讀','直排書名與朱印，把首頁留給手上那本書。點「續讀」回到原頁，點「書目」換書。'],
  ['冊間','封面書牆','憑封面挑下一本','六本書同時陳列，點封面直接翻閱。試著篩選「閱讀中」，或切換成清單找作者。'],
  ['方寸','快捷大格','書和 App 都在手邊','上方直接續讀，下方大按鈕分開本機書、傳書和平台。到「全部應用」更換常用捷徑。'],
  ['日和','閱讀手帳','每天讀上幾頁','用七天的印章記錄閱讀習慣。點「每天」調整目標，再翻幾頁，看看今天的進度。']
]
export const views = ['home','shelf','read','apps','sleep'] as const
export const viewNames = ['首頁','書櫃','閱讀中','書城與應用','待機']
export type Screen = (typeof views)[number] | 'prefs' | 'send'
const apps = [
  ['誠','誠品電子書','電子書平台'], ['博','博客來','電子書平台'],
  ['讀','讀墨','電子書平台'], ['m','momoBOOK','原廠書城'],
  ['K','Kobo','電子書平台'], ['H','HyRead 3','圖書館借閱'],
  ['閱','KOReader','本機閱讀器'], ['圖','雲端書庫','圖書館借閱']
]
export const esc = (str:string)=>str.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const pad=(x:number)=> String(x).padStart(2,'0')
const localTime=()=>new Date().toTimeString().slice(0,5)
const time=()=>`<time>${localTime()}</time>`
const dateLabel=()=>{
  const now=new Date()
  return [pad(now.getMonth()+1),pad(now.getDate()),'日一二三四五六'[now.getDay()]]
}
const action=(k:string,label:string,glyph:string,cls='tool')=>`<button data-go="${k}" class="${cls}" title="${label}" aria-label="${label}">${icon(glyph)}</button>`
const btn=(k:string,body:string,cls='',attrs='')=>`<button class="${cls}" data-go="${k}" ${attrs}>${body}</button>`
const choose=(k:string,body:string,on:boolean)=>btn(k,body,'pick',`aria-pressed="${on}"`)
const meter=(v:number)=>`<span class="meter"><i style="width:${v}%"></i></span>`
const cover=(n:number)=>`<span class="cover">${art('book'+n)}</span>`
const today=()=>new Date().toDateString()
function initial(i:number){
  return {
    active:[1,0,0,2][i], pages:[2,1,2,0,-1,-1], marks:[1,-1,-1,0,-1,-1],
    grid:i===1, vertical:i===0, font:1, pins:[0,1,2,3], goal:10, count:6, day:today(),
    tiger:true
  }
}
export class Reader {
  state: ReturnType<typeof initial>
  view: Screen='home'
  previous:Screen='home'
  from:Screen='home'
  source:Screen='home'
  filter=0
  keyword=''
  input=false
  app=-1
  pending:string[]=[]
  constructor(public i:number){
    this.state=initial(i)
    try {
      const saved=JSON.parse(localStorage.getItem(this.key())||'null') as typeof this.state | null
      if(saved && books[saved.active] && saved.pages?.length===6 && saved.marks?.length===6 &&
        saved.pins?.every(n=>apps[n]) && saved.goal>0){
        this.state={...saved,tiger:saved.tiger!==false}
        if(saved.day!==today()){this.state.count=0;this.state.day=today()}
      }
    } catch {}
  }
  key(){return 'reader.studies.1.'+this.i}
  get id(){return this.state.active}
  pct(n:number){return Math.round(100*(this.state.pages[n]+1)/books[n].texts.length)}
  pctLabel(n:number){return ['未讀', '讀完'][this.pct(n)/100] || this.pct(n)+'%'}
  get resume(){return this.pct(this.id)===100?'再讀一次':'繼續閱讀'}
  title(){
    return `<div class="brand">${symbol(this.i)}${designs[this.i][0]}</div>`
  }
  header(){
    return `<div class="top">${this.title()}<div class="spacer"></div>${time()}${action('prefs','閱讀設定','prefs')}${action('sleep','待機','moon')}</div>`
  }
  nav(){
    const lists = [
      [['home','home','首頁'],['shelf','books','書目'],['marks','mark','書籤'],['apps','grid','書城']],
      [['home','books','書櫃'],['resume','book','續讀'],['marks','mark','書籤'],['apps','app','應用']],
      [['home','grid','桌面'],['shelf','books','書櫃'],['send','wifi','傳書'],['apps','app','應用']],
      [['home','day','手帳'],['shelf','books','書櫃'],['marks','mark','書籤'],['apps','grid','書城']]
    ]
    let page:string=this.view
    if(page==='shelf')page=this.filter===2?'marks':this.i===1?'home':'shelf'
    return '<nav>'+lists[this.i].map(([k,g,l])=>btn(k,icon(g)+l,'',page===k?'aria-current="page"':'')).join('')+'</nav>'
  }
  home(){
    const id=this.id, b=books[id], value=this.pct(id)
    if(this.i===0) return `<div class="landscape">${art('ink')}${this.header()}
      <div class="inscription">
        ${btn('resume',b.title,'calligraphy')}
        <div class="ink-author">${b.author}<i></i>${b.subtitle}</div>
        <div class="ink-action">${btn('resume',value===100?'重讀':'續讀','seal')}<span><em>已讀</em><span class="digits">${value}%</span></span></div>
      </div></div>${this.nav()}`
    if(this.i===1) return this.library()
    if(this.i===2) return `${this.header()}<div class="blocks">
      ${btn('resume',`<span>${this.resume}${icon('arrow')}</span><strong>${b.title}</strong><div>${meter(value)}${value}%</div>${geometric}`,'blue')}
      <div class="big-grid">${[['shelf','本機書櫃'],['send','無線傳書'],['apps','全部應用'],['marks','我的書籤']].map(([k,label],n)=>btn(k,tileSymbol(n)+label+icon('leave'),'block')).join('')}</div>
      <div class="pin-label">常用 App${btn('apps','編輯'+icon('next'))}</div>
      <div class="pins">${this.state.pins.map(n=>this.appButton(n)).join('')}</div></div>`
    const [m,d,w]=dateLabel()
    const day=new Date().getDay()
    return `${this.header()}<div class="diary">
      <div class="date-art"><div><b>${m}<i>/</i>${d}</b><span>星期${w}</span></div>${art('cafe')}</div>
      <div class="ledger"><div class="goal-head"><b>今日已讀 <em>${this.state.count}</em> 頁</b>${btn('prefs','每天 '+this.state.goal+' 頁'+icon('pen'))}</div>
      <div class="week">${Array.from({length:7},(_,j)=>{
        const ok=j===6?this.state.count>=this.state.goal:[true,true,false,true,true,true][j]
        return `<div class="${j===6?'today':''}">${'日一二三四五六'[(day+1+j)%7]}<span class="${ok?'done':''}">${ok?icon('check'):j===6?this.state.count:'·'}</span></div>`
      }).join('')}</div></div>
      ${btn('resume',`${cover(id)}<div class="journal-book"><small>${this.resume}</small><b>${b.title}</b><span>${b.author}　·　${value}%</span></div><i>${icon('arrow')}</i>`,'daily-book')}</div>${this.nav()}`
  }
  library(){
    const s=this.state
    const ids=books.map((_,n)=>n).filter(n=>
      (this.filter===0 || (this.filter===1 && this.pct(n)>0 && this.pct(n)<100) || (this.filter===2 && s.marks[n]>=0))
      && (books[n].title+books[n].author).includes(this.keyword.trim()))
    const title=['藏書目錄','我的書櫃','本機書櫃','我的書架'][this.i]
    const head=this.input?`<div class="searchbar">${icon('search')}<input type="search" maxlength="32" value="${esc(this.keyword)}" aria-label="找書名或作者" placeholder="書名或作者">${action('search','關閉搜尋','close')}</div>`:
      `<h2>${title}<sup>${pad(ids.length)}</sup></h2><div class="spacer"></div>${action('search','搜尋書名或作者','search')}${action('send','從 Mac 傳書','send')}`
    return `${this.header()}<div class="panel library">
      <div class="subhead">${head}</div>
      <div class="filters">${['全部','閱讀中','有書籤'].map((x,n)=>choose('filter'+n,x,this.filter===n)).join('')}
        <div class="spacer"></div>${action('layout',s.grid?'切成清單':'切成封面',s.grid?'list':'grid')}</div>
      <div class="${s.grid?'covers':'lines'}">${ids.map(n=>{
        const b=books[n],mark=this.filter===2
        const detail=mark?'第 '+(s.marks[n]+1)+' 頁':this.pctLabel(n)
        return btn('book'+n,s.grid?
          `${cover(n)}<span class="under">${mark?icon('mark',true):meter(this.pct(n))}${detail}</span>`:
          `${this.i===0?'<em>'+('壹貳參肆伍陸'[n])+'</em>':cover(n)}<b>${b.title}</b><span>${b.author}</span><small>${detail}</small>${icon('next')}`,
          'book-item',`aria-label="閱讀${b.title}，${detail}"`)
      }).join('')}</div>
      ${ids.length?'':'<p class="empty">沒有符合的書籍。試試其他書名或篩選條件。</p>'}
    </div>${this.nav()}`
  }
  appButton(n:number){
    return btn('app'+n,`<i class="badge badge${n}">${apps[n][0]}</i>${apps[n][1]}`,'app-btn',`aria-pressed="${this.app===n}"`)
  }
  appsView(){
    const n=this.app, pin=this.state.pins.includes(n)
    return `${this.header()}<div class="panel apps">
      <div class="subhead"><h2>書城與應用</h2></div>
      <div class="applist">${apps.map((_,j)=>this.appButton(j)).join('')}</div>
      <div class="appinfo" role="status">${n<0?`<h3>閱讀平台預覽</h3><p>${this.i===2?'點選應用，再選擇要替換的首頁捷徑。':'點選圖示查看平台類型。'}這是離線樣稿，尚未連接實機或帳號。</p>`:
        `<h3>${apps[n][1]} · ${apps[n][2]}</h3>
        <p>示範入口，尚未安裝或登入。實機相容性待測。</p>
        ${this.i===2?(pin?'<strong>已在首頁捷徑中</strong>':'<strong>取代首頁的哪個捷徑？</strong><div class="choices">'+this.state.pins.map((j,p)=>btn('swap'+p,apps[j][1])).join('')+'</div>'):''}`}</div>
      ${btn('send',icon('send')+'從 Mac 傳書'+icon('next'),'send-link')}</div>${this.nav()}`
  }
  sendView(){
    return `<div class="top">${action('back','返回','back')}<b>無線傳書</b><div class="spacer"></div>${this.title()}</div>
      <div class="panel transfer"><h2>從 Mac 加入書籍</h2><p>選取 EPUB 或 PDF，預覽傳書清單。</p>
      <label class="drop">${icon('send')}<strong>選擇電子書</strong><input type="file" multiple accept=".epub,.pdf" aria-label="選擇電子書"></label>
      <div class="pending">${this.pending.length?'已選 '+this.pending.length+' 本'+this.pending.slice(0,3).map(f=>'<div>'+icon('file')+esc(f)+'</div>').join('')+btn('clear','清除清單'):'尚未選取書籍'}</div>
      <p class="muted">僅在這個分頁暫時顯示檔名。沒有開啟檔案內容，也不會上傳或傳到閱讀器。</p></div>${this.nav()}`
  }
  options(){
    return `<div class="choices">${['橫排','直排'].map((t,n)=>choose('flow'+n,t,this.state.vertical===!!n)).join('')}</div>
      <div class="choices">${['小','中','大'].map((t,n)=>choose('size'+n,t,this.state.font===n)).join('')}</div>`
  }
  prefs(){
    return `${this.header()}<div class="panel prefs"><h2>閱讀設定</h2>
      ${this.i===3?'<div class="setting">每日目標<div class="choices">'+[5,10,15,20].map(n=>choose('goal'+n,n+' 頁',this.state.goal===n)).join('')+'</div></div>':''}
      <div class="setting">文字${this.options()}</div>
      <div class="setting">書櫃檢視<div class="choices">${choose('list','清單',!this.state.grid)}${choose('grid','封面',this.state.grid)}</div></div>
      ${btn('send',icon('wifi')+'從 Mac 傳書'+icon('next'),'setting')}
      <div class="setting">待機畫面<div class="choices">
        ${choose('tiger','順遂',this.state.tiger)}${choose('original','原款',!this.state.tiger)}
      </div>${btn('sleep',icon('moon')+'預覽','preview-sleep')}</div>
      <p class="muted">設定與進度只套用在「${designs[this.i][0]}」示範版。使用六本示範短文，未連接閱讀器。</p>
      </div>${this.nav()}`
  }
  reader(){
    const s=this.state, n=this.id,b=books[n],p=s.pages[n],mark=s.marks[n],last=p===b.texts.length-1
    return `<div class="top readtop">${action('back','返回','back')}<b>${b.title}</b>
      ${btn('mark',icon('mark',mark===p),'tool',`aria-label="本頁書籤" aria-pressed="${mark===p}"`)}</div>
      <div class="passage"><article class="size${s.font} ${s.vertical?'vertical':''}"><h3>${b.subtitle}</h3><p>${b.texts[p]}</p></article></div>
      <div class="jump">${mark>=0?btn('jump',icon('mark')+'第 '+(mark+1)+' 頁的書籤'):''}</div>
      <div class="tools">${this.options()}</div>${meter(this.pct(n))}
      <div class="page-buttons">${btn('prev',icon('back')+'上一頁','',p===0?'disabled':'')}<b>${p+1} / ${b.texts.length}</b>${btn(last?'home':'next',(last?'回首頁':'下一頁')+icon('next'))}</div>`
  }
  sleep(){
    if(this.state.tiger){
      return btn('back',art('tiger'),'poster tiger-poster','aria-label="順遂 TAIWAN，點一下退出待機"')
    }
    const b=books[this.id],[m,d,w]=dateLabel()
    const posters=[
      ()=>`${art('ink')}<div class="poem">山中歲月<span>靜讀一卷</span><i>墨嶺</i></div>`,
      ()=>`<div class="bookprint">${cover(this.id)}<div>${this.title()}${time()}</div></div>`,
      ()=>`<div class="print-blue">${this.title()}${time()}${geometric}<b>${b.title}　/　${this.pct(this.id)}%</b></div>`,
      ()=>`<div class="print-cat">${this.title()}${time()}<span>${m} 月 ${d} 日　星期${w}</span>${art('cafe')}<b>故事，明天接著讀。</b></div>`
    ]
    return btn('back',posters[this.i](),'poster','aria-label="退出待機"')
  }
  render(){
    const screen={home:()=>this.home(),shelf:()=>this.library(),read:()=>this.reader(),
      apps:()=>this.appsView(),send:()=>this.sendView(),prefs:()=>this.prefs(),sleep:()=>this.sleep()}
    return `<div class="device theme${this.i} ${this.view}">${screen[this.view]()}</div>`
  }
  go(v:Screen){
    this.view=v
    this.previous=this.from=this.source='home'
    this.filter=0;this.app=-1;this.input=false;this.keyword=''
  }
  act(k:string){
    const s=this.state, n=Number(k.match(/\d+$/)?.[0]),id=this.id
    const p=s.pages[id]
    if(k==='back'){
      if(this.view==='sleep')this.view=this.previous
      else if(this.view==='read')this.view=this.from
      else if(this.view==='send')this.view=this.source
      else this.go('home')
    } else if(k==='home'||k==='shelf'||k==='apps'||k==='prefs')this.go(k)
    else if(k==='sleep'){this.previous=this.view;this.view='sleep'}
    else if(k==='tiger'||k==='original')s.tiger=k==='tiger'
    else if(k==='send'){if(this.view!=='send')this.source=this.view;this.view='send'}
    else if(k==='clear')this.pending=[]
    else if(k==='marks'){this.go('shelf');this.filter=2}
    else if(k==='search'){this.input=!this.input;this.keyword=''}
    else if(k==='layout')s.grid=!s.grid
    else if(k==='grid'||k==='list')s.grid=k==='grid'
    else if(k.startsWith('filter'))this.filter=n
    else if(k.startsWith('size'))s.font=n
    else if(k.startsWith('flow'))s.vertical=!!n
    else if(k.startsWith('goal'))s.goal=n
    else if(k.startsWith('swap')){s.pins[n]=this.app;this.go('home')}
    else if(/^app\d/.test(k)){this.app=n;this.view='apps'}
    else if(k==='resume'||k.startsWith('book')){
      const j=k==='resume'?id:n
      if(k!=='resume'&&this.filter===2&&s.marks[j]>=0)s.pages[j]=s.marks[j]
      else if(s.pages[j]===-1||this.pct(j)===100)s.pages[j]=0
      this.from=this.view;this.view='read';s.active=j
    } else if(k==='mark')s.marks[id]=s.marks[id]===p?-1:p
    else if(k==='jump'&&s.marks[id]>=0)s.pages[id]=s.marks[id]
    else if(k==='prev')s.pages[id]=Math.max(0,p-1)
    else if(k==='next'&&p<books[id].texts.length-1){s.pages[id]++;s.count++}
    try{localStorage.setItem(this.key(),JSON.stringify(s))}catch{}
  }
}
