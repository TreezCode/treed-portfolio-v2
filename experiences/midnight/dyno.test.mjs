import assert from 'node:assert/strict'
import { test } from 'node:test'
import './drive.js'
import './club.js'
import './dyno.js'

test('A Sable test restores the active race, even if the launch cannot complete', () => {
  Pass.selectTrack(2)
  try {
    const yard = () => [Pass.track, Pass.commit, Pass.gates, Pass.path(1492, 1)]
    const before = yard()
    const spec = Club.spec('tr33z')
    const result = Dyno.measure(spec)
    assert.deepEqual(yard(), before)
    assert.throws(() => Dyno.measure({ ...spec, tune: { ...spec.tune, power: 0 } }))
    assert.deepEqual(yard(), before)
    // A workshop renderer can consume or reorder its copy of the shift markers.
    result.shifts.pop()
    assert.equal(Dyno.measure(spec).shifts.length, 5)
  } finally {
    Pass.selectTrack(0)
  }
})

test('Every tune agrees with Sable physics, including the last boosted upshift', () => {
  for (const car of Club.cars) {
    for (let mask = 0; mask < 1 << Club.parts.length; mask++) {
      const parts = Club.parts.filter((_, i) => mask & (1 << i)).map((part) => part.id)
      const spec = Club.spec(car.id, { parts })
      const tune = Object.freeze(spec.tune)
      const result = Dyno.measure(Object.freeze(spec))
      const player = { ...Pass.spawn(), tune }
      const stop = { ...Pass.spawn(), tune, speed: 100 / 3.6 }
      for (let tick = 0; tick < 480; tick++) {
        if (player.speed * 3.6 < 100) Pass.step(player, { throttle: true })
        if (stop.speed > 0) Pass.step(stop, { brake: true })
      }
      assert.ok(result.launch <= player.time && result.launch > player.time - Pass.dt)
      assert.equal(stop.speed, 0)
      assert.equal(result.stop, stop.s)
      assert.equal(result.corner, 3.6 * Pass.cornerSpeed({ ...player, s: 2990 }))
      assert.equal(result.cruise, 3.6 * tune.cruise)
      assert.equal(result.boost, 3.6 * tune.top)
      assert.equal(result.rating, spec.rating)
      assert.equal(result.shifts.length, 5)
      result.shifts.forEach((kmh, i) => {
        const probe = (delta) =>
          Pass.powertrain({ tune, gear: i + 1, speed: (kmh + delta) / 3.6 }).gear
        assert.equal(probe(-0.001), i + 1)
        assert.equal(probe(0.001), i + 2)
      })
      for (const part of parts) {
        const prior = Dyno.measure(Club.spec(car.id, { parts: parts.filter((id) => id !== part) }))
        assert.ok(result.rating > prior.rating)
        if (part === 'brake') assert.ok(result.stop < prior.stop)
        if (part === 'grip') assert.ok(result.corner > prior.corner)
        if (part === 'engine' || part === 'gears') assert.ok(result.launch < prior.launch)
        if (part === 'gears') assert.ok(result.shifts.every((kmh, i) => kmh < prior.shifts[i]))
      }
    }
  }
})
