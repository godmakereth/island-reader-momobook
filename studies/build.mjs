import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const local = path => new URL(path, import.meta.url)
const read = file => readFileSync(local(file), 'utf8')
const names = ['ink','cafe','book0','book1','book2','book3','book4','book5']
const assets = Object.fromEntries(names.map(name => [name,
  'data:image/svg+xml;base64,' + readFileSync(local('assets/' + name + '.svg')).toString('base64')
]))
assets.tide = 'data:image/png;base64,' + readFileSync(local('../汐頁首頁.png')).toString('base64')
assets.tiger = 'data:image/png;base64,' + readFileSync(local('../順遂・TAIWAN.png')).toString('base64')
const { outputFiles } = await build({
  entryPoints:[fileURLToPath(local('main.ts'))], bundle:true, format:'esm', target:'es2021', charset:'utf8', write:false
})
const html = `<!doctype html>
<html lang="zh-Hant-TW">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>閱讀桌面選集 · momoBOOK</title>
<style>${read('board.css')}\n${read('device.css')}</style>
</head>
<body>
<div id="gallery"></div>
<div role="status" id="toast" aria-live="polite"></div>
<script id="assets" type="application/json">${JSON.stringify(assets)}</script>
<script type="module">${outputFiles[0].text}</script>
</body></html>`
writeFileSync(local('../閱讀桌面・四款比較.html'), html)
console.log('Built offline gallery', Buffer.byteLength(html), 'bytes')
