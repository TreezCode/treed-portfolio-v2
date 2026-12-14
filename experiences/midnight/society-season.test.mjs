import assert from 'node:assert/strict'
import { test } from 'node:test'
import './club.js'

const C = globalThis.Club
const win = { done: true, won: true, impacts: 0, releases: 2, lane: 0 }
const second = { done: true, won: false, impacts: 1, releases: 0, lane: 1 }
const archive = (p) => JSON.parse(JSON.stringify({ version: 1, profile: p }))
const score = ({ you, rival }) => [you, rival]

function start() {
  const p = C.defaultProfile()
  assert.ok(C.purchase(p, 'tr33z'))
  return p
}

function settle(p, result, round = p.round) {
  const race = C.career(p, round)
  const receipt = C.finish(p, race, result)
  assert.ok(receipt, 'round ' + round)
  assert.deepEqual(C.standings(p, race.d), receipt.standings)
  assert.deepEqual(C.restore(archive(p)), p)
  assert.equal(C.finish(p, race, result), null)
  return receipt
}

test('The final settles a tied cup or a four-point deficit and a replay can only improve a leg', () => {
  const p = start()
  const table = () => score(C.standings(p, 0))
  assert.deepEqual(table(), [0, 0])
  settle(p, second)
  settle(p, second)
  assert.deepEqual(table(), [2, 6])
  assert.equal(settle(p, second).advanced, false)
  assert.deepEqual(table(), [2, 11])
  assert.ok(settle(p, win).trophy)
  assert.deepEqual(table(), [7, 6])
  assert.equal(settle(p, second, 2).trophy, false)
  assert.deepEqual(table(), [7, 6])
  settle(p, win, 0)
  assert.deepEqual(table(), [9, 4])
  settle(p, second, 0)
  assert.deepEqual(table(), [9, 4])
  assert.equal(p.round, 3)

  const tied = start()
  settle(tied, win)
  assert.deepEqual(score(settle(tied, second).standings), [4, 4])
  assert.deepEqual(score(settle(tied, win).standings), [9, 4])
  assert.deepEqual(score(C.standings(tied, 1)), [0, 0])
})

test('Apex signs on a clean loss, counts distinct legs and charges the quoted price in every garage', () => {
  const p = start()
  const clean = { ...second, impacts: 0 }
  const signed = settle(p, clean)
  assert.equal(signed.sponsor, 900)
  assert.ok(signed.mark && signed.standings.signed)
  assert.equal(signed.standings.count, 1)
  for (let i = 0; i < 3; i++) {
    const replay = settle(p, win, 0)
    assert.equal(replay.sponsor, 0)
    assert.equal(replay.mark, false)
    assert.equal(replay.standings.count, 1)
  }
  settle(p, clean)
  assert.equal(C.partPrice(p, 'grip'), 700)
  const perk = settle(p, clean)
  assert.ok(perk.perk)
  assert.equal(perk.standings.count, 3)
  assert.equal(perk.advanced, false)
  assert.equal(C.partPrice(p, 'grip'), 525)
  assert.equal(settle(p, win).perk, false)
  assert.ok(C.purchase(p, 'comet'))
  p.money = 524
  assert.equal(C.install(p, 'grip'), false)
  assert.equal(p.money, 524)
  p.money = 525
  assert.ok(C.install(p, 'grip'))
  assert.equal(p.money, 0)
  assert.equal(C.install(p, 'grip'), false)
  assert.equal(C.partPrice(start(), 'grip'), 700)
})

test('Five independent contracts survive Pro replays, import, First Keys and a returning champion', () => {
  const p = start()
  const cars = ['tr33z', 'comet', 'vesper', 'specter', 'solstice']
  const parts = ['grip', 'gears', 'engine', 'brake']
  const prices = [525, 675, 825, 375]
  const misses = [
    { impacts: 1 },
    { releases: 1 },
    {}, // No performance part until the first replay.
    { lane: 1 },
    {}, // Use the upgraded Specter first.
  ]
  for (const [d, id] of cars.entries()) {
    if (d === 4) assert.ok(C.install(p, 'gears'))
    else if (d > 0) assert.ok(C.purchase(p, id))
    const miss = settle(p, { ...win, ...misses[d] })
    assert.equal(miss.mark, false)
    assert.equal(miss.standings.count, 0)
    if (d === 2) assert.ok(C.install(p, 'brake'))
    if (d === 4) assert.ok(C.purchase(p, id))
    assert.ok(settle(p, win).sponsor > 0)
    const final = settle(p, win)
    assert.ok(final.trophy)
    assert.equal(final.standings.count, 2)
    assert.deepEqual(score(final.standings), [11, 2])
    assert.deepEqual(
      final.standings.legs.map((x) => x.mark),
      [false, true, true]
    )
    if (d === 4) assert.ok(!C.palette(p).includes(C.monarchPaint))
    p.pro = true
    const replay = settle(p, win, d * 3)
    assert.equal(replay.sponsor, 0)
    assert.ok(replay.proBonus && replay.mark && replay.perk)
    assert.ok(replay.standings.complete)
    const repeat = settle(p, win, d * 3)
    assert.equal(repeat.proBonus + repeat.bonus + repeat.sponsor, 0)
    assert.equal(repeat.perk, false)
    p.pro = false
    if (d < 4) assert.equal(C.partPrice(p, parts[d]), prices[d])
  }
  assert.ok(C.palette(p).includes(C.monarchPaint))
  p.garage[p.starter].paint = C.monarchPaint
  const before = structuredClone(p.season)
  for (const result of [second, win, win]) {
    const rematch = C.career(p)
    assert.equal(rematch.car.paint, C.monarchPaint)
    const receipt = settle(p, result)
    assert.equal(receipt.mark, false)
    assert.equal(receipt.perk, false)
    assert.deepEqual(p.season, before)
  }
  assert.equal(p.medal, true)
  assert.equal(C.restore(archive(p)).garage.tr33z.paint, C.monarchPaint)
})

test('Legacy cash stays paid, unknown heats split points and no unearned leg earns a discount', () => {
  const p = start()
  for (let leg = 0; leg < 3; leg++) settle(p, win)
  const old = archive(p)
  delete old.profile.season
  const migrated = C.restore(old)
  const table = C.standings(migrated, 0)
  assert.deepEqual(score(table), [9, 4])
  assert.deepEqual(
    table.legs.map((leg) => leg.legacy),
    [true, true, false]
  )
  assert.equal(table.signed, true)
  assert.equal(table.count, 0)
  assert.equal(C.partPrice(migrated, 'grip'), 700)
  for (const leg of [2, 1, 0]) {
    const replay = settle(migrated, win, leg)
    assert.equal(replay.sponsor, 0)
    assert.equal(replay.bonus, 0)
    assert.equal(replay.perk, leg === 0)
  }
  assert.deepEqual(score(C.standings(migrated, 0)), [11, 2])

  const corrupt = archive(start())
  corrupt.profile.races = 100
  corrupt.profile.contracts = [0, 1, 2, 3, 4]
  corrupt.profile.season = Array(500).fill({ won: true, mark: true })
  corrupt.profile.garage.tr33z.paint = C.monarchPaint
  const loaded = C.restore(corrupt)
  assert.deepEqual(loaded.season, Array(15).fill(null))
  assert.deepEqual(score(C.standings(loaded, 0)), [0, 0])
  assert.ok(!C.palette(loaded).includes(C.monarchPaint))
  assert.equal(loaded.garage.tr33z.paint, C.getCar('tr33z').paint)
  assert.equal(C.standings(loaded, 5), null)
  assert.equal(C.partPrice(loaded, 'unknown'), null)
  assert.equal(C.install(loaded, 'unknown'), false)
})
