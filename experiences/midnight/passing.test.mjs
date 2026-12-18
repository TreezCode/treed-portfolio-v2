import assert from 'node:assert/strict'
import { test } from 'node:test'
import { duel } from './playtest/duels.mjs'

test('Rivals can take back a real lead on both kinds of start, without forcing a player into the wall', () => {
  let clean = 0
  const roads = new Set(),
    starts = new Set()
  for (let index = 0; index < 10; index++) {
    for (const route of [0, 1]) {
      const run = duel(index, 'tern', route, 'miss')
      if (!run.interrupted || !run.repassed) continue
      // Exclude passes involving a contact, a scrape or a shortcut collision.
      if (run.touchTicks || run.playerHits || run.impacts) continue
      assert.ok(run.secondsToReturn > 0)
      ++clean
      roads.add(Math.floor(index / 2))
      starts.add(index % 2)
    }
  }
  assert.ok(clean >= 4, 'Must be able to pass a rolling Tern without a shove')
  assert.ok(roads.size >= 3)
  assert.equal(starts.size, 2)
})

test('A clean driver can answer a pass by getting back on the chain', () => {
  const runs = Array.from({ length: 10 }, (_, i) => duel(i, 'tern', 1, 'clean'))
  assert.ok(runs.some((r) => r.repassed && r.won && !r.playerHits && !r.impacts))
  assert.ok(runs.every((r) => r.chain >= 2))
})

test('A car on another deck cannot trigger an attack or shorten a drift', () => {
  Pass.selectTrack(3)
  const p = Pass.spawn()
  const a = Pass.spawn(true)
  const b = Pass.spawn(true)
  const s = Pass.commit + 120
  for (const driver of [a, b]) {
    Object.assign(driver, { s, lane: 0, speed: 50, x: -1, time: 12 })
    Racing.setup(driver, 4, driver.tune, 3)
    driver.driver.duel = true
  }
  Object.assign(p, { s: s + 25, lane: 1, speed: 51, x: 0, time: 12 })
  for (let i = 0; i < 120; i++) {
    Pass.step(p, { throttle: true })
    Pass.step(a, Racing.rival(p, a, 4, 3))
    Pass.step(b, Racing.rival(null, b, 4, 3))
  }
  assert.deepEqual(a, b)
})
