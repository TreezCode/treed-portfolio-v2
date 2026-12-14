import assert from 'node:assert/strict'
import { test } from 'node:test'
import { raceRooms } from './race-rooms.mjs'
import { digitalDriver } from './digital-driver.mjs'

const entry = (id, parts) => ({
  id,
  parts,
  name: 'Robin',
  number: '09',
  plate: 'NIGHT',
  paint: Club.getCar(id).paint,
  style: { wheels: 1, aero: 2, livery: 3, glow: 2 },
})
const a = entry('comet', ['grip', 'brake'])
const b = entry('tr33z', ['engine', 'gears'])

// Use the same connection and JSON boundary as the two WebSocket transports.
function night() {
  let serial = 0,
    now = 1
  const rooms = raceRooms({
    clock: () => now,
    invite: () => 'NIGHT',
    token: () => String(++serial),
    address: () => 'https://example.invalid/',
    qr: () => null,
    send(ws, data) {
      if (ws) ws[data.type] = JSON.parse(JSON.stringify(data))
    },
  })
  function connect(host, byo, token) {
    const peer = {}
    const link = rooms.attach(peer, host)
    peer.close = link.close
    peer.send = (data) => link.message(JSON.stringify(data), false)
    peer.choose = (data) => peer.send({ type: 'choose', ...data })
    peer.ready = (revision = peer.state.revision) =>
      peer.send({ type: 'ready', round: peer.state.round, revision })
    peer.return = (version = 1) => connect(host, version, peer.seat.token)
    peer.send({
      type: host && !token ? 'create' : 'join',
      code: 'NIGHT',
      token,
      byo,
      blackpine: GhostTape.version(1),
    })
    return peer
  }
  return {
    host: connect(true, 1),
    join: (version = 1) => connect(false, version),
    at(time) {
      assert.ok(time >= now)
      now = time
      rooms.tick()
    },
  }
}

test('A mixed room retains stock play and can upgrade when the last older client returns', () => {
  const { host, join } = night()
  const old = join(null)
  assert.equal(host.state.byo, false)
  host.choose({ kit: a })
  old.choose({ kit: b })
  host.choose({ rule: 'tuned' })
  old.choose({ car: 'kestrel' })
  assert.equal(host.state.rule, 'stock')
  assert.deepEqual(host.state.kits, [null, null])
  assert.deepEqual(host.state.cars, ['vesper', 'kestrel'])
  old.close()
  assert.equal(host.state.byo, false)
  const guest = old.return()
  assert.equal(guest.state.byo, true)
  guest.choose({ kit: b })
  guest.close()
  assert.match(guest.return(null).error.message, /Bring Your Own/)
  const back = guest.return()
  assert.equal(back.state.kits[1].name, b.name)
  back.send({ type: 'leave' })
  host.choose({ kit: a })
  assert.match(join(null).error.message, /Bring Your Own/)
  host.choose({ kit: null })
  const fresh = join(null)
  assert.deepEqual(fresh.state.kits, [null, null])
  assert.deepEqual(fresh.state.picks, ['comet', 'vesper'])
  for (const p of [host, fresh]) p.send({ type: 'ready', round: 0 })
  assert.equal(fresh.state.phase, 'running')
})

test('Only a valid single choice changes the grid and every change needs fresh consent', () => {
  const { host, join } = night()
  const guest = join()
  host.choose({ kit: a })
  host.ready()
  const before = host.state
  for (const invalid of [
    { kit: { ...b, parts: ['custom'] } },
    { kit: { ...b, parts: ['grip', 'grip'] } },
    { kit: { ...b, tune: { top: 200 } } },
    { kit: { ...b, name: '<b>Robin' } },
    { kit: { ...b, style: { wheels: 5 } } },
    { kit: b, seat: 0 },
    { kit: b, car: 'comet' },
    { kit: b, tune: { power: 3 } },
    { kit: b, round: 9 },
    { rule: 'tuned' },
  ])
    guest.choose(invalid)
  host.choose({ rule: 'invalid' })
  assert.deepEqual(host.state, before)
  guest.choose({ kit: b })
  assert.deepEqual(host.state.ready, [false, false])
  host.ready(before.revision)
  guest.send({ type: 'ready', round: 0 })
  assert.deepEqual(guest.state.ready, [false, false])
  guest.ready()
  host.choose({ rule: 'matched' })
  assert.deepEqual(guest.state.ready, [false, false])
  assert.deepEqual(guest.state.cars, ['comet', 'comet'])
  assert.deepEqual(guest.state.picks, ['comet', 'tr33z'])
  host.choose({ rule: 'stock' })
  assert.deepEqual(guest.state.cars, guest.state.picks)
  host.choose({ car: 'comet' })
  assert.equal(guest.state.kits[0], null)
  assert.deepEqual(guest.state.kits[1], CrewKit.read(b))
})

test('Three drivers keep separate looks, server tunes and seats through a tuned Blackpine finish and rematches', () => {
  const { host, join, at } = night()
  host.choose({ size: 3 })
  host.choose({ rule: 'tuned' })
  host.choose({ vote: 1 })
  host.choose({ traffic: 'busy' })
  const guest = join(),
    stock = join()
  host.choose({ kit: a })
  guest.choose({ kit: b })
  stock.choose({ car: 'hammer' })
  for (const peer of [host, guest, stock]) peer.ready()
  const first = host.state
  assert.equal(first.phase, 'running')
  assert.equal(first.raceRule, 'tuned')
  assert.deepEqual(first.raceCars, ['comet', 'tr33z', 'hammer'])
  assert.deepEqual(first.raceKits, [CrewKit.read(a), CrewKit.read(b), null])
  const tunes = [Club.spec(a.id, a), Club.spec(b.id, b), Club.spec('hammer')].map((s) => s.tune)
  assert.deepEqual(
    first.players.map((p) => p.car.tune),
    tunes
  )
  host.choose({ rule: 'matched' })
  guest.choose({ kit: null })
  at(first.startAt - 3000)
  assert.ok(!('raceKits' in host.state) && !('kits' in host.state))
  guest.close()
  const back = guest.return()
  assert.equal(back.seat.seat, 1)
  assert.deepEqual(back.state.raceKits, first.raceKits)
  assert.equal(back.state.startAt, first.startAt)
  const peers = [host, back, stock]
  const predictions = peers.map((peer, i) => ({
    peer,
    car: { ...Pass.spawn(), x: first.players[i].car.x, tune: tunes[i] },
    road: MotorField.live(1, 'busy'),
    driver: digitalDriver(1.5, { route: i % 2 }),
  }))
  for (let tick = 0; tick < 120 * 150 && predictions.some((p) => !p.car.done); tick += 60) {
    at(first.startAt + ((tick + 60) * 1000) / 120)
    for (const { peer, car, road, driver } of predictions) {
      let codes = ''
      while (!car.done && codes.length < 60) {
        const input = driver(car)
        road.step(car, input, tick + codes.length)
        codes += GhostTape.encode(input)
      }
      if (codes) peer.send({ type: 'input', start: tick, round: first.round, codes })
    }
  }
  at(first.startAt + 151000)
  const result = host.state
  assert.equal(result.phase, 'result')
  assert.ok(result.players.every((p) => p.car.done && !p.dnf))
  assert.deepEqual([...result.places].sort(), [1, 2, 3])
  assert.deepEqual(
    result.players.map((p) => p.car),
    predictions.map((p) => p.car)
  )
  assert.deepEqual(result.raceKits, first.raceKits)
  host.choose({ rule: 'matched' })
  host.choose({ car: 'solstice' })
  assert.deepEqual(host.state.raceKits, first.raceKits)
  assert.equal(host.state.raceRule, 'tuned')
  assert.deepEqual(host.state.raceCars, first.raceCars)
  for (const peer of peers) peer.ready()
  const matched = host.state
  assert.equal(matched.raceRule, 'matched')
  assert.deepEqual(matched.raceCars, Array(3).fill('solstice'))
  assert.deepEqual(matched.raceKits[1], CrewKit.read(b))
  for (const p of matched.players) assert.deepEqual(p.car.tune, Club.spec('solstice').tune)
  at(matched.startAt + 21000)
  host.choose({ rule: 'stock' })
  for (const peer of peers) peer.ready()
  const stockRace = host.state
  assert.equal(stockRace.raceRule, 'stock')
  assert.deepEqual(stockRace.raceCars, ['solstice', 'tr33z', 'hammer'])
  assert.deepEqual(stockRace.players[1].car.tune, Club.spec('tr33z').tune)
  assert.deepEqual(stockRace.wins, result.wins)
})
