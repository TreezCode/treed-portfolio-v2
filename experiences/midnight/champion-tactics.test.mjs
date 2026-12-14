import assert from 'node:assert/strict'
import { test } from 'node:test'
import './drive.js'
import './club.js'
import './racing.js'
import { digitalDriver } from './digital-driver.mjs'

const cars = ['tr33z', 'comet', 'vesper', 'specter', 'solstice']
const lanes = [0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1]

// Same purchases, control cadence and routes as the Standard career tour.
// A solo opponent is useful for comparing two tactics on the same branch.
function race(
  round,
  {
    pro = false,
    starter = 'tr33z',
    route = round >= 9 && round <= 11 ? 0 : 1,
    solo = false,
    control = false,
  } = {}
) {
  const driver = Club.defaultProfile()
  driver.starter = starter
  driver.round = round
  driver.pro = pro
  driver.selected = round === 15 ? starter : cars[Math.floor(round / 3)]
  driver.garage[driver.selected] = {
    parts: round < 3 ? ['engine'] : round >= 6 && round < 9 ? ['brake'] : [],
  }
  const event = Club.career(driver)
  assert.ok(event.eligible)
  const { track, level, d } = event
  Pass.selectTrack(track)
  const tune = pro || event.rematch ? event.car.tune : Club.getCar(cars[d]).base
  const opponent = Pass.spawn(true)
  Racing.setup(opponent, level, tune, track)
  if (control) {
    opponent.driver.route = lanes[round]
    opponent.driver.fixedRoute = true
  } else Racing.champion(opponent, event)
  const player = solo ? null : { ...Pass.spawn(), tune: { ...event.car.tune } }
  const drive = digitalDriver(1.5, { route })
  const releases = []
  const crossings = {}
  let launch
  for (let k = 0; !opponent.done && k < 150 / Pass.dt; k++) {
    if (player) {
      const keys = drive(player)
      Pass.step(player, { ...keys, drift: keys.drift && !keys.brake })
    }
    const { s, x, heat, boost, speed } = opponent
    const u = Racing.rival(player, opponent, level, track)
    if (
      opponent.s !== s ||
      opponent.x !== x ||
      opponent.speed !== speed ||
      opponent.heat !== heat ||
      opponent.boost !== boost
    )
      assert.fail('Rival moved or charged outside vehicle physics')
    if (Math.abs(u.steering) > 1 || (u.brake && u.throttle)) assert.fail('Invalid input')
    if (u.throttle) launch ??= opponent.time
    Pass.step(opponent, u)
    if (opponent.boost > boost) {
      assert.ok(heat > 0.23 && !u.drift)
      releases.push(s)
    }
    if (player) Pass.separate(player, opponent)
    for (const at of [940, 2800, 2990])
      if (s < at && opponent.s >= at)
        crossings[at] = { x: opponent.x, time: opponent.time, speed: opponent.speed }
  }
  assert.deepEqual(opponent.tune, tune)
  assert.ok(opponent.done)
  assert.equal(opponent.impacts, 0, event.title)
  assert.equal(opponent.lane, lanes[round], event.title)
  return { player, opponent, event, launch, releases, crossings }
}

test('Every announced champion line is beatable on Standard and Pro with keyboard inputs', () => {
  for (const pro of [false, true]) {
    for (let round = 0; round < 16; round++) {
      const { event, player, opponent } = race(round, { pro })
      const tip = Racing.plan(event)
      assert.ok(tip.startsWith(event.opponent.name) && tip.length <= 48)
      assert.equal(player.impacts, 0, event.title)
      assert.ok(player.done && player.time < opponent.time, event.title)
    }
  }
})

test('The tactics appear in actual lines, launches, releases and section times', () => {
  const solo = { solo: true }
  assert.ok(
    race(2, solo).crossings[2990].speed < race(2, { ...solo, control: true }).crossings[2990].speed
  )
  assert.ok(race(3, solo).crossings[940].x < -1)
  assert.ok(race(4, solo).crossings[2990].x < -0.7)
  assert.ok(race(5, solo).releases.some((s) => s >= 2960 && s < 3120))
  assert.ok(race(8, solo).releases.some((s) => s >= 1450 && s < 2056))
  assert.equal(race(11, solo).launch, 0)
  for (const round of [14, 15]) {
    const push = race(round, solo)
    const normal = race(round, { ...solo, control: true })
    assert.deepEqual(push.crossings[2800], normal.crossings[2800])
    assert.ok(push.opponent.time < normal.opponent.time - 0.15)
    assert.ok(push.releases.some((s) => s > 3000 && s < 3150))
  }
})

test('Pro narrows the opening gap and asks for a second clean exit on the return to Sable', () => {
  // Same keyboard cadence, purchases and lines as the career tour.
  for (const [round, maximum] of [
    [0, 5.25],
    [1, 4],
    [2, 2.5],
    [5, 1.8],
    [9, 1.6],
    [14, 0.55],
    [15, 0.65],
  ]) {
    const { player, opponent } = race(round, { pro: true })
    assert.ok(player.done && player.time < opponent.time)
    assert.ok(opponent.time - player.time < maximum, 'Pro gap on round ' + round)
  }
  for (const starter of ['tr33z', 'hammer', 'kestrel']) {
    for (const route of [0, 1]) {
      const { player, opponent } = race(15, { pro: true, starter, route })
      assert.equal(player.lane, route)
      assert.equal(player.impacts, 0)
      assert.ok(player.done && player.time < opponent.time, starter)
    }
  }
})

test('First Keys remains winnable in every starter on both branches', () => {
  for (const starter of ['tr33z', 'kestrel', 'hammer'])
    for (const route of [0, 1]) {
      const { player, opponent } = race(15, { starter, route })
      assert.equal(player.lane, route)
      assert.deepEqual(player.tune, Club.spec(starter).tune)
      assert.ok(player.done && player.time < opponent.time, starter)
    }
})

test('A career tactic never alters Quick Play or the next race at the same pace', () => {
  const other = { mode: 'race', round: 11, track: 3 }
  const car = Pass.spawn(true)
  const tune = Club.spec('specter').tune
  Racing.setup(car, 4, tune, 3)
  const before = structuredClone(car)
  assert.equal(Racing.plan(other), '')
  Racing.champion(car, other)
  assert.deepEqual(car, before)
  Racing.champion(car, { ...other, mode: 'career' })
  assert.notDeepEqual(car, before)
  Racing.setup(car, 4, tune, 3)
  assert.deepEqual(car, before)
})
