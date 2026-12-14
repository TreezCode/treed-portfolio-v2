import assert from 'node:assert/strict'
import { test } from 'node:test'
import { raceRooms } from './race-rooms.mjs'
import { digitalDriver } from './digital-driver.mjs'
import { createRaceService } from './room-service/service.mjs'

const tour = [3, 1, 2, 0, 4]

function server() {
  let time = 100,
    id = 0
  const clock = () => time
  const rooms = raceRooms({
    clock,
    invite: () => 'INVITE',
    token: () => 'seat-' + ++id,
    address: () => 'https://arcade.example/',
    qr: () => null,
    share: true,
    send(ws, data) {
      if (ws) ws[data.type] = JSON.parse(JSON.stringify(data))
    },
  })
  function connect({
    host = false,
    token,
    capabilities = true,
    version = GhostTape.version(1),
  } = {}) {
    const peer = {}
    const link = rooms.attach(peer, host)
    peer.close = link.close
    peer.send = (data) => link.message(JSON.stringify(data), false)
    peer.choose = (data) =>
      peer.send({ type: 'choose', round: peer.state.round, revision: peer.state.revision, ...data })
    peer.ready = () =>
      peer.send({ type: 'ready', round: peer.state.round, revision: peer.state.revision })
    peer.resume = () => connect({ host, token: peer.seat.token })
    peer.support = () => peer.send({ type: 'capabilities', cup: 1 })
    peer.send({
      type: host && !token ? 'create' : 'join',
      code: 'INVITE',
      token,
      blackpine: version,
      byo: 1,
    })
    if (peer.seat && capabilities) peer.support()
    return peer
  }
  return {
    host: connect({ host: true }),
    invite: connect,
    now: clock,
    at(now) {
      assert.ok(now >= time)
      time = now
      rooms.tick()
    },
  }
}

function leg(cup, places) {
  return Invitational.record(cup, {
    phase: 'result',
    raceTrack: tour[cup.history.length],
    round: cup.history.length + 1,
    places,
    players: places.map((n) => ({ car: { time: 60 + n } })),
  })
}

test('Shared finishes, DNS/DNF, countback and a shared title use the five official race sheets', () => {
  assert.deepEqual(Invitational.roads, tour)
  assert.deepEqual(Invitational.points, [10, 6, 3, 1])
  const cup = Invitational.create(4)
  const one = leg(cup, [1, 1, 3, 0])
  assert.deepEqual(cup.points, [0, 0, 0, 0])
  assert.deepEqual(one.points, [10, 10, 3, 0])
  assert.deepEqual(one.history[0].times, [61, 61, 63, null])
  assert.deepEqual(Invitational.standings(one), [
    { seat: 0, rank: 1, points: 10, wins: 1 },
    { seat: 1, rank: 1, points: 10, wins: 1 },
    { seat: 2, rank: 3, points: 3, wins: 0 },
    { seat: 3, rank: 4, points: 0, wins: 0 },
  ])
  const final = [
    [1, 2, 3, 4],
    [2, 1, 3, 4],
    [0, 0, 1, 2],
    [0, 0, 0, 0],
  ].reduce(leg, one)
  assert.equal(final.complete, true)
  assert.equal(leg(final, [1, 2, 3, 4]), final)
  assert.deepEqual(
    Invitational.standings(final).map((r) => r.rank),
    [1, 1, 3, 4]
  )
  const samePoints = [
    [1, 2, 3],
    [0, 2, 1],
    [3, 0, 0],
  ].reduce(leg, Invitational.create(3))
  // Two tied for first with a win and a third, ahead of two seconds.
  assert.deepEqual(
    Invitational.standings(samePoints).map((r) => r.seat),
    [0, 2, 1]
  )
  // Ten points by a single win beats 6 + 3 + 1. A second
  // beats 3 + 3 if the win counts are equal.
  const close = [
    [1, 2, 3, 4],
    [0, 3, 1, 2],
    [0, 4, 2, 1],
  ].reduce(leg, Invitational.create(4))
  assert.deepEqual(
    Invitational.standings(close).map((r) => r.seat),
    [2, 3, 0, 1]
  )
  const tie = [
    [2, 3, 1],
    [0, 3, 1],
  ].reduce(leg, Invitational.create(3))
  assert.deepEqual(
    Invitational.standings(tie).map((r) => r.seat),
    [2, 0, 1]
  )
})

test('The host selects a cup on compatible sockets. Old tabs retain the single race ballot.', () => {
  const { host, invite } = server()
  const old = invite({ capabilities: false })
  assert.equal(host.state.cupReady, false)
  host.choose({ format: 'cup' })
  assert.equal(host.state.cup, null)
  old.choose({ vote: 4 })
  old.ready()
  const revision = host.state.revision
  old.support()
  assert.equal(host.state.cupReady, true)
  assert.equal(host.state.revision, revision)
  assert.ok(host.state.ready[1])
  old.choose({ format: 'cup' })
  host.choose({ format: 'cup', revision: revision - 1 })
  host.choose({ format: 'cup', traffic: true })
  assert.equal(host.state.cup, null)
  host.choose({ format: 'cup' })
  const lobby = host.state
  assert.deepEqual(lobby.ready, [false, false])
  assert.deepEqual(lobby.cup, Invitational.create(2))
  host.ready()
  host.support()
  host.choose({ vote: 0 })
  old.choose({ vote: 0 })
  old.choose({ format: 'single' })
  old.send({ type: 'ready', round: 0 })
  assert.equal(host.state.ready[0], true)
  assert.equal(host.state.phase, 'lobby')
  assert.deepEqual(host.state.votes, [3, 4])
  host.choose({ format: 'single' })
  assert.equal(old.state.cup, null)
  assert.deepEqual(old.state.votes, [3, 4])
  old.send({ type: 'leave' })
  const stale = invite({ version: 1 })
  assert.equal(host.state.cupReady, false)
  host.choose({ format: 'cup' })
  assert.equal(host.state.cup, null)
  stale.ready()
  host.ready()
  assert.equal(host.state.phase, 'running')
})

function drive(state, seat) {
  const car = structuredClone(state.players[seat].car)
  const input = digitalDriver(1.5, { route: seat % 2 })
  const traffic = MotorField.live(state.raceTrack, state.raceTraffic)
  let codes = ''
  while (!car.done && codes.length < 120 * 240) {
    const controls = input(car)
    traffic.step(car, controls, codes.length)
    codes += GhostTape.encode(controls)
  }
  assert.ok(car.done)
  return { car, codes }
}

for (const size of [2, 3, 4])
  test(size + ' drivers race a full Invitational, reconnect, finish and restart', () => {
    const serverClock = server()
    const { host, invite, at } = serverClock
    host.choose({ format: 'cup' })
    host.choose({ size })
    host.choose({ traffic: 'busy' })
    const drivers = [host, ...Array.from({ length: size - 1 }, () => invite())]
    let points = Array(size).fill(0)
    let wins = Array(size).fill(0)
    for (const [index, road] of tour.entries()) {
      const old = host.state
      assert.equal(old.track, road)
      assert.equal(old.cup.history.length, index)
      assert.equal(old.cup.complete, false)
      host.choose({ rule: index === 1 ? 'matched' : 'tuned' })
      host.choose({ traffic: index === 2 ? 'rush' : 'busy' })
      const first = 'vesper'
      const cars = drivers.map((_, i) =>
        i ? ['comet', 'specter', 'hammer'][(i + index - 1) % 3] : first
      )
      const selected = index === 1 ? cars.map(() => first) : cars
      drivers.forEach((p, i) => p.choose({ car: cars[i] }))
      const full = host.state
      drivers.forEach((p) => p.ready())
      const begin = host.state
      assert.equal(begin.phase, 'running')
      assert.equal(begin.round, index + 1)
      assert.equal(begin.raceTrack, road)
      assert.equal(begin.raceTraffic, index === 2 ? 'rush' : 'busy')
      assert.deepEqual(begin.raceCars, selected)
      assert.deepEqual(begin.cup, full.cup)
      for (const format of ['single', 'cancel', 'restart']) host.choose({ format })
      assert.equal(host.state.phase, 'running')
      at(begin.startAt - 2500)
      assert.ok(!('cup' in host.state))
      const tapes = drivers.map((_, seat) => drive(begin, seat))
      const duration = Math.max(...tapes.map((t) => t.codes.length))
      for (let start = 0; start < duration; start += 360) {
        at(begin.startAt + ((start + 360) * 1000) / 120)
        if (index === 2 && start === 360) {
          drivers[1].close()
          drivers[1] = drivers[1].resume()
          assert.equal(drivers[1].state.startAt, begin.startAt)
          assert.equal(drivers[1].seat.seat, 1)
          assert.deepEqual(drivers[1].state.cup, begin.cup)
        }
        drivers.forEach((p, i) =>
          p.send({
            type: 'input',
            round: index + 1,
            start,
            codes: tapes[i].codes.slice(start, start + 360),
          })
        )
      }
      at(serverClock.now() + 200)
      const result = host.state
      assert.equal(result.phase, 'result')
      assert.equal(result.track, tour[index + 1] ?? road)
      assert.equal(result.raceTrack, road)
      assert.deepEqual(result.cup.history[index], {
        track: road,
        places: result.places,
        times: tapes.map((t) => t.car.time),
      })
      assert.ok(result.places.every(Boolean))
      points = points.map((v, i) => v + Invitational.points[result.places[i] - 1])
      wins = wins.map((v, i) => v + Number(result.places[i] === 1))
      assert.deepEqual(result.cup.points, points)
      assert.deepEqual(result.wins, wins)
      assert.equal(result.cup.complete, index === 4)
      at(serverClock.now() + 2000)
      assert.deepEqual(host.state.cup, result.cup)
      for (const driver of drivers) assert.deepEqual(driver.state, host.state)
      host.choose({ format: 'single' })
      host.choose({ size: size === 4 ? 3 : 4 })
      drivers[1].choose({ format: 'cancel' })
      drivers[1].send({ type: 'ready', round: begin.round, revision: begin.revision })
      assert.ok(host.state.ready.every((v) => !v))
      assert.deepEqual(host.state.cup, result.cup)
      assert.equal(host.state.size, size)
      if (index === 1) {
        drivers[1].close()
        const saved = drivers[1]
        drivers[1] = saved.resume()
        assert.deepEqual(drivers[1].state.cup, result.cup)
      }
    }
    const final = host.state
    drivers.forEach((p) => p.ready())
    host.choose({ rule: 'stock' })
    assert.deepEqual(host.state, final)
    if (size === 3) {
      drivers[2].send({ type: 'leave' })
      assert.deepEqual(host.state.cup, final.cup)
      assert.deepEqual(host.state.raceCars, final.raceCars)
      assert.match(invite().error.message, /started/)
    }
    host.choose({ format: 'restart' })
    if (size === 3) {
      drivers[2] = invite()
      assert.equal(drivers[2].seat.seat, 2)
      assert.deepEqual(drivers[2].state.cup, Invitational.create(size))
    }
    assert.equal(host.state.round, 0)
    assert.equal(host.state.track, 3)
    assert.equal(host.state.phase, 'lobby')
    assert.deepEqual(host.state.cup, Invitational.create(size))
    assert.deepEqual(host.state.wins, Array(size).fill(0))
    for (const p of drivers) p.send({ type: 'ready', round: 0, revision: final.revision })
    assert.ok(host.state.ready.every((v) => !v))
  })

test('A permanent withdrawal breaks the roster, protects its points and offers the host a new series', () => {
  const { host, invite, at } = server()
  host.choose({ format: 'cup' })
  host.choose({ size: 3 })
  const guest = invite(),
    other = invite()
  for (const p of [host, guest, other]) p.ready()
  const start = host.state.startAt
  at(start + 200)
  guest.send({ type: 'leave' })
  assert.equal(host.state.players[1].dnf, true)
  at(start + 21000)
  assert.equal(host.state.cup.interrupted, true)
  assert.deepEqual(host.state.cup.history[0].times, [null, null, null])
  assert.deepEqual(host.state.cup.points, [0, 0, 0])
  assert.match(invite().error.message, /started/)
  assert.match(guest.resume().error.message, /expired/)
  host.choose({ format: 'restart' })
  assert.equal(host.state.cup.interrupted, false)
  const replacement = invite()
  assert.equal(replacement.seat.seat, 1)
  assert.deepEqual(replacement.state.cup.history, [])
  for (const p of [host, replacement, other]) p.ready()
  const now = host.state.startAt
  at(now + 21000)
  replacement.close()
  at(now + 52100)
  assert.equal(host.state.cup.interrupted, true)
  assert.match(invite().error.message, /started/)
  host.choose({ format: 'cancel' })
  assert.equal(host.state.cup, null)
  assert.equal(host.state.phase, 'lobby')
  assert.ok(invite().seat)
})

test('Clubhouse tickets keep the championship and seat through a rotated reconnect proof', async () => {
  let now = 100
  const origin = 'https://arcade.example'
  const service = createRaceService({ siteOrigin: origin, clock: () => now })
  async function admit(action, key) {
    const req = new Request(origin + '/api/race-night/ticket', {
      method: 'POST',
      headers: {
        Origin: origin,
        'X-Race-Action': action,
        'X-Race-BYO': '1',
        'X-Blackpine-Version': String(GhostTape.version(1)),
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
      },
    })
    const response = service.issue(req, 'test-client')
    assert.equal(response.status, 200)
    const { ticket } = await response.json()
    const peer = {}
    const link = service.connect({
      origin,
      send(raw) {
        const frame = JSON.parse(raw)
        peer[frame.type] = frame
      },
      close() {},
    })
    peer.disconnect = link.disconnect
    peer.send = (data) => link.message(JSON.stringify(data))
    link.message(ticket)
    assert.ok(peer.seat)
    assert.equal(peer.state.cupReady, false)
    peer.send({ type: 'capabilities', cup: 1 })
    assert.equal(peer.state.cupReady, true)
    return peer
  }
  const host = await admit('host')
  host.send({ type: 'choose', format: 'cup', round: 0, revision: host.state.revision })
  const guest = await admit('join', new URL(host.seat.url).hash.slice('#join='.length))
  assert.equal(guest.seat.url, '')
  const grid = [host, guest]
  for (const peer of grid) peer.send({ type: 'ready', round: 0, revision: peer.state.revision })
  const begin = host.state
  assert.equal(begin.phase, 'running')
  const tapes = grid.map((_, seat) => drive(begin, seat))
  const duration = Math.max(...tapes.map((t) => t.codes.length))
  for (let start = 0; start < duration; start += 360) {
    now = begin.startAt + ((start + 360) * 1000) / 120
    grid.forEach((peer, i) =>
      peer.send({ type: 'input', round: 1, start, codes: tapes[i].codes.slice(start, start + 360) })
    )
    service.tick()
  }
  const result = host.state
  assert.equal(result.phase, 'result')
  assert.equal(result.cup.history.length, 1)
  guest.disconnect()
  assert.equal(host.state.cupReady, false)
  const back = await admit('resume', guest.seat.token)
  assert.notEqual(back.seat.token, guest.seat.token)
  assert.equal(back.seat.seat, 1)
  assert.deepEqual(back.state.cup, result.cup)
  for (const peer of [host, back])
    peer.send({ type: 'ready', round: 1, revision: peer.state.revision })
  assert.equal(host.state.raceTrack, 1)
  assert.equal(back.state.round, 2)
  host.send({ type: 'leave' })
  assert.deepEqual(service.counts(), { rooms: 0, sockets: 0, tickets: 0 })
})
