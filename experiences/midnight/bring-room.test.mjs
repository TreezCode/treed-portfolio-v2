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
function night(grid, beforeStart) {
  let serial = 0,
    now = 1
  const rooms = raceRooms({
    beforeStart,
    clock: () => now,
    invite: () => 'NIGHT',
    token: () => String(++serial),
    address: () => 'https://example.invalid/',
    qr: () => null,
    send(ws, data) {
      if (ws) ws[data.type] = JSON.parse(JSON.stringify(data))
    },
  })
  function connect(host, byo, token, support = grid) {
    const peer = {}
    const link = rooms.attach(peer, host)
    peer.close = link.close
    peer.send = (data) => link.message(JSON.stringify(data), false)
    peer.choose = (data) => peer.send({ type: 'choose', ...data })
    peer.ready = (revision = peer.state.revision) =>
      peer.send({ type: 'ready', round: peer.state.round, revision })
    peer.return = (version = 1, next = support) => connect(host, version, peer.seat.token, next)
    peer.send({
      type: host && !token ? 'create' : 'join',
      code: 'NIGHT',
      token,
      byo,
      grid: support,
      blackpine: GhostTape.version(1),
    })
    return peer
  }
  return {
    host: connect(true, 1),
    join: (version = 1, support = grid) => connect(false, version, null, support),
    at(time) {
      assert.ok(time >= now)
      now = time
      rooms.tick()
    },
  }
}

const additions = ['rookery', 'tern', 'relay', 'meridian']

const applyLimit = (peer, limit, revision = peer.state.revision) =>
  peer.choose({ limit, revision, round: peer.state.round })
const build = (id, levels) => ({
  ...entry(
    id,
    Club.parts.map((p) => p.id)
  ),
  levels,
})
const full = Object.fromEntries(Club.buildParts.map((part) => [part.id, 3]))

test('Grid 3 negotiates every reserved seat and refuses staged parts on older clients', () => {
  const { host, join } = night(3)
  assert.equal(host.state.grid, 3)
  assert.equal(host.state.rule, 'balanced')
  assert.equal(host.state.limit, 0)
  for (const { id } of Club.roster) {
    host.choose({ car: id })
    assert.equal(host.state.cars[0], id)
    const kit = build(id, full)
    host.choose({ kit })
    assert.deepEqual(host.state.kits[0], CrewKit.read(kit))
    const before = host.state
    assert.match(join(1, 2).error.message, /Reload/)
    assert.deepEqual(host.state, before)
  }
  host.choose({ car: 'vesper' })
  const guest = join(1, 2)
  assert.equal(guest.state.grid, 2)
  assert.equal(guest.state.rule, 'balanced')
  assert.equal(guest.state.limit, undefined)
  guest.choose({ car: 'tern' })
  guest.close()
  assert.equal(host.state.grid, 2)
  host.choose({ rule: 'tuned' })
  const before = host.state
  for (const { id } of Club.usedCars) {
    host.choose({ car: id })
    host.choose({ kit: entry(id, []) })
  }
  host.choose({ kit: build('tern', { engine: 2 }) })
  applyLimit(host, 160)
  assert.deepEqual(host.state, before)
  const back = guest.return(1, 3)
  assert.equal(back.state.grid, 3)
  assert.equal(back.state.picks[1], 'tern')
  applyLimit(host, 210)
  assert.equal(back.state.limit, 210)
  back.close()
  assert.match(back.return(1, 2).error.message, /Reload/)
  assert.equal(back.return(1, 3).state.limit, 210)
})

test('Tuned classes require a fresh host revision, derive every rating and block a start before charging quota', () => {
  let charges = 0
  const { host, join } = night(3, () => {
    charges++
    return true
  })
  const guest = join()
  applyLimit(host, 160)
  assert.equal(host.state.limit, 0)
  host.choose({ rule: 'tuned' })
  const before = host.state
  applyLimit(guest, 160)
  for (const limit of [null, false, '210', -1, 261, 160.1, {}, []]) applyLimit(host, limit)
  applyLimit(host, 160, before.revision - 1)
  assert.deepEqual(host.state, before)
  host.choose({ kit: build('velt', full) })
  guest.choose({ car: 'pax' })
  host.ready()
  assert.ok(guest.state.ready[0])
  const valid = host.state
  for (const levels of [
    null,
    [],
    {},
    { engine: 1 },
    { engine: 4 },
    { turbo: 0 },
    { brake: 2.5 },
    { power: 2 },
    { suspension: '3' },
    { turbo: 3, rating: 120 },
  ])
    guest.choose({ kit: build('pax', levels) })
  guest.choose({ kit: { ...build('pax', { brake: 3 }), parts: [] } })
  guest.choose({ kit: { ...build('pax', full), rating: 1 } })
  guest.choose({ kit: { ...build('pax', full), tune: { top: 999 } } })
  assert.deepEqual(host.state, valid)
  applyLimit(host, 210)
  assert.deepEqual(guest.state.ready, [false, false])
  assert.deepEqual(guest.state.over, [true, false])
  guest.ready()
  host.ready()
  assert.deepEqual(host.state.ready, [false, false])
  assert.equal(charges, 0)
  guest.choose({ car: 'vesper' })
  applyLimit(host, 160)
  assert.deepEqual(host.state.over, [true, true])
  applyLimit(host, 0)
  assert.deepEqual(host.state.over, [false, false])
  host.ready()
  const stale = host.state.revision
  applyLimit(host, 260)
  guest.ready(stale)
  assert.equal(Club.projectSpec('velt', 3).rating, 260)
  assert.deepEqual(host.state.over, [false, false])
  assert.deepEqual(host.state.ready, [false, false])
  host.ready()
  guest.ready()
  assert.equal(charges, 1)
  assert.equal(guest.state.phase, 'running')
  assert.equal(guest.state.raceLimit, 260)
  applyLimit(host, 160)
  assert.equal(guest.state.limit, 260)
})

test('Two customized Velt S4s race Blackpine on different builds, recover a seat and rematch in Balanced', () => {
  const { host, join, at } = night(3)
  const guest = join()
  host.choose({ rule: 'tuned' })
  host.choose({ vote: 1 })
  guest.choose({ vote: 1 })
  host.choose({ traffic: 'busy' })
  const common = { engine: 2, gears: 2, grip: 2, brake: 3, turbo: 2, suspension: 2 }
  const kits = [
    {
      ...build('velt', { ...common, turbo: 3 }),
      name: 'Atlas',
      plate: 'TURBO',
      number: '12',
      style: { livery: 7, rim: 1 },
    },
    {
      ...build('velt', { ...common, grip: 3 }),
      name: 'Nova',
      plate: 'BITE',
      number: '21',
      paint: Club.auroraPaint,
      style: { livery: 3, glow: 4 },
    },
  ]
  const tunes = kits.map(
    (kit) =>
      Club.builtSpec({
        selected: 'velt',
        garage: { velt: kit },
        builds: { levels: { velt: kit.levels } },
      }).tune
  )
  assert.ok(tunes[0].power > tunes[1].power && tunes[1].grip > tunes[0].grip)
  assert.ok(tunes.every((t) => t.sportTires && t.trackPads))
  host.choose({ kit: kits[0] })
  guest.choose({ kit: kits[1] })
  applyLimit(host, 260)
  host.ready()
  guest.ready()
  const start = host.state
  assert.equal(start.phase, 'running')
  assert.equal(start.raceTrack, 1)
  assert.equal(start.raceLimit, 260)
  assert.deepEqual(start.raceCars, ['velt', 'velt'])
  assert.deepEqual(start.raceKits, kits.map(CrewKit.read))
  at(start.startAt - 2500)
  assert.ok(!('raceKits' in host.state) && !('kits' in host.state))
  guest.close()
  assert.match(guest.return(1, 2).error.message, /Reload/)
  const back = guest.return()
  assert.deepEqual(back.state.raceKits, start.raceKits)
  assert.equal(back.state.startAt, start.startAt)
  const result = raceToFinish([host, back], at, start, tunes)
  assert.equal(result.raceLimit, 260)
  host.choose({ rule: 'balanced' })
  assert.equal(back.state.limit, 0)
  assert.equal(back.state.raceLimit, 260)
  host.ready()
  back.ready()
  const rematch = host.state
  assert.deepEqual(rematch.wins, result.wins)
  assert.deepEqual(rematch.raceKits, start.raceKits)
  assert.equal(rematch.raceLimit, 0)
  raceToFinish(
    [host, back],
    at,
    rematch,
    kits.map(() => CrewKit.car('velt', null, 'balanced').tune)
  )
})

test('A matched grid and its result protect staged parts when switching to a classic loaner', () => {
  const { host, join, at } = night(3)
  host.choose({ rule: 'matched' })
  const guest = join()
  guest.choose({ kit: build('tr33z', { engine: 3 }) })
  host.ready()
  guest.ready()
  assert.deepEqual(host.state.raceCars, ['vesper', 'vesper'])
  at(host.state.startAt + 21000)
  guest.choose({ car: 'comet' })
  assert.equal(host.state.phase, 'result')
  guest.close()
  assert.match(guest.return(1, 2).error.message, /Reload/)
  const back = guest.return()
  assert.deepEqual(back.state.picks, ['vesper', 'comet'])
  assert.deepEqual(back.state.raceKits[1].levels, { engine: 3 })
})

test('Four Tuned drivers retain a rating limit through five Invitational rounds with all five used cars', () => {
  const reserves = []
  const { host, join, at } = night(3, (size, legs) => {
    reserves.push([size, legs])
    return true
  })
  host.choose({ size: 4 })
  host.choose({ traffic: 'rush' })
  host.choose({ rule: 'tuned' })
  const peers = [host, join(), join(), join()]
  for (const p of peers) p.send({ type: 'capabilities', cup: 1 })
  applyLimit(host, 260)
  host.choose({ format: 'cup', round: 0, revision: host.state.revision })
  for (const [round, road] of Invitational.roads.entries()) {
    const kits = [
      build('velt', full),
      build('pax', { turbo: 3, engine: 3 }),
      build('strata', { engine: 2, grip: 2, brake: 2 }),
      build(round % 2 ? 'kite' : 'caldera', { suspension: 3, turbo: 2, grip: 2 }),
    ]
    if (round === 1) {
      const previous = host.state.raceKits
      peers[3].choose({ kit: build('kite', full), round })
      for (const p of peers) p.ready()
      assert.equal(host.state.phase, 'result')
      assert.deepEqual(host.state.over, [false, false, false, true])
      assert.deepEqual(host.state.raceKits, previous)
      assert.equal(reserves.length, 1)
    }
    peers.forEach((peer, i) => peer.choose({ kit: kits[i], round }))
    for (const p of peers) p.ready()
    const grid = host.state
    assert.equal(grid.phase, 'running')
    assert.equal(grid.raceTrack, road)
    assert.equal(grid.raceTraffic, 'rush')
    assert.equal(grid.raceLimit, 260)
    const tunes = kits.map((kit) => CrewKit.car(kit.id, kit, 'tuned').tune)
    const result = raceToFinish(peers, at, grid, tunes)
    assert.equal(result.cup.history.length, round + 1)
    assert.equal(result.cup.complete, round === 4)
    assert.equal(result.limit, 260)
    assert.equal(result.raceLimit, 260)
  }
  assert.deepEqual(reserves, [
    [4, 5],
    [4, 4],
    [4, 3],
    [4, 2],
    [4, 1],
  ])
})

test('A new host can race a legacy guest without offering incompatible cars or handling', () => {
  for (const [byo, grid] of [
    [1, 1],
    [1, '2'],
    [1, 9],
    [null, 2],
  ]) {
    const { host, join } = night(2)
    assert.equal(host.state.grid, 2)
    assert.equal(host.state.rule, 'balanced')
    const old = join(byo, grid)
    assert.equal(old.state.grid, 1)
    assert.equal(old.state.rule, 'stock')
    assert.equal(old.state.byo, !!byo)
    old.send({ type: 'capabilities', grid: 2 })
    host.choose({ rule: 'balanced' })
    for (const id of additions) {
      host.choose({ car: id })
      old.choose({ kit: entry(id, ['engine']) })
    }
    assert.equal(host.state.rule, 'stock')
    assert.deepEqual(host.state.cars, ['vesper', 'vesper'])
    assert.deepEqual(host.state.kits, [null, null])
    old.close()
    assert.equal(host.state.grid, 1)
    const fresh = old.return(1, 2)
    assert.equal(fresh.state.grid, 2)
    const previous = fresh.state.revision
    fresh.ready()
    host.choose({ rule: 'balanced' })
    assert.equal(fresh.state.rule, 'balanced')
    assert.deepEqual(fresh.state.ready, [false, false])
    host.ready(previous)
    assert.deepEqual(fresh.state.ready, [false, false])
  }
  const { host, join } = night(2)
  const legacy = join(1, 1)
  legacy.choose({ car: 'hammer' })
  legacy.ready()
  host.ready()
  assert.equal(host.state.phase, 'running')
  assert.equal(host.state.raceRule, 'stock')
  assert.deepEqual(legacy.state.raceCars, ['vesper', 'hammer'])
})

test('Eleven loaners and personal builds require compatible seats even behind a matched grid', () => {
  const { host, join } = night(2)
  for (const { id } of Club.cars) {
    host.choose({ car: id })
    assert.equal(host.state.cars[0], id)
    assert.equal(host.state.kits[0], null)
    const kit = entry(id, ['engine'])
    host.choose({ kit })
    assert.deepEqual(host.state.kits[0], CrewKit.read(kit))
  }
  host.choose({ car: 'tern' })
  for (const rule of ['balanced', 'stock', 'tuned', 'matched']) {
    host.choose({ rule })
    const before = host.state
    assert.match(join(1, 1).error.message, /Reload/)
    assert.deepEqual(host.state, before)
  }
  host.choose({ car: 'vesper' })
  const guest = join()
  guest.choose({ kit: entry('meridian', ['brake']) })
  assert.deepEqual(host.state.cars, ['vesper', 'vesper'])
  assert.deepEqual(host.state.picks, ['vesper', 'meridian'])
  guest.close()
  assert.match(guest.return(1, 1).error.message, /Reload/)
  const back = guest.return()
  assert.equal(back.state.kits[1].id, 'meridian')
  back.send({ type: 'leave' })
  assert.equal(join(1, 1).state.rule, 'matched')
})

test('A returning tab must understand the finish sheet after the next picks change', () => {
  const { host, join, at } = night(2)
  const guest = join()
  host.choose({ rule: 'matched' })
  guest.choose({ kit: entry('relay', ['brake']) })
  host.ready()
  guest.ready()
  at(host.state.startAt + 21000)
  guest.choose({ car: 'hammer' })
  assert.equal(host.state.phase, 'result')
  assert.deepEqual(host.state.picks, ['vesper', 'hammer'])
  assert.deepEqual(host.state.raceCars, ['vesper', 'vesper'])
  guest.close()
  assert.match(guest.return(1, 1).error.message, /Reload/)
  assert.equal(guest.return().state.raceKits[1].id, 'relay')
})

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
    { kit: entry('rookery', ['brake']) },
    { car: 'rookery' },
    ...['tern', 'relay', 'meridian'].flatMap((id) => [{ car: id }, { kit: entry(id, ['grip']) }]),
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

function raceToFinish(peers, at, first, tunes) {
  assert.deepEqual(
    first.players.map((p) => p.car.tune),
    tunes
  )
  const predictions = peers.map((peer, i) => ({
    peer,
    car: { ...Pass.spawn(), x: first.players[i].car.x, tune: tunes[i] },
    road: MotorField.live(first.raceTrack, first.raceTraffic),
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
  const result = peers[0].state
  assert.equal(result.phase, 'result')
  assert.ok(result.players.every((p) => p.car.done && !p.dnf))
  assert.deepEqual(
    [...result.places].sort(),
    peers.map((_, i) => i + 1)
  )
  assert.deepEqual(
    result.players.map((p) => p.car),
    predictions.map((p) => p.car)
  )
  assert.deepEqual(result.raceKits, first.raceKits)
  for (const p of peers) assert.deepEqual(p.state, result)
  return result
}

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
  const result = raceToFinish(peers, at, first, tunes)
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

test('A personal Tern and Rookery finish Balanced, then carry their own parts into a tuned rematch', () => {
  const { host, join, at } = night(2)
  const kits = [
    entry('tern', ['brake', 'grip', 'gears']),
    { ...entry('rookery', ['engine']), name: 'Finch', number: '23' },
  ]
  host.choose({ kit: kits[0] })
  host.choose({ vote: 1 })
  host.choose({ traffic: 'busy' })
  const guest = join()
  guest.choose({ kit: kits[1] })
  const before = host.state
  guest.choose({ rule: 'stock' })
  guest.choose({ kit: { ...kits[1], tune: { top: 400 } } })
  assert.deepEqual(host.state, before)
  host.ready()
  guest.ready()
  const launch = host.state
  assert.equal(launch.raceRule, 'balanced')
  assert.deepEqual(launch.raceKits, kits.map(CrewKit.read))
  assert.deepEqual(launch.raceCars, ['tern', 'rookery'])
  guest.close()
  assert.match(guest.return(1, 1).error.message, /Reload/)
  const back = guest.return()
  assert.equal(back.state.startAt, launch.startAt)
  assert.deepEqual(back.state.raceKits, launch.raceKits)
  const peers = [host, back]
  const balanced = kits.map(({ id }) => CrewKit.car(id, null, 'balanced').tune)
  const result = raceToFinish(peers, at, launch, balanced)
  host.choose({ rule: 'tuned' })
  assert.equal(back.state.raceRule, 'balanced')
  assert.deepEqual(back.state.players, result.players)
  for (const p of peers) p.ready()
  const again = host.state
  assert.equal(again.raceRule, 'tuned')
  assert.deepEqual(again.wins, result.wins)
  const tuned = kits.map((kit) => Club.spec(kit.id, kit).tune)
  assert.notDeepEqual(balanced, tuned)
  raceToFinish(peers, at, again, tuned)
})

test('A full grid of project cars keeps all four chassis through Rush traffic', () => {
  const { host, join, at } = night(2)
  host.choose({ size: 4 })
  host.choose({ traffic: 'rush' })
  host.choose({ vote: 2 })
  const peers = [host, join(), join(), join()]
  for (const [i, peer] of peers.entries()) {
    const id = additions[i]
    peer.choose(i % 2 ? { kit: entry(id, ['engine', 'brake']) } : { car: id })
  }
  for (const peer of peers) peer.ready()
  const grid = host.state
  assert.equal(grid.raceRule, 'balanced')
  assert.equal(grid.raceTrack, 2)
  assert.equal(grid.raceTraffic, 'rush')
  assert.deepEqual(grid.raceCars, additions)
  const tunes = additions.map((id) => CrewKit.car(id, null, 'balanced').tune)
  const finish = raceToFinish(peers, at, grid, tunes)
  assert.ok(finish.players.every(({ car }) => car.bestLinks >= 2))
})

test('Three drivers race all four new cars through a five-road Balanced Invitational', () => {
  const { host, join, at } = night(2)
  host.choose({ size: 3 })
  host.choose({ traffic: 'busy' })
  const peers = [host, join(), join()]
  for (const p of peers) p.send({ type: 'capabilities', cup: 1 })
  host.choose({ format: 'cup', round: 0, revision: host.state.revision })
  for (const [round, road] of Invitational.roads.entries()) {
    const ids = ['tern', round % 2 ? 'rookery' : 'relay', round % 2 ? 'comet' : 'meridian']
    const kit = entry(ids[0], ['brake', 'gears'])
    host.choose({ kit, round })
    peers[1].choose({ car: ids[1], round })
    peers[2].choose({ car: ids[2], round })
    for (const p of peers) p.ready()
    const grid = host.state
    assert.equal(grid.raceRule, 'balanced')
    assert.equal(grid.raceTrack, road)
    assert.deepEqual(grid.raceCars, ids)
    assert.deepEqual(grid.raceKits, [CrewKit.read(kit), null, null])
    const tunes = ids.map((id) => CrewKit.car(id, null, 'balanced').tune)
    const finish = raceToFinish(peers, at, grid, tunes)
    assert.equal(finish.cup.history.length, round + 1)
    assert.deepEqual(finish.cup.history[round].places, finish.places)
    assert.equal(finish.cup.complete, round === 4)
  }
  assert.equal(
    host.state.cup.points.reduce((a, b) => a + b),
    5 * (10 + 6 + 3)
  )
})
