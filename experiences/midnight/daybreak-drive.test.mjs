import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { test } from 'node:test'
import { digitalDriver } from './digital-driver.mjs'
import { referee } from './referee.mjs'
import './racing.js'

const track = 4
const traffic = 'rush'
const level = 5
const { dt, finish, spawn } = Pass
// Capture stations around the portal rather than assuming all drivers see it
// at the same time. Times in the log are seconds from green at 120 Hz.
const stations = [836, 1240, 1300, 1336, 1400, 1470, 1510, 2770, 2940, 3980, finish]
const output = new URL('../../output/playwright/daybreak/drive/', import.meta.url)

async function report(mode, runs) {
  if (!process.env.DAYBREAK_REPORT) return
  await mkdir(output, { recursive: true })
  await writeFile(new URL(mode + '.json', output), JSON.stringify(runs, null, 2) + '\n')
}

function measure(p, route, step, late = 1.5) {
  const input = digitalDriver(late, { route })
  const marks = []
  for (let tick = 0; !p.done && tick < 150 / dt; tick++) {
    const previous = p.s
    step(input(p), tick)
    assert.ok(p.s >= previous && p.s - previous < 1, 'forward movement within one tick')
    if (p.s >= stations[marks.length]) {
      marks.push({
        station: stations[marks.length],
        seconds: +p.time.toFixed(4),
        kmh: Math.round(p.speed * 3.6),
      })
    }
  }
  assert.equal(p.done, true)
  assert.equal(p.impacts, 0)
  assert.equal(p.lane, route)
  assert.equal(marks.length, stations.length)
  return { route, marks, hundredths: Math.floor(p.time * 100) }
}

test('Sunbreak time trials retain both lines and reproduce the coast run in a ghost', async () => {
  Pass.selectTrack(track)
  assert.equal(Pass.tunnelStart, stations[0])
  assert.equal(Pass.tunnelEnd, stations[3])
  const runs = []
  for (const { id } of Club.cars) {
    for (const route of [0, 1]) {
      const car = { ...spawn(), tune: Club.spec(id).tune }
      const tape = GhostTape.record(track, id)
      const result = measure(car, route, (control) => {
        tape.push(control)
        Pass.step(car, control)
      })
      assert.equal(GhostTape.read(tape.finish()).time, car.time)
      // Both choices enter the same tunnel before the split. The exotic
      // should be able to use its last gear coming out and at the finish.
      if (id === 'solstice') {
        for (const mark of result.marks.filter((m) => m.station === 1400 || m.station === finish))
          assert.ok(mark.kmh >= 0.95 * car.tune.top * 3.6)
      }
      runs.push({ id, ...result })
    }
  }
  await report('clear', runs)
})

test('A stock Solstice can break a minute by either road without touching a rail', async () => {
  Pass.selectTrack(track)
  for (const route of [0, 1]) {
    const car = { ...spawn(), tune: Club.spec('solstice').tune }
    const tape = GhostTape.record(track, 'solstice')
    // Later braking on each route, with the same 100 ms keyboard decisions.
    const result = measure(
      car,
      route,
      (control) => {
        tape.push(control)
        Pass.step(car, control)
        assert.ok(Pass.path(car.s, car.lane).w - Math.abs(car.x) > 1.19)
      },
      route ? 13.2 : 11.85
    )
    const ghost = tape.finish()
    assert.ok(result.hundredths < 6000)
    assert.equal(GhostTape.read(ghost).time, car.time)
    await report('solstice-' + (route ? 'service' : 'ridge'), ghost)
  }
})

test('Sunbreak Rush keeps a four-car Apex field on the road through both routes', async () => {
  Pass.selectTrack(track)
  const runs = []
  for (const { id } of Club.cars) {
    for (const route of [0, 1]) {
      const p = { ...spawn(), tune: Club.spec(id).tune }
      const r = spawn(true)
      Racing.setup(r, level, p.tune, track)
      const field = MotorField.create({ p, r, level, track, traffic, grid: true })
      const rivals = [r, ...field.racers]
      const result = measure(p, route, (control) => field.step(control))
      for (let n = 0; n < 150 / dt && rivals.some((a) => !a.done); n++) field.step({})
      assert.equal(rivals.length, 3)
      assert.ok(rivals.every((a) => a.done && !a.impacts))
      assert.ok(field.passes > 0)
      assert.ok(field.hits + field.passes <= field.cars.length)
      runs.push({ id, ...result, passes: field.passes, hits: field.hits })
    }
  }
  await report('apex-rush', runs)
})

test('Race Night reproduces mixed Sunbreak Rush finishes after drivers swap routes', async () => {
  const cars = ['solstice', 'tr33z', 'vesper', 'specter']
  const room = referee(cars.length)
  const runs = []
  let now = 0
  for (const swap of [0, 1]) {
    cars.forEach((_, seat) => room.ready(seat, now, { cars, track, traffic }))
    const { players, startAt, round } = room.snapshot(now)
    const field = MotorField.live(track, traffic)
    const tapes = players.map(({ car }, seat) => {
      let codes = ''
      const result = measure(car, (seat + swap) % 2, (control, tick) => {
        codes += GhostTape.encode(control)
        field.step(car, control, tick)
      })
      assert.ok(car.livePasses > 0)
      runs.push({ id: cars[seat], ...result, passes: car.livePasses, hits: car.liveHits })
      return codes
    })
    // Send only controls to the referee. Each batch spans 100 ms.
    const ticks = Math.max(...tapes.map((t) => t.length))
    for (let tick = 0; tick < ticks; tick += 12) {
      now = startAt + (tick + 12) * dt * 1000 + 30
      tapes.forEach((tape, seat) => {
        const codes = tape.slice(tick, tick + 12)
        if (codes) assert.ok(room.input(seat, round, tick, codes, now))
      })
    }
    const result = room.snapshot(now)
    assert.equal(result.phase, 'result')
    assert.deepEqual(
      result.players.map((a) => a.car),
      players.map((a) => a.car)
    )
  }
  await report('live-rush', runs)
})
