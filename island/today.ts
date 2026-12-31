import { icon } from '../studies/graphics'

const sayings = [
  '今日宜靜心翻書，忌被瑣事打擾。',
  '晨光翻過窗臺，恰好停在上次的書籤。',
  '讀完這一頁，再讓茶涼一點。',
  '沿著字句，去一趟還沒去過的地方。',
  '一盞燈，一本書，今晚就讀到月亮升起。'
]
const sunstar = `<svg class="star" viewBox="0 0 34 38" aria-hidden="true">
  <path d="M16 2C18 14 19 16 30 18C19 21 18 24 16 36C14 24 12 20 2 18C12 16 14 14 16 2Z"
    fill="#f4ba4e" stroke="#9c421e" stroke-width="2.5" stroke-linejoin="round"/></svg>`
const pad=(n:number)=>String(n).padStart(2,'0')
const dateNumber=(date:Date)=>Date.UTC(date.getFullYear(),date.getMonth(),date.getDate())/86400000

const months=['正月','二月','三月','四月','五月','六月','七月','八月','九月','十月','十一月','十二月']
const lunarFormatter=(()=>{
  try{
    const f=new Intl.DateTimeFormat('zh-TW-u-ca-chinese',{month:'numeric',day:'numeric'})
    if(f.resolvedOptions().calendar==='chinese')return f
  }catch{}
})()
function lunar(date:Date){
  const parts=lunarFormatter?.formatToParts(date)
  const raw=parts?.find(x=>x.type==='month')?.value||''
  const day=Number(parts?.find(x=>x.type==='day')?.value)
  const month=Number(raw.replace(/[^0-9]/g,''))
  const extra=/閏|闰|bis/.test(raw)
  const numeral='〇一二三四五六七八九'
  const label=day===30?'三十':day===20?'二十':day===10?'初十':
    ['初','十','廿'][Math.floor(day/10)]+numeral[day%10]
  const name=months[month-1]&&day>=1&&day<=30?'農曆'+(extra?'閏':'')+months[month-1]+label:''
  return {name,code:extra?0:month*100+day}
}

const fixed:Record<number,string>={
  101:'元旦',228:'和平紀念日',404:'兒童節',501:'勞動節',808:'父親節',
  928:'教師節',1010:'國慶日',1025:'臺灣光復節',1225:'行憲紀念日'
}
const traditional:Record<number,string>={101:'春節',115:'元宵節',505:'端午節',707:'七夕',815:'中秋節',909:'重陽節'}
function festival(today:Date){
  const date=new Date(today.getFullYear(),today.getMonth(),today.getDate(),12)
  for(let i=0;i<=366;i++){
    const name=fixed[(date.getMonth()+1)*100+date.getDate()]||traditional[lunar(date).code]
    if(name)return i?'距'+name+' <em>'+i+'</em> 天':'今天是'+name
    date.setDate(date.getDate()+1)
  }
  return ''
}
export function shortClock(date:Date){
  return pad(date.getHours())+':'+pad(date.getMinutes())
}
export function edition(date:Date){
  const season=['WINTER','SPRING','SUMMER','AUTUMN'][Math.floor(((date.getMonth()+1)%12)/3)]
  return date.getFullYear()+' <i>·</i> '+season
}
export function saying(date:Date,offset:number){
  const day=dateNumber(date)-dateNumber(new Date(2026,11,31))+offset
  return '「'+sayings[((day%sayings.length)+sayings.length)%sayings.length]+'」'
}
export function almanac(date:Date,offset:number){
  const moon=lunar(date).name
  return `<section class="almanac" aria-label="今日時刻">
    <div class="moment">
      <div class="hour"><h2>${sunstar}今日時刻</h2><time>${shortClock(date)}</time></div>
      <div class="dates">
        <b>${moon||date.toLocaleDateString('zh-TW',{dateStyle:'long'})}</b>
        <span>${festival(date)}</span>
      </div>
    </div>
    <button class="quote" data-act="quote" title="換一句">
      <span>${saying(date,offset)}</span>${icon('reset')}
    </button>
  </section>`
}
