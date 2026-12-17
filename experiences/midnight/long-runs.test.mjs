import { test } from 'node:test'
import assert from 'node:assert/strict'
import './drive.js'
import './club.js'
import './racing.js'
import './long-runs.js'
import { wayPilot } from './way-pilot.mjs'
function run(chapter, leg, opts = {}) {
  const race = LongRuns.config(chapter, leg)
  Pass.selectTrack(race.track)
  const p = Pass.spawn(),
    r = Pass.spawn(true)
  p.tune = { ...race.car.tune }
  Racing.setup(r, race.level, p.tune, race.track)
  const journey = LongRuns.begin(race, p, r)
  const drive = wayPilot(race, opts)
  const hints = new Set()
  for (let t = 0; t < 16000; t++) {
    const before = p.s,
      other = r.s
    const u = drive(p)
    Pass.step(p, u)
    if (!race.solo) {
      Pass.step(r, Racing.rival(p, r, race.level, race.track))
      Pass.separate(p, r)
    }
    const result = journey.step(p, r, before, other)
    if (t % 12 === 0) hints.add(journey.hint(p))
    if (result) {
      assert.equal(result, journey.step(p, r, before, other))
      return { ...result, impacts: p.impacts, lane: p.lane, links: p.bestLinks, hints }
    }
  }
  throw Error('Driver did not reach the end')
}

test('Nine contract legs are winnable with stock loaners and keyboard controls', () => {
  const ids = new Set()
  for (const chapter of ['tern', 'relay', 'meridian']) {
    assert.deepEqual(
      LongRuns.events[chapter].map((e) => e.id),
      Club.trips[chapter]
    )
    const stock = Club.spec(chapter)
    for (let i = 0; i < 3; i++) {
      const race = LongRuns.config(chapter, i)
      ids.add(race.id)
      assert.deepEqual(race.car, stock)
      assert.equal(race.chapter, chapter)
      assert.equal(race.leg, i)
      assert.equal(race.solo, i !== 2)
      assert.ok(race.from >= 0 && race.to > race.from && race.to <= Pass.finish)
      const outcome = run(chapter, i)
      assert.equal(outcome.won, true, race.title + ' · ' + outcome.stat)
      assert.equal(outcome.impacts, 0, race.title)
      assert.ok(outcome.time > 0 && Number.isFinite(outcome.time))
      assert.ok([...outcome.hints].every((v) => v && v.length <= 20))
      if (i === 2) {
        assert.ok(outcome.margin > 0)
        assert.equal(outcome.rivalTime, null)
      }
      assert.deepEqual(Club.spec(chapter), stock)
    }
  }
  assert.equal(ids.size, 9)
  for (const bad of [
    ['__proto__', 1],
    ['tern', -1],
    ['relay', 1.5],
    ['meridian', 3],
  ])
    assert.throws(() => LongRuns.config(...bad))
})

test('The Tern can take either ferry route. Gate accuracy and the racing result both matter', () => {
  assert.ok(run('tern', 0, { drift: false }).won)
  assert.ok(!run('tern', 0, { aim: false }).won)
  const wide = run('tern', 2, { route: 0 })
  assert.ok(wide.won && wide.lane === 0)
  const missed = run('tern', 2, { aim: false })
  assert.ok(!missed.won && missed.margin > 0)
  const late = run('tern', 2, { drift: false })
  assert.ok(!late.won && late.margin < 0 && late.rivalTime < late.time)
  assert.match(late.stat, /6 \/ 6 tags/)
})

test('Yard Shift requires one charged exit in each bay. Boosting repeatedly in bay one cannot substitute for the others', () => {
  const way = run('tern', 1, { late: 1.5, releaseAt: 0.8 })
  assert.ok(way.won && way.lane === 1)
  for (let i = 1; i <= 3; i++) assert.ok(way.hints.has('Bay ' + i + ' · Release'))
  const wrong = run('tern', 1, { route: 0 })
  assert.ok(!wrong.won && wrong.lane === 0)
  assert.match(wrong.reason, /right/)
  const { p, advance } = trace('tern', 1)
  p.lane = 1
  for (const s of [1180, 1250, 1290, 1380, 1660, 1950]) {
    advance(s - 0.3, { heat: 0.5 })
    advance(s, { heat: 0, boost: 1 })
  }
  advance(1970, { heat: 0.5 })
  advance(1971, { heat: 0, boost: 0, impacts: 1 })
  const data = advance(2190)
  assert.equal(data.won, false)
  assert.match(data.stat, /1 \/ 3 bays/)
  assert.match(data.reason, /Bay 2/)
})

test('Lumen 03 and the GT share a rolling start. Each express crosses its own finish at the posted time', () => {
  for (const leg of [0, 1, 2]) {
    const { race, p } = trace('relay', leg)
    const train = (t) => LongRuns.train(race, t)
    assert.equal(p.speed, train(0).speed)
    assert.equal(train(0).front, p.s + 28)
    assert.ok(p.gear > 1)
    const end = race.schedule
    assert.equal(train(end).front, race.to)
    assert.ok(train(end - 0.001).front < race.to)
    assert.ok(train(end + 0.001).front > race.to)
    for (let t = 0.2; t < end; t += 0.19) {
      const speed = (train(t + 0.001).front - train(t - 0.001).front) / 0.002
      assert.ok(speed > 0 && Math.abs(speed - train(t).speed) < 1e-4)
    }
    assert.equal(run('relay', leg, { drift: false }).won, false)
  }
  const under = run('relay', 1, { route: 1 })
  assert.ok(!under.won && under.lane === 1)
  assert.match(under.reason, /left/)
  const { advance, race } = trace('relay', 2)
  const tooLate = advance(race.to, { time: race.schedule })
  assert.equal(tooLate.won, false)
  assert.ok(tooLate.margin > 0)
  assert.match(tooLate.reason, /Lumen/)
})

test('Night Express resolves same-tick passes at the line and refuses a dead heat', () => {
  const compare = (player, rival) => {
    const { race, p, r, run } = trace('relay', 2)
    p.s = r.s = race.to + 0.1
    p.time = r.time = 41
    return run.step(p, r, race.to - player, race.to - rival)
  }
  assert.ok(compare(0.1, 0.3).won)
  assert.ok(!compare(0.3, 0.1).won)
  assert.ok(!compare(0.1, 0.1).won)
})

test('First Light measures boost and speed at the tunnel mouth, not after it', () => {
  function exit(speed, boost) {
    const { advance, race } = trace('meridian', 0)
    advance(Pass.tunnelEnd - 0.1, { speed, boost })
    advance(Pass.tunnelEnd + 0.1)
    return advance(race.to, { speed: 80, boost: 1 })
  }
  assert.equal(exit(80, 0).won, false)
  assert.equal(exit(65, 1).won, false)
  assert.equal(exit(78, 0.35).won, true)
})

test('The clean coast time and Astra’s four-link finish can each be missed even by a fast driver', () => {
  assert.equal(trace('meridian', 1).advance(Pass.finish, { time: 23, impacts: 1 }).won, false)
  assert.equal(trace('meridian', 1).advance(Pass.finish, { time: 28, impacts: 0 }).won, false)
  const slow = run('meridian', 1, { drift: false })
  assert.ok(!slow.won && slow.impacts === 0)
  const short = run('meridian', 2, { releaseAt: 0.4 })
  assert.ok(!short.won && short.margin > 0 && short.links < 4)
  const { advance } = trace('meridian', 2)
  const full = advance(Pass.finish, { time: 60, bestLinks: 4 })
  assert.equal(full.time, 60)
  assert.equal(full.won, true)
})

// Direct crossing samples exercise boundary and tie cases. Every success
// in the main tour above uses the full 120 Hz driving model.
function trace(chapter, leg) {
  const race = LongRuns.config(chapter, leg)
  Pass.selectTrack(race.track)
  const p = Pass.spawn(),
    r = Pass.spawn(true)
  p.tune = { ...race.car.tune }
  Racing.setup(r, race.level, p.tune, race.track)
  const run = LongRuns.begin(race, p, r)
  function advance(s, sample = {}) {
    const before = p.s
    Object.assign(p, { s, time: p.time + Pass.dt }, sample)
    return run.step(p, r, before, r.s)
  }
  return { race, p, r, run, advance }
}
