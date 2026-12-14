import assert from 'node:assert/strict'
import { test } from 'node:test'
import './drive.js'
import './club.js'
import './racing.js'
import './traffic.js'
import { digitalDriver } from './digital-driver.mjs'

const { spawn, path, selectTrack, divided, dt } = Pass
function field({
  track = 3,
  level = 2,
  id = 'comet',
  traffic = true,
  grid = true,
  solo = false,
} = {}) {
  selectTrack(track)
  const p = { ...spawn(), tune: Club.spec(id).tune }
  const r = solo ? undefined : spawn(true)
  if (r) Racing.setup(r, level, p.tune, track)
  const f = MotorField.create({ p, r, level, track, traffic, grid })
  return { p, r, f }
}
function run(options, route) {
  const { p, r, f } = field(options)
  const racing = [p, r, ...f.racers]
  const all = [...racing, ...f.cars]
  const driver = digitalDriver(1.5, { route })
  const lateral = (a) => a.x + (divided(a.s) ? (a.lane ? 7.5 : -7.5) : 0)
  const last = all.map((a) => a.s)
  const x = all.map(lateral)
  const road = { maxStep: 0, maxSide: 0, edge: Infinity }
  for (let i = 0; i < 150 / dt && racing.some((a) => !a.done); i++) {
    f.step(driver(p))
    for (let j = 0; j < all.length; j++) {
      const a = all[j]
      if (a.s < last[j] - 1e-6) assert.fail('Reversed across another bumper')
      road.maxStep = Math.max(road.maxStep, a.s - last[j])
      road.maxSide = Math.max(road.maxSide, Math.abs(lateral(a) - x[j]))
      road.edge = Math.min(road.edge, path(a.s, a.lane).w - Math.abs(a.x))
      last[j] = a.s
      x[j] = lateral(a)
    }
  }
  assert.ok(road.maxStep < 1 && road.maxSide < 0.6 && road.edge >= 1.18)
  assert.equal(p.lane, route)
  for (const a of racing) {
    assert.ok(a.done)
    assert.ok(a.time > 45)
    assert.equal(a.impacts, 0)
    assert.deepEqual(a.tune, p.tune)
  }
  assert.equal(f.hits, f.cars.filter((c) => c.hit).length)
  assert.equal(f.passes, f.cars.filter((c) => c.passed).length)
  return {
    times: racing.map((a) => a.time),
    lanes: racing.map((a) => a.lane),
    hits: f.hits,
    passes: f.passes,
  }
}
test('Four-car fields finish both routes on every course, including the two Glass decks', () => {
  for (const track of Club.tracks.keys()) {
    for (const route of [0, 1]) {
      const result = run({ track }, route)
      assert.equal(result.times.length, 4)
      assert.ok(result.passes > 0)
      if (track === 3) assert.ok(result.times[0] < Math.min(...result.times.slice(1)))
    }
  }
})
test('The same input tape and start reproduce a grid, with independent traffic and field toggles', () => {
  const first = run({}, 0)
  assert.equal(first.hits, 0)
  assert.deepEqual(first, run({}, 0))
  const empty = run({ traffic: false }, 0)
  assert.equal(empty.times.length, 4)
  assert.equal(empty.passes + empty.hits, 0)
  const duel = run({ grid: false }, 0)
  assert.equal(duel.times.length, 2)
  assert.ok(duel.passes > 0)
})
test('Race and civilian contacts are isolated across the stacked road', () => {
  const { p, f } = field({ solo: true, grid: false })
  const c = f.cars[0]
  const s = (Pass.commit + Pass.rejoin) / 2
  assert.ok(path(s, 0).y - path(s, 1).y > 12)
  Object.assign(c, { s, lane: 1, x: 4.25 })
  Object.assign(p, { s: s - 6, lane: 0, x: 4.25, speed: 54 })
  const alone = { ...p }
  for (let i = 0; i < 65; i++) {
    const throttle = { throttle: true }
    Pass.step(alone, throttle)
    f.step(throttle)
  }
  assert.ok(p.s > c.s + 5)
  assert.deepEqual([p.s, p.x, p.speed], [alone.s, alone.x, alone.speed])
  assert.equal(f.hits + f.passes, 0)
})
test('Rear contact cuts a boost once. A clean pass stays possible without a speed penalty', () => {
  for (const hit of [false, true]) {
    const { p, f } = field({ solo: true, grid: false })
    const c = f.cars[0]
    Object.assign(p, { s: c.s - 8, x: hit ? c.x : 0, speed: 60, boost: 1 })
    let previous = p.s
    for (let i = 0; i < 72; i++) {
      f.step({ throttle: true })
      assert.ok(p.s >= previous - 1e-7 && p.s - previous <= p.tune.top * dt + 0.01)
      previous = p.s
    }
    if (hit) {
      assert.equal(f.hits, 1)
      assert.equal(f.passes, 0)
      assert.ok(p.speed <= c.speed + 0.25 && c.s - p.s >= 4.69)
      assert.equal(p.boost, 0)
      assert.equal(p.x, c.x)
    } else {
      assert.ok(p.speed > 60)
      assert.equal(f.hits, 0)
      assert.equal(f.passes, 1)
    }
  }
})
test('A commuter waiting behind a stopped free driver does not push or pass through them', () => {
  const { p, f } = field({ solo: true, grid: false })
  const c = f.cars[0]
  Object.assign(p, { s: c.s + 59, x: c.x })
  let brake = false
  for (let n = 0; n < 6 / dt; n++) {
    f.step({ brake: true })
    brake ||= c.brake
    assert.ok(c.s < p.s - 4.7)
  }
  assert.ok(brake)
  assert.equal(c.speed, 0)
  assert.equal(p.s, 204)
  assert.equal(f.hits, 0)
  assert.equal(f.passes, 0)
})
test('The old traffic records stay separate from Busy and Rush on all five roads', () => {
  const settings = [false, true, 'busy', 'rush']
  assert.deepEqual(settings.map(MotorField.record), ['empty', 'traffic', 'busy', 'rush'])
  for (const track of Club.tracks.keys()) {
    const [empty, light, busy, rush] = settings.map(
      (traffic) => field({ track, traffic }).f.cars.length
    )
    assert.equal(empty, 0)
    assert.equal(light, [9, 7, 8, 12, 9][track])
    assert.ok(busy >= light * 2 && rush >= busy * 1.7)
  }
})
test('An Apex race meets progressively more commuters on both Glass decks', () => {
  for (const route of [0, 1]) {
    let count = 0
    for (const traffic of [true, 'busy', 'rush']) {
      const result = run({ id: 'vesper', level: 5, traffic }, route)
      const encounters = result.passes + result.hits
      assert.ok(encounters >= count + 7)
      count = encounters
    }
  }
})
test('Rush queues behind a stopped driver and leaves a continuous passing gap', () => {
  for (const track of Club.tracks.keys()) {
    const { p, f } = field({ track, solo: true, grid: false, traffic: 'rush' })
    // Start 60 m in front of the fifth right-hand commuter. The same
    // absolute station on different roads could put us inside a bumper.
    Object.assign(p, { s: f.cars[8].s + 60, x: 4.25 })
    for (let n = 0; n < 30 / dt; n++) {
      f.step({ brake: true })
      const last = [-Infinity, -Infinity]
      for (const c of f.cars) {
        // Steering across a full slide needs 2.65 m centre to centre.
        assert.ok(Math.abs(c.x) > 2.9)
        assert.ok(c.s > last[c.lane] + 7.9)
        last[c.lane] = c.s
      }
    }
    assert.ok(f.cars.filter((c) => c.speed === 0).length >= 4)
    assert.ok(f.cars[1].s > p.s)
    assert.equal(f.hits, 0)
  }
})
