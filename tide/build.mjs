import {readFileSync,writeFileSync} from "node:fs"
import ts from "typescript"
const local = path => new URL(path, import.meta.url)
const read = path => readFileSync(local(path), 'utf8')
const tiger = readFileSync(local('../順遂・TAIWAN.png')).toString('base64')
const js = ts.transpileModule(read('main.ts'),{compilerOptions:{module:ts.ModuleKind.ES2020,target:ts.ScriptTarget.ES2020}}).outputText
writeFileSync(local('../汐頁・閱讀桌面.html'),`<!doctype html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'">
<title>汐頁　｜　海線閱讀桌面 · 離線設計預覽</title>
<style>${read('screen.css')}</style></head>
<body><main id="paper" aria-label="汐頁閱讀桌面"></main>
<template id="coast">${read("coast.svg")}</template>
<template id="tiger"><img src="data:image/png;base64,${tiger}" alt="順遂 TAIWAN 老虎" draggable="false"></template>
<script type="module">${js}</script></body></html>`)
