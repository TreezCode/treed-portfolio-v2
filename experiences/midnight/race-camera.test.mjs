import test from 'node:test'
import assert from 'node:assert/strict'
import './drive.js'
import './race-camera.js'

const racer = (s, x = 2, lane = 0) => ({
  ...Pass.spawn(),
  s,
  x,
  lane,
  connected: true,
  speed: 60,
  time: 61,
})
test('the flag camera rolls out on real road after the finish, without extending the official time', () => {
  for (let road = 0; road < 5; road++) {
    Pass.selectTrack(road)
    const frozen = Object.freeze({ ...racer(Pass.finish), done: true, slide: 9, speed: 83 })
    let previous = Pass.finish
    for (const time of [0.01, 0.25, 0.5, 1, 2, 2.35, 4]) {
      const car = RaceCamera.coast(frozen, time)
      assert.ok(car.s > previous && car.s < 4400)
      assert.ok(Number.isFinite(Pass.path(car.s, car.lane, car.x).y))
      assert.ok(car.speed < frozen.speed && car.slide < frozen.slide)
      previous = car.s
    }
    assert.equal(frozen.time, 61)
    assert.equal(frozen.s, Pass.finish)
  }
})
test('follow a live driver, hold the subject through an overtake, switch and recover a connection', () => {
  Pass.selectTrack(3)
  const shot = RaceCamera.channel()
  const racers = [racer(2900), racer(2910, -1), { ...racer(3000), dnf: true }]
  assert.equal(shot.track(racers, 0.03).index, 1)
  racers[0].s = 2915
  assert.equal(shot.track(racers, 0.03).index, 1)
  shot.next()
  assert.equal(shot.track(racers, 0.03).index, 0)
  racers[0].connected = false
  assert.equal(shot.track(racers, 0.03).index, 1)
  racers[1].done = true
  assert.equal(shot.track(racers, 0.03), null)
  racers[0].connected = true
  racers[0].s = 3500
  const view = shot.track(racers, 0.03)
  assert.equal(view.count, 1)
  assert.equal(view.pose.s, 3500)
  racers[0].done = true
  assert.equal(shot.track(racers, 0.1), null)
})
test('the director clears the wheel on finish, keeps the final camera short and resets for a rematch', () => {
  const stage = { dataset: {} }
  const cast = { hidden: true, style: { getPropertyValue: () => '', setProperty() {} } }
  const swap = { hidden: true }
  const $ = (id) => ({ stage, cast, castNext: swap })[id]
  let releases = 0
  globalThis.Club = { tracks: [{ name: 'Sable Pass' }], getCar: () => ({ name: 'Vesper' }) }
  try {
    const director = RaceCamera.create({
      $,
      text() {},
      time: String,
      off: () => releases++,
      reduced: { matches: true },
    })
    const race = {
      track: 0,
      mode: 'live',
      car: { id: 'vesper' },
      opponents: [{ label: 'Ion', id: 'vesper' }],
    }
    const frame = {
      player: { ...racer(Pass.finish), done: true },
      finished: true,
      rivals: [racer(3900)],
    }
    director.update(race, frame, 0)
    director.update(race, frame, 0)
    assert.equal(releases, 1)
    assert.equal(stage.dataset.cameraCut, 'flag')
    assert.ok(director.delay() <= 850)
    director.reset()
    assert.equal(director.view, null)
    assert.equal(stage.dataset.cameraCut, undefined)
    assert.equal(cast.hidden, true)
    director.update(race, { ...frame, finished: false, dnf: true }, 0)
    assert.equal(stage.dataset.cameraCut, 'spectate')
    assert.equal(swap.hidden, true)
  } finally {
    delete globalThis.Club
  }
})
