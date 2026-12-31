import assert from 'node:assert/strict'
import { launchBrowser, screenshotDir } from '../scripts/browser.mjs'
const out = screenshotDir('island')
const browser = await launchBrowser()
try{
  const page=await browser.newPage({viewport:{width:1434,height:1500},offline:true,hasTouch:true})
  page.setDefaultTimeout(4500)
  const issues=[]
  page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url())})
  page.on('pageerror',e=>issues.push(e.message))
  await page.goto(new URL('./預覽/定案總覽.html',import.meta.url).href)
  assert.match(await page.title(),/^島讀/)
  assert.equal(await page.locator('h1').innerText(),'島讀・虎爺閱讀桌面')
  await page.evaluate(()=>Promise.all([document.fonts.ready,...[...document.querySelectorAll('.print img')].map(i=>i.decode())]))
  const items=page.locator('.print')
  const dialog=page.locator('dialog')
  assert.equal(await items.count(),12)
  assert.ok(await items.locator('img').evaluateAll(all=>all.every(i=>i.naturalWidth===1264&&i.naturalHeight===1680)))
  for(const [i,label] of ['定案總覽','操作畫面總覽'].entries()){
    await page.mouse.move(0,0)
    await page.locator('.sheet').nth(i).screenshot({path:out+label+'.png'})
  }
  await items.first().click()
  await dialog.waitFor()
  for(let n=0;n<12;n++){
    assert.ok((await dialog.locator('b').innerText()).startsWith(String(n+1).padStart(2,'0')))
    await dialog.locator('img').evaluate(el=>el.decode())
    await page.keyboard.press('ArrowRight')
  }
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'hidden'})
  for(const [width,height] of [[1280,800],[768,1024],[390,844],[320,568]]){
    await page.setViewportSize({width,height})
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&
      [...document.querySelectorAll('.label,header')].every(el=>el.scrollWidth<=el.clientWidth+1)), 'List overflow '+width)
    await items.nth(5).tap()
    await dialog.waitFor()
    assert.match(await dialog.locator('b').innerText(),/虎踞山海/)
    assert.ok(await dialog.locator('.bar').first().evaluate(el=>el.scrollWidth<=el.clientWidth+1),'Bar overflow '+width)
    await dialog.locator('.zoom').tap()
    const {width:w,height:h}=await dialog.locator('img').boundingBox()
    assert.equal(w,1264)
    assert.equal(h,1680)
    await dialog.locator('.next').tap()
    assert.match(await dialog.locator('b').innerText(),/書櫃清單/)
    await dialog.locator('.prev').tap()
    await dialog.locator('.close').tap()
  }
  await page.locator('header a').click()
  await page.locator('.date-art img').waitFor()
  assert.equal(await page.locator('.brand').innerText(),'島讀')
  assert.match(await page.locator('.date-art img').getAttribute('alt'),/晨光/)
  assert.deepEqual(issues,[])
  console.log('12 originals, enlarged view, full resolution, next/prev, keyboard, desktop and mobile layouts, interactive entry OK')
}finally{await browser.close()}
