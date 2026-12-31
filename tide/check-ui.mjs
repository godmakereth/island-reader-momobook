import { launchBrowser, screenshotDir } from '../scripts/browser.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const url=new URL('../汐頁・閱讀桌面.html',import.meta.url).href
const out = screenshotDir('tide')
const browser = await launchBrowser()
console.log('Test previews',out)
try{
  const page=await browser.newPage({offline:true, reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  const btn=k=>page.locator('button[data-do="'+k+'"]').first()
  const click=async k=>btn(k).click({timeout:1800})
  const screenshot=async path=>page.locator('#paper').screenshot({path})
  const checkTiger=async()=>{
    const picture=page.locator('.poster.tiger img')
    assert.equal(await picture.count(),1)
    const actual=await picture.evaluate(async img=>{
      await img.decode()
      return [img.naturalWidth,img.naturalHeight,getComputedStyle(img).objectFit,getComputedStyle(img).objectPosition]
    })
    assert.deepEqual(actual,[1095,1437,'contain','50% 50%'])
    assert.deepEqual(await picture.boundingBox(),await page.locator('#paper').boundingBox())
  }
  await page.setViewportSize({width:1264,height:1680})
  await page.goto(url)
  await page.waitForSelector('nav',{timeout:2000})
  await screenshot(out+'汐頁首頁.png')
  console.log('Home',await page.locator('#paper').boundingBox())
  await click('sleep')
  await checkTiger()
  await screenshot(out+'順遂待機.png')
  await click('back')
  await click('prefs')
  assert.equal(await btn('tiger').getAttribute('aria-pressed'),'true')
  await click('coast')
  await page.reload()
  await click('sleep')
  assert.equal(await page.locator('.poster .print').count(),1)
  await screenshot(out+'汐頁待機.png')
  console.log('Standby',await page.locator('#paper').boundingBox())
  await click('back')
  await click('prefs')
  assert.equal(await btn('coast').getAttribute('aria-pressed'),'true')
  await click('tiger')
  await page.locator('.setting [data-do="sleep"]').click()
  await checkTiger()
  await page.keyboard.press('Escape')
  assert.equal(await page.locator('h1').textContent(),'閱讀設定')
  await click('home')
  for (const [width,height] of [[632,840],[375,700],[844,390],[1264,1680]]){
    await page.setViewportSize({width,height})
    const bounds=async view=>{
      const info=await page.evaluate(()=>{
        const rect=document.querySelector('main').getBoundingClientRect()
        const overflow=[...document.querySelectorAll('button')].filter(b=>b.getBoundingClientRect().left<rect.left-1||b.getBoundingClientRect().right>rect.right+1).length
        return [Math.round(rect.width),Math.round(rect.height),overflow,document.documentElement.scrollWidth]
      })
      console.log(width,view,info)
      assert(info[2]===0&&info[3]<=width+1)
      if(width===1264)assert(info[1]===1680)
    }
    await click('home')
    if(width===632||width===375)await screenshot(out+'tideleaf-'+width+'.png')
    await bounds('home')
    await click('sleep');await checkTiger();await bounds('sleep');await click('back')
    await click('mono')
    assert(await page.locator('.mono').count())
    await click('mono')
    await click('shelf')
    await bounds('shelf')
    await click('f1'); await click('f0')
    await click('b1');await click('z2');await click('v')
    await bounds('reader')
    await page.keyboard.press('ArrowRight')
    await click('mark')
    await click('back');await click('f2')
    assert.equal(await page.locator('.tile').count(),1)
    await click('b1');await click('mark');await click('h')
    await page.keyboard.press('ArrowLeft')
    await click('back');await click('apps');await click('a2')
    assert.match(await page.locator('.note').textContent(),/遭拒/)
    await bounds('apps')
    await click('prefs');await click('z1');await click('gray');await click('full')
    await bounds('settings')
    await click('home')
    await page.evaluate(()=>{
      const key='tideleaf-demo.v1'
      const legacy=JSON.parse(localStorage.getItem(key))
      delete legacy.originalPoster
      localStorage.setItem(key,JSON.stringify(legacy))
    })
    await page.reload()
    assert.equal(await page.locator('h1').textContent(),'霧裡的山徑')
    await click('sleep');await checkTiger();await click('back')
    await page.evaluate(()=>localStorage.clear())
    await page.reload()
  }
  assert.deepEqual(errors,[])
  // Capture the two actual UI states side by side for a quick design review.
  const proof=await browser.newPage({viewport:{width:1040,height:694},offline:true})
  const png=file=>'data:image/png;base64,'+readFileSync(out+file).toString('base64')
  await proof.setContent('<style>body{margin:0;display:flex;align-items:center;justify-content:center;gap:22px;width:1040px;height:694px;background:#d7dad2}img{width:484px;height:auto}</style><img src="'+png('汐頁首頁.png')+'"><img src="'+png('汐頁待機.png')+'">')
  await proof.evaluate(()=>Promise.all([...document.images].map(img=>img.decode())))
  await proof.screenshot({path:out+'汐頁雙畫面.png'})
  console.log('Offline UI passed.')
} finally {await browser.close()}
