import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { generateApex } from './apex-glass.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './racing.js'

test('Apex runs a clean sub-minute Arcade using stock Time Trial inputs', async () => {
  const file = JSON.parse(await readFile(new URL('./apex-glass.json', import.meta.url), 'utf8'))
  Pass.selectTrack(1)
  assert.deepEqual(generateApex(), file)
  const replay = GhostTape.read(file)
  assert.equal(Pass.track, 1)
  assert.equal(replay.track, 3)
  assert.equal(replay.id, 'vesper')
  assert.equal(replay.lap.at(-1)[2], 1)
  assert.ok(replay.time < 60)
  assert.equal(file.inputs.length, Math.round(replay.time / Pass.dt))
  // Controls only change on 100 ms boundaries. The final hold ends at the line.
  for (let i = 0; i < file.inputs.length; i += 12) {
    assert.equal(new Set(file.inputs.slice(i, i + 12)).size, 1)
  }
})

function race(track, id, level, route, late = 1.5) {
  const p = Pass.spawn()
  const r = Pass.spawn(true)
  p.tune = Club.spec(id).tune
  Racing.setup(r, level, p.tune, track)
  const drive = digitalDriver(late, { route })
  for (let i = 0; i < 140 / Pass.dt && (!r.done || !p.done); i++) {
    Pass.step(p, drive(p))
    Pass.step(r, Racing.rival(p, r, level, track))
    Pass.separate(p, r)
  }
  assert.ok(p.done && r.done)
  assert.equal(p.lane, route)
  assert.equal(p.impacts + r.impacts, 0)
  return r.time - p.time
}

test('Quick Play Apex wins clean races that Astra loses on matched stock cars', () => {
  assert.equal(Club.levels[4], 'Astra')
  assert.equal(Club.levels[5], 'Apex')
  const wins = [0, 0]
  for (const track of Club.tracks.keys()) {
    Pass.selectTrack(track)
    for (const { id } of Club.cars) {
      for (const route of [0, 1]) {
        for (const level of [4, 5]) {
          if (race(track, id, level, route) < 0) wins[level - 4]++
        }
      }
    }
  }
  // Keep room for tuning the rival line without locking a particular finish.
  assert.ok(wins[1] > wins[0] + 20, String(wins))
})

test('Blackpine rewards later braking against Apex on either route with every stock car', () => {
  Pass.selectTrack(1)
  // Compare braking at the board's recommended speed with holding an extra
  // 3.5 m/s. The default +1.5 m/s already beats Apex on the service road.
  for (const route of [0, 1]) {
    for (const { id } of Club.cars) {
      const early = race(1, id, 5, route, 0)
      const late = race(1, id, 5, route, 3.5)
      const label = `${id} on route ${route}: ${early} → ${late}`
      assert.ok(late > 0 && late > early, label)
      if (id === 'comet') assert.ok(early < 0, label)
    }
  }
  assert.ok(race(1, 'comet', 5, 0) < 0)
  assert.ok(race(1, 'comet', 5, 1, 8.5) > 0)
})
