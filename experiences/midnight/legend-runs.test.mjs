import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as THREE from 'three'
import './drive.js'
import './club.js'
import './lumen.js'
import './mastery.js'
import './legend-runs.js'
import { digitalDriver } from './digital-driver.mjs'

const { week, weekly, signature, begin } = LegendRuns
const monday = Date.UTC(2026, 11, 14)
const first = week(monday)
const lineup = Club.cars.map(({ id }) => id)
const cycle = Array.from({ length: 110 }, (_, i) => [0, 1, 2].map((leg) => weekly(first + i, leg)))
const circuit = new Map(cycle.flat().map((round) => [round.id + '/' + round.title, round]))

test('Monday UTC hands over a fixed three-road event across local date and year boundaries', () => {
  assert.equal(first, 2971)
  assert.equal(week(monday - 1), first - 1)
  assert.equal(week(Date.parse('2026-12-13T19:00:00-05:00')), first)
  assert.equal(week(Date.UTC(2026, 11, 20, 23, 59, 59, 999)), first)
  assert.equal(week(Date.UTC(2026, 11, 21)), first + 1)
  assert.equal(week(Date.UTC(2027, 0, 1)), first + 2)
  assert.equal(week(Date.UTC(2027, 0, 4)), first + 3)
  assert.deepEqual(
    cycle[0].map((r) => [r.id, r.track, r.title]),
    [
      ['tern', 2, 'Pier Pressure'],
      ['tern', 1, 'Mill Shift'],
      ['tern', 4, 'Dawn Patrol'],
    ]
  )
  assert.throws(() => weekly(1.5, 0))
  assert.throws(() => weekly(first, 3))
  assert.throws(() => weekly(first, -1))
  assert.throws(() => signature('constructor'))
  assert.throws(() => signature(['tern']))
})

test('Every stock car gets all five tracks in each position with two sets of objectives', () => {
  Pass.selectTrack(4)
  const distinct = new Set()
  for (const [i, rounds] of cycle.entries()) {
    assert.equal(new Set(rounds.map((r) => r.track)).size, 3)
    assert.equal(new Set(rounds.map((r) => r.id)).size, 1)
    assert.deepEqual(
      rounds.map((r) => r.leg),
      [0, 1, 2]
    )
    for (const r of rounds) {
      assert.deepEqual(r, weekly(i + first, r.leg))
      assert.deepEqual({ ...r, week: r.week - 110 }, weekly(r.week - 110, r.leg))
      distinct.add([r.id, r.leg, r.title].join('/'))
    }
  }
  assert.equal(distinct.size, 330)
  assert.equal(circuit.size, 110)
  assert.equal(new Set(lineup.map((id) => signature(id).title)).size, 11)
  const copy = signature('tern')
  copy.rule.seconds = 99
  assert.equal(signature('tern').rule.seconds, 19)
  assert.equal(Pass.track, 4)
})

// Only digital steering, throttle, brake and drift. Re-evaluate every 100 ms.
// A feasible run must earn Gold and the skill goal together without a rail hit.
function drive(spec, route, drift = true, releaseAt = 0.32) {
  Pass.selectTrack(spec.track)
  const race = begin(spec)
  const p = { ...Pass.spawn(), tune: Club.spec(spec.id).tune }
  const driver = digitalDriver(drift ? 10 : 1.5, { route, drift, releaseAt })
  while (!p.done && p.time < 150) {
    const before = p.s
    const u = driver(p)
    Pass.step(p, { ...u, drift: u.drift && !u.brake })
    race.step(p, before)
    if (Math.floor(p.time * 120) % 120 === 0) assert.ok(race.hint(p).length <= 16, race.hint(p))
  }
  assert.ok(p.done)
  const result = race.result(p)
  const targets = TrackMastery.targets[spec.id][spec.track]
  const grade = TrackMastery.grade(Math.floor(p.time * 100), targets)
  assert.doesNotMatch(result.stat, /undefined|Infinity|NaN/)
  return { ...result, grade, hits: p.impacts }
}
test('All 11 signatures and 110 weekly car and goal combinations can be driven cleanly at Gold pace', () => {
  for (const spec of [...lineup.map(signature), ...circuit.values()]) {
    const lanes = spec.rule.lane == null ? [1, 0] : [spec.rule.lane]
    const cleanGold = (lane, releaseAt) => {
      const { met, hits, grade } = drive(spec, lane, true, releaseAt)
      return met && hits === 0 && grade === 3
    }
    assert.ok(
      [0.32, 0.3].some((heat) => lanes.some((lane) => cleanGold(lane, heat))),
      spec.id + ' ' + spec.title
    )
  }
})
test('A shortcut cannot stamp a route-specific run. A fast clock alone cannot earn the skill goal', () => {
  for (const id of ['hammer', 'vesper', 'tern', 'relay']) {
    const spec = signature(id)
    const result = drive(spec, 1 - spec.rule.lane)
    assert.equal(result.stat, 'Wrong fork')
    assert.ok(!result.met)
  }
  for (const id of ['tr33z', 'rookery', 'specter', 'meridian', 'solstice'])
    assert.ok(!drive(signature(id), 1, false).met, id)
})

function fixture(spec, course) {
  Pass.selectTrack(spec.track)
  const p = Pass.spawn(),
    judge = begin(spec, course)
  const step = (s, data = {}) => {
    const before = p.s
    Object.assign(p, { s, time: p.time + Pass.dt }, data)
    judge.step(p, before)
  }
  const finish = () => {
    step(Pass.finish, { done: true })
    return judge.result(p)
  }
  return { step, finish, p, judge }
}
test('Speed traps use the crossing fraction then the HUD rounding, never the faster next tick', () => {
  function crossing(before, after) {
    const race = fixture(cycle[0][0])
    race.step(Club.pierStation - 0.25, { speed: before / 3.6 })
    race.step(Club.pierStation + 0.25, { speed: after / 3.6 })
    assert.ok(!race.judge.result(race.p).met, 'Finish is still required')
    return race.finish()
  }
  assert.deepEqual(crossing(233, 235.8), { met: false, stat: '234 km/h' })
  assert.deepEqual(crossing(236, 233.2), { met: true, stat: '235 km/h' })
})

test('A Yard rail hit invalidates the sector. An impact outside the timing lines does not', () => {
  function sector(seconds, impactAt) {
    const { step, finish } = fixture(signature('tern'))
    const impact = { impacts: 1 }
    step(990, impactAt === 'before' ? impact : {})
    step(Pass.commit, { time: 18, lane: 1 })
    step(1350, impactAt === 'during' ? impact : {})
    step(Pass.rejoin + 0.1, { time: 18 + seconds, ...(impactAt === 'outside' ? impact : {}) })
    step(2120, impactAt === 'after' ? impact : {})
    return finish()
  }
  assert.ok(sector(19, 'before').met)
  assert.ok(sector(19, 'outside').met)
  assert.ok(sector(19, 'after').met)
  assert.equal(sector(18, 'during').stat, 'Rail hit')
  assert.ok(!sector(19 + Pass.dt).met)
})
test('Six linked releases count as one chain. A second triple must start separately', () => {
  function attempt(links) {
    const { step, finish, p } = fixture(signature('tr33z'))
    for (const n of links) {
      step(p.s + 30, { heat: 0.4 })
      step(p.s + 1, { heat: 0, links: n })
    }
    return finish().met
  }
  assert.ok(!attempt([1, 2, 3, 4, 5, 6]))
  assert.ok(attempt([1, 2, 3, 1, 2, 3]))
})
test('The hold begins at dawn. Two short bursts or time in the tunnel cannot combine', () => {
  function run(bursts) {
    const { step, p, finish } = fixture(cycle[0][2])
    step(Pass.tunnelEnd - 610)
    const tick = (km) => step(p.s + 0.5, { speed: km / 3.6 })
    for (let i = 0; i < 1220; i++) tick(250)
    for (const ticks of bursts) {
      for (let i = 0; i < ticks; i++) tick(250)
      tick(210)
      tick(250)
    }
    step(Pass.finish - 1, { speed: 210 / 3.6 })
    return finish()
  }
  assert.equal(run([360, 360]).met, false)
  assert.equal(run([479]).met, false)
  assert.equal(run([480]).met, true)
})
test('Road equipment follows the survey, resets on retry and releases replaced geometry', (t) => {
  globalThis.THREE = THREE
  globalThis.INK = { surface: () => new THREE.Texture() }
  t.after(() => {
    delete globalThis.THREE
    delete globalThis.INK
  })
  const course = new THREE.Group()
  const trial = fixture(cycle[0][0], course)
  const rack = course.userData.legendSigns
  const lamp = rack.children.at(-1).material
  const initial = lamp.color.getHex()
  trial.step(Club.pierStation - 10, { speed: 70 })
  trial.step(Club.pierStation + 10, { speed: 70 })
  assert.notEqual(lamp.color.getHex(), initial)
  fixture(cycle[0][0], course)
  assert.equal(lamp, rack.children.at(-1).material)
  assert.equal(lamp.color.getHex(), initial)
  let releases = 0
  lamp.map.addEventListener('dispose', () => releases++)
  for (const spec of [...lineup.map(signature), ...circuit.values()]) {
    fixture(spec, course)
    assert.equal(course.children.length, 1)
    assert.ok(rack.children.length < 24)
    for (const mesh of rack.children) {
      assert.ok(mesh.position.toArray().every(Number.isFinite))
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite))
    }
  }
  assert.equal(releases, 1)
})
