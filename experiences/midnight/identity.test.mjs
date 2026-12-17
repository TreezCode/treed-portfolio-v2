import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { bundleMidnight } from './bundle.mjs'
import './club.js'

const C = globalThis.Club
const load = (p) => C.restore(JSON.parse(JSON.stringify({ version: 1, profile: p })))
const sample = {
  name: 'June-2',
  color: C.inks[2],
  number: '09',
  emblem: 2,
  favorite: 'hammer',
  front: true,
  bay: false,
}

test('A driver identity works before purchase, independent of name, plate, active car and slot', () => {
  const p = C.defaultProfile()
  delete p.identity
  assert.deepEqual(load(p), C.defaultProfile())
  assert.equal(C.driverName(p, 1), 'Driver 02')
  assert.equal(C.identity(p, null, 2).number, '03')
  p.identity = C.identity(p, sample)
  assert.equal(p.identity.favorite, null)
  assert.equal(C.driverCar(p), null)
  assert.deepEqual(load(p), p)
  assert.ok(C.purchase(p, 'hammer'))
  p.garage.hammer.plate = 'PLATE'
  p.identity = C.identity(p, sample)
  p.money += 5000
  assert.ok(C.purchase(p, 'tr33z'))
  const next = load(p)
  assert.equal(C.driverCar(next), 'hammer')
  assert.equal(next.selected, 'tr33z')
  assert.equal(next.garage.hammer.plate, 'PLATE')
  assert.deepEqual(next.identity, sample)
  assert.equal(C.driverName(next, 2), 'June-2')
  assert.deepEqual(C.spec('hammer', next.garage.hammer).tune, C.spec('hammer').tune)
  for (const [round, title] of [
    [0, 'Rookie'],
    [3, 'Street'],
    [6, 'Club'],
    [9, 'Elite'],
    [12, 'Midnight'],
    [15, 'Midnight'],
  ]) {
    next.round = round
    assert.equal(C.driverTitle(next), title)
  }
  next.medal = true
  assert.equal(C.driverTitle(next), 'Midnight Society')
})

test('Only a real car can be pinned, and imported profile text cannot become markup', () => {
  const p = C.defaultProfile()
  C.purchase(p, 'hammer')
  assert.equal(C.alias('  Sa\u0301ble   9  '), 'Sáble 9')
  for (const name of [null, 33, {}, '<img src=x>', 'a&b', '\u202Eevil', 'abcdefghijklmnopq']) {
    const restored = load({ ...p, identity: { ...sample, name } })
    assert.deepEqual(restored, p)
  }
  for (const favorite of ['solstice', '__proto__', { toString: 5 }]) {
    const bad = load({
      ...p,
      identity: { ...sample, color: 'url(abc)', number: '00', favorite, emblem: 7, bay: true },
    })
    assert.equal(bad.identity.color, C.inks[0])
    assert.equal(bad.identity.number, '01')
    assert.equal(bad.identity.favorite, null)
    assert.equal(bad.identity.emblem, 0)
    assert.equal(bad.identity.bay, false)
    assert.equal(bad.money, p.money)
  }
})

test('License edits, PNGs, career transfer, slot separation and stale tabs', async (t) => {
  const [b, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ offline: true, shelf: true, online: true }),
  ])
  t.after(() => b.close())
  const context = await b.newContext({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(16000)
  const key = 'treehouse:midnight:drivers:v1:'
  await page.context().route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  const launch = 'http://localhost/games/society.html'
  await page.goto(launch + '#license')
  const read = (i) => page.evaluate((k) => JSON.parse(localStorage.getItem(k))?.profile, key + i)
  const act = (a) => page.click('[data-action="' + a + '"]')
  const click = (id) => page.click('#' + id)
  const download = async (selector) => {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click(selector)])
    return readFile(await file.path())
  }
  await page.fill('#driverName', 'Harbor')
  await click('licCancel')
  assert.equal(await read(0), undefined)
  await act('license')
  await page.fill('#driverName', 'Mariner')
  await page.fill('#driverNumber', '7')
  await page.click('[data-symbol="3"]')
  await page.click('[data-ink="4"]')
  await click('licSubmit')
  await click('licCancel')
  const fresh = await read(0)
  assert.equal(fresh.identity.number, '07')
  assert.equal(fresh.identity.name, 'Mariner')
  assert.equal(fresh.identity.emblem, 3)
  assert.equal(fresh.identity.color, C.inks[4])
  assert.equal(fresh.starter, null)
  await page.reload()
  await act('career')
  await act('key-2')
  await act('buy')
  await act('skip')
  const first = await read(0)
  assert.equal(first.starter, 'hammer')
  assert.deepEqual(first.identity, fresh.identity)
  await page.goto(launch + '?open#license')
  // Direct navigation takes the first portrait before the garage draws.
  // Compare the car area with a fresh shot taken after the menu has settled.
  const initial = await page.locator('#licenseFace canvas').elementHandle()
  const front = await download('#licPrint')
  await click('licCancel')
  await act('license')
  const difference = await page.locator('#licenseFace canvas').evaluate((reopened, direct) => {
    const crop = (canvas) => canvas.getContext('2d').getImageData(745, 270, 735, 325).data
    const a = crop(direct),
      b = crop(reopened)
    return a.reduce((sum, value, i) => sum + Math.abs(value - b[i]), 0) / a.length
  }, initial)
  await initial.dispose()
  assert.ok(difference < 1, 'The startup portrait should show the same single car as the menu')
  await click('flipLicense')
  const back = await download('#licPrint')
  for (const png of [front, back]) {
    assert.equal(png.readUInt32BE(16), 1600)
    assert.equal(png.readUInt32BE(20), 960)
  }
  assert.ok(!front.equals(back))
  await page.keyboard.press('Escape')
  await act('drivers')
  const backup = await download('[data-action="export"]')
  await act('slot-1')
  await act('license')
  await page.fill('#driverName', 'Next Up')
  await click('licSubmit')
  await click('licCancel')
  await act('drivers')
  const [chooser] = await Promise.all([page.waitForEvent('filechooser'), act('import')])
  await chooser.setFiles({ name: 'test.json', mimeType: 'application/json', buffer: backup })
  await page.click('#confirmRestore')
  await page.waitForFunction((k) => !!localStorage.getItem(k), key + '2')
  assert.deepEqual(await read(2), first)
  assert.equal((await read(1)).identity.name, 'Next Up')
  await act('license')
  const other = await context.newPage()
  await other.route('http://localhost/tab', (r) =>
    r.fulfill({ contentType: 'text/html', body: '<title>Second tab</title>' })
  )
  await other.goto('http://localhost/tab', { waitUntil: 'domcontentloaded' })
  await other.evaluate((k) => {
    const current = JSON.parse(localStorage.getItem(k))
    current.profile.money += 1700
    localStorage.setItem(k, JSON.stringify(current))
  }, key + '2')
  await other.close()
  await page.fill('#driverName', 'Lighthouse')
  await click('licSubmit')
  assert.equal((await read(2)).money, first.money + 1700)
  assert.equal((await read(2)).identity.name, 'Lighthouse')
  assert.deepEqual(await read(0), first)
  assert.deepEqual(errors, [])
})
