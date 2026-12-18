import assert from 'node:assert/strict'
import { test } from 'node:test'
import './drive.js'
import './club.js'
import './crew-kit.js'
import './lumen.js'
import './racing.js'
import './underground-runs.js'
import { digitalDriver } from './digital-driver.mjs'

const make = (index, previous, model = 'tern') =>
  UndergroundRuns.config(index, Club.spec(model), previous)

function start(race) {
  Pass.selectTrack(race.track)
  const p = Pass.spawn(),
    r = Pass.spawn(true)
  p.tune = { ...race.car.tune }
  Racing.setup(r, race.level, race.rivalTune, race.track)
  const duel = UndergroundRuns.begin(race, p, r)
  return { p, r, duel }
}

// A keyboard driver with a 100 ms reaction interval, through the same
// advancing sequence as the game. The two cars can make physical contact.
function raceToFlag(race, route, { drift = true, releaseAt = 0.32 } = {}) {
  const { p, r, duel } = start(race)
  const drive = digitalDriver(1.5, { route, drift, releaseAt })
  for (let tick = 0; tick < 120 * 140; tick++) {
    const before = p.s,
      rivalBefore = r.s
    Pass.step(p, drive(p))
    Pass.step(r, Racing.rival(p, r, race.level, race.track))
    Pass.separate(p, r)
    const slip = duel.step(p, r, before, rivalBefore)
    if (slip) {
      assert.equal(duel.step(p, r, before, rivalBefore), slip)
      assert.equal(slip.lane, route)
      assert.equal(slip.time, p.time)
      assert.equal(slip.impacts, p.impacts)
      assert.equal(slip.links, p.bestLinks)
      return slip
    }
  }
  throw Error('No finish in ' + race.title)
}

test('Previewing the ten invitations never changes the active track, garage or equipped parts', () => {
  Pass.selectTrack(3)
  assert.equal(new Set(UndergroundRuns.names).size, 10)
  for (const { id } of Club.cars) {
    const car = Club.spec(id, {
      paint: Club.paints[0],
      style: { livery: 3 },
      parts: Club.parts.map((part) => part.id),
      plate: 'HEAT',
    })
    const original = structuredClone(car)
    for (let i = 0; i < 10; i++) {
      const race = UndergroundRuns.config(i, car)
      assert.equal(race.track, Math.floor(i / 2))
      assert.equal(race.opponent, Club.rivals[race.track])
      assert.equal(race.title, UndergroundRuns.names[i])
      assert.equal(race.car.rating, 171)
      assert.deepEqual(race.car.tune, CrewKit.car(id, null, 'balanced').tune)
      assert.deepEqual(race.rivalTune, CrewKit.car(race.rivalCar, null, 'balanced').tune)
      assert.equal(race.car.plate, 'HEAT')
      assert.equal(race.car.paint, Club.paints[0])
      race.car.style.livery = 0
      assert.deepEqual(car, original)
      assert.equal(Pass.track, 3)
    }
  }
  assert.throws(() => make(10))
})

test('Rematches roll at the same speed. The rival commits to the lane from the first win', () => {
  for (let i = 1; i < 10; i += 2) {
    for (const lane of [0, 1]) {
      const race = make(i, lane)
      const { p, r } = start(race)
      assert.ok(p.speed > 0 && p.s === race.from && p.s < Pass.commit)
      assert.equal(p.speed, r.speed)
      assert.equal(p.s, r.s)
      assert.equal(r.driver.route, lane)
      assert.equal(r.driver.fixedRoute, true)
      assert.equal(p.gear, Pass.powertrain(p).gear)
      assert.equal(r.gear, Pass.powertrain(r).gear)
      assert.ok(r.driver.move.from < r.driver.move.until)
      assert.deepEqual(r.tune, race.rivalTune)
    }
  }
})

test('Every duel and both remembered forks can be won cleanly with a sponsor-length chain in every car', () => {
  for (const { id } of Club.cars) {
    for (let i = 0; i < 10; i++) {
      for (const previous of i % 2 ? [0, 1] : [undefined]) {
        const race = make(i, previous, id)
        const routes = i === 1 ? [1 - previous] : [1, 0]
        const qualify = (releaseAt) =>
          routes.some((route) => {
            const slip = raceToFlag(race, route, { releaseAt })
            return slip.won && slip.impacts === 0 && slip.links >= race.links
          })
        assert.ok([0.32, 0.27, 0.35, 0.245].some(qualify), [id, race.title, previous].join(' '))
      }
    }
  }
})

test('Every car can earn the final 6× stamp on at least three distinct invitations', () => {
  const goal = Club.voltageTargets[2]
  for (const { id } of Club.cars) {
    let qualified = 0
    for (let i = 0; i < 10 && qualified < 3; i++) {
      const race = make(i, i % 2 ? 1 : undefined, id)
      const routes = i === 1 ? [0] : [1, 0]
      const passes = (releaseAt) =>
        routes.some((route) => {
          const run = raceToFlag(race, route, { releaseAt })
          return run.won && !run.impacts && run.links >= goal
        })
      if ([0.245, 0.275, 0.235].some(passes)) qualified++
    }
    assert.equal(qualified, 3, id)
  }
})

test('The Voltage cue keeps the best chain without hiding the fork or a rival attack', () => {
  const race = { ...make(0), links: 5, partner: 'voltage' }
  const { p, duel } = start(race)
  p.bestLinks = 3
  assert.equal(duel.hint(p), 'Voltage 3/5')
  p.bestLinks = 5
  p.links = 0
  assert.equal(duel.hint(p), 'Voltage 5× ✓')
  p.s = Pass.split - 40
  assert.equal(duel.hint(p), 'Pip left')
  p.s = 2900
  assert.equal(duel.hint(p), 'Pip holds')
  p.s = 3500
  race.links = 0
  assert.equal(duel.hint(p), 'Beat Pip')
})

test('Pip checks the fork even when beaten. The late field can beat an unchained drive', () => {
  for (const previous of [0, 1]) {
    const race = make(1, previous)
    const slip = raceToFlag(race, previous)
    assert.ok(slip.first && !slip.won)
    assert.equal(slip.reason, race.objective)
  }
  for (const i of [4, 5, 6, 7, 8, 9]) {
    const slip = raceToFlag(make(i, 1), 1, { drift: false })
    assert.ok(!slip.first && !slip.won, UndergroundRuns.names[i])
    assert.ok(slip.rivalTime < slip.time)
  }
})

// Controlled crossings below isolate individual decisions from car pace.
function finish({ p, r, duel }) {
  const before = p.s
  p.s = Pass.finish
  p.time += 20
  const event = duel.step(p, r, before, r.s)
  assert.ok(event.first)
  return event
}

test('Only impacts between Mill Wheel and the end of Spillway fail the mill objective', () => {
  for (const hit of [Pass.pins[1].apex, Pass.pins[2].apex, Pass.pins[3].apex, 3200]) {
    const attempt = start(make(3))
    const { p, r, duel } = attempt
    p.s = hit
    p.impacts++
    duel.step(p, r, p.s - 0.42, r.s)
    const slip = finish(attempt)
    assert.equal(slip.won, hit < Pass.pins[2].start || hit > Pass.pins[3].end)
    assert.equal(slip.impacts, 1)
  }
})

test('Double Stamp resolves the pier within a tick, independently of who reaches the finish', () => {
  for (const ahead of [true, false]) {
    const attempt = start(make(5))
    const { p, r, duel } = attempt
    p.s = Club.pierStation + 0.25
    r.s = Club.pierStation + (ahead ? 0.1 : 0.4)
    p.time = r.time = 30
    duel.step(p, r, p.s - 0.5, r.s - 0.5)
    assert.equal(finish(attempt).won, ahead)
  }
})

test('A photo finish goes to the car crossing first within the same tick', () => {
  for (const closer of [true, false]) {
    const { p, r, duel } = start(make(0))
    p.s = Pass.finish - (closer ? 0.15 : 0.35)
    r.s = Pass.finish - 0.25
    p.speed = r.speed = 55
    const before = p.s,
      rivalBefore = r.s
    Pass.step(p, { throttle: true })
    Pass.step(r, { throttle: true })
    assert.equal(p.s, Pass.finish)
    assert.equal(r.s, Pass.finish)
    const slip = duel.step(p, r, before, rivalBefore)
    assert.equal(slip.won, closer)
    assert.match(slip.stat, /Photo finish/)
  }
})

test('The Meridian radar interpolates the speed at the bridge, before rounding to whole km/h', () => {
  for (const kmh of [249, 250]) {
    const attempt = start(make(7))
    const { p, r, duel } = attempt
    p.speed = (kmh - 1) / 3.6
    p.s = Lumen.gate - 0.25
    duel.step(p, r, p.s - 0.5, r.s)
    p.speed = (kmh + 1) / 3.6
    p.s += 0.5
    duel.step(p, r, p.s - 0.5, r.s)
    const slip = finish(attempt)
    assert.equal(slip.won, kmh === 250)
    assert.ok(slip.stat.startsWith(kmh + ' km/h'))
  }
})

test('The Last Word counts only linked releases after dawn, even if a longer chain started in the tunnel', () => {
  for (const clears of [false, true]) {
    const attempt = start(make(9))
    const { p, r, duel } = attempt
    p.s = Pass.tunnelEnd - 4
    p.links = p.bestLinks = 5
    function release() {
      p.heat = 0.32
      p.s += 0.5
      duel.step(p, r, p.s - 0.5, r.s)
      p.heat = 0
      p.s += 0.5
      p.links++
      p.bestLinks = Math.max(p.bestLinks, p.links)
      duel.step(p, r, p.s - 0.5, r.s)
    }
    release()
    p.s = Pass.tunnelEnd
    release()
    release()
    assert.equal(duel.hint(p), 'Chain 2/3')
    if (clears) release()
    p.links = 0
    p.s += 200
    duel.step(p, r, p.s - 0.5, r.s)
    if (!clears) assert.equal(duel.hint(p), 'Chain 0/3')
    const slip = finish(attempt)
    assert.equal(slip.won, clears)
  }
})
