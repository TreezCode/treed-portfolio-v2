import { test } from 'node:test'
import assert from 'node:assert/strict'
import './drive.js'
import './club.js'
import './lumen.js'
import './mastery.js'
import './ghost-tape.js'
import './legend-runs.js'
import './legend-pace.js'

test('All 55 Astra tapes replay through GhostTape, earn Gold and satisfy every applicable skill target', (t) => {
  const calendar = new Map()
  for (let w = 0; w < 110; w++) {
    for (let leg = 0; leg < 3; leg++) {
      const spec = LegendRuns.weekly(w, leg)
      calendar.set(spec.id + '/' + spec.title, spec)
    }
  }
  assert.equal(calendar.size, 110)
  const goals = [...calendar.values(), ...Club.cars.map((car) => LegendRuns.signature(car.id))]
  const reader = GhostTape.read
  let source
  GhostTape.read = (data) => {
    source = data
    return reader(data)
  }
  t.after(() => {
    GhostTape.read = reader
  })
  let raw = 0
  for (const { id } of Club.cars)
    for (const track of Club.tracks.keys()) {
      const specs = goals.filter((s) => s.id === id && s.track === track)
      assert.ok([2, 3].includes(specs.length))
      const where = id + ' / ' + Club.tracks[track].name
      const other = (track + 1) % Club.tracks.length
      Pass.selectTrack(other)
      const before = Pass.path(1555, 1)
      source = null
      const target = LegendPace.time(specs[0])
      assert.equal(source, null)
      const ghost = LegendPace.read(specs[0])
      assert.equal(Pass.track, other)
      assert.deepEqual(Pass.path(1555, 1), before)
      assert.equal(ghost.time, target)
      assert.equal(ghost.astra, true)
      assert.equal(ghost.track, track)
      assert.equal(ghost.id, id)
      assert.equal(source.version, GhostTape.version(track))
      assert.equal(
        TrackMastery.grade(Math.floor(target * 100), TrackMastery.targets[id][track]),
        3,
        where
      )
      for (const spec of specs) assert.equal(LegendPace.time(spec), target)

      // The stored data is strictly an input stream. Judge it against every
      // skill goal without trusting an embedded finish time, lane or medal.
      Pass.selectTrack(track)
      const p = { ...Pass.spawn(), tune: Club.spec(id).tune }
      const judges = specs.map((spec) => LegendRuns.begin(spec))
      const input = source.inputs
      raw += input.length
      for (let i = 0; i < input.length; i++) {
        if (i % 12) assert.equal(input[i], input[i - 1], where)
        if (i % 6 === 0) {
          const frame = ghost.lap[i / 6]
          assert.equal(frame[0], +p.s.toFixed(2))
          assert.equal(frame[1], +p.x.toFixed(3))
          assert.equal(frame[2], p.lane)
          assert.equal(frame[3], +p.slide.toFixed(2))
          assert.equal(frame[4], +p.speed.toFixed(2))
        }
        const beforeS = p.s
        Pass.step(p, GhostTape.decode(input.charCodeAt(i) - 65))
        for (const judge of judges) judge.step(p, beforeS)
      }
      assert.ok(p.done)
      assert.equal(p.time, ghost.time)
      assert.equal(p.impacts, 0, where)
      for (const [i, judge] of judges.entries())
        assert.ok(judge.result(p).met, where + ' / ' + specs[i].title)
    }
  t.diagnostic(raw + ' control ticks for ' + goals.length + ' distinct objectives')
})

test('Astra returns a fresh lap per challenge and rejects unknown stock combinations', () => {
  const spec = LegendRuns.signature('tern')
  const first = LegendPace.read(spec)
  first.lap[0][0] = 40
  assert.equal(LegendPace.read(spec).lap[0][0], 0)
  for (const bad of [
    { id: 'unknown', track: 0 },
    { id: 'toString', track: 1 },
    { id: 'tern', track: 5 },
    { id: 'tern', track: '1' },
  ]) {
    assert.throws(() => LegendPace.read(bad))
    assert.throws(() => LegendPace.time(bad))
  }
})
