import assert from 'node:assert/strict'
import { test } from 'node:test'
import './club.js'

const {
  cars,
  parts,
  paints,
  cups,
  defaultProfile,
  restore,
  spec,
  purchase,
  install,
  rank,
  career,
  finish,
} = globalThis.Club

const starters = cars.filter((car) => car.division === 0)
const save = (p) => JSON.parse(JSON.stringify({ version: 1, profile: p }))
const win = { done: true, won: true, impacts: 0, links: 3, lane: 0 }
const loss = { done: true, won: false, impacts: 2, links: 0, lane: 1 }

function enter(id) {
  const p = defaultProfile()
  assert.equal(p.money, 5000)
  assert.equal(career(p), null)
  assert.ok(purchase(p, id))
  return p
}

// A completed race may pay once. Watching it again or opening the results
// panel repeatedly must leave both the garage and the wallet alone.
function complete(p, result, round = p.round) {
  const race = career(p, round)
  assert.ok(race?.eligible, 'could not enter round ' + round + ' in ' + p.selected)
  const { money, races, wins } = p
  const receipt = finish(p, race, result)
  assert.ok(receipt)
  assert.equal(receipt.payout, Math.round(race.cup.purse * (result.won ? 1 : 0.55)))
  assert.equal(
    receipt.amount,
    receipt.payout + receipt.sponsor + receipt.bonus + receipt.dockBonus + receipt.proBonus
  )
  assert.equal(p.money, money + receipt.amount)
  assert.equal(p.races, races + 1)
  assert.equal(p.wins, wins + Number(result.won))
  const after = structuredClone(p)
  assert.equal(finish(p, race, result), null)
  assert.deepEqual(p, after)
  return receipt
}

for (const starter of starters) {
  test(
    starter.name + ' can buy every division car, sign every sponsor and win the stock rematch',
    () => {
      let p = enter(starter.id)
      assert.equal(p.money, 5000 - starter.price)
      assert.ok(install(p, 'engine'))
      p.garage[starter.id].paint = paints[4]
      for (const [division, cup] of cups.entries()) {
        assert.equal(rank(p), division)
        if (division) assert.ok(purchase(p, cars.find((c) => c.division === division).id))
        if (division === 2) assert.ok(install(p, 'brake'))
        for (const [leg, track] of cup.rounds.entries()) {
          const race = career(p)
          assert.equal(race.track, track)
          assert.equal(race.leg, leg)
          assert.equal(race.final, leg === 2)
          assert.ok(race.car.rating >= race.target)
          const award = complete(p, win)
          assert.equal(award.advanced, true)
          assert.equal(award.trophy, leg === 2)
          assert.equal(award.bonus, leg === 2 ? cup.purse : 0)
          assert.equal(award.sponsor, leg === 0 ? Math.round(cup.purse * 0.6) : 0)
          const loaded = restore(save(p))
          assert.deepEqual(loaded, p)
          p = loaded
        }
      }
      assert.equal(p.races, 15)
      assert.deepEqual(p.contracts, [0, 1, 2, 3, 4])
      assert.equal(p.selected, 'solstice')
      const before = structuredClone(p.garage)
      const rematch = career(p)
      assert.equal(rematch.rematch, true)
      assert.equal(rematch.track, 0)
      assert.equal(rematch.level, 4)
      assert.deepEqual(rematch.car.tune, spec(starter.id).tune)
      assert.equal(rematch.car.paint, p.garage[starter.id].paint)
      assert.equal(complete(p, loss).advanced, false)
      assert.equal(p.medal, false)
      assert.equal(complete(p, win).advanced, true)
      assert.equal(restore(save(p)).medal, true)
      const repeat = complete(p, win)
      assert.equal(repeat.advanced, false)
      assert.equal(repeat.trophy, false)
      assert.equal(repeat.bonus + repeat.sponsor, 0)
      assert.equal(p.round, 15)
      assert.deepEqual(p.garage, before)
      assert.equal(p.selected, 'solstice')
    }
  )
}

test('Losses pay, finals require a win and replaying a cup cannot award another trophy', () => {
  const p = enter('hammer')
  assert.ok(install(p, 'engine'))
  assert.equal(p.money, 0)
  assert.equal(install(p, 'brake'), false)
  assert.equal(career(p, 1), null)
  assert.ok(complete(p, loss).advanced)
  assert.ok(complete(p, loss).advanced)
  const second = complete(p, loss)
  assert.equal(second.payout, 825)
  assert.equal(second.bonus + second.sponsor, 0)
  assert.equal(second.advanced, false)
  assert.equal(p.round, 2)
  assert.equal(purchase(p, 'comet'), false)
  assert.ok(complete(p, win).trophy)
  assert.equal(p.round, 3)
  const replay = complete(p, win, 2)
  assert.equal(replay.advanced, false)
  assert.equal(replay.bonus + replay.sponsor, 0)
  assert.equal(p.round, 3)
})

test('A driver who spends heavily can recover from missed contracts using earlier races', () => {
  for (const { id } of starters) {
    const p = enter(id)
    for (const part of parts) install(p, part.id)
    let repeats = 0
    for (const [division] of cups.entries()) {
      if (division) {
        const next = cars.find((car) => car.division === division)
        // Run the most recent unlocked cup in the current car. Even a loss
        // funds a recovery without a profile reset or a gift of extra cash.
        while (p.money < next.price) {
          assert.ok(++repeats <= 40)
          const paid = complete(p, loss, p.round - 1)
          assert.equal(paid.advanced, false)
        }
        assert.ok(purchase(p, next.id))
      }
      assert.ok(career(p).eligible)
      for (let leg = 0; leg < 2; leg++) {
        const gate = career(p).mustWin
        assert.equal(complete(p, loss).advanced, !gate)
        if (gate) complete(p, { ...loss, won: true })
      }
      complete(p, { ...loss, won: true })
    }
    assert.ok(repeats > 0)
    assert.equal(p.round, 15)
    assert.equal(p.wins, 11)
    assert.deepEqual(p.contracts, [4])
  }
})

test('A high rating alone cannot bypass the Solstice finale', () => {
  const p = enter('tr33z')
  Object.assign(p, { round: 12, money: 70000 })
  assert.ok(purchase(p, 'specter'))
  assert.ok(install(p, 'gears'))
  assert.ok(career(p).eligible)
  complete(p, win)
  complete(p, win)
  const final = career(p)
  assert.equal(final.round, 14)
  assert.ok(final.car.rating >= cups[4].rating)
  assert.equal(final.eligible, false)
  assert.equal(finish(p, final, win), null)
  assert.ok(purchase(p, 'solstice'))
  assert.ok(complete(p, win).trophy)
})

test('A missed sponsor can be earned on a replay, once per driver and division', () => {
  const p = enter('tr33z')
  assert.ok(install(p, 'engine'))
  for (let leg = 0; leg < 3; leg++) complete(p, { ...win, impacts: 1 })
  assert.deepEqual(p.contracts, [])
  const cleanLoss = complete(p, { ...loss, impacts: 0 }, 0)
  assert.equal(cleanLoss.sponsor, 900)
  assert.equal(cleanLoss.advanced, false)
  assert.equal(complete(p, win, 1).sponsor, 0)
  assert.equal(career(p).cup.goal, 'Build a 3× drift chain.')
  assert.equal(complete(p, { ...win, releases: 12, links: 2 }).sponsor, 0)
  assert.equal(complete(p, { ...loss, links: 3 }).sponsor, 1740)
  const loaded = restore(save(p))
  assert.deepEqual(loaded.contracts, [0, 1])
  assert.equal(loaded.season[4].mark, true)
  assert.equal(complete(loaded, win).sponsor, 0)
  assert.equal(complete(loaded, { ...win, links: 2 }, 4).sponsor, 0)
  assert.equal(loaded.season[4].mark, true)
})

test('Even with a depleted wallet, changing to a lower-rated car leaves a playable race', () => {
  const p = enter('hammer')
  assert.ok(install(p, 'engine'))
  for (let i = 0; i < 3; i++) complete(p, win)
  assert.ok(purchase(p, 'comet'))
  assert.equal(p.money, 400)
  assert.equal(install(p, 'brake'), false)
  for (let i = 0; i < 3; i++) complete(p, win)
  assert.ok(purchase(p, 'vesper'))
  assert.ok(install(p, 'brake'))
  assert.equal(p.money, 40)
  p.selected = 'hammer'
  assert.equal(career(p).eligible, false)
  assert.equal(complete(p, loss, 5).payout, 1595)
  assert.equal(p.round, 6)
  p.selected = 'vesper'
  assert.equal(career(p).eligible, true)
})

test('No career payout for unfinished races, unqualified entries or any practice mode', () => {
  const p = enter('tr33z')
  const before = structuredClone(p)
  const race = career(p)
  for (const mode of ['race', 'trial', 'drift', 'duel', 'daily', 'free']) {
    assert.equal(finish(p, { ...race, mode }, win), null)
  }
  assert.equal(finish(p, race, { ...win, done: false }), null)
  assert.deepEqual(p, before)
  assert.equal(race.settled, undefined)
  p.round = 3
  const next = career(p)
  assert.equal(next.eligible, false)
  assert.equal(finish(p, next, win), null)
  assert.equal(p.money, before.money)
  assert.equal(p.races, 0)
})

test('Parts and paint stay with their car and driver across save and reload', () => {
  const p = enter('kestrel')
  const other = enter('kestrel')
  const base = spec('kestrel')
  assert.equal(purchase(p, 'kestrel'), false)
  assert.equal(purchase(p, 'bogus'), false)
  assert.equal(install(p, 'bogus'), false)
  p.garage.kestrel.paint = paints[3]
  assert.ok(install(p, 'engine'))
  assert.equal(install(p, 'engine'), false)
  assert.equal(p.money, 900)
  assert.equal(career(p).car.tune.cruise, base.tune.cruise + 2)
  complete(p, win)
  complete(p, win)
  assert.ok(purchase(p, 'hammer'))
  const loaded = restore(save(p))
  assert.deepEqual(career(loaded).car, spec('hammer'))
  loaded.selected = 'kestrel'
  assert.equal(career(loaded).car.paint, paints[3])
  assert.deepEqual(loaded.garage.kestrel.parts, ['engine'])
  assert.deepEqual(career(other).car, base)
  assert.deepEqual(spec('kestrel'), base)
})

test('Bad saves cannot unlock future rewards or smuggle unknown cars and stacked parts into a garage', () => {
  for (const data of [
    null,
    4,
    {},
    { version: 2, profile: enter('tr33z') },
    { version: 1, profile: { starter: 'solstice' } },
    { version: 1, profile: { starter: 'tr33z', garage: {} } },
  ]) {
    assert.deepEqual(restore(data), defaultProfile())
  }
  const p = enter('tr33z')
  Object.assign(p, {
    money: -12,
    round: 999,
    races: 2,
    wins: 9,
    medal: true,
    selected: 'solstice',
    contracts: [0, 0, 3, 4, 99],
    garage: {
      tr33z: { paint: 'unrecognized', parts: ['brake', 'brake', 'turbo'] },
      solstice: { parts: [] },
      bogus: { parts: [] },
    },
  })
  const loaded = restore(save(p))
  assert.equal(loaded.round, 0)
  assert.equal(loaded.wins, 2)
  assert.equal(loaded.money, 0)
  assert.equal(loaded.medal, false)
  assert.equal(loaded.selected, 'tr33z')
  assert.deepEqual(loaded.contracts, [0])
  assert.deepEqual(loaded.garage, { tr33z: { parts: ['brake'], paint: spec('tr33z').paint } })
  assert.ok(complete(loaded, loss).payout > 0)
})
