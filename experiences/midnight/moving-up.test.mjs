import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import './club.js'
const C = globalThis.Club
const saved = (p) => C.restore({ version: 1, profile: p })

function finalRun() {
  const p = C.defaultProfile()
  C.purchase(p, 'tr33z')
  C.install(p, 'engine')
  p.identity = C.identity(p, { name: 'Hand Over 01', number: '09' })
  const result = { done: true, won: true, impacts: 0, releases: 2, lane: 0 }
  const run = (i, won = true) => C.finish(p, C.career(p, i), { ...result, won })
  run(0)
  run(1)
  assert.equal(run(2, false).trophy, false)
  assert.equal(p.handoff, undefined)
  assert.equal(run(2).trophy, true)
  return { p, run }
}

test('Only the original cup win can queue its visit, including after a save transfer', () => {
  const { p, run } = finalRun()
  assert.equal(saved(p).handoff, 1)
  assert.equal(saved({ ...p, handoff: 4 }).handoff, undefined)
  assert.equal(saved({ ...p, round: 4, handoff: 4 / 3 }).handoff, undefined)
  assert.equal(saved({ ...p, round: 15, handoff: 5 }).handoff, undefined)
  delete p.handoff
  assert.equal(saved(p).handoff, undefined)
  const replay = run(2)
  assert.equal(replay.bonus, 0)
  assert.equal(replay.trophy, false)
  assert.equal(p.handoff, undefined)
})

test('Resume the key visit on a phone, skip it and revisit through Standings without changing the wallet', async (t) => {
  const { p } = finalRun()
  const [b, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ online: true }),
  ])
  t.after(() => b.close())
  const page = await b.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  const key = 'treehouse:midnight:drivers:v1:0'
  await page.addInitScript(
    ({ key, p }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({ profile: p, version: 1 }))
    },
    { key, p }
  )
  const read = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).profile, key)
  const act = (s) => page.tap('[data-action="' + s + '"]')
  const move = (s) =>
    page
      .locator('[data-move="' + s + '"]')
      .first()
      .tap()
  await page.goto('http://localhost/games/society.html#society')
  const check = async (beat) => {
    const selector = '#promotion:not([hidden])[data-beat="' + beat + '"]'
    await page.waitForSelector(selector)
    assert.ok(
      await page
        .locator(selector + ' .moveBody')
        .evaluate(
          (el) =>
            !el.inert &&
            el.scrollWidth <= el.clientWidth + 1 &&
            el.scrollHeight <= el.clientHeight + 1
        )
    )
  }
  await check('bench')
  await page.reload()
  await check('bench')
  await move('skip')
  assert.equal(await page.locator('#stage').getAttribute('data-deck'), 'career')
  delete p.handoff
  assert.deepEqual(await read(), p)
  await page.reload()
  await page.waitForSelector('#stage[data-state=garage][data-deck=career]')
  await act('events')
  await act('standings')
  await act('cup-0')
  await act('handoff')
  await check('bench')
  await page.locator('.moveKey').tap()
  await check('bay')
  await move('cups')
  await check('cups')
  await page.keyboard.press('Escape')
  await act('events')
  await act('trophies')
  await check('cups')
  await move('events')
  assert.equal(await page.locator('#stage').getAttribute('data-deck'), 'events')
  assert.deepEqual(await read(), p)
  // "Midnight cup" is the longest trophy title. Leave space for the
  // italic overhang even when all five trophies are on display.
  const complete = { ...p, round: 15, races: 16, medal: true }
  await page.evaluate(
    ({ key, complete }) => {
      localStorage.setItem(key, JSON.stringify({ version: 1, profile: complete }))
    },
    { key, complete }
  )
  await page.goto('http://localhost/games/society.html?champion')
  await act('career')
  await act('events')
  await act('trophies')
  await check('cups')
  assert.match(await page.locator('#promotion h2').textContent(), /Midnight/)
  await page.setViewportSize({ width: 320, height: 580 })
  await check('cups')
  await move('events')
  assert.deepEqual(await read(), complete)
  assert.deepEqual(errors, [])
})
