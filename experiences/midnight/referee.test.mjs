import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { referee } from './referee.mjs'

const [apex, astra] = await Promise.all(
  ['apex', 'astra'].map(async (name) => {
    const json = await readFile(new URL('./' + name + '-glass.json', import.meta.url), 'utf8')
    return JSON.parse(json)
  })
)

function start() {
  const room = referee()
  assert.equal(room.snapshot(0).phase, 'lobby')
  assert.equal(room.ready(0, 100), true)
  assert.equal(room.ready(0, 150), false)
  assert.deepEqual(room.snapshot(150).ready, [true, false])
  room.ready(1, 500)
  const grid = room.snapshot(500)
  assert.equal(grid.startAt, 4000)
  assert.equal(grid.round, 1)
  assert.equal(grid.phase, 'running')
  return room
}

// Both streams carry tick indices only. Emulate independent clock delays,
// including a last packet that reaches the server after the slower car.
function sendRace(room, tapes, delays, now = 4000) {
  const { startAt, round } = room.snapshot(now)
  const events = []
  tapes.forEach((tape, seat) => {
    for (let tick = 0; tick < tape.length; tick += 24) {
      const codes = tape.slice(tick, tick + 24)
      const at = startAt + ((tick + codes.length) * 1000) / 120 + delays[seat]
      events.push({ at, tick, codes, seat })
    }
  })
  events.sort((a, b) => a.at - b.at)
  for (const { at, tick, codes, seat } of events) {
    assert.equal(room.input(seat, round, tick, codes, at), true)
  }
  return room.snapshot(events.at(-1).at)
}

test('Only valid contiguous controls advance a car after the common green light', () => {
  const room = start()
  assert.equal(room.input(0, 1, 0, 'E', 3999), false)
  assert.equal(room.ready(0, 3999), false)
  for (const [seat, round, tick, codes] of [
    [0, 0, 0, 'E'],
    [2, 1, 0, 'E'],
    ['1', 1, 0, 'E'],
    [0, 1, 0.5, 'E'],
    [0, 1, -1, 'E'],
    [0, 1, 1, 'E'],
    [0, 1, 0, null],
    [0, 1, 0, { time: 0.001, done: true }],
    [0, 1, 0, ''],
    [0, 1, 0, 'E\n'],
    [0, 1, 0, 'EY'],
    [0, 1, 0, 'E'.repeat(13)],
    [0, 1, 0, apex.inputs],
  ]) {
    assert.equal(room.input(seat, round, tick, codes, 4000), false)
  }
  assert.equal(room.input(0, 1, 0, 'EEEEEEEEEEEE', 4000), true)
  assert.equal(room.snapshot(4000).players[0].tick, 0)
  assert.equal(room.input(0, 1, 0, 'BBBBBBBBBBBB', 4050), false)
  const grid = room.snapshot(4050)
  assert.equal(grid.players[0].tick, 6)
  assert.equal(grid.players[0].controls.throttle, true)
  assert.ok(grid.players[0].car.speed > 0)
  grid.players[0].car.tune.top = 9999
  assert.equal(room.input(0, 1, 6, 'BBBBBBBBBBBB', 4100), true)
  const advanced = room.snapshot(4150)
  assert.equal(advanced.players[0].tick, 18)
  assert.equal(advanced.players[0].controls.throttle, false)
  assert.equal(advanced.players[0].car.tune.top, Club.spec('vesper').tune.top)
  assert.equal(advanced.players[1].tick, 0)
  assert.equal(room.input(1, 1, 0, 'B'.repeat(18), 4150), true)
  const parked = room.snapshot(4150).players[1].car
  assert.equal(parked.time, advanced.players[0].car.time)
  assert.equal(parked.s, 0)
})

test('Apex and Astra keep the same finish times after latency, a late winner and a rematch', () => {
  const room = start()
  // Seat 1 starts on the left. Steer right for the first 53 ticks to get
  // onto Astra’s line before replaying her recorded drift inputs.
  const tapes = [apex.inputs, 'F'.repeat(53) + astra.inputs.slice(53)]
  const baseline = sendRace(room, tapes, [0, 0])
  assert.equal(baseline.phase, 'result')
  assert.equal(baseline.winner, 0)
  assert.deepEqual(
    baseline.players.map(({ car }) => car.time),
    [GhostTape.read(apex).time, GhostTape.read(astra).time]
  )
  assert.deepEqual(baseline.ready, [false, false])
  assert.equal(room.ready(1, 80000), true)
  assert.equal(room.snapshot(81000).phase, 'result')
  assert.equal(room.ready(0, 82000), true)
  const restart = room.snapshot(82000)
  assert.equal(restart.round, 2)
  assert.equal(restart.winner, 'none')
  assert.ok(restart.players.every((p) => !p.dnf && p.tick === 0 && !p.car.done))
  assert.equal(room.input(1, 1, 0, 'E', restart.startAt), false)
  // Delay just the last half-second of the winner’s stream. The former
  // leader crosses first on the server, then loses on elapsed race time.
  const cut = tapes[0].length - 60
  const last = tapes[0].slice(cut)
  const pending = sendRace(room, [tapes[0].slice(0, cut), tapes[1]], [35, 10], restart.startAt)
  assert.equal(pending.players[1].car.done, true)
  assert.equal(pending.phase, 'running')
  assert.equal(pending.winner, 'none')
  const at = restart.startAt + (tapes[1].length * 1000) / 120 + 25
  assert.equal(room.input(0, 2, cut, last, at), true)
  const result = room.snapshot(at)
  assert.equal(result.winner, 0)
  assert.deepEqual(result.players, baseline.players)
})

test('Identical displayed times draw even when the cars are one tick apart', () => {
  const room = start()
  // Timestamp offsets put the finishes on ticks 12084 and 12085.
  const result = sendRace(
    room,
    ['B'.repeat(91) + 'E'.repeat(11993), 'BBBB' + 'E'.repeat(12081)],
    [420, 0]
  )
  assert.equal(result.phase, 'result')
  assert.equal(result.winner, 'tie')
  const [a, b] = result.players
  assert.equal(a.tick + 1, b.tick)
  assert.equal(Math.floor(a.car.time * 100), Math.floor(b.car.time * 100))
})

test('Resend recovers short gaps, late inputs cannot replace authoritative coasting', () => {
  const room = start()
  const tape = apex.inputs.slice(0, 600)
  assert.equal(room.input(0, 1, 0, tape, 9000), true)
  assert.equal(room.snapshot(9000).players[1].tick, 0)
  const state = room.snapshot(9100)
  assert.equal(state.players[1].tick, 132)
  assert.equal(state.players[1].car.speed, 0)
  assert.equal(room.input(1, 1, 0, 'E'.repeat(132), 9100), false)
  assert.equal(room.input(1, 1, 0, 'E'.repeat(612), 9100), true)
  const resumed = room.snapshot(9100).players[1]
  const expected = Pass.spawn(true)
  expected.tune = Club.spec('vesper').tune
  for (let i = 0; i < 612; i++) Pass.step(expected, { throttle: i >= 132 })
  assert.deepEqual(resumed.car, expected)
  assert.equal(room.snapshot(28999).players[0].dnf, false)
  assert.equal(room.input(0, 1, 0, tape, 29000), false)
  assert.equal(room.snapshot(29000).players[0].dnf, true)
  const timedOut = room.snapshot(29100)
  assert.equal(timedOut.phase, 'result')
  assert.equal(timedOut.winner, 'none')
})

test('A withdrawal leaves the other driver free to finish, never ahead of the server clock', () => {
  const lobby = referee()
  lobby.ready(0, 120)
  lobby.abandon(0, 200)
  lobby.ready(1, 250)
  assert.equal(lobby.snapshot(300).phase, 'lobby')
  const room = start()
  room.abandon(1, 3000)
  assert.equal(room.input(1, 1, 0, 'E', 4000), false)
  const cut = apex.inputs.length - 12
  sendRace(room, [apex.inputs.slice(0, cut)], [0])
  const at = 4000 + (cut * 1000) / 120
  assert.equal(room.input(0, 1, cut, apex.inputs.slice(cut), at), true)
  assert.equal(room.snapshot(at + 99).phase, 'running')
  const result = room.snapshot(at + 100)
  assert.equal(result.winner, 0)
  assert.equal(result.players[1].dnf, true)
  assert.equal(result.players[0].car.done, true)
})

test('A stopped but still connected driver has 35 s to catch up or 4 min overall', () => {
  for (const finish of [false, true]) {
    const room = start()
    const waiting = 'B'.repeat(240 * 120 - 1)
    const limit = finish ? apex.inputs.length + 35 * 120 : 240 * 120
    const state = sendRace(
      room,
      [finish ? apex.inputs : waiting, waiting.slice(0, limit - 1)],
      [0, 0]
    )
    assert.equal(state.phase, 'running')
    assert.equal(state.deadline, 4000 + (limit * 1000) / 120)
    const result = room.snapshot(state.deadline)
    assert.equal(result.phase, 'result')
    assert.equal(result.winner, finish ? 0 : 'none')
  }
})
