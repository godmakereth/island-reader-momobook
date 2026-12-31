import assert from 'node:assert/strict'
import { build } from 'esbuild'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'

const { outputFiles } = await build({
  entryPoints: [fileURLToPath(new URL('today.ts', import.meta.url))],
  bundle: true, platform: 'node', format: 'cjs', write: false
})
// graphics.ts reads an embedded asset map on import. Calendar tests need no images.
const bundle = { exports: {} }
runInNewContext(outputFiles[0].text, {
  module: bundle,
  document: { getElementById: id => id === 'assets' ? { textContent: '{}' } : null }
})
const { almanac, shortClock, edition, saying } = bundle.exports
const text = html => html.replace(/<[^>]+>/g, '').replace(/\s+/g, '')
const lastDay = new Date(2026, 11, 31, 12)
const firstDay = new Date(2027, 0, 1, 12)

test('12 月 21 日的農曆與行憲紀念日倒數', () => {
  const monday = new Date(2026, 11, 21, 12)
  assert.equal(monday.getDay(), 1)
  const panel = text(almanac(monday, 0))
  assert.match(panel, /今日時刻12:00/)
  assert.match(panel, /農曆十一月十三/)
  assert.match(panel, /距行憲紀念日4天/)
  assert.match(text(almanac(new Date(2026, 11, 25, 12), 0)), /今天是行憲紀念日/)
})

test('跨年倒數切換到元旦當日', () => {
  assert.match(text(almanac(lastDay, 0)), /距元旦1天/)
  assert.match(text(almanac(firstDay, 0)), /今天是元旦/)
})

test('十二個月份的季節與年份', () => {
  const months = 'WINTER WINTER SPRING SPRING SPRING SUMMER SUMMER SUMMER AUTUMN AUTUMN AUTUMN WINTER'
  months.split(' ').forEach((season, month) => {
    assert.equal(text(edition(new Date(2026, month, 1, 12))), '2026·' + season)
  })
  assert.equal(text(edition(firstDay)), '2027·WINTER')
})

test('24 小時制與補零', () => {
  assert.equal(shortClock(new Date(2027, 0, 1, 0, 0)), '00:00')
  assert.equal(shortClock(new Date(2027, 0, 1, 8, 5)), '08:05')
  assert.equal(shortClock(new Date(2027, 0, 1, 23, 59)), '23:59')
})

test('每日一句可手動換句，隔日自動推進', () => {
  const next = saying(lastDay, 1)
  assert.notEqual(next, saying(lastDay, 0))
  assert.equal(next, saying(firstDay, 0))
  assert.equal(saying(firstDay, -1), saying(lastDay, 0))
  assert.ok(almanac(lastDay, 1).includes(next))
})
