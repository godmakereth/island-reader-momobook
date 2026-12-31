import assert from 'node:assert/strict'
import { launchBrowser } from '../scripts/browser.mjs'

const url = new URL('../島讀・虎爺閱讀桌面.html', import.meta.url).href
const browser = await launchBrowser()

async function check(width, height, touch) {
  const context = await browser.newContext({
    viewport: { width, height }, offline: true, isMobile: touch, hasTouch: touch
  })
  try {
    const errors = []
    context.on('request', r => { if (/^(https?|wss?):/.test(r.url())) errors.push(r.url()) })
    const page = await context.newPage()
    page.setDefaultTimeout(3500)
    page.on('pageerror', error => errors.push(error.message))
    page.on('websocket', socket => errors.push(socket.url()))
    const paper = page.locator('#paper')
    const shade = paper.locator('.shade')
    const openShade = paper.locator('.device .top[data-act=shade], .device .top [data-act=shade]')
    const action = name => shade.locator('[data-act="' + name + '"]')
    const art = paper.locator('.device.theme3.home .date-art img')
    const almanac = paper.locator('.device.home .almanac')
    const quote = paper.locator('.device.home [data-act=quote]')
    const selectedSize = paper.locator('[data-go=size2][aria-pressed=true]')
    async function checkImage(image) {
      await image.waitFor()
      await image.evaluate(img => img.decode())
      assert.ok(await image.evaluate(img => img.naturalWidth > 0))
    }
    const tap = el => touch ? el.tap() : el.click()
    const go = key => tap(paper.locator('[data-go="' + key + '"]').first())
    const levels = () => shade.locator('[data-level]').evaluateAll(els => els.map(e => e.valueAsNumber))
    // Playwright's touchscreen.tap has no drag phase. Send real touch gestures
    // to this test context so the browser handles scrolling and pointer capture.
    const session = touch ? await context.newCDPSession(page) : null
    async function gesture(x, y, endY, endX=x) {
      const send = (type, pos, left=x) => session.send('Input.dispatchTouchEvent', {
        type, touchPoints: pos == null ? [] : [{ x:left, y: pos }]
      })
      if (touch) await send('touchStart', y)
      else {
        await page.mouse.move(x, y)
        await page.mouse.down()
      }
      if (touch) for (let i = 1; i <= 6; i++) await send('touchMove', y + (endY - y) * i / 6, x+(endX-x)*i/6)
      else await page.mouse.move(endX, endY, { steps: 6 })
      if (touch) await send('touchEnd')
      else await page.mouse.up()
    }

    await page.goto(url)
    await checkImage(art)
    await openShade.waitFor()
    const rect = await paper.boundingBox()
    const swipe = (from, to) => gesture(rect.x + rect.width / 2, rect.y + from * rect.height, rect.y + to * rect.height)
    await swipe(.02, .25)
    await shade.waitFor()
    assert.deepEqual(await levels(), [21, 9, 2])
    await swipe(.46, .14)
    await shade.waitFor({ state: 'hidden' })
    await tap(openShade)
    await shade.waitFor()
    for (const key of ['wifi', 'bt', 'rotate', 'power']) {
      const button = action(key)
      const before = await button.getAttribute('aria-pressed')
      assert.ok(['true', 'false'].includes(before))
      await tap(button)
      assert.equal(await button.getAttribute('aria-pressed'), String(before === 'false'))
    }
    const mode = action('mode')
    const previousMode = await mode.innerText()
    await tap(mode)
    assert.notEqual(await mode.innerText(), previousMode)
    await tap(action('plus0'))
    await tap(action('minus1'))
    assert.deepEqual(await levels(), [22, 8, 2])
    await page.keyboard.press('Escape')
    await shade.waitFor({ state: 'hidden' })
    await go('sleep')
    const poster = id => paper.locator('.device.sleep .tiger-poster.' + id + ' img')
    const tiger = poster('coast')
    await checkImage(tiger)
    await tap(tiger)
    await tiger.waitFor({ state: 'hidden' })
    await checkImage(art)
    const today = await almanac.innerText()
    assert.match(today, /今日時刻/)
    assert.match(today, /農曆/)
    assert.match(await almanac.locator('time').innerText(), /^(?:[01]\d|2[0-3]):[0-5]\d$/)
    const previousQuote = await quote.innerText()
    await tap(quote)
    assert.notEqual(await quote.innerText(), previousQuote)
    await go('prefs')
    await go('size2')
    await selectedSize.waitFor()
    await go('home')
    await page.reload()
    await go('prefs')
    await selectedSize.waitFor()
    const preview = paper.locator('.device.prefs .preview-sleep')
    const coast = paper.locator('.device.prefs [data-act=poster-coast]')
    assert.equal(await coast.getAttribute('aria-pressed'), 'true')
    assert.match(await coast.innerText(), /虎踞山海/)
    for (const id of ['island', 'guardian', 'coast']) {
      const option = paper.locator('.device.prefs [data-act=poster-' + id + ']')
      assert.equal(await option.getAttribute('aria-pressed'), 'false')
      await tap(option)
      assert.equal(await option.getAttribute('aria-pressed'), 'true')
      await tap(preview)
      await checkImage(poster(id))
      await page.keyboard.press('Escape')
      await poster(id).waitFor({ state: 'hidden' })
      await preview.waitFor()
      await selectedSize.waitFor()
      assert.equal(await option.getAttribute('aria-pressed'), 'true')
    }
    await go('home')
    await tap(openShade)
    await shade.waitFor()
    assert.deepEqual(await levels(), [22, 8, 2])
    const bar=await shade.locator('.shade-rail').first().boundingBox()
    const y=bar.y+bar.height/2
    await gesture(bar.x+bar.width*22/32,y,y,bar.x+bar.width/4)
    assert.deepEqual(await levels(), [8, 8, 2])
    assert.equal(await shade.locator('output').first().innerText(), '8')
    await checkImage(shade.locator('.peek img'))
    await tap(shade.locator('.peek'))
    await shade.waitFor({state:'hidden'})
    await tap(openShade)
    assert.deepEqual(await levels(), [8, 8, 2])
    await tap(shade.locator('.fold'))
    await shade.waitFor({state:'hidden'})
    await tap(openShade)
    await page.keyboard.press('Escape')
    await shade.waitFor({ state: 'hidden' })
    await go('shelf')
    const shelfSleep = paper.locator('.device.shelf [data-go=sleep]')
    await tap(shelfSleep)
    await checkImage(tiger)
    await tap(tiger)
    await tiger.waitFor({ state: 'hidden' })
    await shelfSleep.waitFor()
    await tap(paper.locator('.book-item[data-go=book0]'))
    const passage = () => paper.locator('article p').first().innerText()
    const original = await passage()
    await go('next')
    const next = await passage()
    assert.notEqual(original, next)
    await go('mark')
    await go('prev')
    assert.equal(await passage(), original)
    await go('jump')
    assert.equal(await passage(), next)
    await go('back')
    await paper.locator('.book-item').first().waitFor()
    assert.deepEqual(errors, [])
    console.log(width, height, touch ? 'touch' : 'mouse', 'offline gestures passed')
  } finally {
    await context.close()
  }
}

try {
  await check(1264, 1680, false)
  await check(390, 844, true)
} finally {
  await browser.close()
}
