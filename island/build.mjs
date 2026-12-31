import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const common = '../studies/'
const local = path => new URL(path, import.meta.url)
const text = file => readFileSync(local(file), 'utf8')
const data = (file, mime) => 'data:image/' + mime + ';base64,' + readFileSync(local(file)).toString('base64')
const assets = {
  shelfArt:data('書櫃虎爺.png','png'),
  markArt:data('書籤虎爺.png','png'),
  shopArt:data('書城虎爺.png','png'),
  peek:data('探頭虎爺.png','png'),
  cafe:data('晨光虎爺.png','png'),
  coast:data('虎踞山海原稿.png','png'),
  guardian:data('虎爺守島原稿.png','png'),
  island:data('台灣山海原稿.png','png'),
  arch:data('日和窗景原稿.png','png'),
  tiger:data('../順遂・TAIWAN待機.png','png')
}
for(let i=0;i<6;i++)assets['book'+i]=data(common+'assets/book'+i+'.svg','svg+xml')
const result = await build({entryPoints:[fileURLToPath(local('main.ts'))],bundle:true,write:false,format:'esm',target:'es2021',charset:'utf8'})
const html=`<!doctype html>
<html lang="zh-Hant-TW"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>島讀・晨光虎爺手帳 · momoBOOK 閱讀桌面預覽</title>
<style>${[common+'device.css','hiyori.css','sections.css','shade.css'].map(text).join('\n')}</style>
</head><body>
<main id="paper" aria-label="島讀・momoBOOK 閱讀桌面">
  <div id="page"></div><div id="overlay"></div>
  <div id="notice" role="status"></div>
</main>
<aside id="rail" aria-label="預覽工具"></aside>
<script id="assets" type="application/json">${JSON.stringify(assets)}</script>
<script type="module">${result.outputFiles[0].text}</script></body></html>`
// Preserve the original preview URL for browsers with file-scoped storage.
mkdirSync(local('預覽/'), { recursive: true })
writeFileSync(local('預覽/晨光虎爺手帳.html'), html)
writeFileSync(local('../島讀・虎爺閱讀桌面.html'), html)
console.log('Built 島讀・虎爺閱讀桌面.html',Buffer.byteLength(html),'bytes')
