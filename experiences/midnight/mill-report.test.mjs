import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './drive.js'
import './club.js'
import './pine-run.js'
import './mill-report.js'

const loan = (build, slot = 0, id = 'comet') => ({ mode: 'mill', build, slot, car: { id } })
const run = (time, brakeAt, km, impacts = 0) => ({
  time,
  impacts,
  clean: impacts ? 1 : 2,
  exit: 190,
  bestLinks: 3,
  corners: Pass.pins.slice(2).map((pin, i) => ({
    ...pin,
    clean: !impacts || !!i,
    hit: !!impacts && !i,
    limit: 118 / 3.6,
    speed: km[i] / 3.6,
    brakeAt: brakeAt[i],
  })),
})
const { report } = MillReport

test('Mill Run keeps the quickest hit-free stock trace for each driver and car', () => {
  report(loan(0), run(16.49, [115, 130], [124, 120]), { best: true })
  report(loan(0), run(18.1, [180, 160], [99, 90]), { best: false })
  report(loan(0), run(15, [90, 88], [146, 154], 1), { best: false })
  const brakes = run(16.13, [95, 92], [122, 120])
  const output = report(loan(1), brakes, { stock: 16.49 })
  for (const text of [
    'Mill wheel',
    'Spillway',
    '20 m later',
    '38 m later',
    '−2 km/h',
    'Same speed',
    '3× chain',
    '0.36 s faster',
    'stock best',
  ]) {
    assert.ok(output.includes(text), text)
  }
  for (const race of [loan(1, 1), loan(1, 0, 'vesper')]) {
    const fresh = report(race, brakes, { stock: 16.49 })
    assert.ok(fresh.includes('stock best'))
    assert.ok(!fresh.includes('thatRun'))
  }
  const both = report(loan(3), run(15.64, [88, 86], [138, 127]), { stock: 16.49 })
  for (const text of ['+14 km/h', '+7 km/h', '0.85 s faster', '27 m later', '44 m later'])
    assert.ok(both.includes(text), text)
})

test('Missing brake points are explicit and workshop comparisons use only the supplied part test', () => {
  const stock = run(18.12, [110, 90], [110, 117])
  const fitted = run(18.4, [null, 105], [115, 125], 1)
  const race = { ...loan(1), mode: 'test', fitted: true }
  const result = report(race, fitted, null, stock)
  for (const text of [
    'Free test',
    'With',
    'Without',
    'No brake',
    '15 m earlier',
    'Contact',
    '0.28 s slower',
    'Stay off the rails',
  ]) {
    assert.ok(result.includes(text), text)
  }
  assert.doesNotMatch(result, /NaN|undefined|110 m later|stock best/)
  assert.doesNotMatch(report(race, stock, null, null), /thatRun/)
})

test('Full descent retains the route on Retry and setup changes without writing a career or sprint time', async (t) => {
  const [browser, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ online: true }),
  ])
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await page.addInitScript(() => {
    let time = 0
    const next = []
    window.requestAnimationFrame = (fn) => next.push(fn)
    window.pump = () => {
      time += 100
      for (const fn of next.splice(0)) fn(time)
    }
  })
  await page.goto('http://localhost/blackpine#mill-run')
  const act = (id) =>
    page.evaluate((id) => document.querySelector('[data-action="' + id + '"]').click(), id)
  const choose = (i) =>
    page.evaluate((i) => document.querySelector('#options').children[i].click(), i)
  const saves = () => page.evaluate(() => Object.entries(localStorage).sort())
  const initial = await saves()
  Pass.selectTrack(1)
  async function finish(build) {
    const drive = digitalDriver(1.5)
    const driver = { ...Pass.spawn(), tune: PineRun.car('comet', build).tune }
    const tape = []
    for (let i = 0; !driver.done && i < 15000; i++) {
      const input = drive(driver)
      if (i % 12 === 0) tape.push(input)
      Pass.step(driver, input)
    }
    assert.ok(driver.done)
    return page.evaluate((tape) => {
      const send = (code, on) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
      const gl = WebGL2RenderingContext.prototype
      const original = { drawArrays: gl.drawArrays, drawElements: gl.drawElements }
      try {
        gl.drawElements = gl.drawArrays = () => {}
        for (let i = 0; i < 24; i++) window.pump()
        send('ArrowUp', true)
        for (const u of tape) {
          send('ArrowLeft', u.steering < 0)
          send('ArrowRight', u.steering > 0)
          send('ArrowDown', !!u.brake)
          send('Space', !!u.drift)
          window.pump()
        }
      } finally {
        for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space']) send(k, false)
        Object.assign(gl, original)
      }
      window.pump()
      const panel = document.querySelector('#panel>div')
      return {
        text: panel.innerText,
        bends: panel.querySelectorAll('.millCorner').length,
        overflow: panel.scrollHeight - panel.clientHeight,
        focused: document.activeElement === panel.querySelector('.go'),
      }
    }, tape)
  }
  await act('descent')
  await act('race')
  const stock = await finish(0)
  assert.equal(stock.bends, 4)
  assert.match(stock.text, /stock ghost/)
  const trace = await page.evaluate(() => {
    const trace = MillReport.run('descent', 0, 'comet', 0)
    return [trace.lap.length, trace.corners.map((c) => c.station)]
  })
  assert.ok(trace[0] > 1200)
  trace[1].forEach((station, i) =>
    assert.ok(station < Pass.pins[i].apex && station > Pass.pins[i].apex - 245)
  )
  assert.ok(stock.focused)
  await choose(1)
  assert.equal((await finish(0)).bends, 4)
  await choose(4)
  assert.equal(await page.locator('#bot').isVisible(), true)
  const both = await finish(3)
  assert.equal(both.bends, 4)
  assert.match(both.text, /Spillway/)
  assert.match(both.text, /Stock/)
  assert.ok(both.overflow <= 1)
  await choose(2)
  assert.match(await page.locator('[data-action="race"]').textContent(), /descent/)
  await act('stockline')
  assert.equal(
    await page.locator('[data-action="stockline"]').getAttribute('aria-pressed'),
    'false'
  )
  await act('sprint')
  assert.equal(await page.locator('[data-action="stockline"]').count(), 0)
  assert.equal(await page.evaluate(() => !!MillReport.run('mill', 0, 'comet', 0)), false)
  assert.deepEqual(await saves(), initial)
  assert.deepEqual(errors, [])
})
