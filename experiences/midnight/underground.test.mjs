import { test } from 'node:test'
import assert from 'node:assert/strict'
import './club.js'

function driver(round = 3) {
  const p = Club.defaultProfile()
  assert.ok(Club.purchase(p, 'tr33z'))
  p.round = round
  return p
}
const invite = (p, index = 0) => ({
  mode: 'underground',
  car: { id: p.selected },
  index,
  partner: p.underground?.sponsor ?? null,
  links: Club.voltageGoal(p, index),
})
const score = (overrides = {}) => ({
  won: true,
  lane: 1,
  links: 3,
  impacts: 0,
  time: 67.43,
  ...overrides,
})
const finish = (p, i = 0, result) => Club.duel(p, invite(p, i), score(result))

test('Rookie opens the first duel. Ten first wins unlock the full board without a sponsor or extra cash', () => {
  const p = driver(2)
  assert.equal(Club.sign(p, 'voltage'), false)
  assert.equal(finish(p), null)
  assert.equal(p.underground, undefined)
  p.round = 3
  const before = structuredClone(p)
  assert.equal(finish(p, 1), null)
  for (let i = 0; i < 10; i++) {
    assert.ok(Club.access(p, i))
    assert.equal(finish(p, i).points, 10)
    if (i === 1) assert.equal(Club.access(p, 3), false)
  }
  assert.equal(Club.rep(p), 100)
  assert.equal(Club.vinyl(p, 4), false)
  const { underground, ...unchanged } = p
  assert.equal(underground.runs.length, 10)
  assert.deepEqual(unchanged, before)
})
test('Rivals retain the first winning road and best time across losses and repeats', () => {
  const p = driver()
  Club.sign(p, 'apex')
  assert.equal(finish(p, 0, { won: false, lane: 0 }).points, 0)
  assert.equal(Club.access(p, 1), false)
  const race = invite(p)
  assert.equal(Club.duel(p, race, score()).points, 15)
  assert.equal(Club.duel(p, race, score()), null)
  assert.equal(finish(p, 0, { lane: 0, time: 63 }).points, 0)
  assert.equal(finish(p, 0, { lane: 0, time: 62, won: false }).points, 0)
  const r = p.underground.runs[0]
  assert.deepEqual(
    [r.attempts, r.wins, r.lane, r.lastLane, r.time, r.lastWon],
    [4, 2, 1, 0, 63, false]
  )
  assert.equal(Club.stamps(p, 'apex'), 1)
})
test('Sponsor checks require distinct victories, preserve earned vinyl and reject late changes', () => {
  const p = driver()
  Club.sign(p, 'apex')
  const stale = invite(p)
  assert.equal(finish(p, 0, { impacts: 1 }).points, 10)
  assert.equal(Club.sign(p, 'voltage'), true)
  assert.equal(Club.duel(p, stale, score()), null)
  assert.equal(finish(p, 0, { links: 3 }).points, 0)
  assert.equal(finish(p, 0, { links: 4 }).points, 5)
  assert.equal(Club.voltageGoal(p, 0), 0)
  assert.equal(Club.voltageGoal(p, 1), 5)
  assert.equal(finish(p, 0, { links: 7 }).points, 0)
  assert.equal(finish(p, 1, { links: 5 }).points, 15)
  assert.equal(Club.vinyl(p, 5), false)
  assert.equal(Club.voltageGoal(p, 2), 6)
  assert.equal(finish(p, 2, { links: 6 }).unlocked, true)
  assert.equal(Club.voltageGoal(p, 3), 0)
  assert.equal(finish(p, 3).points, 10)
  assert.equal(Club.stamps(p, 'voltage'), 3)
  Club.sign(p, 'apex')
  for (const i of [0, 1, 2]) assert.equal(finish(p, i).points, 5)
  assert.ok(Club.vinyl(p, 4) && Club.vinyl(p, 5))
  assert.equal(Club.rep(p), 70)
  assert.ok(Club.access(p, 8))
  assert.equal(Club.access(p, 9), false)
  const reloaded = Club.restore({ version: 1, profile: p })
  assert.deepEqual(reloaded.underground, p.underground)
  p.underground.runs[0] = null
  assert.equal(Club.restore({ version: 1, profile: p }).underground, undefined)
})

test('Voltage asks for 4×, 5×, then 6× on separate wins regardless of the invitation order', () => {
  const p = driver()
  for (let i = 0; i < 6; i++) assert.equal(finish(p, i).points, 10)
  Club.sign(p, 'voltage')
  for (const [i, goal] of [
    [5, 4],
    [0, 5],
    [2, 6],
  ]) {
    assert.equal(Club.voltageGoal(p, i), goal)
    const stale = { ...invite(p, i), links: 2 }
    assert.equal(Club.duel(p, stale, score({ links: goal - 1 })).earned, false)
    assert.equal(finish(p, i, { won: false, links: goal + 1 }).earned, false)
    assert.equal(Club.voltageGoal(p, i), goal)
    assert.equal(finish(p, i, { links: goal }).earned, true)
    assert.equal(Club.voltageGoal(p, i), 0)
  }
  assert.equal(Club.stamps(p, 'voltage'), 3)
  assert.equal(Club.vinyl(p, 5), true)
})

test('Two legacy 2× stamps survive reload and require the new 6× chain only on the remaining win', () => {
  const p = driver()
  Club.sign(p, 'voltage')
  for (const i of [0, 1]) {
    finish(p, i, { links: 2 })
    p.underground.runs[i].marks = 2 // Previously sufficient for these two invitations.
  }
  const newer = Club.restore({ version: 1, profile: p })
  assert.equal(Club.rep(newer), 30)
  assert.equal(Club.voltageGoal(newer, 2), 6)
  assert.equal(finish(newer, 2, { links: 5 }).earned, false)
  assert.equal(finish(newer, 2, { links: 6 }).unlocked, true)
})
