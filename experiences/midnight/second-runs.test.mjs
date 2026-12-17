import { test } from 'node:test'
import assert from 'node:assert/strict'
import './drive.js'
import './club.js'
import './racing.js'
import './pine-run.js'
import './second-runs.js'
import { digitalDriver } from './digital-driver.mjs'
Pass.selectTrack(1)
function run(index, { part = 'brake', starter = null, late = 1.5, drift = true, route = 1 } = {}) {
  const race = SecondRuns.config(index, part, starter && Club.spec(starter))
  const p = Pass.spawn(),
    r = Pass.spawn(true)
  p.tune = { ...race.car.tune }
  const path = PineRun.begin(p.tune, !!race.from)
  Racing.setup(r, race.level, p.tune, race.track)
  const runner = SecondRuns.begin(race, p, r)
  const drive = digitalDriver(late, { route, drift })
  const sign = new Set()
  for (let t = 0; t < 17500; t++) {
    const prev = p.s,
      other = r.s,
      contacts = p.impacts
    const control = drive(p)
    Pass.step(p, control)
    if (!race.solo) {
      Pass.step(r, Racing.rival(p, r, race.level, race.track))
      Pass.separate(p, r)
    }
    path.step(p, control.brake, p.impacts !== contacts)
    const result = runner.step(p, r, prev, other, path)
    if (!(t % 12)) sign.add(runner.hint(p))
    if (result) {
      assert.equal(result, runner.step(p, r, prev, other, path))
      return { ...result, aiLane: r.lane, sign }
    }
  }
  throw Error('Did not reach finish')
}
test('Cold Start uses the mill descent and records the actual brake marker, clean exits and speed', () => {
  const race = SecondRuns.config(0)
  assert.equal(race.from, PineRun.start)
  assert.equal(race.to, PineRun.finish)
  assert.ok(race.solo)
  const pads = run(0)
  const tires = run(0, { part: 'grip' })
  for (const data of [pads, tires]) {
    assert.ok(data.won)
    assert.equal(data.corners.length, 2)
    assert.equal(data.brakeAt, data.corners[1].brakeAt)
    assert.ok(data.exit > 150)
    assert.ok(data.clean >= 1)
    assert.equal(data.margin, null)
    assert.equal(data.rivalTime, null)
  }
  assert.ok(pads.brakeAt + 10 < tires.brakeAt)
  assert.ok(tires.corners[1].limit > pads.corners[1].limit)
  assert.ok(tires.exit > pads.exit)
  const reckless = run(0, { late: Infinity })
  assert.equal(reckless.brakeAt, null)
  assert.equal(reckless.won, false)
})

test('The Other Line awards a pass only on Service. All three original starters can beat Vale there', () => {
  for (const starter of [null, 'tr33z', 'kestrel', 'hammer']) {
    const r = run(1, { starter })
    assert.ok(r.won && r.margin > 0, starter)
    assert.equal(r.lane, 1)
    assert.equal(r.aiLane, 0)
    assert.ok(r.sign.has('Service →'))
  }
  const wrong = run(1, { route: 0 })
  assert.ok(wrong.margin > 0)
  assert.equal(wrong.won, false)
  assert.match(wrong.reason, /right fork/)
  const late = run(1, { late: Infinity })
  assert.ok(!late.won && late.time > late.rivalTime && late.margin < 0)
})

test('A wet win needs speed and three clean pins in the same run. The road does not modify a garage car', () => {
  const before = Club.spec('rookery', { parts: ['grip', 'brake'] })
  const spec = structuredClone(before)
  const final = SecondRuns.config(2)
  assert.ok(final.car.tune.grip < spec.tune.grip)
  assert.ok(final.car.tune.trackPads && final.car.tune.sportTires)
  const starter = SecondRuns.config(1, 'grip', before)
  assert.notEqual(starter.car.tune, before.tune)
  assert.deepEqual(before, spec)
  const clean = run(2)
  assert.ok(clean.won && clean.clean >= 3 && clean.margin > 0)
  const rushed = run(2, { late: 3.5 })
  assert.ok(rushed.margin > 0 && rushed.clean < 3 && !rushed.won)
  const slow = run(2, { late: 0, drift: false })
  assert.ok(slow.clean >= 3 && slow.margin < 0 && !slow.won)
  assert.ok(!run(2, { late: Infinity }).won)
  assert.deepEqual(Club.spec('rookery', { parts: ['grip', 'brake'] }), spec)
})

test('The span uses both crossing fractions from the same tick and refuses a dead heat', () => {
  const judge = (before, rivalBefore) => {
    const race = SecondRuns.config(1)
    const p = Pass.spawn()
    const r = Pass.spawn(true)
    Racing.setup(r, race.level, race.car.tune, 1)
    const log = PineRun.begin(race.car.tune, true)
    const runner = SecondRuns.begin(race, p, r)
    p.s = r.s = race.to + 0.1
    p.time = r.time = 35
    p.lane = 1
    return runner.step(p, r, race.to - before, race.to - rivalBefore, log)
  }
  assert.ok(judge(0.1, 0.3).won)
  assert.ok(!judge(0.3, 0.1).won)
  assert.ok(!judge(0.1, 0.1).won)
})
