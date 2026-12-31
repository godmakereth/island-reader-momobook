import {readFileSync, writeFileSync} from 'node:fs'
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
const load = path => readFileSync(new URL(path,import.meta.url))
const list = [
  ['手帳首頁','晨光虎爺'],['我的書櫃','封面檢視'],['我的書籤','摘句與星號'],
  ['我的書城','閱讀平台'],['下拉控制中心','快捷設定'],['待機畫面','虎踞山海'],
  ['書櫃清單','依書名瀏覽'],['書櫃搜尋','搜尋「橘子」'],['書城詳情','誠品電子書'],
  ['閱讀中','橘子的季節'],['閱讀設定','文字與待機'],['從 Mac 傳書','選檔預覽']
]
const preview=await build({entryPoints:[fileURLToPath(new URL('gallery.ts',import.meta.url))],bundle:true,write:false,format:'esm',target:'es2021',charset:'utf8'})
const figures = list.map(([name,hint],i)=>{
  const no=String(i+1).padStart(2,'0')
  const image=load('./預覽/定案/'+no+'.png').toString('base64')
  return `<button type="button" class="print" aria-label="放大「${name}」">
    <span class="label"><i>${no}</i><b>${name}</b><small>${hint}</small></span>
    <img src="data:image/png;base64,${image}" width="1264" height="1680" alt="${name} · ${hint}">
  </button>`
})
const document = `<!doctype html>
<html lang="zh-Hant-TW"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<title>島讀・虎爺閱讀桌面｜版面總覽</title>
<style>${load('./gallery.css')}</style></head>
<body><main id="top">
<header><h1>
<svg viewBox="0 0 46 40" aria-hidden="true"><g stroke="#ae5027" fill="none" stroke-width="3" stroke-linecap="round"><path d="M2 28h41m-37 6h32M22 3v5M10 7l3 5M2 16l6 3M34 7l-3 5m11 4-6 3"/><path d="M11 28a11 11 0 1 1 22 0Z" fill="#eca341"/></g></svg>
島讀・虎爺閱讀桌面</h1>
<a href="晨光虎爺手帳.html">互動預覽　↗</a></header>
<div class="sub"><h2 id="main">定案版面</h2><span>momoBOOK　7 吋彩色版　·　點圖放大</span></div>
<section class="sheet" aria-labelledby="main">${figures.slice(0,6).join('')}</section>
<div class="sub"><h2 id="more">操作畫面</h2><span>使用示範書目，尚未連接實機及書城帳號。</span></div>
<section class="sheet" aria-labelledby="more">${figures.slice(6).join('')}</section>
<footer><span>12 張原尺寸截圖　·　1264 × 1680</span><a href="#top">回到頂端 ↑</a></footer>
</main>
<dialog aria-label="放大預覽">
  <div class="bar"><b aria-live="polite"></b><button class="zoom" aria-pressed="false">原始尺寸</button><button class="close" aria-label="關閉" autofocus>×</button></div>
  <div class="stage"><img alt=""></div>
  <div class="bar"><button class="prev">←　上一張</button><button class="next">下一張　→</button></div>
</dialog>
<script type="module">${preview.outputFiles[0].text}</script>
</body></html>`
writeFileSync(new URL('./預覽/定案總覽.html',import.meta.url),document)
console.log('島讀・虎爺閱讀桌面圖集',figures.length,'pages')
