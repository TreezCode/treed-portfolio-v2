import assert from 'node:assert/strict'
import { test } from 'node:test'
import './drive.js'
import './club.js'
import './traffic.js'
import { digitalDriver } from './digital-driver.mjs'

const { dt, spawn, path, divided } = Pass
const lateral = (c) => c.x + (divided(c.s) ? (c.lane ? 7.5 : -7.5) : 0)

test('Race Night can seek any tick without queues, lane jumps or blocked centre lines', () => {
  for (const track of Club.tracks.keys()) {
    let count = -1
    for (const density of [false, true, 'busy', 'rush']) {
      const field = MotorField.live(track, density)
      const cars = field.cars
      const solo = MotorField.create({ p: spawn(), track, traffic: density })
      const pose = ({ s, x, lane }) => [s, x, lane]
      assert.deepEqual(cars.map(pose), solo.cars.map(pose))
      assert.ok(cars.length > count && cars.length <= 53)
      count = cars.length
      const xs = cars.map(lateral)
      let checkpoint
      for (let tick = 0; tick <= 200 / dt; tick += 12) {
        field.sync(tick)
        if (tick === 3600) checkpoint = cars.map(pose)
        const rear = [-Infinity, -Infinity]
        for (let i = 0; i < cars.length; i++) {
          const c = cars[i]
          if (c.done) continue
          assert.ok(c.s - rear[c.lane] > 12)
          rear[c.lane] = c.s
          assert.ok(Math.abs(c.x) >= 2.9 && Math.abs(c.x) < path(c.s, c.lane).w - 1.8)
          const x = lateral(c)
          assert.ok(Math.abs(x - xs[i]) < 0.75)
          xs[i] = x
        }
      }
      assert.ok(cars.every((c) => c.done))
      field.sync(3600)
      assert.deepEqual(cars.map(pose), checkpoint)
    }
  }
})

test('Delayed controls, multiple courses and a guest reload reproduce identical Race Night cars', () => {
  const shared = MotorField.live(3, 'rush')
  const alternate = MotorField.live(1, 'busy')
  const seats = [0, 1, 2, 3].map((index) => {
    const field = index === 2 ? alternate : shared
    const car = { ...spawn(), tune: Club.spec(Club.cars[index + 2].id).tune }
    const reference = structuredClone(car)
    const drive = digitalDriver(1.5, { route: index % 2 })
    const inputs = []
    field.sync(0)
    for (let i = 0; !reference.done && i < 18000; i++) {
      const input = drive(reference)
      field.step(reference, input, i)
      inputs.push(input)
    }
    assert.ok(reference.done && reference.livePasses > 0 && reference.liveHits > 0)
    return { field, reference, inputs, car, tick: 0, chunk: [13, 27, 7, 67][index] }
  })
  shared.sync(5020)
  const before = structuredClone(shared.cars)
  while (seats.some((s) => s.tick < s.inputs.length)) {
    for (const s of seats) {
      const end = Math.min(s.tick + s.chunk, s.inputs.length)
      while (s.tick < end) {
        s.field.step(s.car, s.inputs[s.tick], s.tick)
        s.tick++
        if (s.tick === 4600) s.car = JSON.parse(JSON.stringify(s.car))
      }
    }
  }
  for (const s of seats) assert.deepEqual(s.car, s.reference)
  assert.deepEqual(shared.cars, before)
})

test('Hits cost boost, clean overtakes count once, stopped racers never get shunted', () => {
  const field = MotorField.live(3, 'rush')
  const first = field.cars[0]
  const contact = { ...spawn(), s: first.s - 8, speed: 60, x: first.x, boost: 1 }
  const stopped = { ...spawn(), s: first.s + 40, x: first.x }
  const last = field.cars.at(-1)
  const clear = { ...spawn(), s: last.s - 8, speed: 60, x: 0, boost: 1 }
  for (let i = 0; i < 3 / dt; i++) {
    field.step(contact, { throttle: true }, i)
    field.step(clear, { throttle: true }, i)
    field.step(stopped, { brake: true }, i)
  }
  assert.equal(contact.boost, 0)
  assert.deepEqual([contact.liveHits, contact.livePasses], [1, 0])
  assert.deepEqual(
    [clear.liveHits, clear.livePasses, clear.liveSeen],
    [0, 1, 2 ** (field.cars.length - 1)]
  )
  assert.deepEqual([stopped.liveHits, stopped.livePasses, stopped.s], [0, 0, first.s + 40])
  field.sync(3 / dt)
  assert.ok(first.s > stopped.s && first.s - contact.s >= 4.6)
})

test('A car on the other Glass deck cannot cost a boost or grant an overtake', () => {
  const field = MotorField.live(3, true)
  const at = 9000
  field.sync(at)
  const other = field.cars[0]
  assert.equal(other.lane, 1)
  assert.ok(divided(other.s))
  const p = { ...spawn(), s: other.s - 7, x: other.x, speed: 60, boost: 1 }
  const reference = { ...p }
  for (let i = at; i < at + 60; i++) {
    Pass.step(reference, { throttle: true })
    field.step(p, { throttle: true }, i)
  }
  assert.deepEqual([p.liveHits, p.livePasses, p.s, p.boost], [0, 0, reference.s, reference.boost])
})
