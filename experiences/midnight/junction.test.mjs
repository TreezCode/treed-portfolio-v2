import { test } from 'node:test'
import assert from 'node:assert/strict'
import './drive.js'

const { path, spawn, selectTrack, step, separate, commit, rejoin, look, sample } = Pass
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z, a.y - b.y)
const at = (p) => path(p.s, p.lane, p.x)

test('The recorded late right drift stays on the open pavement', () => {
  // Original Sable Pass tick 3590. The old ridge lock triggered a barrier at
  // 1842.7 m with 238 km/h showing and the service road still wide open.
  const p = Object.assign(spawn(), {
    s: 1817.098641,
    x: -0.587763,
    speed: 66,
    slide: 7.260724,
    heat: 0.176282,
    boost: 0.694589,
    drift: 0.894348,
    steer: 0.842815,
  })
  let crossed = false
  while (p.s < commit + 8) {
    const before = at(p),
      aim = look(p, 12, 0.88)
    step(p, { steering: p.s < 1844 ? 1 : p.s < 1860 ? -1 : 0, drift: p.s < 1844, throttle: true })
    if (p.s > 1842.7) crossed = true
    assert.ok(distance(before, at(p)) < 0.64)
    assert.ok(distance(aim, look(p, 12, 0.88)) < 0.78)
    assert.equal(p.impacts, 0)
    assert.equal(p.speed, 66)
  }
  assert.ok(crossed)
  assert.equal(p.lane, 1)
})

test('Both late crossings, both merges and both camera anchors work on all courses', () => {
  for (let index = 0; index < 5; index++) {
    selectTrack(index)
    const { commit, rejoin, split, join } = Pass
    for (const lane of [0, 1]) {
      const side = lane ? 1 : -1
      const center = 7.5 * side
      for (const s of [commit, rejoin]) {
        const shared = path(s, 0, center, false),
          branch = path(s, lane, 0, true)
        assert.ok(distance(shared, branch) < 0.001)
        assert.ok(Math.abs(shared.a - branch.a) < 0.004)
        assert.equal(shared.w, branch.w * 2)
        assert.ok(Math.abs(shared.bank - branch.bank) < 0.001)
      }
      for (const speed of [27, 45, 66, 84]) {
        const p = Object.assign(spawn(), {
          s: split - 3,
          x: -side,
          speed,
          boost: 2,
          tune: { cruise: speed, top: speed, power: 1.3, grip: 1.2, braking: 1.22 },
        })
        while (p.s < commit + 0.01) {
          const before = at(p)
          step(p, {
            steering: p.s < split + 10 ? side : 0,
            drift: p.s < split + 10,
            throttle: true,
          })
          assert.ok(distance(at(p), before) < 0.85)
        }
        assert.equal(p.lane, lane)
        assert.equal(p.impacts, 0)
        Object.assign(p, { s: rejoin - 8, x: 0, speed, drift: 0, steer: 0, slide: 0 })
        while (p.s < join + 6) {
          const before = at(p),
            aim = look(p, 12, 0.88),
            rear = look(p, -10, 1)
          const input = Pass.ai(p, 1.2, lane)
          step(p, { ...input, throttle: true, brake: false })
          assert.ok(distance(before, at(p)) < 0.85)
          assert.ok(distance(aim, look(p, 12, 0.88)) < 0.98)
          assert.ok(distance(rear, look(p, -10, 1)) < 0.98)
        }
        assert.equal(p.impacts, 0)
        assert.equal(p.lane, lane)
      }
    }
  }
  selectTrack(0)
})

test('Replay samples stay in the same world-space lane crossing either coordinate seam', () => {
  for (const lane of [0, 1]) {
    const x = (lane ? 1 : -1) * 7.5
    for (const [a, b] of [
      [
        { s: commit - 1, lane: 0, x },
        { s: commit + 1, lane, x: 0 },
      ],
      [
        { s: rejoin - 1, lane, x: 0 },
        { s: rejoin + 1, lane, x },
      ],
    ]) {
      const m = sample(a, b, 0.5)
      assert.ok(distance(at(a), at(m)) < 1.1)
      assert.ok(distance(at(m), at(b)) < 1.1)
    }
  }
})

test('Parallel branches do not push each other, a rear bumper checks speed, and a real wall still costs boost', () => {
  const p = Object.assign(spawn(), { s: commit + 16, x: 0, lane: 0, speed: 60 })
  const r = Object.assign(spawn(true), { s: commit + 16, x: 0, lane: 1, speed: 45 })
  separate(p, r)
  assert.equal(p.x, 0)
  assert.equal(r.x, 0)
  Object.assign(p, { s: commit - 0.5, x: 7.5 })
  Object.assign(r, { s: commit + 3.91, x: 0 })
  separate(p, r)
  assert.equal(p.speed, 45)
  assert.equal(p.x, 7.5)
  assert.equal(r.x, 0)
  Object.assign(p, { s: 1848, slide: 15, x: path(1848).w - 1.191, boost: 1, links: 3 })
  step(p, { throttle: true, steering: 1 })
  assert.equal(p.impacts, 1)
  assert.equal(p.boost, 0)
  assert.equal(p.links, 0)
})

test('Opposing flicks chain, neutral steering cannot keep charging, and the stored best survives expiry', () => {
  const p = Object.assign(spawn(), { s: 0, speed: 55, x: -2 })
  for (let i = 0; i < 120; i++) {
    step(p, { throttle: true, steering: i < 60 ? 1 : -1, drift: i % 60 < 58 })
  }
  assert.equal(p.links, 2)
  assert.ok(p.boost > 0.5)
  assert.equal(p.impacts, 0)
  for (let j = 0; j < 450; j++) step(p, { ...Pass.ai(p), throttle: true, drift: false })
  assert.equal(p.links, 0)
  assert.equal(p.bestLinks, 2)
  const straight = Object.assign(spawn(), { s: 0, speed: 55, x: 0 })
  for (let j = 0; j < 140; j++)
    step(straight, { throttle: true, steering: j < 6 ? 1 : 0, drift: true })
  assert.ok(straight.heat < 0.08)
  step(straight, { throttle: true })
  assert.equal(straight.boost, 0)
})
