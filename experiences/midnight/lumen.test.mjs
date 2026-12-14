import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './drive.js'
import './club.js'
import './lumen.js'
import './ghost-tape.js'

test('Lumen 03 crosses the timing stripe on schedule at a continuous speed for every tune', () => {
  for (const car of Club.cars)
    for (let i = 0; i < 16; i++) {
      const parts = Club.parts.filter((_, n) => i & (1 << n)).map((part) => part.id)
      const goal = Lumen.target(Club.spec(car.id, { parts }).tune)
      assert.equal(Lumen.train(goal, goal).front, Lumen.gate)
      for (const k of [0, 0.08, 0.16, 0.33, 0.61, 0.83, 1, 1.14]) {
        const t = goal * k
        const a = Lumen.train(t, goal)
        const delta = (Lumen.train(t + 0.0001, goal).front - a.front) / 0.0001
        assert.ok(a.speed > 0)
        assert.ok(Math.abs(a.speed - delta) < 0.002)
      }
    }
})
test('The elevated road crosses over the lower route with clearance and the order uses finish times', () => {
  Pass.selectTrack(3)
  let overlap = 0
  for (let s = Pass.commit; s < Pass.rejoin; s++) {
    const a = Pass.path(s),
      b = Pass.path(s, 1)
    if (Math.hypot(a.x - b.x, a.z - b.z) < a.w + b.w - 0.1) {
      overlap++
      assert.ok(a.y - b.y > 16)
    }
  }
  assert.ok(overlap > 50)
  const done = (time) => ({ done: true, s: 4200, time })
  const order = Lumen.standings(done(67), done(68), [done(65), { s: 4120, time: 64 }], 'Astra')
  assert.deepEqual(
    order.map((x) => x.name),
    ['Rook', 'You', 'Astra', 'Vale']
  )
})

async function open(b, html, hash) {
  const page = await b.newPage({ viewport: { width: 1100, height: 660 } })

  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await page.addInitScript(() => {
    let now = 0
    const frames = []
    window.requestAnimationFrame = (f) => frames.push(f)
    window.stepFrame = () => {
      now += 100
      for (const f of frames.splice(0)) f(now)
    }
  })
  await page.goto('http://localhost/drivers.html#' + hash)
  const act = (id) =>
    page.evaluate((id) => document.querySelector('[data-action="' + id + '"]').click(), id)
  const option = (i) =>
    page.evaluate((i) => document.querySelector('#options').children[i].click(), i)
  const load = async (data) => {
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), act('load-ghost')])
    await picker.setFiles({
      name: 'test.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(data)),
    })
  }
  const race = async (route, drift = true) => {
    await act('race')
    return page.evaluate(
      ({ route, drift }) => {
        const policy = window.makeDriver(1.5, { route, drift })
        const guide = { ...Pass.spawn(), tune: Club.spec('vesper').tune }
        const key = (code, on) =>
          window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
        const gl = WebGL2RenderingContext.prototype
        const draw = { drawArrays: gl.drawArrays, drawElements: gl.drawElements }
        const sectors = new Set()
        const active = () => document.getElementById('stage').dataset.state === 'race'
        try {
          gl.drawArrays = gl.drawElements = () => {}
          for (let i = 0; i < 24; i++) stepFrame()
          key('ArrowUp', true)
          for (let i = 0; active() && i < 1700; i++) {
            const p = window.gridPlayer || guide
            const u = policy(p)
            key('ArrowDown', !!u.brake)
            key('ArrowLeft', u.steering < 0)
            key('ArrowRight', u.steering > 0)
            key('Space', !!u.drift)
            for (let j = 0; j < 12; j++) {
              if (j) policy(p)
              if (!window.gridPlayer) Pass.step(guide, u)
            }
            stepFrame()
            sectors.add(document.getElementById('sector').textContent)
          }
        } finally {
          Object.assign(gl, draw)
          for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'])
            key(k, false)
        }
        stepFrame()
        return {
          state: document.getElementById('stage').dataset.state,
          summary: document.getElementById('panel').innerText,
          sectors: [...sectors],
        }
      },
      { route, drift }
    )
  }
  await page.addScriptTag({ content: 'window.makeDriver=' + digitalDriver.toString() })
  await page.evaluate(() => {
    const make = MotorField.create
    MotorField.create = (cfg) => {
      window.gridPlayer = cfg.p
      return make(cfg)
    }
  })
  page.setDefaultTimeout(8000)
  return { page, act, option, load, race, errors }
}
test('Glass District four-car results, commuters, highlights and both route stamps survive a reload', async (t) => {
  const b = await chromium.launch({ channel: 'chrome' })
  t.after(() => b.close())
  const { page, act, option, race, errors } = await open(
    b,
    await bundleMidnight({ offline: true, shelf: true }),
    'glass'
  )
  assert.equal(await page.locator('[data-action="grid"]').getAttribute('aria-pressed'), 'true')
  assert.equal(await page.locator('[data-action="traffic"]').getAttribute('aria-pressed'), 'true')
  const result = await race(0)
  assert.equal(result.state, 'result')
  assert.match(result.summary, /Astra/)
  assert.match(result.summary, /Rook/)
  assert.match(result.summary, /Vale/)
  assert.match(result.summary, /traffic contact/)
  assert.ok(result.sectors.includes('Skyway'))
  await option(1)
  const shots = await page.evaluate(() => {
    const labels = new Set()
    for (let i = 0; i < 215; i++) {
      window.stepFrame()
      labels.add(document.getElementById('shot').textContent)
    }
    return [...labels].join(' ')
  })
  assert.match(shots, /Skyway.*Meridian Bridge/)
  await option(3)
  await act('traffic')
  for (const lane of [0, 1]) {
    const r = await race(lane)
    t.diagnostic(r.summary.replaceAll('\n', ' '))
    assert.ok(r.sectors.includes(Lumen.route(lane)))
    assert.match(r.summary, /Beat Lumen 03/)
    await option(3)
  }
  await page.reload()
  assert.equal(
    await page.evaluate(() =>
      localStorage.getItem('treehouse:midnight:drivers:v1:lumen:1:0:vesper')
    ),
    '3'
  )
  assert.equal(
    await page.evaluate(() => localStorage.getItem('treehouse:midnight:drivers:v1:0')),
    null
  )
  assert.equal(
    await page.evaluate(
      () => Object.keys(localStorage).filter((k) => k.startsWith('treehouse:midnight:v5:')).length
    ),
    2
  )
  assert.deepEqual(errors, [])
})

test('Two independent browsers exchange a playable run through the Time Trial file controls', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const html = await bundleMidnight({ offline: true, shelf: true })
  const a = await open(browser, html, 'challenge')
  const first = await a.race(1)
  assert.equal(first.state, 'result')
  assert.match(first.summary, /DEAD HEAT/)
  const [file] = await Promise.all([a.page.waitForEvent('download'), a.option(4)])
  const data = JSON.parse(await readFile(await file.path(), 'utf8'))
  const opponent = GhostTape.read(data)
  assert.equal(opponent.track, 3)
  assert.equal(opponent.id, 'vesper')
  const b = await open(browser, html, 'challenge')
  await b.act('track+')
  await b.act('car+')
  await b.load({ ...data, time: 0 })
  await b.page.locator('.warn').waitFor()
  await b.load(data)
  await b.page.locator('[data-action="clear-ghost"]').waitFor()
  assert.equal(await b.page.locator('#garage .pick b').first().innerText(), 'Vesper')
  assert.equal(await b.page.locator('#garage .pick b').nth(1).innerText(), 'Glass District')
  assert.equal(await b.page.evaluate(() => localStorage.length), 0)
  const second = await b.race(1)
  assert.match(second.summary, /DEAD HEAT/)
  await b.option(3)
  await b.act('clear-ghost')
  assert.equal(await b.page.locator('[data-action="clear-ghost"]').count(), 0)
  assert.deepEqual([...a.errors, ...b.errors], [])
})
