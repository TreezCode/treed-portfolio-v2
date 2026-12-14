import assert from 'node:assert/strict'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'
import { buildClubhouse } from './room-service/pack.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './referee.mjs'

// Release 18 capacity checks. Everything, including the clock, stays in memory.
// Exercise the packaged object behind the gateway with synthetic client IDs.
// No hosts, browser storage, external services or network listeners.
const origin = 'http://127.0.0.1'
const script = await buildClubhouse({ siteOrigin: origin, local: true })

class Pair {
  constructor() {
    const peer = new EventTarget()
    peer.accept = () => {
      peer.readyState = 1
    }
    peer.close = (code) => {
      peer.readyState = 3
      peer.closed = code
      peer.dispatchEvent(new Event('close'))
    }
    peer.send = (data) => {
      const msg = JSON.parse(data)
      peer[msg.type] = msg
    }
    peer.input = (data) => peer.dispatchEvent(new MessageEvent('message', { data }))
    peer.post = (message) => peer.input(JSON.stringify(message))
    peer.choose = (setting) =>
      peer.post({
        type: 'choose',
        round: peer.state.round,
        revision: peer.state.revision,
        ...setting,
      })
    peer.ready = () =>
      peer.post({ type: 'ready', round: peer.state.round, revision: peer.state.revision })
    this[0] = this[1] = peer
  }
}

function coordinator() {
  let now = 1000,
    callbacks = 0
  const timers = new Set()
  // The VM has no cloudflare:workers loader. Strip ESM declarations only.
  const adapter = runInNewContext(
    script
      .replace(/^import .* from 'cloudflare:workers'$/m, '')
      .replace(/^export (default )?/gm, '') + '\nnew Clubhouse()',
    {
      DurableObject: class {},
      WebSocketPair: Pair,
      Response: class extends Response {
        constructor(body, init) {
          if (init?.status === 101) return init
          super(body, init)
        }
      },
      URL,
      crypto,
      Request,
      TextEncoder,
      Date: { now: () => now },
      setInterval(fn, delay) {
        assert.equal(delay, 25)
        timers.add(fn)
        return fn
      },
      clearInterval: (fn) => timers.delete(fn),
    }
  )
  const headers = (client) => ({ Origin: origin, 'X-Clubhouse-Client': client })
  async function issue(client, action = 'host', key, status = 200) {
    const req = new Request(origin + '/ticket', {
      method: 'POST',
      headers: {
        ...headers(client),
        'X-Race-Action': action,
        'X-Blackpine-Version': String(GhostTape.version(1)),
        'X-Race-BYO': '1',
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
      },
    })
    const response = adapter.fetch(req)
    assert.equal(response.status, status)
    const body = await response.json()
    if (status === 200) return body.ticket
    assert.deepEqual(body, { error: status === 503 ? 'capacity' : 'limit' })
  }
  function socket(client, status = 101) {
    const result = adapter.fetch(
      new Request(origin + '/live', { headers: { ...headers(client), Upgrade: 'websocket' } })
    )
    assert.equal(result.status, status)
    return result.webSocket
  }
  async function seat(client, action, key) {
    const ticket = await issue(client, action, key)
    const peer = socket(client)
    peer.input(ticket)
    if (peer.seat) peer.post({ type: 'capabilities', cup: 1 })
    return peer
  }
  function tick(ms = 25) {
    now += ms
    for (const callback of timers) {
      callbacks++
      callback()
    }
  }
  return {
    issue,
    socket,
    seat,
    tick,
    counts: () => ({ ...adapter.races.counts() }),
    timers: () => timers.size,
    callbacks: () => callbacks,
  }
}

const invite = (peer) => new URL(peer.seat.url).hash.slice('#join='.length)
const empty = { rooms: 0, sockets: 0, tickets: 0 }

test('The six host reservations and 18 unspent grants expire without keeping the clock awake', async () => {
  const c = coordinator()
  for (let i = 0; i < 6; i++) await c.issue('host' + i)
  await c.issue('extra', 'host', null, 503)
  assert.deepEqual(c.counts(), { ...empty, tickets: 6 })
  assert.equal(c.timers(), 0)
  c.tick(14999)
  await c.issue('extra', 'host', null, 503)
  c.tick(1)
  const host = await c.seat('extra')
  assert.equal(c.timers(), 1)
  const key = invite(host)
  for (let i = 0; i < 18; i++) await c.issue('guest', 'join', key)
  await c.issue('guest', 'join', key, 503)
  assert.deepEqual(c.counts(), { rooms: 1, sockets: 1, tickets: 18 })
  c.tick(10000)
  host.post({ type: 'ping', sent: 0 })
  c.tick(5000)
  assert.deepEqual(c.counts(), { rooms: 1, sockets: 1, tickets: 0 })
  const guest = await c.seat('guest', 'join', key)
  assert.equal(guest.seat.seat, 1)
  assert.equal(c.timers(), 1)
  // 18 accepted, one capacity refusal and one redeemed ticket so far.
  for (let i = 0; i < 4; i++) await c.issue('guest', 'join', key)
  await c.issue('guest', 'join', key, 429)
  host.post({ type: 'leave' })
  c.tick()
  assert.deepEqual(c.counts(), empty)
  assert.equal(c.timers(), 0)
})

test('The shared timer stops at idle expiry and resumes for a fresh room', async () => {
  const c = coordinator()
  const host = await c.seat('host')
  const guest = await c.seat('guest', 'join', invite(host))
  for (let i = 1; i <= 24000; i++) {
    if (i % 400 === 0) for (const p of [host, guest]) p.post({ type: 'ping', sent: i })
    c.tick()
    if (i === 23999) assert.equal(c.counts().rooms, 1)
  }
  assert.equal(c.callbacks(), 24000)
  assert.deepEqual(c.counts(), empty)
  assert.equal(c.timers(), 0)
  for (const p of [host, guest]) assert.equal(p.closed, 1001)
  const replacement = await c.seat('host')
  assert.equal(c.timers(), 1)
  replacement.close(1000)
  c.tick(60000)
  assert.equal(c.timers(), 1)
  c.tick()
  assert.equal(c.timers(), 0)
  assert.deepEqual(c.counts(), empty)
})

test('Socket attempts are limited separately from tickets and reset after one minute', async () => {
  const c = coordinator()
  for (let i = 0; i < 24; i++) c.socket('a').close(1000)
  c.socket('a', 429)
  const ticket = await c.issue('a')
  const other = c.socket('b')
  c.tick(5000)
  assert.equal(other.closed, 1001)
  assert.equal(c.timers(), 0)
  c.tick(54999)
  c.socket('a', 429)
  c.tick(1)
  const peer = c.socket('a')
  peer.input(ticket)
  assert.equal(peer.closed, 1008)
  c.tick()
  assert.deepEqual(c.counts(), empty)
  assert.equal(c.timers(), 0)
})

test('Both client maps stop at 256 keys and admit a new host after the minute rolls over', async () => {
  const c = coordinator()
  for (let i = 0; i < 256; i++) {
    await c.issue('client' + i, 'host', null, i < 6 ? 200 : 503)
    c.socket('client' + i).close(1000)
  }
  c.tick(15000)
  assert.deepEqual(c.counts(), empty)
  // With capacity available, only the bounded client maps can block admission.
  await c.issue('extra', 'host', null, 503)
  c.socket('extra', 429)
  const existing = await c.seat('client255')
  existing.post({ type: 'leave' })
  c.tick(44999)
  await c.issue('extra', 'host', null, 503)
  c.socket('extra', 429)
  c.tick(1)
  const fresh = await c.seat('extra')
  assert.equal(fresh.seat.seat, 0)
  fresh.post({ type: 'leave' })
  c.tick()
  assert.deepEqual(c.counts(), empty)
})

function tape(player, road, delay) {
  Pass.selectTrack(road)
  const car = structuredClone(player.car)
  const drive = digitalDriver(1.5)
  let codes = ''
  while (!car.done && codes.length < 240 * 120) {
    const input = codes.length < delay ? { throttle: false, steering: 0 } : drive(car)
    codes += GhostTape.encode(input)
    Pass.step(car, input)
  }
  assert.ok(car.done)
  return { codes, time: car.time }
}

test('Six live rooms share 18 sockets, finish independently, and recover capacity after a host leaves', async () => {
  const c = coordinator()
  const grids = []
  const sizes = [4, 4, 3, 3, 2, 2]
  for (const [id, size] of sizes.entries()) {
    const host = await c.seat('host' + id)
    const key = invite(host)
    host.choose({ size })
    if (id === 5) host.choose({ format: 'cup' })
    else host.choose({ vote: id })
    const peers = [host]
    for (let i = 1; i < size; i++) peers.push(await c.seat('r' + id + 'p' + i, 'join', key))
    assert.deepEqual(
      peers.map((p) => p.seat.seat),
      Array.from({ length: size }, (_, i) => i)
    )
    if (!id) {
      const fifth = await c.seat('overflow', 'join', key)
      assert.equal(fifth.closed, 1008)
      assert.equal(fifth.seat, undefined)
      assert.equal(c.counts().sockets, 4)
    }
    grids.push(peers)
  }
  assert.deepEqual(c.counts(), { rooms: 6, sockets: 18, tickets: 0 })
  assert.equal(c.timers(), 1)
  c.socket('overflow', 503)
  await c.issue('overflow', 'join', invite(grids[0][0]), 503)
  const away = grids[0][1]
  away.close(1000)
  await c.issue('extra', 'host', null, 503)
  const back = await c.seat('returning', 'resume', away.seat.token)
  assert.equal(back.seat.seat, 1)
  assert.notEqual(back.seat.token, away.seat.token)
  grids[0][1] = back
  const drivers = []
  const expected = grids.map((peers, id) => {
    for (const p of peers) p.ready()
    const { phase, raceTrack, players } = peers[0].state
    assert.equal(phase, 'running')
    assert.equal(raceTrack, id === 5 ? 3 : id)
    return players.map((player, i) => {
      const { codes, time } = tape(player, raceTrack, 120 * (id + i))
      drivers.push({ peer: peers[i], codes })
      return time
    })
  })
  c.tick(3500)
  const duration = Math.max(...drivers.map((d) => d.codes.length))
  for (let start = 0; start < duration; start += 360) {
    c.tick(3000)
    for (const { peer, codes } of drivers) {
      if (start < codes.length)
        peer.post({ type: 'input', round: 1, start, codes: codes.slice(start, start + 360) })
      else peer.post({ type: 'ping', sent: start })
    }
  }
  c.tick(1000)
  grids.forEach((peers, id) => {
    const state = peers[0].state
    assert.equal(state.phase, 'result')
    assert.equal(state.raceTrack, id === 5 ? 3 : id)
    assert.deepEqual(
      state.players.map((p) => p.car.time),
      expected[id]
    )
    assert.equal(state.cup?.history.length ?? 0, id === 5 ? 1 : 0)
    for (const peer of peers) assert.deepEqual(peer.state, state)
  })
  grids[0][0].post({ type: 'leave' })
  assert.deepEqual(c.counts(), { rooms: 5, sockets: 14, tickets: 0 })
  assert.equal(c.timers(), 1)
  const fresh = await c.seat('fresh')
  assert.equal(fresh.state.round, 0)
  assert.equal(fresh.state.cup, null)
  assert.equal(c.counts().rooms, 6)
  for (const grid of grids.slice(1)) grid[0].post({ type: 'leave' })
  fresh.post({ type: 'leave' })
  c.tick()
  assert.equal(c.timers(), 0)
  assert.deepEqual(c.counts(), empty)
})
