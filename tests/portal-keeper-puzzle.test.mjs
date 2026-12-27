import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  chambers,
  chamberHint,
  newJourney,
  nextInstrument,
  parseJourney,
  serializeJourney,
  traceChamber,
  turnInstrument,
} from '../src/components/portal-keeper/chambers.ts'
import {
  INITIAL_STATE,
  POSITIONS,
  WORLD_BOUNDS,
  applyMove,
  describeState,
  getHint,
  isValidState,
  parseSavedState,
  serializeState,
  traceLight,
} from '../src/components/portal-keeper/puzzle.ts'

const solved = { ...INITIAL_STATE, mirrorA: 6, mirrorB: 6, lensPlaced: true, lensStep: 3 }

test('all mirror positions produce finite bounded paths and one receiver route', () => {
  const receiverRoutes = []
  for (let mirrorA = 0; mirrorA < 8; mirrorA++) {
    for (let mirrorB = 0; mirrorB < 8; mirrorB++) {
      const trace = traceLight({ ...solved, mirrorA, mirrorB })
      assert.ok(trace.segments.length >= 1 && trace.segments.length <= 9)
      assert.deepEqual(trace.segments[0].from, POSITIONS.source)
      for (const segment of trace.segments) {
        for (const [x, z] of [segment.from, segment.to]) {
          assert.ok(Number.isFinite(x) && Number.isFinite(z))
          assert.ok(x >= WORLD_BOUNDS.minX - 1e-8 && x <= WORLD_BOUNDS.maxX + 1e-8)
          assert.ok(z >= WORLD_BOUNDS.minZ - 1e-8 && z <= WORLD_BOUNDS.maxZ + 1e-8)
        }
      }
      if (trace.receiverLit) receiverRoutes.push([mirrorA, mirrorB])
    }
  }
  assert.deepEqual(receiverRoutes, [[6, 6]])
  const solutionTrace = traceLight(solved)
  assert.deepEqual(solutionTrace.hits, ['mirrorA', 'mirrorB', 'lens'])
  assert.equal(solutionTrace.solved, true)
})

test('the physical path observes equal incidence and reflection at each mirror', () => {
  for (let mirrorA = 1; mirrorA < 8; mirrorA++) {
    const trace = traceLight({ ...INITIAL_STATE, mirrorA })
    const [incoming, outgoing] = trace.segments
    assert.ok(incoming && outgoing)
    const dx = outgoing.to[0] - outgoing.from[0]
    const dz = outgoing.to[1] - outgoing.from[1]
    const magnitude = Math.hypot(dx, dz)
    const angle = (mirrorA * Math.PI) / 8
    assert.ok(Math.abs(dx / magnitude - Math.cos(2 * angle)) < 1e-8)
    assert.ok(Math.abs(dz / magnitude - Math.sin(2 * angle)) < 1e-8)
  }
})

test('the lens must be installed with its unique notch orientation', () => {
  assert.equal(traceLight({ ...solved, lensPlaced: false }).solved, false)
  for (let lensStep = 0; lensStep < 4; lensStep++) {
    assert.equal(traceLight({ ...solved, lensStep }).solved, lensStep === 3)
  }
})

test('moves wrap without mutating prior snapshots, and entry needs a solution', () => {
  const before = { ...INITIAL_STATE, mirrorA: 0 }
  const after = applyMove(before, { type: 'rotate', target: 'mirrorA', delta: -1 })
  assert.equal(before.mirrorA, 0)
  assert.equal(after.mirrorA, 7)
  assert.equal(applyMove(after, { type: 'rotate', target: 'mirrorA', delta: 1 }).mirrorA, 0)
  assert.equal(applyMove(before, { type: 'rotate', target: 'lens', delta: 1 }), before)
  assert.equal(applyMove(before, { type: 'enter' }), before)
  const placed = applyMove(before, { type: 'place-lens' })
  assert.equal(placed.lensPlaced, true)
  assert.equal(applyMove(placed, { type: 'rotate', target: 'lens', delta: -1 }).lensStep, 3)
  const entered = applyMove(solved, { type: 'enter' })
  assert.equal(entered.entered, true)
  assert.equal(applyMove(entered, { type: 'rotate', target: 'mirrorB', delta: 1 }), entered)
})

test('versioned progress preserves valid states and rejects corrupt or contradictory saves', () => {
  for (const state of [INITIAL_STATE, solved, { ...solved, entered: true }]) {
    assert.deepEqual(parseSavedState(serializeState(state)), state)
  }
  for (const invalid of [
    null,
    undefined,
    '',
    '{',
    '[]',
    JSON.stringify({ version: 2, state: INITIAL_STATE }),
    JSON.stringify({ version: 1, state: { ...INITIAL_STATE, mirrorA: -1 } }),
    JSON.stringify({ version: 1, state: { ...INITIAL_STATE, mirrorB: 8 } }),
    JSON.stringify({ version: 1, state: { ...INITIAL_STATE, mirrorA: 1.5 } }),
    JSON.stringify({ version: 1, state: { ...INITIAL_STATE, lensStep: 4 } }),
    JSON.stringify({ version: 1, state: { ...INITIAL_STATE, entered: true } }),
    JSON.stringify({ version: 1, state: { ...INITIAL_STATE, lensPlaced: 'true' } }),
  ])
    assert.equal(parseSavedState(invalid), null)
  assert.equal(isValidState({ ...solved, mirrorA: NaN }), false)
  assert.throws(() => serializeState({ ...INITIAL_STATE, entered: true }))
})

test('feedback follows the current light and hints provide a correct next move', () => {
  assert.match(describeState(INITIAL_STATE), /misses the second mirror/)
  const firstAligned = { ...INITIAL_STATE, mirrorA: 6 }
  assert.match(describeState(firstAligned), /misses the receiver/)
  assert.match(describeState({ ...solved, lensPlaced: false }), /Place the patterned lens/)
  assert.match(describeState(solved), /ready to enter/)
  assert.match(getHint(INITIAL_STATE, 3), /first mirror right 4 stops/)
  assert.match(getHint(firstAligned, 3), /second mirror left 2 stops/)
  assert.match(getHint({ ...solved, lensStep: 0 }, 3), /lens left 1 stop/)
  assert.match(getHint(solved, 3), /Enter the portal/)
})

// Enumerate every dial configuration independently of the packed hint table.
for (const room of chambers) {
  test(
    room.name + ' has one winning arrangement and a shortest hint path from every position',
    () => {
      const configurations = room.instruments.reduce(
        (sets, piece) =>
          sets.flatMap((prefix) =>
            (piece.kind === 'mirror' && !piece.twoStops ? [0, 1, 2] : [0, 1]).map((value) => [
              ...prefix,
              value,
            ])
          ),
        [[]]
      )
      const winners = []
      const depth = new Map([[room.solution.join(''), 0]])
      function distance(turns) {
        const key = turns.join('')
        if (depth.has(key)) {
          assert.notEqual(depth.get(key), -1, 'Hint loop at ' + key)
          return depth.get(key)
        }
        depth.set(key, -1)
        const index = nextInstrument(room, turns)
        assert.ok(index >= 0 && index < turns.length, 'No next turn at ' + key)
        const steps = 1 + distance(turnInstrument(room, turns, index))
        depth.set(key, steps)
        return steps
      }

      for (const turns of configurations) {
        const { segments, lit, solved } = traceChamber(room, turns)
        assert.ok(segments.length <= 1 + room.instruments.length * 4)
        assert.equal(new Set(lit).size, lit.length)
        assert.equal(solved, lit.length === room.targets.length)
        if (solved) winners.push(turns)
        const steps = distance(turns)
        // No alternative move can deliver a shorter path.
        for (let i = 0; i < turns.length; i++) {
          const neighbor = turnInstrument(room, turns, i)
          assert.ok(steps <= 1 + distance(neighbor))
        }
      }
      assert.deepEqual(winners, [room.solution])
      assert.equal(distance(room.start), room.par)
      assert.equal(depth.size, configurations.length)
      assert.equal(chamberHint(room, room.start, 1), room.nudge)
      assert.equal(chamberHint(room, room.start, 2), room.clue)
      assert.match(chamberHint(room, room.start, 3), /^Tap (mirror|splitter) [A-Z] once/)
    }
  )
}

test('a linked tap changes only the dial and its immediate neighbors', () => {
  const room = chambers.find((entry) => entry.id === 'orrery')
  const turns = [...room.start]
  const result = turnInstrument(room, turns, 0)
  assert.deepEqual(turns, room.start)
  assert.deepEqual(
    result.flatMap((value, i) => (value === turns[i] ? [] : [i])),
    [0, 7]
  )
})

test('room map restores a completed journey and rejects broken or forged progress', () => {
  const journey = newJourney()
  const room = chambers.at(-1)
  journey.active = room.id
  journey.observatoryComplete = true
  journey.rooms[room.id] = {
    state: { turns: room.solution, entered: true, moves: room.par + 1 },
    best: room.par,
  }
  assert.deepEqual(parseJourney(serializeJourney(journey)), journey)
  for (const invalid of [
    null,
    '{',
    '[]',
    'x'.repeat(8200),
    serializeJourney({ ...journey, active: 'unknown' }),
    serializeJourney({ ...journey, rooms: {} }),
    serializeJourney({ ...journey, version: 2 }),
  ])
    assert.equal(parseJourney(invalid), null)
  for (const corrupted of [
    { best: -1 },
    { best: room.par - 1 },
    { best: null },
    { best: room.par + 2 },
    { state: { turns: [], moves: 0, entered: false } },
    { state: { turns: room.start, moves: room.par, entered: true } },
    { state: { turns: room.start, moves: -1, entered: false } },
    { state: { turns: room.start.map(() => 2), moves: 10, entered: false } },
  ]) {
    const changed = structuredClone(journey)
    Object.assign(changed.rooms[room.id], corrupted)
    assert.equal(parseJourney(serializeJourney(changed)), null)
  }
})

test('the two-turn introduction uses the same light and scoring rules as the other tables', () => {
  const [room] = chambers
  assert.equal(room.id, 'observatory')
  assert.equal(chambers.length, 6)
  assert.equal(room.par, 2)
  const afterA = turnInstrument(room, room.start, 0)
  assert.equal(traceChamber(room, afterA).solved, false)
  assert.deepEqual(turnInstrument(room, afterA, 0), room.start)
  assert.deepEqual(traceChamber(room, turnInstrument(room, afterA, 1)).lit, [0])
})

test('a five-table save keeps progress and its old crystal without inventing a star', () => {
  const legacy = newJourney()
  delete legacy.rooms.observatory
  legacy.active = 'glasshouse'
  legacy.observatoryComplete = true
  legacy.last = 'observatory'
  legacy.rooms.glasshouse.state.moves = 1
  legacy.rooms.glasshouse.state.turns = turnInstrument(chambers[1], chambers[1].start, 1)
  const restored = parseJourney(serializeJourney(legacy))
  assert.deepEqual(restored.rooms.glasshouse, legacy.rooms.glasshouse)
  assert.equal(restored.active, legacy.active)
  assert.equal(restored.observatoryComplete, true)
  assert.equal(restored.last, 'observatory')
  assert.deepEqual(restored.rooms.observatory, newJourney().rooms.observatory)
  const bonus = { ...restored, active: 'observatory', bonus: true }
  assert.deepEqual(parseJourney(serializeJourney(bonus)), bonus)
})
