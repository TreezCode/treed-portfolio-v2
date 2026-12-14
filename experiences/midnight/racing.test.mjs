import assert from 'node:assert/strict'
import { test } from 'node:test'
import { digitalDriver } from './digital-driver.mjs'
import './drive.js'
import './club.js'
import './racing.js'

const { spawn, ai, step, separate, selectTrack, finish, dt } = globalThis.Pass
const { setup, rival } = globalThis.Racing
const { cars: models, spec, parts, tracks, levels } = globalThis.Club
const upgrades = { parts: parts.map((part) => part.id) }
const cars = models.flatMap(({ id }) => [spec(id).tune, spec(id, upgrades).tune])

// Restrict the driver to controls. Even the fastest rival has to build heat
// and earn each boost on the same 120 Hz physics ticks as the player.
function run(track, car, level, opponent, route) {
  selectTrack(track)
  const r = spawn(true)
  setup(r, level, car, track)
  if (route !== undefined) {
    r.driver.route = route
    r.driver.fixedRoute = true
  }
  assert.deepEqual(r.tune, car)
  assert.notEqual(r.tune, car)
  const p = opponent ? { ...spawn(), tune: { ...car } } : null
  let contacts = 0
  let boosts = 0
  let peak = 0
  for (let k = 0; !r.done && k < 150 / dt; k++) {
    if (p) step(p, opponent(p))
    const { s, speed, x, boost, heat } = r
    const u = rival(p, r, level, track)
    if (r.s !== s || r.speed !== speed || r.x !== x || r.boost !== boost || r.heat !== heat)
      assert.fail('Driver changed the car outside the simulation')
    if (!(Math.abs(u.steering) <= 1) || (u.brake && u.throttle))
      assert.fail('Invalid vehicle controls')
    step(r, u)
    if (r.boost > boost) {
      assert.ok(heat > 0.23 && !u.drift)
      boosts++
    }
    peak = Math.max(r.speed, peak)
    if (p) {
      const px = p.x,
        rx = r.x,
        ps = p.s,
        rs = r.s
      separate(p, r)
      if (p.x !== px || r.x !== rx || p.s !== ps || r.s !== rs) contacts++
    }
  }
  assert.equal(r.s, finish)
  assert.ok(peak <= car.top)
  return { p, r, boosts, contacts }
}

test('Each difficulty gets faster on every course, from starter to upgraded supercar', () => {
  for (const track of tracks.keys()) {
    for (const car of cars) {
      let previous = Infinity
      for (const level of levels.keys()) {
        const { r, boosts } = run(track, car, level)
        const where = 'track ' + track + ', level ' + level + ', cruise ' + car.cruise
        assert.ok(r.time < previous, where + ' failed to improve from ' + previous + 's')
        assert.equal(r.impacts, 0, where)
        assert.equal(boosts > 0, level >= 2, where)
        if (level === 4) assert.ok(r.bestLinks >= 2, where)
        previous = r.time
      }
    }
  }
})

test('A clean drive with no drifts beats Rookie by a comfortable margin on either road', () => {
  for (const track of tracks.keys()) {
    for (const car of cars) {
      for (const lane of [0, 1]) {
        // Holding the gas through Blackpine's switchbacks can still beat a
        // beginner by riding the guardrails. Require a clean, braked pass.
        const guide =
          track === 1
            ? digitalDriver(1.5, { route: lane, drift: false })
            : (driver) => ({ steering: ai(driver, 1, lane).steering, throttle: true })
        const { p, r } = run(track, car, 0, guide)
        assert.ok(p.done && r.time > p.time + 5)
        assert.equal(p.lane, lane)
        assert.equal(p.bestLinks, 0)
        if (track === 1) assert.equal(p.impacts, 0)
      }
    }
  }
})

test('Astra can pass a slower car on the launch straight without moving it', () => {
  selectTrack(0)
  const p = { ...spawn(), s: 35, x: 0, speed: 22, time: 3 }
  const r = { ...spawn(true), s: 5, x: 0, speed: 47, time: 3 }
  setup(r, 4, cars[0], 0)
  while (r.s < p.s + 6 && r.time < 6) {
    step(p, { throttle: p.speed < 22 })
    step(r, rival(p, r, 4, 0))
    const before = [p.s, p.x, r.s, r.x]
    separate(p, r)
    assert.deepEqual([p.s, p.x, r.s, r.x], before)
  }
  assert.ok(r.s >= p.s + 6)
  assert.equal(r.impacts, 0)
})

test('An opponent far ahead or behind cannot change the pace or award a boost', () => {
  selectTrack(0)
  const a = spawn(true)
  const b = spawn(true)
  setup(a, 4, cars[0], 0)
  setup(b, 4, cars[0], 0)
  const ahead = { ...spawn(), s: 1250 }
  const behind = spawn()
  a.s = b.s = 450
  a.speed = b.speed = 50
  for (let i = 0; i < 8 / dt; i++) {
    step(a, rival(ahead, a, 4, 0))
    step(b, rival(behind, b, 4, 0))
  }
  assert.deepEqual(a, b)
})

test('The stock rematch is winnable against Astra with every starter', () => {
  for (const model of models.filter((car) => car.division === 0)) {
    const { p, r } = run(0, model.base, 4, digitalDriver(1.5))
    assert.ok(p.done && p.time < r.time, model.name)
    assert.equal(p.impacts, 0)
    assert.ok(p.bestLinks >= 2)
  }
})

test('Late braking through the Yard can beat the Pro rival taking the Quay', () => {
  const tune = spec('vesper', { parts: ['brake'] }).tune
  const { p, r } = run(2, tune, 4, digitalDriver(7), 0)
  assert.equal(p.lane, 1)
  assert.equal(r.lane, 0)
  assert.equal(p.impacts, 0)
  assert.ok(p.done && p.time < r.time)
})

test('A braked, linked Blackpine run can beat Astra on both branches with every stock car', () => {
  for (const { id } of models) {
    for (const route of [0, 1]) {
      const { p, r } = run(1, spec(id).tune, 4, digitalDriver(1.5, { route }))
      const where = id + ' on branch ' + route
      assert.ok(p.done && p.time < r.time, where)
      assert.equal(p.lane, route, where)
      assert.equal(p.impacts, 0, where)
      assert.equal(r.impacts, 0, where)
      assert.ok(p.bestLinks >= 2, where)
    }
  }
})

test('Astra can abandon an outside pass as the Blackpine service road narrows', () => {
  // These two Kestrels closed up at the rejoin. Holding the outside lane
  // until the road narrowed used to send the trailing car into the rail at 2367 m.
  const tune = spec('kestrel', { parts: ['engine', 'brake'] }).tune
  const { p, r, contacts } = run(1, tune, 4, digitalDriver(1.5), 1)
  assert.equal(p.lane, 1)
  assert.equal(r.lane, 1)
  assert.equal(contacts, 0)
  assert.equal(r.impacts, 0)
  assert.equal(p.impacts, 0)
})
