import test from 'node:test'
import assert from 'node:assert/strict'
import WebSocket from 'ws'
import { hostRaces, homeNetwork } from './live-server.mjs'

test('The invite binds to a home address and skips virtual switches and public addresses', () => {
  const entry = (address) => ({ address, cidr: address + '/24', internal: false, family: 'IPv4' })
  assert.equal(homeNetwork({ Ethernet: [entry('203.0.113.4')] }), null)
  const wifi = entry('192.168.88.9')
  assert.equal(
    homeNetwork({ 'vEthernet (Default Switch)': [entry('172.20.1.1')], wifi: [wifi] }),
    wifi
  )
})

function receive(ws, type, accept = () => true) {
  return new Promise((resolve, reject) => {
    function message(bytes) {
      const data = JSON.parse(bytes.toString())
      if (data.type === type && accept(data)) {
        ws.off('message', message)
        ws.off('error', reject)
        resolve(data)
      }
    }
    ws.on('message', message)
    ws.once('error', reject)
  })
}

test(
  'A shared WebSocket invitation seats four, locks the chosen grid and recovers the third driver',
  { timeout: 9000 },
  async (t) => {
    const { connect } = await testRoom(t)
    const blackpine = GhostTape.version(1)
    const a = connect({ type: 'create', blackpine })
    const { code } = await receive(a, 'seat')
    const grid = receive(a, 'state', (s) => s.size === 4)
    a.send(JSON.stringify({ type: 'choose', size: 4 }))
    await grid
    const peers = [a]
    const keys = []
    for (let i = 1; i < 4; i++) {
      const socket = connect({ type: 'join', code, blackpine })
      const seat = await receive(socket, 'seat')
      assert.equal(seat.seat, i)
      keys[i] = seat.token
      peers.push(socket)
    }
    const fifth = connect({ type: 'join', code })
    assert.match((await receive(fifth, 'error')).message, /taken/)
    const selected = receive(
      a,
      'state',
      (s) => s.track === 1 && s.traffic === 'rush' && s.cars[2] === 'comet'
    )
    a.send(JSON.stringify({ type: 'choose', traffic: 'rush' }))
    peers[2].send(JSON.stringify({ type: 'choose', car: 'comet' }))
    for (const p of peers.slice(1)) p.send(JSON.stringify({ type: 'choose', vote: 1 }))
    await selected
    const launches = peers.map((ws) => receive(ws, 'state', (s) => s.phase === 'running'))
    for (const p of peers) p.send(JSON.stringify({ type: 'ready', round: 0 }))
    const [race, ...others] = await Promise.all(launches)
    for (const data of others) assert.deepEqual(data, race)
    assert.equal(race.raceCars[2], 'comet')
    assert.equal(race.raceTraffic, 'rush')
    const away = receive(a, 'state', (s) => !s.online[2])
    peers[2].close()
    assert.ok((await away).occupied[2])
    const stale = connect({ type: 'join', code, token: keys[2] })
    assert.match((await receive(stale, 'error')).message, /Blackpine/)
    const resumed = connect({ type: 'join', code, token: keys[2], blackpine })
    const result = await receive(resumed, 'state')
    assert.equal(result.raceTrack, 1)
    assert.equal(result.startAt, race.startAt)
    assert.ok(result.online.every(Boolean))
    const end = receive(resumed, 'error')
    a.send(JSON.stringify({ type: 'leave' }))
    assert.match((await end).message, /closed/)
  }
)

async function testRoom(t) {
  const host = await hostRaces({ network: null, port: 0, html: 'test game' })
  t.after(() => host.close())
  const url = host.base.replace('http:', 'ws:') + '/live'
  function connect(data) {
    const ws = new WebSocket(url, { origin: host.base })
    ws.once('open', () => ws.send(JSON.stringify(data)))
    return ws
  }
  return { host, connect }
}

test(
  'A private room seats two, resumes a disconnected driver, and expires its invite on close',
  { timeout: 9000 },
  async (t) => {
    const { host, connect } = await testRoom(t)
    const a = connect({ type: 'create' })
    const { code, url: invite, seat } = await receive(a, 'seat')
    assert.equal(seat, 0)
    assert.match(code, /^[2-9A-Z]{8}$/)
    assert.equal(await (await fetch(invite)).text(), 'test game')
    assert.equal((await fetch(host.base + '/other-file')).status, 404)
    const b = connect({ type: 'join', code })
    const guest = await receive(b, 'seat')
    assert.equal(guest.seat, 1)
    const third = connect({ type: 'join', code })
    assert.match((await receive(third, 'error')).message, /taken/)
    const voted = receive(a, 'state', (s) => s.ready[0])
    a.send(JSON.stringify({ type: 'ready', round: 0 }))
    await voted
    const away = receive(a, 'state', (s) => !s.online[1])
    b.close()
    assert.deepEqual((await away).ready, [false, false])
    const c = connect({ type: 'join', code, token: guest.token })
    assert.equal((await receive(c, 'seat')).seat, 1)
    const onBoth = [a, c].map((ws) => receive(ws, 'state', (s) => s.phase === 'running'))
    for (const ws of [a, c]) ws.send(JSON.stringify({ type: 'ready', round: 0 }))
    const [s1, s2] = await Promise.all(onBoth)
    assert.equal(s1.startAt, s2.startAt)
    assert.equal(s1.round, 1)
    assert.ok(s1.startAt > s1.now)
    assert.equal(JSON.stringify(s1).includes(guest.token), false)
    const closing = receive(c, 'error')
    a.send(JSON.stringify({ type: 'leave' }))
    await closing
    assert.equal((await fetch(invite)).status, 404)
  }
)

test(
  'A guest reconnect retains the score but a replacement starts a fresh series',
  { timeout: 9000 },
  async (t) => {
    let now = 100
    t.mock.method(performance, 'now', () => now)
    const { connect } = await testRoom(t)
    const a = connect({ type: 'create' })
    const { code } = await receive(a, 'seat')
    const b = connect({ type: 'join', code })
    const { token } = await receive(b, 'seat')

    // Advance only the referee's clock. The guest drives straight through
    // Glass District and wins while the host sits out.
    async function guestWins(guest) {
      const launch = receive(a, 'state', (s) => s.phase === 'running')
      for (const ws of [a, guest]) ws.send(JSON.stringify({ type: 'ready', round: 0 }))
      const { startAt, round } = await launch
      assert.equal(round, 1)
      const result = receive(a, 'state', (s) => s.phase === 'result')
      const codes = 'E'.repeat(480)
      for (let start = 0; start < 12500; start += codes.length) {
        now = startAt + ((start + codes.length) * 1000) / 120
        const ack = receive(guest, 'pong', (s) => s.sent === start)
        guest.send(JSON.stringify({ type: 'input', round, start, codes }))
        guest.send(JSON.stringify({ type: 'ping', sent: start }))
        await ack
      }
      assert.deepEqual((await result).wins, [0, 1])
    }
    await guestWins(b)
    const rematch = receive(a, 'state', (s) => s.ready[0])
    a.send(JSON.stringify({ type: 'ready', round: 1 }))
    await rematch
    const away = receive(a, 'state', (s) => !s.online[1])
    b.close()
    assert.deepEqual((await away).ready, [false, false])
    const resumed = connect({ type: 'join', code, token })
    const prior = await receive(resumed, 'state')
    assert.equal(prior.phase, 'result')
    assert.deepEqual(prior.wins, [0, 1])

    const left = receive(a, 'state', (s) => !s.online[1])
    resumed.send(JSON.stringify({ type: 'leave' }))
    await left
    const replacement = connect({ type: 'join', code })
    const fresh = await receive(replacement, 'state')
    assert.equal(fresh.phase, 'lobby')
    assert.equal(fresh.round, 0)
    assert.deepEqual(fresh.wins, [0, 0])
    assert.deepEqual(fresh.ready, [false, false])
    assert.ok(fresh.players.every((p) => !p.dnf && !p.car.done && !p.tick))
    await guestWins(replacement)
  }
)
