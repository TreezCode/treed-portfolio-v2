import { test } from 'node:test'
import assert from 'node:assert/strict'
import './drive.js'
import './club.js'
import './traffic.js'
import './racing.js'
import './close-pass.js'
import './afterburn.js'
import { digitalDriver } from './digital-driver.mjs'

const { Pass, Afterburn, Club, Racing, ClosePass, MotorField } = globalThis
test('Afterburn checks the chain and pass count independently. Events and profiles never share runs.', () => {
  const keys = new Set()
  for (const event of Afterburn.events) {
    for (let slot = 0; slot < 3; slot++) keys.add(Afterburn.key(slot, event))
    assert.equal(Afterburn.met(event, 0, 0), false)
    if (event.chain) assert.equal(Afterburn.met(event, event.chain - 1, 50), false)
    if (event.near) assert.equal(Afterburn.met(event, 50, event.near - 1), false)
    assert.ok(Afterburn.met(event, event.chain || 0, event.near || 0))
  }
  assert.equal(keys.size, 3 * Afterburn.events.length)
})

for (const event of Afterburn.events) {
  test(event.title + ' can be won with legal inputs while hitting the target', () => {
    const race = Afterburn.race(event)
    const garage = Club.defaultProfile()
    assert.equal(Club.finish(garage, race, { done: true, won: true }), null)
    assert.deepEqual(garage, Club.defaultProfile())
    Pass.selectTrack(race.track)
    const p = { ...Pass.spawn(), tune: race.car.tune }
    const r = Pass.spawn(true)
    Racing.setup(r, race.level, p.tune, race.track)
    const field = MotorField.create({ ...race, p, r })
    const driver = digitalDriver(event.id === 'redline' ? 2 : 1.5, {
      route: event.id === 'needlepoint' ? 0 : 1,
      releaseAt: event.id === 'redline' ? 0.24 : 0.32,
    })
    const reader = ClosePass.create()
    let near = 0
    for (let tick = 1; !p.done && tick <= 150 / Pass.dt; tick++) {
      field.step(driver(p))
      if (reader.observe(p, field, tick)) near++
    }
    assert.ok(p.done && [r, ...field.racers].every((car) => !car.done || car.time > p.time))
    assert.ok(Afterburn.met(event, p.bestLinks, near))
  })
}
