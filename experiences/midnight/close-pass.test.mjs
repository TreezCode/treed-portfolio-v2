import { test } from 'node:test'
import assert from 'node:assert/strict'
import './drive.js'
import './traffic.js'
import './close-pass.js'

test('Solo waits for a clean pass and only celebrates tight gaps, once per commuter', () => {
  Pass.selectTrack(3)
  for (const x of [0, 1.65, 2.3]) {
    const p = { ...Pass.spawn(), s: 137, x, speed: 60, boost: 1 }
    const field = MotorField.create({ p, track: 3, traffic: true })
    const reader = ClosePass.create()
    const events = []
    for (let tick = 1; tick <= 90; tick++) {
      field.step({ throttle: true })
      const event = reader.observe(p, field, tick)
      if (event) {
        assert.equal(field.passes, 1)
        events.push(event)
      }
    }
    assert.equal(field.hits, Number(x === 2.3))
    assert.deepEqual(events, x === 1.65 ? [{ clearance: 0.25, drift: false, side: 1 }] : [])
  }
})

test('The closest overlap determines the side and drift clearance, not a cut back after passing', () => {
  Pass.selectTrack(3)
  const p = { ...Pass.spawn(), s: 100, x: 0, speed: 55, drift: 1 }
  const car = { s: 101, x: -2.9, speed: 23, lane: 0 }
  const field = { cars: [car] }
  const reader = ClosePass.create()
  assert.equal(reader.observe(p, null, 0), null)
  assert.equal(reader.observe(p, field, 1), null)
  Object.assign(p, { s: 103, x: 0.4, drift: 0 })
  assert.equal(reader.observe(p, field, 7), null)
  Object.assign(p, { s: 106, x: -1.2 })
  car.passed = true
  assert.deepEqual(reader.observe(p, field, 14), { clearance: 0.25, drift: true, side: -1 })
  assert.equal(reader.observe(p, field, 15), null)
})

test('A lane on the other Glass deck and a cut after clearing a bumper give no near miss', () => {
  Pass.selectTrack(3)
  for (const s of [Pass.commit + 100, 100]) {
    const p = { ...Pass.spawn(), s, x: 0, speed: 55 }
    const car = { s, lane: 1, x: Pass.divided(s) ? 2.8 : 4.25, speed: 24 }
    const field = { cars: [car] }
    const reader = ClosePass.create()
    assert.equal(reader.observe(p, field, 1), null)
    Object.assign(p, { s: s + 5, x: car.x - 2.8 })
    car.passed = true
    assert.equal(reader.observe(p, field, 13), null)
  }
})

test('Race Night handles high slots and skipped frames without changing or repeating a pass', () => {
  const field = MotorField.live(3, 'rush')
  const i = field.cars.length - 1
  assert.ok(i > 31)
  const car = field.cars[i]
  const p = { ...Pass.spawn(), s: car.s - 8, x: car.x + 2.72, lane: car.lane, speed: 60, boost: 1 }
  const reader = ClosePass.create()
  const events = []
  for (let tick = 1; tick <= 80; tick++) {
    field.step(p, { throttle: true }, tick - 1)
    if (tick % 4) continue
    field.sync(tick)
    const before = structuredClone({ p, cars: field.cars })
    const event = reader.observe(p, field, tick)
    assert.equal(reader.observe(p, field, tick), null)
    assert.deepEqual({ p, cars: field.cars }, before)
    if (event) events.push(event)
  }
  assert.equal(p.liveSeen, 2 ** i)
  assert.equal(p.livePasses, 1)
  assert.equal(events.length, 1)
  assert.equal(events[0].side, -1)
  assert.ok(Math.abs(events[0].clearance - 0.37) < 1e-6)
})

test('An apparent close pass followed by a live hit or a reconnect gap stays silent', () => {
  Pass.selectTrack(3)
  for (const hit of [true, false]) {
    const p = { ...Pass.spawn(), s: 100, x: 0, speed: 55, liveSeen: 0, liveHits: 0, livePasses: 0 }
    const field = { cars: [{ s: 101, lane: 1, x: 2.7, speed: 23 }] }
    const reader = ClosePass.create()
    assert.equal(reader.observe(p, field, 10), null)
    Object.assign(p, { s: 106, liveSeen: 1, liveHits: Number(hit), livePasses: Number(!hit) })
    assert.equal(reader.observe(p, field, hit ? 22 : 200), null)
    assert.equal(reader.observe(p, field, 9), null)
  }
})
