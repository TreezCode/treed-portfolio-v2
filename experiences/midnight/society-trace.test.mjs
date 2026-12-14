import assert from 'node:assert/strict'
import { test } from 'node:test'
import './drive.js'
import './racing.js'
import './club.js'
import './society.js'

const archive = (profile) =>
  JSON.stringify({ game: 'Midnight Motor Club', version: 1, profile }, null, 2)
const reload = (profile) => Club.restore(JSON.parse(archive(profile)))
const win = { done: true, won: true, lane: 0, impacts: 0, releases: 2 }

function settle(profile, data, round = profile.round) {
  const race = Club.career(profile, round)
  const receipt = Club.finish(profile, race, data)
  assert.ok(receipt)
  Society.record(profile, race, data, receipt)
  return receipt
}

// Drive slowly against Pip on Pro. Sample just before every sixth physics
// tick, including the grid position and any corrections from car contact.
function firstLoss(id, route) {
  const profile = Club.defaultProfile()
  assert.ok(Club.purchase(profile, id))
  profile.pro = true
  const race = Club.career(profile)
  Pass.selectTrack(race.track)
  const car = Pass.spawn(),
    pip = Pass.spawn(true)
  car.tune = { ...race.car.tune }
  Racing.setup(pip, race.level, race.car.tune, race.track)
  Racing.champion(pip, race)
  const lap = []
  for (let tick = 0; !car.done && car.time < 180; tick++) {
    if (tick % 6 === 0)
      lap.push([
        +car.s.toFixed(2),
        +car.x.toFixed(3),
        car.lane,
        +car.slide.toFixed(2),
        +car.speed.toFixed(2),
      ])
    Pass.step(car, Pass.ai(car, 0.79, route, pip))
    Pass.step(pip, Racing.rival(car, pip, race.level, race.track))
    Pass.separate(car, pip)
  }
  assert.ok(car.done && pip.done && car.time > pip.time)
  assert.equal(car.lane, route)
  const data = {
    done: true,
    won: false,
    time: car.time,
    lane: car.lane,
    impacts: car.impacts,
    releases: 0,
    lap,
  }
  assert.equal(settle(profile, data).advanced, false)
  return { profile, data }
}

test('A losing first drive survives export, import and a later win on the same event', () => {
  for (const [id, route] of [
    ['tr33z', 0],
    ['kestrel', 1],
    ['hammer', 0],
  ]) {
    const { profile, data } = firstLoss(id, route)
    assert.equal(profile.round, 0)
    const first = profile.homecoming.first
    assert.equal(first.id, id)
    assert.equal(first.path.length, 8 * data.lap.length)
    const restored = reload(profile)
    assert.deepEqual(restored, profile)
    const replay = Society.unpack(restored.homecoming.first)
    assert.equal(replay.time, data.time)
    assert.equal(replay.memory, true)
    assert.equal(replay.lap.length, data.lap.length)
    // Half a quantization step per channel. The branch bit must match exactly.
    const tolerance = [0.05, 1 / 1600, 0, 1 / 6, 0.25]
    replay.lap.forEach((sample, i) =>
      sample.forEach((n, j) => assert.ok(Math.abs(n - data.lap[i][j]) <= tolerance[j] + 1e-9))
    )
    const alternate = firstLoss(id, 1 - route)
    assert.ok(settle(restored, { ...alternate.data, won: true }).advanced)
    assert.deepEqual(reload(restored).homecoming.first, first)
  }
})

test('An extended stop fits in a portable save, and a run beyond the cap still pays out', () => {
  const { data } = firstLoss('tr33z', 0)
  const waiting = Array(7999 - data.lap.length).fill(data.lap[0])
  const lap = [...waiting, ...data.lap]
  for (const over of [false, true]) {
    const p = Club.defaultProfile()
    assert.ok(Club.purchase(p, 'tr33z'))
    const before = p.money
    const time = over ? 401 : data.time + waiting.length / 20
    assert.ok(settle(p, { ...data, time, lap }).advanced)
    assert.ok(p.money > before)
    assert.ok(Buffer.byteLength(archive(p)) < 88000)
    assert.deepEqual(reload(p), p)
    if (over) assert.equal(p.homecoming, null)
    else assert.equal(Society.unpack(p.homecoming.first).lap.length, 7999)
  }
})

test('The first winning merge and rematch time survive replays without inventing a legacy lap', () => {
  const p = Club.defaultProfile()
  assert.ok(Club.purchase(p, 'kestrel'))
  p.greeting = 'rev'
  for (const id of ['comet', 'vesper', 'specter', 'solstice']) {
    for (let leg = 0; leg < 3; leg++) settle(p, win)
    assert.ok(Club.purchase(p, id))
  }
  for (let leg = 0; leg < 2; leg++) settle(p, win)
  settle(p, { ...win, won: false, merge: 44.2 })
  assert.equal(p.homecoming, null)
  settle(p, { ...win, lane: 1, merge: 36.35, rivalMerge: 35.6 })
  const invitation = { lane: 1, merge: 36.35, rivalMerge: 35.6, answer: 'lights' }
  assert.match(Society.invitation(invitation), /I still had 0.75 seconds/)
  assert.match(Society.invitation({ ...invitation, rivalMerge: 37.1 }), /I was 0.75 seconds behind/)
  assert.match(Society.invitation({ ...invitation, rivalMerge: 36.36 }), /door to door/)
  assert.doesNotMatch(Society.invitation({}), /merge/)
  p.homecoming.answer = 'lights'
  settle(p, { ...win, won: false, time: 89.45 })
  assert.deepEqual(reload(p).homecoming, invitation)
  settle(p, { ...win, time: 68.54 })
  p.homecoming.welcome = 'rev'
  settle(p, { ...win, merge: 34.65 }, 14)
  settle(p, { ...win, time: 66.33 })
  assert.deepEqual(reload(p).homecoming, { ...invitation, finish: 68.54, welcome: 'rev' })

  delete p.homecoming
  delete p.season
  const legacy = reload(p)
  assert.equal(legacy.homecoming, null)
  assert.equal(legacy.greeting, 'rev')
  assert.equal(legacy.medal, true)
  const { data } = firstLoss('kestrel', 1)
  settle(legacy, data, 0)
  settle(legacy, { ...win, merge: 39.51 }, 14)
  settle(legacy, { ...win, time: 69.44 })
  assert.equal(reload(legacy).homecoming, null)
})

test('Bad traces and unearned finale choices are dropped without resetting a driver', () => {
  const { profile } = firstLoss('tr33z', 1)
  const first = profile.homecoming.first
  const clean = { ...profile, homecoming: null }
  const bytes = Buffer.from(first.path, 'base64')
  bytes.writeUInt16BE(42000, 6)
  const broken = [
    { id: 'solstice' },
    { id: { toString: 7 } },
    { time: 0 },
    { time: first.time + 0.2 },
    { time: 401 },
    { path: bytes.toString('base64') },
    { path: first.path.slice(0, -400), time: first.time - 2.5 },
    { path: '!'.repeat(first.path.length) },
    { path: first.path.slice(1) },
    { path: 'A'.repeat(64008) },
  ]
  for (const patch of broken) {
    const homecoming = {
      first: { ...first, ...patch },
      merge: 38.9,
      lane: 0,
      finish: 77,
      answer: 'rev',
      welcome: 'lights',
    }
    assert.deepEqual(reload({ ...profile, homecoming }), clean)
  }
})
