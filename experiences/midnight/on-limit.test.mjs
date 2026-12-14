import { test } from 'node:test'
import assert from 'node:assert/strict'
import { digitalDriver } from './digital-driver.mjs'
import './drive.js'
import './club.js'
import './pine-run.js'

const at = (build, s, speed) => ({
  ...Pass.spawn(),
  x: 0,
  s,
  speed,
  tune: PineRun.car('comet', build).tune,
})
const gas = { throttle: true }

test('Blackpine pressure needs a pedal, comes up faster on track pads and drops on release', () => {
  Pass.selectTrack(1)
  const a = at(0, 3100, 50),
    b = at(1, 3100, 50)
  for (let i = 0; i < 25; i++) {
    Pass.step(a, gas)
    Pass.step(b, gas)
    assert.equal(a.speed, b.speed)
    assert.equal(b.pressure, 0)
  }
  for (let i = 0; i < 30; i++) {
    Pass.step(a, { brake: true })
    Pass.step(b, { brake: true })
    assert.ok(b.pressure > a.pressure)
  }
  assert.ok(a.speed - b.speed > 3)
  Pass.step(b, gas)
  assert.equal(b.pressure, 0)
  const approaching = at(0, Pass.pins[2].start - 10, 59)
  assert.ok(approaching.speed > Pass.braking(approaching))
  Pass.step(approaching, gas)
  assert.equal(approaching.pressure, 0)
})

test('The Spillway warns before slip, sport tires move the limit, and a lift recovers grip', () => {
  Pass.selectTrack(1)
  const s = Pass.pins[3].apex
  const load = (build, km) => {
    const p = at(build, s, km / 3.6)
    const log = PineRun.begin(p.tune, true)
    log.step(p, false, false)
    Pass.step(p, gas)
    return { p, grip: log.note(p, Pass.braking(p)).grip }
  }
  assert.equal(load(0, 95).grip, 'free')
  assert.equal(load(0, 110).grip, 'edge')
  assert.equal(load(0, 110).p.scrub, 0)
  assert.ok(load(0, 125).p.scrub > 0)
  assert.equal(load(2, 125).p.scrub, 0)
  const ordinary = at(0, s, 34)
  const entering = { ...ordinary, scrub: 0.1 }
  Pass.step(ordinary, gas)
  Pass.step(entering, gas)
  assert.ok(ordinary.speed - entering.speed < 0.02)
  const heavy = at(0, s, 48)
  for (let i = 0; i < 12; i++) Pass.step(heavy, gas)
  assert.ok(heavy.scrub > 0.16)
  const release = { ...heavy, s: 3100 }
  const holding = { ...release }
  for (let i = 0; i < 30; i++) {
    Pass.step(release, {})
    Pass.step(holding, gas)
  }
  assert.ok(release.scrub < holding.scrub * 0.55)
})

test('Four opposite-side releases retain the link timer, boost bonus and a clean catch', () => {
  Pass.selectTrack(1)
  for (const build of [0, 1, 2, 3]) {
    const p = at(build, 3120, 45)
    let hits = 0
    for (const dir of [1, -1, 1, -1]) {
      for (let i = 0; i < 120 && p.heat < 0.3; i++)
        Pass.step(p, { ...gas, steering: dir, drift: true })
      const charge = p.heat
      assert.ok(charge >= 0.3)
      const prior = p.boost
      Pass.step(p, { ...gas, steering: -dir })
      hits++
      assert.equal(p.links, hits)
      assert.equal(p.linkTime, 2.5)
      assert.ok(
        Math.abs(p.boost - (Math.max(prior, 0.24 + charge * 1.52 + (hits - 1) * 0.065) - Pass.dt)) <
          1e-9
      )
      assert.equal(p.impacts, 0)
    }
    assert.equal(p.bestLinks, 4)
    assert.ok(p.speed > p.tune.cruise)
  }
})

test('Both branches of the descent keep the linked drift advantage across the entire stock roster', () => {
  Pass.selectTrack(1)
  for (const { id } of Club.cars)
    for (const route of [0, 1]) {
      const attempts = [false, true].map((drift) => {
        const driver = digitalDriver(1.5, { route, drift })
        const p = { ...Pass.spawn(), tune: Club.spec(id).tune }
        while (!p.done && p.time < 115) Pass.step(p, driver(p))
        assert.ok(p.done)
        assert.equal(p.lane, route)
        assert.equal(p.impacts, 0)
        return p
      })
      const [clean, linked] = attempts
      assert.ok(linked.bestLinks >= 2)
      assert.ok(linked.time + 2 < clean.time, id + ' on branch ' + route)
    }
})
