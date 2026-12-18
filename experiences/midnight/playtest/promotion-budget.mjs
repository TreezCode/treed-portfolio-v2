// Run with node experiences/midnight/playtest/promotion-budget.mjs.
// Scripted finishes exercise the real career wallet. No browser saves or race physics.
import assert from 'node:assert/strict'
import '../club.js'

const { Club } = globalThis
const { cash, parts } = Club
const route = ['hammer', 'comet', 'vesper', 'specter', 'solstice']
const listPrice = parts.reduce((sum, part) => sum + part.price, 0)

console.log(
  'Standard career, no pier bonuses. Buy each car, the Hammerhead engine and Vesper brakes.'
)
console.log(
  'If short, finish second in the previous final until the planned purchase is affordable.'
)
console.log('Unlock is cash before replays. Left is after replays and car purchase, before parts.')
console.log(
  `Kit quotes all parts at purchase time, including sponsor savings off ${cash(listPrice)}.`
)

function report(title, perfect) {
  const p = Club.defaultProfile()
  const rows = []
  function run(race, replay = false) {
    assert.ok(race?.eligible, `Ineligible in ${p.selected}, round ${race?.round}`)
    const receipt = Club.finish(p, race, {
      done: true,
      won: !replay && (perfect || race.mustWin),
      impacts: perfect ? 0 : 1,
      links: perfect ? 3 : 1,
      lane: perfect ? 0 : 1,
    })
    assert.ok(receipt && receipt.amount > 0)
    assert.equal(receipt.advanced, !replay)
  }

  for (const [division, id] of route.entries()) {
    const car = Club.getCar(id)
    const cup = Club.cups[division]
    const part = { hammer: 'engine', vesper: 'brake' }[id]
    const unlock = p.money
    let replays = 0
    while (p.money < car.price + (part ? Club.partPrice(p, part) : 0)) {
      run(Club.career(p, p.round - 1), true)
      replays++
    }
    assert.ok(Club.purchase(p, id))
    const kit = parts.reduce((sum, item) => sum + Club.partPrice(p, item.id), 0)
    rows.push({
      Tier: cup.name,
      Car: car.name,
      Unlock: cash(unlock),
      Replays: replays,
      Price: cash(car.price),
      Left: cash(p.money),
      Kit: cash(kit),
      Saved: cash(listPrice - kit),
      'Kit affordable': p.money >= kit,
    })
    if (part) assert.ok(Club.install(p, part))
    cup.rounds.forEach(() => run(Club.career(p)))
  }

  console.log('\n' + title)
  console.table(rows)
  console.log(`${p.races} races, ${p.wins} wins, ${p.contracts.length} sponsors, ${cash(p.money)}.`)
  const rematch = Club.career(p)
  assert.ok(rematch.rematch)
  run(rematch)
  assert.ok(p.medal)
  console.log(`After winning First Keys with the stock starter, ${cash(p.money)}.`)
}

report('Clean run. Win each leg, no impacts, 3× drift chain, left route.', true)
report('Mixed run. Win required legs, second otherwise, one impact, one boost, right route.', false)
