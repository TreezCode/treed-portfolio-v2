import assert from 'node:assert/strict'
import { test } from 'node:test'
import { raceRooms } from './race-rooms.mjs'
import { digitalDriver } from './digital-driver.mjs'

// In-memory transports exercise the exact Cloudflare + LAN protocol. Each
// connection receives a serialized copy, just like a separate browser.
function simulator() {
  let next = 0
  let now = 100
  const id = () => String(++next)
  const rooms = raceRooms({
    clock: () => now,
    invite: id,
    token: id,
    address: (code) => 'https://example.invalid/#join=' + code,
    qr: () => null,
    share: true,
    send(peer, data) {
      if (peer) peer[data.type] = JSON.parse(JSON.stringify(data))
    },
  })
  function connect(first, host = first.type === 'create') {
    const peer = { close: () => link.close() }
    const link = rooms.attach(peer, host)
    peer.send = (data) => link.message(JSON.stringify(data), false)
    peer.choose = (changes) => peer.send({ type: 'choose', ...changes })
    peer.ready = () => peer.send({ type: 'ready', round: peer.state.round })
    peer.join = (blackpine = GhostTape.version(1)) =>
      connect({ type: 'join', code: peer.seat.code, blackpine })
    peer.resume = () =>
      connect({ type: 'join', code: peer.seat.code, token: peer.seat.token }, host)
    peer.send({ blackpine: GhostTape.version(1), ...first })
    return peer
  }
  return {
    create: () => connect({ type: 'create' }),
    at(time) {
      assert.ok(time >= now)
      now = time
      rooms.tick()
    },
  }
}

test('A mixed room can still race all unchanged roads but cannot start Blackpine', () => {
  for (const track of [0, 2, 3, 4]) {
    const test = simulator()
    const host = test.create()
    host.choose({ vote: 1 })
    const guest = host.join(1)
    assert.equal(host.state.blackpine, null)
    host.ready()
    guest.ready()
    test.at(1300)
    assert.equal(host.state.phase, 'lobby')
    assert.deepEqual(host.state.ready, [false, false])
    host.choose({ vote: track })
    host.ready()
    guest.ready()
    assert.equal(guest.state.phase, 'running')
    assert.equal(guest.state.raceTrack, track)
  }
})

test('Drivers choose their own car, vote by plurality, and confirm the entire starting grid', () => {
  const test = simulator()
  const a = test.create()
  assert.equal(a.state.size, 2)
  a.choose({ size: 4 })
  a.choose({ vote: 2 })
  a.choose({ traffic: 'rush' })
  const b = a.join(),
    c = a.join()
  assert.deepEqual(b.state.occupied, [true, true, true, false])
  assert.deepEqual(c.state.votes, [2, 2, 2, 2])
  b.choose({ size: 2 })
  c.choose({ traffic: false })
  a.choose({ size: 2 }) // seat 2 is occupied
  a.choose({ size: 9 })
  b.choose({ car: 'unregistered' })
  c.choose({ vote: -2 })
  c.choose({ vote: '1' })
  a.choose({ traffic: 'illegal' })
  assert.equal(a.state.size, 4)
  assert.equal(c.state.traffic, 'rush')
  assert.equal(a.state.cars[1], 'vesper')
  assert.equal(a.state.votes[2], 2)
  b.ready()
  assert.equal(b.state.ready[1], false)
  const d = a.join()
  assert.match(a.join().error.message, /taken/)
  a.choose({ car: 'tr33z' })
  b.choose({ car: 'kestrel' })
  c.choose({ car: 'hammer' })
  d.choose({ car: 'solstice' })
  d.choose({ vote: 4 })
  c.choose({ vote: 4 })
  assert.equal(a.state.track, 2) // 2-2 goes to host
  b.choose({ vote: 4 })
  assert.equal(a.state.track, 4)
  assert.deepEqual(a.state.cars, ['tr33z', 'kestrel', 'hammer', 'solstice'])
  a.ready()
  a.ready()
  assert.equal(b.state.ready[0], false)
  b.ready()
  c.ready()
  d.choose({ vote: 1 })
  assert.deepEqual(a.state.ready, [false, false, false, false])
  assert.equal(c.state.track, 4)
  b.ready()
  c.ready()
  d.ready()
  assert.equal(a.state.phase, 'lobby')
  a.ready()
  assert.equal(a.state.phase, 'running')
  a.choose({ traffic: false })
  b.choose({ vote: 2 })
  c.choose({ car: 'comet' })
  a.choose({ size: 2 })
  const race = a.state
  assert.equal(race.raceTraffic, 'rush')
  assert.equal(race.raceTrack, 4)
  assert.deepEqual(race.raceCars, race.cars)
  assert.equal(new Set(race.players.map((p) => p.car.x)).size, 4)
  race.players.forEach(({ car }, i) => {
    assert.equal(car.s, 0)
    assert.deepEqual(car.tune, Club.spec(race.cars[i]).tune)
    assert.ok(Math.abs(car.x) < Pass.path(0, 0).w - 1.19)
  })
  test.at(race.startAt)
  b.send({ type: 'leave' })
  assert.equal(c.state.track, 4)
  assert.equal(d.state.players[1].dnf, true)
  assert.match(a.join().error.message, /running/)
  test.at(race.startAt + 21000)
  assert.equal(c.state.phase, 'result')
  assert.equal(d.state.winner, 'none')
  assert.deepEqual(d.state.places, [0, 0, 0, 0])
})

test('Three seats reserve on disconnect, release after grace, and close when the host leaves', () => {
  const test = simulator()
  const a = test.create()
  a.choose({ size: 3 })
  const b = a.join()
  const c = a.join()
  c.choose({ car: 'comet' })
  a.ready()
  b.ready()
  c.close()
  assert.deepEqual(a.state.online, [true, true, false])
  assert.deepEqual(a.state.occupied, [true, true, true])
  assert.deepEqual(a.state.ready, [false, false, false])
  assert.match(a.join().error.message, /taken/)
  test.at(29000)
  const back = c.resume()
  assert.equal(back.seat.seat, 2)
  assert.equal(back.state.cars[2], 'comet')
  back.close()
  test.at(60000)
  assert.deepEqual(b.state.occupied, [true, true, false])
  assert.match(c.resume().error.message, /expired/)
  a.choose({ size: 2 })
  assert.deepEqual(a.state.cars, ['vesper', 'vesper'])
  a.close()
  test.at(119999)
  assert.equal(b.error, undefined)
  const resumedHost = a.resume()
  assert.equal(resumedHost.seat.seat, 0)
  resumedHost.close()
  test.at(180001)
  assert.match(b.error.message, /closed/)
  assert.match(a.join().error.message, /expired/)
})

function tape(snapshot, seat) {
  const player = structuredClone(snapshot.players[seat].car)
  const control = digitalDriver(1.5, { route: seat % 2 })
  const traffic = MotorField.live(snapshot.track, snapshot.traffic)
  let inputs = ''
  while (!player.done && inputs.length < 240 * 120) {
    const input = control(player)
    traffic.step(player, input, inputs.length)
    inputs += GhostTape.encode(input)
  }
  assert.ok(player.done)
  assert.ok(player.livePasses > 0)
  return { player, inputs }
}

test('Concurrent three- and four-driver rooms on all five roads match the local prediction for each car', () => {
  const test = simulator()
  const events = []
  const sessions = Club.tracks.map((_, track) => {
    const a = test.create()
    const size = track % 2 ? 3 : 4
    a.choose({ size })
    a.choose({ vote: track })
    a.choose({ traffic: [true, 'busy', 'rush', 'rush', 'busy'][track] })
    const peers = [a, ...Array.from({ length: size - 1 }, () => a.join())]
    peers.forEach((p, i) => p.choose({ car: Club.cars[(i + track) % 7].id }))
    peers.forEach((p) => p.ready())
    const { startAt, round } = a.state
    assert.equal(a.state.phase, 'running')
    const expected = peers.map((p, i) => {
      const { player, inputs } = tape(p.state, i)
      for (let start = 0; start < inputs.length; start += 36) {
        const codes = inputs.slice(start, start + 36)
        const at = startAt + ((start + codes.length) * 1000) / 120 + [125, 80, 310, 15][i] + 1
        events.push({ p, at, msg: { type: 'input', round, start, codes } })
      }
      return player
    })
    return { peers, expected }
  })
  events.sort((a, b) => a.at - b.at)
  for (const e of events) {
    test.at(e.at)
    e.p.send(e.msg)
  }
  test.at(events.at(-1).at + 100)
  sessions.forEach(({ peers, expected }) => {
    const result = peers[0].state
    assert.equal(result.phase, 'result')
    assert.deepEqual(
      result.players.map((p) => p.car),
      expected
    )
    const places = expected.map(
      (p) =>
        1 +
        expected.filter((other) => Math.floor(other.time * 100) < Math.floor(p.time * 100)).length
    )
    assert.deepEqual(result.places, places)
    const first = places.filter((v) => v === 1).length
    assert.equal(result.winner, first === 1 ? places.indexOf(1) : 'tie')
    assert.deepEqual(
      result.wins,
      places.map((v) => Number(first === 1 && v === 1))
    )
    for (const peer of peers) assert.deepEqual(peer.state, result)
    peers[1].choose({ vote: (result.track + 1) % 5 })
    peers[0].choose({ traffic: false })
    peers.forEach((p) => p.ready())
    assert.equal(peers[0].state.phase, 'running')
    assert.equal(peers[0].state.round, 2)
    assert.equal(peers[0].state.raceTraffic, false)
    assert.deepEqual(peers[0].state.wins, result.wins)
  })
})
