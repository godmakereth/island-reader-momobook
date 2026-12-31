const paths: Record<string,string> = {
  grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  pair:'M2 4h8v16H2zM14 4h8v16h-8z',
  single:'M5 2h14v20H5zM10 18h4',
  arrow:'M3 12h17m-7-7 7 7-7 7',
  next:'m9 5 7 7-7 7', back:'m15 5-7 7 7 7',down:'m5 9 7 7 7-7',close:'M5 5l14 14M19 5 5 19',
  heart:'M12 21C10 18 2 14 2 8.5 2 2.8 9 1 12 6c3-5 10-3.2 10 2.5C22 14 14 18 12 21Z',
  moon:'M20.8 14A9 9 0 0 1 10 3a8 8 0 0 0 10.8 11ZM18 3v5m-2.5-2.5h5',
  sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5',
  copy:'M8 8h12v13H8zM4 16V3h11',
  more:'M5 12h.5m6 0h.5m6 0h.5',
  home:'M2 11 12 3l10 8M5 9v12h5v-7h4v7h5V9',
  book:'M12 6Q7 3 2 4v15q5-1 10 2 5-3 10-2V4Q17 3 12 6v15',
  books:'M3 4h5v16H3zM8 6h5v14H8M14 5l4-1 4 15-4 1zM3 16h5',
  app:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 17.5h7m-3.5-3.5v7',
  prefs:'M2 7h4m5 0h11M2 17h11m5 0h4M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Zm7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0Z',
  gear:'M10 3h4l.7 2.7 1.6.9 2.7-.7 2 3.5-2 2v1.5l2 2-2 3.5-2.7-.8-1.6 1-.7 2.5h-4l-.7-2.6-1.6-.9-2.7.8-2-3.5 2-2v-1.6L3 9.4l2-3.5 2.7.7 1.6-.9zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
  mark:'M6 3h12v18l-6-4-6 4Z',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15.4 15.4 21 21',
  plus:'M12 4v16M4 12h16',expand:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  wifi:'M2 8q10-9 20 0M5 12q7-6.5 14 0M8 16q4-4 8 0m-4 4h.01',
  send:'M12 16V3m-6 6 6-6 6 6M3 14v6h18v-6',
  check:'m4 12 5 5L20 6',list:'M3 5h2M9 5h12M3 12h2M9 12h12M3 19h2M9 19h12',
  reset:'M4 5v6h6M4.3 11a8 8 0 1 1 2.3 7',
  pen:'m4 16 13-13 4 4-13 13-5 1ZM14 6l4 4',
  file:'M5 2h9l5 5v15H5ZM14 2v6h5M9 13h6m-6 4h6',
  leave:'M7 5H3v16h16v-4m-9-3L21 3m-9 0h9v9',
  radio:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 3v18',
  day:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4m-8 8 3 3 5-5'
}
export function icon(name:string, solid=false){
  return `<svg class="ico" viewBox="0 0 24 24" fill="${solid?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/>${name==='radio'?'<path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/>':''}</svg>`
}
export const logo = `<svg class="collection" viewBox="0 0 44 40" fill="currentColor" aria-hidden="true">
<path d="M1 9Q13 9 20 18V37Q13 28 1 28Z M43 9Q31 9 24 18V37Q31 28 43 28Z"/>
<path d="M7 1Q18 3 22 12Q26 3 37 1V6Q27 8 22 16Q17 8 7 6Z"/></svg>`
const symbols = [
  '<path d="M3 35 14 14l5 10L29 4l16 31H3ZM11 35l7-8m-2 8L29 19l9 16" fill="none" stroke="currentColor" stroke-width="2.5"/><circle cx="11" cy="8" r="4" fill="#b44332"/>',
  '<path d="M2 3h10v34H2zM15 3h9v34h-9zM25 5l10-3 10 32-10 3Z"/>',
  '<path d="M3 2h17v17H3zM23 2h17v17H23zM3 22h17v15H3z"/><circle cx="31.5" cy="29.5" r="8.5" fill="#f55c33"/>',
  '<g stroke="#ae5027" stroke-width="3" stroke-linecap="round"><path d="M1 28h42m-37 6h32M22 3v5M10 7l3 5M2 16l6 3M34 7l-3 5m11 4-6 3"/><path d="M11 28a11 11 0 1 1 22 0Z" fill="#eca341"/></g>'
]
export const symbol = (i:number)=>`<svg class="symbol" viewBox="0 0 46 40" fill="currentColor" aria-hidden="true">${symbols[i]}</svg>`
const assets: Record<string,string> = JSON.parse(document.getElementById('assets')!.textContent!)
export const art=(name:string,cls='')=>`<img class="${cls}" src="${assets[name]}" alt="" draggable="false">`
export const geometric = `<svg class="geo" viewBox="0 0 240 190" aria-hidden="true">
  <circle cx="126" cy="73" r="61" fill="#f6c643"/>
  <path d="M26 22h44m-22-22v44m-15-37 30 30M33 37 63 7" stroke="#fffcf1" stroke-width="4"/>
  <path fill="#171817" d="M12 80h98l17 20 15-20h92v97h-92l-17 11-13-11H12z"/>
  <path d="M22 62q72 3 103 45v66Q86 135 22 153Z" fill="#fa5934"/>
  <path d="M225 62q-63 4-100 45v66q39-38 100-20Z" fill="#a7cddd"/>
  <path d="M41 48q51 6 84 59v62q-33-39-84-37Z" fill="#fffcf1"/>
  <path d="M210 45q-60 7-85 62v62q26-39 85-42Z" fill="#fffcf1"/>
  <path fill="#171817" d="M184 24q-53 17-59 83v62q17-43 59-56Z"/>
  <path d="M125 107q-2-32-39-78v77q32 18 39 63Z" fill="#f6c643"/>
</svg>`
const tileArt = [
  '<path d="M7 12h14v43H7zm19-6h11v49H26zm12 8 12-4 12 41-12 4Z"/><path d="M10 22h8m-8 4h8m11 21h5m8-28 7-2" stroke="#f8cb43" stroke-width="2"/>',
  '<path d="M4 16q28-21 56 0l-6 7q-22-16-44 0Zm11 14q17-14 34 0l-6 7q-11-9-22 0Z"/><circle cx="32" cy="47" r="7"/>',
  '<path d="M5 6h24v24H5zM35 35h24v24H35Z"/><circle cx="47" cy="18" r="13"/><path d="M17 33 32 59H2Z"/>',
  '<path d="M9 6h34v46L26 40 9 52Z"/><path d="M48 13h6v47L32 48l5-3 11 6Z"/>'
]
export const tileSymbol=(i:number)=>`<svg viewBox="0 0 64 64" aria-hidden="true" fill="currentColor">${tileArt[i]}</svg>`
