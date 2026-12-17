import assert from 'node:assert/strict'
import test from 'node:test'
import './club.js'
import './drive.js'
import { digitalDriver } from './digital-driver.mjs'

test('Rookery breaks away on power, catches on opposite lock and links two drifts', () => {
  Pass.selectTrack(0)
  const factory = Club.spec('rookery', { parts: [] }).tune
  assert.equal(factory.rookery, true)
  for (const model of Club.cars) {
    if (model.id !== 'rookery') assert.ok(!model.base.rookery)
  }
  function run(tune) {
    const p = { ...Pass.spawn(), speed: 42, x: 0, tune }
    function steer(steering, drift, steps) {
      for (let i = 0; i < steps; i++) Pass.step(p, { throttle: true, steering, drift })
      return p.slide
    }
    const entry = steer(1, true, 47)
    const catchSlide = steer(-1, true, 16)
    steer(-1, false, 1)
    const exit = steer(-1, true, 51)
    steer(1, false, 1)
    assert.equal(p.bestLinks, 2)
    assert.ok(p.boost > 0)
    assert.equal(p.impacts, 0)
    return { entry, catchSlide, exit }
  }
  const coupe = run(factory)
  const control = run({ ...factory, rookery: false })
  assert.ok(coupe.entry > control.entry && coupe.catchSlide < control.catchSlide)
  const tires = run(Club.spec('rookery', { parts: ['grip'] }).tune)
  assert.ok(Math.abs(tires.exit) < Math.abs(coupe.exit))
})

test('On both Blackpine lines the restored brakes and tires recover time without costing chains', () => {
  Pass.selectTrack(1)
  function descent(route, parts) {
    const p = { ...Pass.spawn(), tune: Club.spec('rookery', { parts }).tune }
    const steer = digitalDriver(1.5, { route })
    while (!p.done && p.time < 150) Pass.step(p, steer(p))
    assert.equal(p.done, true)
    assert.equal(p.lane, route)
    assert.equal(p.impacts, 0)
    assert.ok(p.bestLinks >= 2)
    return p.time
  }
  for (const lane of [0, 1]) {
    assert.ok(descent(lane, ['grip', 'brake']) + 2 < descent(lane, []))
  }
})
