import assert from 'node:assert/strict'
import { test } from 'node:test'
import './game.js'
const { fresh, tick, retry, rival, names } = globalThis.RooftailGame
const idle = { dir: 0, held: false, jump: false, dash: false }
const faster = [
  [
    [59, 166, 352, 582, 706, 868, 1036, 1130, 1420],
    [617, 745, 912, 1460, 1450],
    [
      [532, 655],
      [1236, 1310],
    ],
  ],
  [
    [91, 165, 500, 720, 1082, 1181, 1367, 1680],
    [210, 543, 572, 774, 1710, 1686],
    [[1016, 1172]],
    [
      [155, 183],
      [272, 306],
      [1426, 1647],
    ],
  ],
  [[55, 336, 658, 1010, 1108], [380, 412, 443, 1124, 1205, 1346, 1376, 1434], [[1205, 1206]]],
]
for (let zone = 0; zone < 3; zone++) {
  test(names[zone] + ' has a three-stone ghost and a faster crown route', () => {
    const g = rival(zone)
    assert.ok(g.finished)
    assert.equal(g.stars, 3)
    const s = fresh(zone)
    const [jump, dash, left, stop = []] = faster[zone]
    const inside = (ranges, n) => ranges.some(([a, b]) => a <= n && n < b)
    for (let n = 0; n < 2800 && !s.finished; n++) {
      const p = s.p
      tick(s, {
        dir: p.impulse || inside(stop, n) ? 0 : inside(left, n) ? -1 : 1,
        jump: jump.includes(n) || (!!p.wall && p.vy > -130),
        held: jump.some((j) => n >= j && n < j + 57),
        dash: dash.includes(n),
      })
    }
    assert.ok(s.finished && s.time < g.time)
    assert.deepEqual([s.stars, s.rescues], [3, 0])
  })
}
test('Short jumps, full jumps and a single air dash have distinct trajectories', () => {
  const a = fresh(0),
    b = fresh(0)
  for (let n = 0; n < 35; n++) {
    tick(a, { ...idle, jump: n === 0 })
    tick(b, { ...idle, jump: n === 0, held: true })
  }
  assert.ok(b.p.y < a.p.y - 30)
  for (let n = 0; n < 30; n++) tick(b, { ...idle, dash: n === 0 || n === 25 })
  assert.equal(b.events.filter((e) => e.k === 'dash').length, 1)
})
test('Falling returns the courier to a safe roof and the simulation can restart', () => {
  const s = fresh(0)
  for (let n = 0; n < 430; n++) tick(s, { ...idle, dir: n < 120 ? 1 : 0 })
  assert.equal(s.rescues, 1)
  assert.equal(s.p.x, s.start.x)
  assert.ok(s.p.ground)
  retry(s)
  retry(s)
  assert.equal(s.rescues, 2)
})
