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
    const button = key => paper.locator('[data-go="' + key + '"]').first()
    const go = key => touch ? button(key).tap() : button(key).click()
    const pressed = key => button(key).getAttribute('aria-pressed')
    async function fits() {
      const overflow = await paper.locator('.folio').evaluate(folio=>{
        const rect=folio.getBoundingClientRect()
        const screen=folio.closest('.device').getBoundingClientRect()
        return Array.from(folio.querySelectorAll('button, h2, img, .excerpt')).filter(el=>{
          const box=el.getBoundingClientRect()
          return box.top<rect.top-1 || box.bottom>rect.bottom+1 || box.left<screen.left-1 ||
            box.right>screen.right+1 || el.scrollWidth>el.clientWidth+2 ||
            (el.matches('button,.excerpt') && el.scrollHeight>el.clientHeight+2)
        }).map(el=>[el.className,el.textContent,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
      })
      assert.deepEqual(overflow,[])
    }
    async function toggle(key) {
      const before = await pressed(key)
      assert.ok(['true', 'false'].includes(before), key)
      await go(key)
      const value = await pressed(key)
      assert.equal(value, String(before === 'false'), key)
      return value
    }

    await page.goto(url)
    await go('shelf')
    const shelf = paper.locator('.bookshelf')
    const books = shelf.locator('.book-item')
    assert.equal(await books.count(), 6)
    const grid = shelf.locator('.shelf-grid')
    const list = shelf.locator('.shelf-list')
    const [current, other] = await grid.isVisible() ? [grid, list] : [list, grid]
    await current.waitFor()
    await fits()
    await go('layout')
    await other.waitFor()
    await fits()
    await go('layout')
    await current.waitFor()
    for (const [filter, count] of [['filter1', 4], ['filter3', 2], ['filter4', 0], ['filter0', 6]]) {
      await go(filter)
      assert.equal(await books.count(), count, filter)
    }
    await go('search')
    const search = paper.locator('input[type=search]')
    await search.fill('橘子')
    assert.equal(await books.count(), 1)
    await go('search')
    await search.waitFor({ state: 'hidden' })

    const marks = paper.locator('.bookmarks .mark-item')
    await go('marks')
    assert.equal(await marks.count(), 3)
    await fits()
    await go('search')
    await search.fill('隧道')
    assert.equal(await marks.count(),1)
    await go('search')
    await go('onlyStars')
    assert.equal(await marks.count(),1)
    await go('allMarks')
    await toggle('star0')
    await go('saved0')
    assert.equal(await pressed('mark'), 'true')
    await go('back')
    assert.equal(await marks.count(), 3)
    await go('shelf')
    await go('book1')
    await go('mark')
    await go('back')
    await go('marks')
    assert.equal(await marks.count(), 4)
    await fits()

    await go('apps')
    assert.equal(await paper.locator('.bookmarket .platform').count(), 8)
    await fits()
    await go('category3')
    assert.equal(await paper.locator('.platform').count(), 2)
    await go('category0')
    const detail = paper.locator('.platform-detail')
    await go('app0')
    assert.match(await detail.innerText(), /誠品電子書/)
    await fits()
    const pinned = await toggle('pin0')
    await go('closeApp')
    await detail.waitFor({ state: 'hidden' })
    await go('app1')
    assert.match(await detail.innerText(), /博客來/)
    await page.reload()
    await go('apps')
    await go('app0')
    assert.equal(await pressed('pin0'), pinned)
    await go('closeApp')
    await go('marks')
    assert.equal(await marks.count(), 4)
    await go('saved0')
    await go('next')
    await go('mark')
    await go('back')
    await fits()
    assert.match(await paper.locator('.folio-title').innerText(),/5 枚書籤/)
    await go('marksNext')
    assert.equal(await marks.count(),1)
    await go('marksPrev')
    await go('saved0')
    assert.match(await paper.locator('article p').innerText(),/山羌/)
    await go('mark')
    await go('back')
    assert.equal(await paper.locator('.mark-pager').count(),0)
    await go('saved0')
    assert.match(await paper.locator('article p').innerText(),/父親/)
    assert.equal(await pressed('mark'),'true')
    assert.deepEqual(errors, [])
    console.log(width, height, touch ? 'touch' : 'mouse', 'offline sections passed')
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
