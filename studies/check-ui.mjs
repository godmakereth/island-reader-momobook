import assert from 'node:assert/strict'
import { launchBrowser, screenshotDir } from '../scripts/browser.mjs'
import { writeFileSync } from 'node:fs'
const url = new URL('../閱讀桌面・四款比較.html', import.meta.url).href
const out = screenshotDir('studies')
const browser = await launchBrowser()
const errors=[]
const warnings=[]
const overview=['首頁','書櫃','試讀','應用','待機']
const names=['墨嶺','冊間','方寸','日和']
let standby
async function check(p,desc){
  const issues=await p.evaluate(()=>{
    const out=[]
    const root=document.documentElement
    if(root.scrollWidth>innerWidth+1)out.push(['page width',root.scrollWidth,innerWidth])
    for (const d of document.querySelectorAll('.device')){
      const r=d.getBoundingClientRect()
      for (const e of d.querySelectorAll('button, h2, b, .meter, .book-item, .choices, .cover, .ledger, article, .poem, .appinfo, nav')){
        const box=e.getBoundingClientRect()
        if (box.right>r.right+1 || box.left<r.left-1 || box.top<r.top-1 || box.bottom>r.bottom+1 ||
          e.scrollWidth>e.clientWidth+2 || e.scrollHeight>e.clientHeight+2)out.push([d.className,e.className||e.tagName,e.textContent.slice(0,16),e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight,Math.round(box.bottom-r.bottom)])
      }
      const nav=d.querySelector('nav')
      const items=d.querySelectorAll('.book-item, .daily-book, .send-link, .muted, .inscription')
      if(nav&&items.length && [...items].some(b=>b.getBoundingClientRect().bottom>nav.getBoundingClientRect().top+1))out.push([d.className,'nav collision'])
    }
    return out
  })
  if(issues.length)warnings.push([desc,issues])
}
try{
  const page=await browser.newPage({viewport:{width:1460,height:855},offline:true})
  page.setDefaultTimeout(3500)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  const cmd=k=>page.locator('[data-cmd="'+k+'"]').first().click()
  const snap=async file=>{
    await page.mouse.move(0,0)
    await page.evaluate(()=>Promise.all([...document.images].map(im=>im.decode())))
    return page.screenshot({path:file ? out + file : undefined,fullPage:true})
  }
  await page.goto(url)
  await page.waitForSelector('.frame')
  for(const [n,name] of overview.entries()){
    await cmd('view'+n)
    await check(page,name)
    if(name==='待機'){
      assert.equal(await page.locator('.tiger-poster img').count(),4)
      await cmd('original')
      assert.equal(await page.locator('.poster:not(.tiger-poster)').count(),4)
      await check(page,'originals')
    }
    await snap('四款'+name+'.png')
    if(name==='待機')await cmd('tiger')
  }
  await cmd('view0')
  await page.setViewportSize({width:960,height:1400})
  await snap("四款一覽.png")
  await page.setViewportSize({width:1460,height:855})
  await cmd('like0');await cmd('like3');await cmd('review')
  await page.locator('dialog textarea').first().fill('試閱文字 <測試>')
  await cmd('pairLiked')
  assert.equal(await page.locator('.theme3').count(),1)
  assert.equal(await page.locator('.device').count(),2)
  await page.locator('[data-pick="0"]').selectOption('2')
  await page.locator('.theme2 [data-go=send]').click()
  await check(page,'transfer')
  await snap('momopair.png')
  await cmd('view0');await cmd('mono')
  assert.equal(await page.locator('.device').first().evaluate(e=>getComputedStyle(e).filter),'grayscale(1)')
  await cmd('mono');await cmd('all');await cmd('open0')
  await check(page,'single')
  await snap('momosingle.png')
  await cmd('full0');await page.keyboard.press('Escape')
  assert.equal(await page.locator('.inspector').count(),1)
  await page.reload();await cmd('review')
  assert.equal(await page.locator('dialog textarea').first().inputValue(),'試閱文字 <測試>')
  await cmd('close')
  for(const [width,height] of [[375,700],[720,950],[768,990],[1024,768],[1440,860]]){
    await page.setViewportSize({width,height})
    for(let i=0;i<5;i++){
      await cmd('view'+i)
      await check(page,[width,i])
      if(!i&&width<=720)await snap('momo'+width+'.png')
    }
    await cmd('view0')
    await cmd('open2');await check(page,[width,'single'])
    await cmd('pair');await check(page,[width,'pair'])
    await cmd('all')
  }
  await page.setViewportSize({width:1264,height:1680})
  for(const [i,name] of names.entries()){
    const letter='ABCD'[i]
    await page.goto(url+'#'+letter)
    const screen=page.locator('.device.theme'+i)
    await screen.waitFor()
    assert.deepEqual(await screen.boundingBox(),{x:0,y:0,width:1264,height:1680})
    await check(page,letter)
    await snap(letter+'-'+name+'.png')
    await screen.locator('[data-go=sleep]').first().click()
    const img=screen.locator('.tiger-poster img')
    await img.waitFor()
    assert.deepEqual(await img.boundingBox(),{x:0,y:0,width:1264,height:1680})
    assert.equal(await img.evaluate(e=>getComputedStyle(e).objectFit),'contain')
    const png=await snap()
    if(!standby)standby=png
    assert.ok(png.equals(standby),letter+' standby differs')
    await screen.locator('[data-go=back]').click()
    await screen.locator('[data-go=prefs]').first().click()
    await check(page,letter+' prefs')
    await screen.locator('[data-go=original]').click()
    await screen.locator('.preview-sleep').click()
    await snap(letter+'-'+name+'待機.png')
    await screen.locator('[data-go=back]').click()
    await screen.locator('[data-go=tiger]').click()
    await screen.locator('[data-go=size2]').click()
    await screen.locator('[data-go=home]').first().click()
    await screen.locator('[data-go=resume]').first().click()
    for (let j=0;j<2;j++){
      await screen.locator('[data-go=flow'+j+']').click()
      await check(page,letter+' reader '+j)
    }
  }
  assert.deepEqual(errors,[])
  console.log('Tested offline pages, comparison, shortlist persistence, grayscale, responsive widths and 1264×1680 PNG exports.')
  console.log('Layout issues',warnings.length,JSON.stringify(warnings).slice(0,2800))
  assert.equal(warnings.length,0)
  writeFileSync(out+'順遂・TAIWAN待機.png', standby)
  console.log('Four identical, full-screen tiger posters exported as 順遂・TAIWAN待機.png')
}finally{await browser.close()}
