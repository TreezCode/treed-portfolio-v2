import assert from 'node:assert/strict'
import { test } from 'node:test'
import './drive.js'
import './club.js'
import './ghost-tape.js'
import { digitalDriver } from './digital-driver.mjs'

function run(track, id, route) {
  Pass.selectTrack(track)
  const p = Pass.spawn()
  p.tune = Club.spec(id).tune
  const writer = GhostTape.record(track, id)
  const control = digitalDriver(1.5, { route })
  const lap = []
  for (let i = 0; !p.done && i < GhostTape.maxTicks; i++) {
    const input = control(p)
    if (i % 6 === 0)
      lap.push([+p.s.toFixed(2), +p.x.toFixed(3), p.lane, +p.slide.toFixed(2), +p.speed.toFixed(2)])
    writer.push(input)
    Pass.step(p, input)
  }
  assert.ok(p.done)
  assert.equal(p.lane, route)
  const json = JSON.stringify(writer.finish())
  assert.ok(Buffer.byteLength(json) < 32768)
  return { file: JSON.parse(json), expected: { lap, time: p.time, track, id } }
}

test('Every course replays both routes tick for tick after a file roundtrip', () => {
  for (let track = 0; track < Club.tracks.length; track++) {
    for (const route of [0, 1]) {
      const { file, expected } = run(
        track,
        Club.cars[(track + route * 3) % Club.cars.length].id,
        route
      )
      assert.deepEqual(Object.keys(file).sort(), ['id', 'inputs', 'kind', 'track', 'version'])
      assert.equal(file.version, track === 1 ? 2 : 1)
      Pass.selectTrack((track + 1) % Club.tracks.length)
      const previous = Pass.track
      const road = Pass.path(1900, 1)
      assert.deepEqual(GhostTape.read(file), expected)
      assert.equal(Pass.track, previous)
      assert.deepEqual(Pass.path(1900, 1), road)
    }
  }
})
test('All three Long Way Home chassis reproduce every recorded point on either fork', () => {
  for (const id of ['tern', 'relay', 'meridian'])
    for (const track of Club.tracks.keys())
      for (const route of [0, 1]) {
        const { file, expected } = run(track, id, route)
        assert.deepEqual(GhostTape.read(file), expected)
      }
})
test('On the Limit isolates only Blackpine, including traffic, and rejects old inputs before replay', () => {
  for (const track of [0, 1, 2, 3, 4]) {
    const version = GhostTape.recordVersion
    assert.equal(version({ track }), [3, 6, 3, 5, 3][track])
    for (const config of [{ grid: true }, { traffic: true }, { grid: true, traffic: 'rush' }])
      assert.equal(version({ track, ...config }), track === 1 ? 6 : 5)
  }
  const { file } = run(1, 'comet', 0)
  Pass.selectTrack(3)
  assert.throws(() => GhostTape.read({ ...file, version: 1 }), { code: 'OLD_BLACKPINE' })
  assert.throws(() => GhostTape.read({ ...file, track: 3 }), /version/)
  assert.equal(Pass.track, 3)
})
test('Invalid course, car, version, controls, injected scores and false finishes are rejected', () => {
  const { file } = run(3, 'comet', 0)
  const { inputs } = file
  Pass.selectTrack(2)
  const dock = Pass.path(1492, 1)
  for (const bad of [
    null,
    [],
    {},
    42,
    '',
    ...[
      { kind: 'other' },
      { version: 0 },
      { track: 5 },
      { track: -1 },
      { track: '3' },
      { track: 1.25 },
      { id: '__proto__' },
      { id: ['comet'] },
      { id: null },
      { time: 0.1 },
      { lap: [[1, 2, 3, 4, 5]] },
      { profile: {} },
      { inputs: [] },
      { inputs: '' },
      { inputs: 'B' + inputs },
      { inputs: inputs + '\n' },
      { inputs: 'E'.repeat(GhostTape.maxTicks + 1) },
      { inputs: 'Y' },
      { inputs: inputs.slice(0, -1) },
      { inputs: inputs + 'A' },
    ].map((patch) => ({ ...file, ...patch })),
  ]) {
    assert.throws(() => GhostTape.read(bad))
    assert.equal(Pass.track, 2)
    assert.deepEqual(Pass.path(1492, 1), dock)
  }
  assert.throws(() => GhostTape.read({ ...file, inputs: inputs.slice(0, -1) }), /Incomplete/)
  assert.throws(() => GhostTape.read({ ...file, inputs: inputs + 'E' }), /Extra inputs/)
})
test('All button combinations fit the bounded file and an overlong run cannot be truncated', () => {
  const writer = GhostTape.record(0, 'tr33z')
  assert.equal(writer.finish(), null)
  const input = { throttle: true }
  assert.throws(() => writer.push({ steering: 0.5 }))
  assert.throws(() => writer.push({ brake: 1 }))
  for (let mask = 0; mask < 8; mask++)
    for (const steering of [-1, 0, 1])
      writer.push({ steering, throttle: !!(mask & 1), brake: !!(mask & 2), drift: !!(mask & 4) })
  assert.equal(writer.finish().inputs, 'ABCDEFGHIJKLMNOPQRSTUVWX')
  for (let i = 24; i < GhostTape.maxTicks; i++) writer.push(input)
  assert.ok(Buffer.byteLength(JSON.stringify(writer.finish())) < 32768)
  assert.equal(writer.finish().inputs.length, GhostTape.maxTicks)
  writer.push(input)
  writer.push(input)
  assert.equal(writer.finish(), null)
})
