import assert from 'node:assert/strict'
import { test } from 'node:test'
import './drive.js'
import './club.js'
import './highlights.js'
const { spawn, step, separate, ai, path, split, join, finish } = Pass
function drive(route) {
  const p = spawn(),
    r = spawn(true)
  let drifts = 0,
    lastBoost = 0
  for (let i = 0; i < 1300 && !p.done; i++) {
    const input = ai(p, 1.2, route)
    const x = Math.abs(input.steering) > 0.26 ? Math.sign(input.steering) : 0
    const drift = (p.s > 130 && p.s < 160) || (p.s > 850 && p.s < 889) || (p.s > 2568 && p.s < 2629)
    for (let k = 0; k < 12; k++) {
      step(p, { steering: x, throttle: true, drift })
      step(r, ai(r, 1, 0, p))
      separate(p, r)
      if (p.boost && !lastBoost) drifts++
      lastBoost = p.boost
      assert.ok(Math.abs(p.x) < path(p.s, p.lane).w)
      if (Math.abs(p.s - r.s) < 4.4 && p.lane === r.lane) assert.ok(Math.abs(p.x - r.x) > 2)
    }
  }
  return { p, r, drifts }
}
test('The fork and merge share position and height and take genuinely different paths', () => {
  function separation(s) {
    const a = path(s),
      b = path(s, 1)
    return Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
  }
  assert.ok(separation(split) < 0.001)
  assert.ok(separation(join) < 0.001)
  assert.ok(separation((split + join) / 2) > 140)
})
for (const lane of [0, 1])
  test('Digital steering wins on ' + (lane ? 'the spur' : 'the ridge'), () => {
    const { p, r, drifts } = drive(lane)
    assert.equal(p.lane, lane)
    assert.ok(p.done && !r.done)
    assert.ok(p.time > 60 && p.time < 94)
    assert.ok(drifts >= 1)
    assert.deepEqual(drive(lane).p, p)
  })
test('Full throttle alone cannot win, barriers slow you and leave steering available', () => {
  const p = spawn(),
    r = spawn(true)
  for (let idx = 0; idx < 14000 && !r.done; idx++) {
    step(p, { throttle: true })
    step(r, ai(r, 1, 0, p))
    separate(p, r)
  }
  assert.ok(r.done && !p.done)
  assert.ok(p.impacts > 0 && p.speed > 0 && p.s < finish)
})

test('Neon Harbor has an early fork, a short technical yard, open quay and late tunnel', () => {
  Pass.selectTrack(2)
  try {
    assert.ok(Pass.commit < split && Pass.join < join)
    assert.ok(Pass.tunnelStart > Pass.join && Pass.tunnelEnd < finish)
    assert.ok(Pass.gates.length >= 4)
    const length = [0, 0]
    for (let s = Pass.commit; s < Pass.rejoin; s++) {
      for (const lane of [0, 1]) length[lane] += path(s, lane).scale
    }
    assert.ok(length[0] - length[1] > 150)
    const p = spawn()
    p.s = Pass.gates[2]
    assert.ok(path(p.s, 0).w > path(p.s, 1).w)
    assert.ok(Pass.cornerSpeed(p, 0, 1) < Pass.cornerSpeed(p, 0, 0) - 15)
    const stock = Pass.cornerSpeed(p, 0, 1)
    p.tune = Club.spec('tr33z', { parts: ['grip'] }).tune
    assert.ok(Pass.cornerSpeed(p, 0, 1) > stock)
    p.s -= 60
    p.speed = 54
    const early = Pass.braking(p, 1)
    p.tune = Club.spec('tr33z', { parts: ['grip', 'brake'] }).tune
    assert.ok(Pass.braking(p, 1) > early)
    for (let s = 2510; s <= 2850; s += 10) {
      assert.ok(Math.abs(path(s).k) < 0.00001)
      assert.ok(Math.abs(path(s).pitch) < 0.012)
    }
  } finally {
    Pass.selectTrack(0)
  }
})

test('The short box pulls harder at low speed and shifts earlier on every car', () => {
  for (const car of Club.cars) {
    const launch = (parts) => {
      const p = spawn()
      p.tune = Club.spec(car.id, { parts }).tune
      const start = Pass.powertrain(p)
      let up, hundred
      for (let i = 0; i < 420; i++) {
        step(p, { throttle: true, steering: ai(p).steering })
        assert.ok(p.rpm >= 940 && p.rpm <= 6800)
        if (p.gear === 2 && !up) {
          assert.ok(p.shift > 0.9)
          up = p.speed
        }
        if (p.speed * 3.6 >= 100 && !hundred) hundred = p.time
      }
      assert.ok(up && hundred)
      return { up, hundred, torque: start.torque }
    }
    const stock = launch([])
    const geared = launch(['gears'])
    assert.ok(geared.up < stock.up)
    assert.ok(geared.hundred < stock.hundred)
    assert.ok(geared.torque > stock.torque)
  }
})

test('A brake application ends boost and upgraded brakes shorten the stop', () => {
  function distance(parts) {
    const p = spawn()
    p.tune = Club.spec('tr33z', { parts }).tune
    p.speed = 100 / 3.6
    p.boost = 1
    for (let i = 0; i < 180 && p.speed > 0; i++) step(p, { brake: true })
    assert.equal(p.boost, 0)
    assert.equal(p.speed, 0)
    return p.s
  }
  assert.ok(distance(['brake']) < distance([]) - 0.6)
})
