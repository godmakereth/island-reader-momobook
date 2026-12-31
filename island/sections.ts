import { Reader, esc } from '../studies/device'
import { books } from '../studies/books'
import { art, icon } from '../studies/graphics'

type Entry = { book: number, page: number, star: boolean }
const categories = ['全部', '常用', '書店', '借閱', '閱讀器']
const platforms = [
  { glyph:'誠', name:'誠品電子書', type:2, color:'#934328', label:'電子書店' },
  { glyph:'博', name:'博客來', type:2, color:'#476439', label:'電子書店' },
  { glyph:'讀', name:'讀墨', type:2, color:'#345766', label:'電子書店' },
  { glyph:'m', name:'momoBOOK', type:2, color:'#a24250', label:'原廠書城' },
  { glyph:'K', name:'Kobo', type:2, color:'#363a38', label:'電子書店' },
  { glyph:'H', name:'HyRead 3', type:3, color:'#336b66', label:'圖書館借閱' },
  { glyph:'閱', name:'KOReader', type:4, color:'#745132', label:'本機閱讀器' },
  { glyph:'圖', name:'雲端書庫', type:3, color:'#435777', label:'圖書館借閱' }
]
const star = (on:boolean) => `<svg class="star" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="${on?'#f9b739':'none'}"><path d="M12 2 15 8.5 22 9.3 17 14.5 18.2 21.5 12 18 5.8 21.5 7 14.5 2 9.3 9 8.5Z"/></svg>`
const tab = (key:string, title:string, selected:boolean) =>
  `<button class="folio-tab" data-go="${key}" aria-pressed="${selected}">${title}</button>`
const tool = (key:string, title:string, glyph:string) =>
  `<button data-go="${key}" aria-label="${title}" class="tool" title="${title}">${icon(glyph)}</button>`
const cover = (n:number, flag=false) =>
  `<span class="cover">${art('book'+n)}${flag?'<i class="ribbon"></i>':''}</span>`
const stamp = (id:number) => {
  const p=platforms[id]
  return `<span class="cloth" style="--cloth:${p.color}" aria-hidden="true">${p.glyph}</span>`
}
const validEntry = (entry:Entry) => typeof entry?.star==='boolean' &&
  Number.isInteger(entry.book) && Number.isInteger(entry.page) && !!books[entry.book]?.texts[entry.page]

export class JournalReader extends Reader {
  declare state: Reader['state'] & { placed:Entry[] }
  onlyStars=false
  groupByBook=false
  markPage=0
  category=0

  constructor(i:number){
    super(i)
    const s=this.state
    if(!Array.isArray(s.placed)){
      let fresh=true
      try{fresh=!localStorage.getItem(this.key())}catch{}
      if(fresh){
        s.grid=true
        s.marks[2]=0
        s.pins=[0,1]
      }
      // Retain the previous single bookmark per book when opening an older preview.
      s.placed=s.marks.map((page,book)=>({book,page,star:fresh&&book===2}))
        .sort((a,b)=>Number(b.star)-Number(a.star))
    }
    s.placed=s.placed.filter(validEntry)
    this.syncMarks()
  }

  private syncMarks(){
    const s=this.state
    s.marks=books.map((_,book)=>s.placed.find(e=>e.book===book)?.page??-1)
  }

  private heading(title:string, note:string, asset:string){
    return `<header class="folio-title"><div><h2>${title}</h2><p>${note}</p></div>${art(asset)}</header>`
  }

  library(){
    const marks=this.filter===2
    const placed=this.state.placed
    const reading=books.filter((_,i)=>this.pct(i)>0&&this.pct(i)<100).length
    const heading=marks
      ? this.heading('我的書籤',`<b>${placed.length}</b> 枚書籤　·　<b>${new Set(placed.map(e=>e.book)).size}</b> 本書`,'markArt')
      : this.heading('我的書櫃',`共 <b>${books.length}</b> 本　·　<b>${reading}</b> 本閱讀中`,'shelfArt')
    const hint=marks?'搜尋書名、作者或內文':'搜尋書名或作者'
    const filters=marks
      ? tab('allMarks','全部',!this.onlyStars)+tab('onlyStars',star(true)+'星號',this.onlyStars)+
        `<span class="spacer"></span><button class="folio-sort" data-go="sortMarks">${this.groupByBook?'依書名':'最新加入'}${icon('reset')}</button>`
      : [0,1,3,4].map((k,i)=>tab('filter'+k,['全部','閱讀中','未讀','讀完'][i],this.filter===k)).join('')+'<span class="spacer"></span>'
    const controls=this.input
      ? `${icon('search')}<input aria-label="${hint}" type="search" placeholder="${hint}" value="${esc(this.keyword)}">${tool('search','結束搜尋','close')}`
      : filters+tool('search','搜尋','search')+(marks?'':tool('layout',this.state.grid?'清單檢視':'封面檢視',this.state.grid?'list':'grid')+tool('send','從 Mac 傳書','plus'))
    return `${this.header()}<section class="folio ${marks?'bookmarks':'bookshelf'}">${heading}
      <div class="folio-bar">${controls}</div>
      <div class="section-results" aria-live="polite">${this.results()}</div>
      </section>${this.nav()}`
  }

  private empty(message:string, hint:string){
    return `<div class="folio-empty">${icon('book')}<b>${message}</b><p>${hint}</p></div>`
  }

  results(){
    const q=this.keyword.trim().toLocaleLowerCase()
    if(this.filter===2)return this.notes(q)
    const items=books.map((b,i)=>{
      const v=this.pct(i)
      if((this.filter===1&&(v===0||v===100))||(this.filter===3&&v!==0)||(this.filter===4&&v!==100))return ''
      if(!(b.title+b.author).toLowerCase().includes(q))return ''
      const label=this.pctLabel(i)
      return `<button class="book-item" data-go="book${i}" aria-label="${b.title}，${b.author}，${label}">
        ${cover(i,this.state.marks[i]>=0)}
        ${this.state.grid?'':`<b>${b.title}</b><span>${b.author}</span>`}
        <span class="folio-progress"><span class="meter"><i style="width:${v}%"></i></span>${label}</span>
      </button>`
    }).join('')
    if(!items)return q?this.empty('找不到這本書','換個書名或作者試試看。'):
      this.empty(['書櫃裡還沒有書','沒有閱讀中的書','','目前沒有未讀的書','還沒有讀完的書'][this.filter],'點「全部」看看其他書。')
    return `<div class="${this.state.grid?'shelf-grid':'shelf-list'}">${items}</div>`
  }

  private notes(q:string){
    const filtered=this.state.placed.map((entry,index)=>({...entry,index})).filter(e=>{
      const b=books[e.book]
      return (!this.onlyStars||e.star)&&(b.title+b.author+b.texts[e.page]).toLowerCase().includes(q)
    })
    if(!filtered.length){
      if(q)return this.empty('沒有相符的書籤','換個關鍵字試試看。')
      return this.onlyStars?this.empty('還沒有星號書籤','在「全部」點書籤旁的星星，就能在這裡看到。'):
        this.empty('還沒有書籤','閱讀時點右上角的書籤，就能留下這一頁。')
    }
    if(this.groupByBook)filtered.sort((a,b)=>books[a.book].title.localeCompare(books[b.book].title,'zh-TW')||a.page-b.page)
    const pages=Math.ceil(filtered.length/4)
    this.markPage=Math.min(this.markPage,pages-1)
    const rows=filtered.slice(this.markPage*4,this.markPage*4+4).map(e=>{
      const b=books[e.book]
      const excerpt=b.texts[e.page].split('。')[0]+'。'
      return `<div class="mark-item">
        <button class="note-open" data-go="saved${e.index}" aria-label="${b.title}，第 ${e.page+1} 頁">
          ${cover(e.book)}
          <span class="note-body"><span class="note-head"><b>${b.title}</b><small>第 ${e.page+1} 頁</small></span>
          <span class="excerpt">「${excerpt}」</span></span>
        </button>
        <button class="favorite" data-go="star${e.index}" aria-label="星號書籤，${b.title} 第 ${e.page+1} 頁" aria-pressed="${e.star}">${star(e.star)}</button>
      </div>`
    }).join('')
    const pager=pages>1?`<div class="mark-pager"><button data-go="marksPrev" ${this.markPage===0?'disabled':''}>${icon('back')}上一頁</button>${this.markPage+1} / ${pages}<button data-go="marksNext" ${this.markPage===pages-1?'disabled':''}>下一頁${icon('next')}</button></div>`:''
    return `<div class="note-stack ${filtered.length>3?'compact':''} ${pages>1?'paged':''}">${rows}</div>${pager}`
  }

  appsView(){
    const pins=this.state.pins
    const heading=this.heading('我的書城',`<b>${platforms.length}</b> 個入口　·　離線預覽`,'shopArt')
    const tabs=categories.map((label,i)=>tab('category'+i,label,this.category===i)).join('')
    const menu=platforms.map((p,i)=>{
      const pin=pins.includes(i)
      if(this.category===1?!pin:this.category!==0&&this.category!==p.type)return ''
      return `<button class="platform" data-go="app${i}">
        ${stamp(i)}<span class="platform-name"><b>${p.name}</b><small>${p.label}${pin?star(true):''}</small></span>
        ${icon('next')}</button>`
    }).join('')
    const transfer=`<button class="folio-transfer" data-go="send">${icon('send')}從 Mac 傳書<span class="spacer"></span><small>EPUB　／　PDF</small>${icon('next')}</button>`
    const content=this.app>=0?this.detail():
      `<div class="folio-bar store-tabs">${tabs}</div>${menu?'<div class="platforms">'+menu+'</div>':this.empty('還沒有常用入口','點選平台後，選擇「加入常用」。')}${transfer}`
    return `${this.header()}<section class="folio bookmarket">${heading}${content}</section>${this.nav()}`
  }

  private detail(){
    const i=this.app, p=platforms[i], pin=this.state.pins.includes(i)
    return `<div class="platform-detail">
      <button class="platform-back" data-go="closeApp">${icon('back')}回書城</button>
      ${stamp(i)}<h3>${p.name}</h3><span>${p.label}</span>
      <button class="pin" data-go="pin${i}" aria-pressed="${pin}">${star(pin)}${pin?'移出常用':'加入常用'}</button>
      <p>這是離線入口預覽。<br>尚未安裝 App 或連接帳號，實機相容性待測。</p>
    </div>`
  }

  reader(){
    const s=this.state
    const page=s.pages[this.id]
    const saved=s.placed.find(e=>e.book===this.id&&e.page===page)
    s.marks[this.id]=saved?.page??s.placed.find(e=>e.book===this.id)?.page??-1
    return super.reader()
  }

  act(key:string){
    const n=Number(key.match(/\d+$/)?.[0])
    const s=this.state
    if(key==='marks'||key==='search'||key==='sortMarks'||key==='allMarks'||key==='onlyStars')this.markPage=0
    if(key==='marks'){this.onlyStars=false;this.groupByBook=false}
    if(key==='apps')this.category=0
    if(key==='allMarks'||key==='onlyStars')this.onlyStars=key==='onlyStars'
    else if(key==='sortMarks')this.groupByBook=!this.groupByBook
    else if(key==='marksNext')this.markPage++
    else if(key==='marksPrev')this.markPage=Math.max(0,this.markPage-1)
    else if(key.startsWith('category'))this.category=n
    else if(key==='closeApp')this.app=-1
    else if(key.startsWith('pin'))s.pins=s.pins.includes(n)?s.pins.filter(id=>id!==n):[...s.pins,n]
    else if(key.startsWith('star'))s.placed[n].star=!s.placed[n].star
    else if(key.startsWith('saved')){
      const entry=s.placed[n]
      s.marks[entry.book]=entry.page
      key='book'+entry.book
    }else if(key==='mark'){
      const book=this.id, page=s.pages[book]
      const at=s.placed.findIndex(e=>e.book===book&&e.page===page)
      if(at<0)s.placed.unshift({book,page,star:false})
      else s.placed.splice(at,1)
      this.syncMarks()
      key='persist'
    }
    super.act(key)
  }
}
