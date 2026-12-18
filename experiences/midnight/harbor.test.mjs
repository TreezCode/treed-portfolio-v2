import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import './club.js'
const C = globalThis.Club

test('Standard gates, Pro wins, pier routes and paint survive v1 career restore', () => {
  const p = C.defaultProfile()
  C.purchase(p, 'tr33z')
  const snapshot = () => JSON.parse(JSON.stringify({ version: 1, profile: p }))
  const legacy = snapshot()
  for (const k of ['pro', 'seals', 'pier']) delete legacy.profile[k]
  assert.deepEqual(C.restore(legacy), p)
  legacy.profile.garage.tr33z.plate = '<b>BAD'
  assert.equal(C.restore(legacy).garage.tr33z.plate, undefined)
  const good = { done: true, won: true, impacts: 0, releases: 3, lane: 0, pierTime: 42 }
  p.pro = true
  assert.equal(C.finish(p, C.career(p), { ...good, won: false }).advanced, false)
  const race = C.career(p)
  assert.equal(C.finish(p, race, good).proBonus, 750)
  assert.equal(C.finish(p, race, good), null)
  assert.equal(C.finish(p, C.career(p, 0), good).proBonus, 0)
  assert.deepEqual(p.seals, [0])
  p.pro = false
  Object.assign(p, { money: 50000, round: 6 })
  assert.equal(C.purchase(p, 'vesper'), true)
  assert.equal(C.finish(p, C.career(p), good).dockBonus, 1200)
  assert.equal(C.finish(p, C.career(p, 6), good).dockBonus, 0)
  assert.equal(C.finish(p, C.career(p, 6), { ...good, lane: 1, pierTime: 80 }).dockBonus, 0)
  assert.ok(C.finish(p, C.career(p, 6), { ...good, lane: 1 }).paintUnlocked)
  assert.equal(C.finishes(p).length, C.paints.length + 1)
  p.garage.vesper.paint = C.finishes(p).at(-1)
  assert.equal(C.finish(p, C.career(p), { ...good, won: false }).advanced, false)
  assert.deepEqual(C.restore(snapshot()), p)
  p.round = 15
  assert.equal(
    Array.from({ length: 15 }, (_, i) => C.career(p, i)).filter((r) => r.mustWin).length,
    11
  )
})

test('Night shift goals are independent and require the actual route and result', () => {
  const good = {
    done: true,
    won: true,
    impacts: 0,
    lane: 1,
    pierTime: 49,
    time: 73,
    releases: 3,
    links: 3,
    branchPeak: 240,
  }
  const mark = (i, change) => C.evaluateShift(C.shifts[i], { ...good, ...change })
  assert.equal(mark(0, { done: false }), 0)
  assert.equal(mark(0, { releases: 2 }), 5)
  assert.equal(mark(1, { impacts: 1 }), 5)
  assert.equal(mark(2, { lane: 1 }), 5)
  assert.equal(mark(2, { lane: 0, branchPeak: 234 }), 5)
  assert.equal(mark(3, { links: 3 }), 7)
  assert.equal(mark(4, { lane: 0 }), 2)
  assert.equal(mark(5, { won: false }), 0)
  assert.equal(mark(6, { won: false, time: 64, pierTime: 43 }), 5)
})

// Native keyboard input on a fixed presentation clock. The guide mirrors
// solo steps only to sense the car, as solo races never call separate().
async function drive(page, lane, car) {
  return page.evaluate(
    ({ lane, car }) => {
      const $ = (id) => document.getElementById(id)
      const gl = WebGL2RenderingContext.prototype
      const prev = { drawElements: gl.drawElements, drawArrays: gl.drawArrays }
      const key = (code, on) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
      const p = Pass.spawn()
      p.tune = car.tune
      let live
      const separate = Pass.separate
      Pass.separate = (a, b) => {
        separate(a, b)
        live = a
      }
      try {
        gl.drawArrays = gl.drawElements = () => {}
        for (let i = 0; i < 25; i++) nextFrame()
        key('ArrowUp', true)
        for (let k = 0; k < 1300 && $('stage').dataset.state === 'race'; k++) {
          const a = live || p
          const { s, speed: v } = a,
            road = s < Pass.commit ? lane : a.lane
          const q = Pass.path(s + v * 0.22, road),
            setup = Pass.path(s + v * 0.73, road)
          const fork =
            (s >= Pass.split - 210 && s <= Pass.commit + 60) ||
            (s >= Pass.rejoin - 58 && s < Pass.join + 36)
          const arc = Pass.clamp(q.k * 130, -1.6, 1.6) - Pass.clamp(setup.k * 60, -1, 1)
          const target = fork
            ? Pass.target(a, lane)
            : Pass.clamp(arc + 2 * Math.sin(s * 0.11), -q.w + 2.2, q.w - 2.2)
          const load = Pass.clamp((q.k * v * v * 0.405) / a.tune.grip, -18, 18)
          const angle =
            load / (9 + v * 0.09 + 6 * a.drift) + (target - a.x) * 0.34 - a.slide * 0.092
          const steering = Math.abs(angle) > (fork ? 0.23 : 0.17) ? Math.sign(angle) : 0
          const brake = v > Pass.braking(a, lane) + 1.5
          const drift = !brake && !fork && a.heat < 0.32
          key('ArrowDown', brake)
          key('ArrowRight', steering > 0)
          key('ArrowLeft', steering < 0)
          key('Space', drift)
          if (!live)
            for (let i = 0; i < 12; i++) Pass.step(p, { throttle: true, drift, brake, steering })
          nextFrame()
        }
      } finally {
        Object.assign(gl, prev)
        Pass.separate = separate
        for (const k of ['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight', 'Space']) key(k, false)
      }
      nextFrame()
      return $('panel').innerText
    },
    { lane, car }
  )
}
test('Earn all 21 local stars, reload, compare two real setups and keep the wallet intact', async (t) => {
  const b = await chromium.launch({ channel: 'chrome' })
  t.after(() => b.close())
  const page = await b.newPage({ viewport: { width: 960, height: 540 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  const html = await bundleMidnight({ offline: true, shelf: true })
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await page.addInitScript(() => {
    let time = 0
    const callbacks = []
    window.requestAnimationFrame = (cb) => callbacks.push(cb)
    window.nextFrame = () => {
      time += 100
      for (const f of callbacks.splice(0)) f(time)
    }
  })
  await page.goto('http://localhost/games/drivers.html')
  const act = (a) =>
    page.evaluate((a) => document.querySelector('[data-action="' + a + '"]').click(), a)
  const option = (i) =>
    page.evaluate((i) => document.querySelector('#options').children[i].click(), i)
  const saved = (k) =>
    page.evaluate((k) => localStorage.getItem('treehouse:midnight:drivers:v1:' + k), k)
  await act('career')
  await act('buy')
  await act('skip')
  await act('pro')
  const wallet = await saved('0')
  assert.ok(JSON.parse(wallet).profile.pro)
  await act('back')
  await act('club')
  await act('night')
  for (const [i, s] of C.shifts.entries()) {
    await act('shift-' + i)
    await act('race')
    const result = await drive(page, [0, 1, 0, 1, 0, 0, 0][i], C.spec(s.id))
    t.diagnostic(s.id + ' ' + result.split('\n').slice(0, 5).join(' '))
    assert.equal(JSON.parse(await saved('night:1:0'))[i], 7, result)
    if (i === 0) {
      await option(1)
      const views = await page.evaluate(() => {
        const labels = new Set()
        for (let i = 0; i < 210; i++) {
          nextFrame()
          labels.add(document.querySelector('#shot').textContent)
        }
        return [...labels].join(' ')
      })
      assert.match(views, /Quay.*Aurora Pier/)
    }
    await option(3)
  }
  await page.reload()
  await act('club')
  assert.match(await page.locator('#garage').innerText(), /21 \/ 21/)
  await act('drivers')
  await act('slot-1')
  await act('club')
  assert.match(await page.locator('#garage').innerText(), /0 \/ 21/)
  await act('drivers')
  await act('slot-0')
  await act('career')
  await act('shop')
  await act('test')
  await act('bare')
  assert.match(await drive(page, 0, C.spec('tr33z')), /Try the other setup/)
  await option(0)
  assert.match(await drive(page, 0, C.spec('tr33z', { parts: ['engine'] })), /faster|slower/)
  await option(2)
  assert.equal(await saved('0'), wallet)
  assert.deepEqual(errors, [])
})
