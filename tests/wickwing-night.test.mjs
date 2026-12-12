import assert from 'node:assert/strict'
import test from 'node:test'
import { Flight } from '../src/components/wickwing/flight.ts'
import {
  todayKey,
  nightCourse,
  nightRecords,
  saveBest,
  parseChallenge,
  challengePath,
} from '../src/components/wickwing/night.ts'

const key = 'v1-2026-12-12'
const date = nightCourse(key)
const idle = { x: 0, y: 0 }
const tick = (game, target = null) => game.step(1 / 120, target, idle)

test('UTC rollover leaves versioned links playable and ignores invalid dates and scores', () => {
  assert.equal(todayKey(new Date('2026-12-11T19:00:00-05:00')), key)
  assert.equal(todayKey(new Date('2026-12-11T18:59:59-05:00')), 'v1-2026-12-11')
  const path = challengePath(key, 2150)
  assert.deepEqual(parseChallenge(new URL(path, 'https://buildwithtreez.com').search), {
    key,
    score: 2150,
  })
  for (const raw of ['v1-2026-02-29', 'v1-2026-12-32', 'v2-2026-12-12', 'invalid', ''])
    assert.equal(parseChallenge('?flight=' + raw), null)
  assert.deepEqual(parseChallenge('?flight=' + key + '&score=1e8'), { key, score: null })
})
test('the v1 course and score have stable reference values, including through a resize', () => {
  assert.equal(date.seed, 486176168)
  assert.deepEqual(
    date.lamps.map((l) => [Math.round(l.x), Math.round(l.y)]),
    [
      [186, 181],
      [716, 162],
      [749, 459],
      [184, 505],
    ]
  )
  assert.notDeepEqual(date.lamps, nightCourse('v1-2026-12-13').lamps)
  const phone = new Flight(1, 410, true, date)
  const desktop = new Flight(3, 1440, false, nightCourse(key))
  assert.equal(phone.calm, false)
  assert.deepEqual(phone, desktop)
  for (let frame = 0; frame < 7200; frame++) {
    if (frame === 900) phone.resize(874)
    const target = {
      ...(phone.carrying >= 3 ? phone.bonusLamp : (phone.motes[0] ?? phone.bonusLamp)),
    }
    if (frame % 535 === 0) {
      phone.pulse()
      desktop.pulse()
    }
    tick(phone, target)
    tick(desktop, target)
    if (frame === 7198) assert.equal(phone.phase, 'flying')
  }
  assert.deepEqual(phone, desktop)
  assert.equal(phone.phase, 'complete')
  assert.ok(phone.total >= 4)
  assert.ok(phone.route.length >= 475)
  assert.equal(phone.clock, 60)
  assert.equal(phone.pulse(), false)
  const points = phone.points
  tick(phone)
  assert.equal(points, phone.points)
})
test('strikes cost fireflies without ending a timed flight early', () => {
  const game = new Flight(3, 960, false, date)
  for (let i = 0; i < 7200; i++) tick(game)
  assert.equal(game.points, 0)
  assert.equal(game.clock, 60)
  assert.equal(game.phase, 'complete')
  assert.ok(game.protectedUntil > 0)
  assert.equal(game.stars, 0)
})
test('the opening double lantern pays 100 per firefly and a 200 completion bonus, then moves', () => {
  const game = new Flight(3, 960, false, date)
  const lamp = game.bonusLamp
  game.pulse()
  for (let i = 0; i < 200 && game.lit === 0; i++) tick(game, lamp)
  assert.equal(game.points, 700)
  assert.equal(game.lit, 1)
  assert.notEqual(game.bonusLamp, lamp)
})
test('daily records are validated, keep the best for each date and omit the player route', () => {
  const another = 'v1-2026-12-13'
  let records = saveBest({}, key, { score: 2150, lit: 3 })
  records = saveBest(records, another, { score: 750, lit: 1 })
  records = saveBest(records, key, { score: 50, lit: 0 })
  assert.equal(records[key].score, 2150)
  assert.equal(records[another].score, 750)
  assert.deepEqual(nightRecords('oops'), {})
  assert.deepEqual(
    nightRecords(
      JSON.stringify({
        ...records,
        broken: true,
        [key]: { ...records[key], route: [{ x: 3, y: 7 }] },
      })
    ),
    records
  )
})
