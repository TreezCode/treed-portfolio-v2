import test from 'node:test'
import assert from 'node:assert/strict'
import './club.js'
import './society.js'
import './drive.js'
import { digitalDriver } from './digital-driver.mjs'

const victory = { done: true, won: true, impacts: 0, lane: 0, links: 5 }
function driver(round = 0, starter = 'tr33z') {
  const p = Club.defaultProfile()
  assert.ok(Club.purchase(p, starter))
  if (round) {
    p.wins = p.races = p.round = round
    p.money = 100000
  }
  return p
}

test('Rookie money buys a Velt, or a Pax and parts, with all three starters', () => {
  for (const starter of ['hammer', 'kestrel', 'tr33z']) {
    const p = driver(0, starter)
    assert.equal(Club.purchase(p, 'velt'), false)
    // Even without an Apex bonus, three wins cover both stock options.
    while (p.round < 3)
      assert.ok(Club.finish(p, Club.career(p), { ...victory, impacts: 1 }).advanced)
    for (const id of ['velt', 'pax']) {
      const copy = structuredClone(p)
      assert.ok(Club.purchase(copy, id))
      assert.equal(copy.money, p.money - Club.getCar(id).price)
      assert.ok(copy.garage[starter])
      assert.equal(Club.purchase(copy, id), false)
      if (id === 'pax') {
        assert.equal(Club.career(copy).eligible, false)
        assert.ok(Club.fitUpgrade(copy, 'turbo'))
      }
      assert.ok(Club.career(copy).eligible)
    }
    assert.ok(Club.fitUpgrade(p, 'engine'))
    assert.ok(Club.career(p).eligible)
  }
})

test('Used inventory opens in three waves. Previews cannot charge money or award certification', () => {
  assert.equal(Club.cars.length, 11)
  assert.equal(Club.roster.length, 16)
  for (const { id, division } of Club.usedCars) {
    const p = driver(division * 3 - 1)
    const before = structuredClone(p)
    assert.equal(Club.purchase(p, id), false)
    for (let s = 0; s < 4; s++) assert.ok(Club.projectSpec(id, s))
    assert.equal(Club.certify(p, id, 2, 15, 0), false)
    assert.deepEqual(p, before)
    p.round++
    assert.ok(Club.purchase(p, id))
    assert.ok(Club.validBuilds(p))
    assert.equal(Club.raceNightCar(id, true), false)
  }
  assert.equal(Club.projectSpec('velt', 4), null)
})

test('A quote includes only missing parts and respects rank, budget and contact', () => {
  const p = driver(3)
  Club.purchase(p, 'velt')
  const start = Club.buildCost(p, 'velt', 3)
  assert.equal(start, 75626)
  const initial = Club.upgrade(p, 'velt', 'turbo')
  p.money = initial.price - 1
  assert.equal(Club.fitUpgrade(p, 'turbo'), false)
  assert.equal(Club.buildCost(p, 'velt', 3), start)
  p.money++
  assert.ok(Club.fitUpgrade(p, 'turbo'))
  assert.equal(p.money, 0)
  assert.deepEqual(Club.builtSpec(p), initial.preview)
  assert.equal(Club.buildCost(p, 'velt', 3), start - initial.price)
  p.money = 50000
  assert.equal(Club.fitUpgrade(p, 'turbo'), false)
  p.round = 6
  assert.ok(Club.fitUpgrade(p, 'turbo'))
  assert.equal(Club.fitUpgrade(p, 'turbo'), false)
  p.round = 9
  assert.equal(Club.fitUpgrade(p, 'turbo'), false)
  const limit = Club.worksTarget('velt', 2)
  for (const [road, time, hits] of [
    [2, limit, 1],
    [2, limit + 0.001, 0],
    [2, NaN, 0],
    [2, 0, 0],
    [3, 15, 0],
  ]) {
    assert.equal(Club.certify(p, 'velt', road, time, hits), false)
  }
  assert.equal(Club.vinyl(p, 7), false)
  assert.ok(Club.certify(p, 'velt', 2, limit, 0))
  assert.ok(Club.vinyl(p, 7))
  assert.equal(Club.certify(p, 'velt', 2, limit, 0), false)
  assert.ok(Club.fitUpgrade(p, 'turbo'))
  assert.equal(Club.fitUpgrade(p, 'turbo'), false)
  assert.equal(Club.partLevel(p, 'velt', 'turbo'), 3)
  assert.equal(Club.certified(p, p.starter), false)
})

test('Every upgrade preview matches its fitted car and every full project matches the dealer loan', () => {
  for (const { id } of [...Club.cars.slice(0, 7), ...Club.usedCars]) {
    const p = driver(12)
    if (p.starter !== id) assert.ok(Club.purchase(p, id))
    p.money = 100000
    const quote = Club.buildCost(p, id, 3)
    assert.ok(Club.certify(p, id, 2, 14, 0))
    for (let stage = 1; stage <= 3; stage++) {
      for (const part of Club.buildParts) {
        const item = Club.upgrade(p, id, part.id)
        assert.equal(item.next, stage)
        assert.ok(item.canBuy)
        assert.notDeepEqual(item.preview.tune, item.current.tune, id + ' ' + part.id)
        assert.ok(Club.fitUpgrade(p, part.id))
        assert.deepEqual(Club.builtSpec(p).tune, item.preview.tune)
      }
      assert.deepEqual(Club.builtSpec(p).tune, Club.projectSpec(id, stage).tune)
      assert.equal(Club.buildCost(p, id, stage), 0)
    }
    assert.equal(p.money, 100000 - quote)
    assert.ok(Club.validBuilds(p))
  }
  const pax = Club.projectSpec('pax', 3).tune
  assert.ok(pax.power > Club.projectSpec('solstice', 3).tune.power)
  assert.ok(pax.grip < Club.projectSpec('pax', 2).tune.grip)
  assert.ok(pax.braking < Club.projectSpec('pax', 2).tune.braking)
})

test('One pass through Career funds a complete sleeper instead of a second flagship', () => {
  const p = driver()
  for (let i = 0; i <= 14; i++) {
    assert.equal(p.round, i)
    if (i === 3) {
      assert.ok(Club.purchase(p, 'velt'))
      assert.ok(Club.buildCost(p, 'velt', 3) < 75626)
    }
    if (i === 9) assert.ok(Club.certify(p, 'velt', 1, 25, 0))
    const stage = Math.min(3, Club.rank(p))
    for (let j = 0; j < stage; j++)
      for (const part of Club.buildParts)
        if (Club.partLevel(p, p.selected, part.id) < stage) Club.fitUpgrade(p, part.id)
    if (i === 12) {
      assert.equal(Club.buildCost(p, 'velt', 3), 0)
      assert.ok(p.money < Club.getCar('solstice').price)
    }
    const race = Club.career(p)
    assert.ok(race.eligible)
    if (i === 14) assert.match(Society.line(p, race), /Velt S4/)
    const receipt = Club.finish(p, race, victory)
    assert.ok(receipt.advanced)
    Society.record(p, race, { merge: 32, lane: 0, rivalMerge: 33 }, receipt)
  }
  assert.ok(Club.standings(p, 4).complete)
  const saved = Club.restore({ version: 1, profile: p })
  assert.equal(saved.homecoming.finalCar, 'velt')
  assert.match(Society.invitation(saved.homecoming), /Velt S4/)
  const rematch = Club.career(saved)
  assert.equal(rematch.car.id, 'tr33z')
  assert.deepEqual(rematch.car.tune, Club.spec('tr33z').tune)
  assert.ok(Club.finish(saved, rematch, victory).advanced)
  assert.ok(saved.medal)
})

test('Both Works roads are reachable cleanly with Stage II, across all sixteen cars', () => {
  for (const { id } of Club.roster)
    for (const road of [1, 2]) {
      Pass.selectTrack(road)
      const target = Club.worksTarget(id, road)
      const finish = road === 1 ? 1460 : 1000
      for (const stage of [0, 2]) {
        const p = { ...Pass.spawn(), x: 0, tune: Club.projectSpec(id, stage).tune }
        const drive = digitalDriver(1.2)
        while (p.s < finish && p.time < 40) Pass.step(p, drive(p))
        assert.equal(p.impacts, 0)
        assert.equal(p.time < target, stage === 2, id + ' on ' + road + ' at stage ' + stage)
      }
    }
})
