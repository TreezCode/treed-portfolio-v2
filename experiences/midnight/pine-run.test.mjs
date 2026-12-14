import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './drive.js'
import './club.js'
import './pine-run.js'

const { spawn, step, selectTrack, pins, path } = Pass
const { builds, car, targets, preview, start, finish } = PineRun
test('Four surveyed hairpins reverse the line, then lead into a straight timber span', () => {
  selectTrack(1)
  assert.deepEqual(
    pins.map((p) => p.dir),
    [-1, 1, 1, -1]
  )
  for (const pin of pins) {
    assert.ok((path(pin.end).a - path(pin.start).a) * pin.dir > 2.6)
    assert.ok(path(pin.apex).k * pin.dir > 0.022)
    assert.ok(path(pin.start).y > path(pin.end).y)
  }
  for (let s = finish; s <= 3400; s += 4) assert.ok(Math.abs(path(s).k) < 0.0001)
  assert.ok(start > Pass.join)
  assert.equal(finish - start, 720)
})
test('Brakes move the cue, tires raise apex speed and neither part affects a different car', () => {
  selectTrack(1)
  for (const { id } of Club.cars) {
    const [stock, brakes, tires, both] = builds.map((_, i) => car(id, i).tune)
    assert.deepEqual(targets(stock), targets(brakes))
    assert.deepEqual(targets(tires), targets(both))
    assert.ok(preview(stock).approach > preview(brakes).approach + 6)
    for (const [i, pin] of pins.entries()) {
      assert.ok((targets(tires)[i] - targets(stock)[i]) * 3.6 > 8)
      const firstBrake = (tune) => {
        const p = { ...spawn(), tune, s: pin.apex - 190, speed: 55 }
        while (p.s < pin.apex && p.speed < Pass.braking(p)) p.s++
        return p.s
      }
      assert.ok(firstBrake(brakes) > firstBrake(stock) + 6)
    }
    assert.deepEqual(Club.spec(id).tune, stock)
  }
})
test('The pace note stays red through braking and clears as speed settles', () => {
  selectTrack(1)
  const tune = car('comet', 0).tune
  const log = PineRun.begin(tune, true)
  const p = { ...spawn(), s: pins[2].apex - 95, tune, speed: 60 }
  assert.equal(log.note(p, 60).cue, 'Brake')
  p.speed = 52
  assert.equal(log.note(p, 56).cue, 'Brake')
  p.speed = targets(tune)[2]
  assert.equal(log.note(p, p.speed).cue, 'Turn in')
  p.speed += 2
  assert.equal(log.note(p, p.speed).cue, 'Turn in')
  p.s = pins[2].apex + 17
  assert.equal(log.note(p, p.speed).cue, 'Exit')
})
function drive(id, build, late = 1.5) {
  const driver = digitalDriver(late)
  const p = { ...spawn(), tune: car(id, build).tune }
  const log = PineRun.begin(p.tune, false)
  while (!p.done && p.time < 150) {
    const input = driver(p),
      previous = p.impacts
    step(p, input)
    log.step(p, input.brake, p.impacts > previous)
  }
  assert.ok(p.done)
  return log.report(p)
}
test('The linked Comet can earn time by braking later and holding a faster line', (t) => {
  selectTrack(1)
  const results = builds.map((_, i) => drive('comet', i))
  const [stock, brakes, tires, both] = results
  const flat = drive('comet', 0, Infinity)
  assert.ok(flat.impacts > 0 && flat.time > stock.time + 2)
  for (const result of results) assert.equal(result.impacts, 0)
  assert.ok(
    brakes.time < stock.time - 0.25 && tires.time < stock.time - 1 && both.time < stock.time - 2
  )
  for (const [i, c] of stock.corners.entries())
    assert.ok(c.brakeAt - brakes.corners[i].brakeAt >= 15)
  for (const [i, run] of [...results, flat].entries())
    t.diagnostic(
      (builds[i]?.[0] || 'No brake') +
        ' · ' +
        run.time.toFixed(2) +
        ' s · ' +
        run.impacts +
        ' impacts · first brake (m to apex) ' +
        run.corners.map((c) => c.brakeAt ?? '—').join(', ')
    )
})

test('Mill Run saves clean times by setup and driver while workshop tests leave careers alone', async (t) => {
  const b = await chromium.launch({ channel: 'chrome' })
  t.after(() => b.close())
  const p = await b.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  const html = await bundleMidnight({ offline: true, shelf: true })
  await p.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  await p.addInitScript(() => {
    let t = 0
    const callbacks = []
    window.requestAnimationFrame = (f) => callbacks.push(f)
    window.frame = () => {
      t += 100
      for (const f of callbacks.splice(0)) f(t)
    }
  })
  const key = 'treehouse:midnight:drivers:v1:'
  const saved = () => p.evaluate((k) => localStorage.getItem(k + '0'), key)
  const times = () =>
    p.evaluate(
      (k) =>
        Object.keys(localStorage)
          .filter((x) => x.startsWith(k + 'mill:'))
          .sort(),
      key
    )
  const act = (id) =>
    p.evaluate((id) => document.querySelector('[data-action="' + id + '"]').click(), id)
  const option = (i) => p.evaluate((i) => document.querySelector('#options').children[i].click(), i)
  const play = async (id, build, crash = false) => {
    selectTrack(1)
    const driver = digitalDriver(1.5),
      keys = []
    const a = { ...spawn(), s: start, tune: car(id, build).tune }
    // Drive an independent copy to build an input tape in 100 ms steps.
    for (let tick = 0; tick < 6000 && a.s < finish; tick++) {
      const input = crash ? { throttle: true, steering: -1 } : driver(a)
      if (!(tick % 12)) keys.push(input)
      step(a, input)
    }
    return p.evaluate((tape) => {
      const press = (code, on) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
      const gl = WebGL2RenderingContext.prototype
      const saved = { drawElements: gl.drawElements, drawArrays: gl.drawArrays }
      const seen = new Set()
      try {
        gl.drawElements = gl.drawArrays = () => {}
        for (let i = 0; i < 24; i++) frame()
        press('ArrowUp', true)
        for (const u of tape) {
          press('ArrowLeft', u.steering < 0)
          press('ArrowRight', u.steering > 0)
          press('ArrowDown', !!u.brake)
          press('Space', !!u.drift)
          frame()
          if (!document.querySelector('#pace').hidden)
            seen.add(document.querySelector('#paceTurn').textContent)
        }
      } finally {
        for (const key of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'])
          press(key, false)
        Object.assign(gl, saved)
      }
      frame()
      return {
        directions: [...seen],
        state: document.querySelector('#stage').dataset.state,
        body: document.querySelector('#panel').innerText,
      }
    }, keys)
  }
  await p.goto('http://localhost/games/drivers.html#mill-run')
  await act('race')
  assert.match((await play('comet', 0, true)).body, /Stay off the rails/)
  assert.deepEqual(await times(), [])
  await option(1)
  for (let i = 0; i < 4; i++) {
    const result = await play('comet', i)
    assert.equal(result.state, 'result')
    assert.deepEqual(result.directions, ['Right', 'Left'])
    assert.match(result.body, /Spillway/)
    if (i) assert.match(result.body, /stock best/)
    t.diagnostic(result.body.split('\n').slice(0, 2).join(' '))
    await option(i === 3 ? 2 : 0)
  }
  assert.equal((await times()).length, 4)
  assert.equal(await saved(), null)
  await p.reload()
  assert.ok((await p.locator('.pineGrid small').allInnerTexts()).every((s) => s.endsWith(' s')))
  await act('drivers')
  await act('slot-1')
  await p.reload()
  assert.deepEqual(await p.locator('.pineGrid small').allInnerTexts(), ['—', '—', '—', '—'])
  await act('drivers')
  await act('slot-0')
  await act('career')
  await act('buy')
  await act('skip')
  await act('shop')
  const before = await saved()
  await act('part-brake')
  await act('test')
  assert.equal(await p.locator('[data-action="bench-1"]').getAttribute('aria-pressed'), 'true')
  await act('bare')
  assert.match((await play('tr33z', 0)).body, /Free test/)
  await option(0)
  assert.match((await play('tr33z', 1)).body, /other setup/)
  await option(2)
  assert.match(await p.locator('.parts').innerText(), /km\/h/)
  await act('bench-2')
  assert.match(await p.locator('.parts').innerText(), /No run yet/)
  assert.equal(await saved(), before)
  assert.equal((await times()).length, 4)
  assert.deepEqual(errors, [])
})
