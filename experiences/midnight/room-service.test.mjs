import assert from 'node:assert/strict'
import { once } from 'node:events'
import { test } from 'node:test'
import { chromium } from 'playwright'
import WebSocket from 'ws'
import { loopback } from './room-service/loopback.mjs'
import { createRaceService } from './room-service/service.mjs'

const ticketPath = '/api/race-night/ticket'
const invited = (seat) => new URL(seat.url).hash.slice('#join='.length)
const headers = (Origin, action, key) => ({
  Origin,
  'X-Race-Action': action,
  'X-Blackpine-Version': String(GhostTape.version(1)),
  ...(key && { Authorization: 'Bearer ' + key }),
})

function waitFor(socket, type, matches = () => true) {
  return new Promise((resolve) => {
    function incoming(frame) {
      const message = JSON.parse(frame)
      if (message.type === type && matches(message)) {
        socket.off('message', incoming)
        resolve(message)
      }
    }
    socket.on('message', incoming)
  })
}

test(
  'Three drivers use HTTP tickets, vote, reconnect, finish, rematch and retire the invite',
  {
    timeout: 8000,
  },
  async (t) => {
    let now = 1000
    const host = await loopback({ clock: () => now })
    t.after(() => host.close())
    const { origin } = host
    const post = (action, key) =>
      fetch(origin + ticketPath, {
        method: 'POST',
        headers: headers(origin, action, key),
      })
    async function issue(action, key) {
      const response = await post(action, key)
      assert.equal(response.status, 200)
      assert.match(response.headers.get('cache-control'), /no-store/)
      const { ticket } = await response.json()
      assert.match(ticket, /^[a-f0-9]{48}$/)
      return ticket
    }
    function open(ticket) {
      const socket = new WebSocket(origin.replace('http:', 'ws:') + '/live', { origin })
      socket.once('open', () => socket.send(ticket))
      return socket
    }
    const ticket = await issue('host')
    const a = open(ticket)
    const seat = await waitFor(a, 'seat')
    assert.equal(seat.seat, 0)
    const invite = invited(seat)
    assert.equal(new URL(seat.url).origin, origin)
    assert.equal(new URL(seat.url).pathname, '/play/midnight-motor-club')
    assert.notEqual(invite, seat.code)
    assert.notEqual(invite, ticket)
    assert.equal((await once(open(ticket), 'close'))[0], 1008)
    assert.equal((await post('join', seat.code)).status, 403)
    assert.equal((await post('resume', invite)).status, 403)
    const grid = waitFor(a, 'state', (s) => s.size === 3 && s.traffic === 'busy')
    a.send(JSON.stringify({ type: 'choose', size: 3 }))
    a.send(JSON.stringify({ type: 'choose', traffic: 'busy' }))
    await grid
    const b = open(await issue('join', invite))
    const second = await waitFor(b, 'seat')
    assert.equal(second.seat, 1)
    assert.equal(second.url, '')
    const c = open(await issue('join', invite))
    const third = await waitFor(c, 'seat')
    assert.equal(third.seat, 2)
    const ballot = waitFor(a, 'state', (s) => s.track === 4)
    b.send(JSON.stringify({ type: 'choose', traffic: 'rush' }))
    for (const socket of [b, c]) socket.send(JSON.stringify({ type: 'choose', vote: 4 }))
    assert.equal((await ballot).traffic, 'busy')
    const starting = [a, b, c].map((socket) =>
      waitFor(socket, 'state', (s) => s.phase === 'running')
    )
    for (const socket of [a, b, c]) socket.send(JSON.stringify({ type: 'ready', round: 0 }))
    const [first, ...others] = await Promise.all(starting)
    for (const other of others) assert.deepEqual(other, first)
    assert.equal(first.raceTrack, 4)
    assert.equal(first.raceTraffic, 'busy')
    const offline = waitFor(a, 'state', (s) => !s.online[2])
    c.close()
    await offline
    const back = open(await issue('resume', third.token))
    const resumed = waitFor(back, 'state')
    assert.equal((await waitFor(back, 'seat')).seat, 2)
    assert.equal((await resumed).startAt, first.startAt)

    // Advance the test clock after every driver has sent four seconds of
    // throttle through the socket. The real referee sets all results.
    const field = [a, b, back]
    const finish = field.map((ws) => waitFor(ws, 'state', (s) => s.phase === 'result'))
    const codes = 'E'.repeat(480)
    for (let start = 0; start < 120 * 240; start += 480) {
      now = first.startAt + ((start + 480) * 1000) / 120
      const ack = field.map((ws) => waitFor(ws, 'pong', (s) => s.sent === start))
      for (const ws of field) {
        ws.send(JSON.stringify({ type: 'input', round: first.round, start, codes }))
        ws.send(JSON.stringify({ type: 'ping', sent: start }))
      }
      await Promise.all(ack)
    }
    now += 1000
    const [result, ...rest] = await Promise.all(finish)
    assert.ok(result.players.every((p) => p.car.done && !p.dnf))
    for (const other of rest) assert.deepEqual(other, result)
    const rematch = waitFor(a, 'state', (s) => s.phase === 'running' && s.round === 2)
    for (const socket of field) socket.send(JSON.stringify({ type: 'ready', round: first.round }))
    assert.deepEqual((await rematch).wins, result.wins)

    const closed = once(back, 'close')
    a.send(JSON.stringify({ type: 'leave' }))
    await closed
    assert.equal((await post('join', invite)).status, 403)
    assert.equal((await post('resume', third.token)).status, 403)
    assert.deepEqual(host.counts(), { rooms: 0, sockets: 0, tickets: 0 })
  }
)

test(
  'Three isolated Chrome contexts start together and recover a seat after a real reload',
  {
    timeout: 30000,
  },
  async (t) => {
    const host = await loopback()
    t.after(() => host.close())
    const browser = await chromium.launch({ channel: 'chrome' })
    t.after(() => browser.close())
    const game = host.origin + '/play/midnight-motor-club'
    const pages = await Promise.all(
      Array.from({ length: 3 }, async () => {
        const context = await browser.newContext()
        const page = await context.newPage()
        page.setDefaultTimeout(8000)
        return page
      })
    )
    const enter = async (page, action) => {
      const result = await page.evaluate(async (action) => {
        const prior = sessionStorage.getItem('proof')
        const key =
          action === 'resume' ? prior : new URLSearchParams(location.hash.slice(1)).get('join')
        history.replaceState(null, '', location.pathname)
        const headers = { 'X-Race-Action': action }
        if (key) headers.Authorization = 'Bearer ' + key
        const response = await fetch('/api/race-night/ticket', {
          method: 'POST',
          credentials: 'omit',
          headers,
        })
        if (!response.ok) return { status: response.status }
        const { ticket, expiresAt } = await response.json()
        const remaining = expiresAt - Date.now()
        const ws = new WebSocket('ws://' + location.host + '/live')
        window.send = (value) => ws.send(JSON.stringify(value))
        ws.onopen = () => ws.send(ticket)
        ws.onmessage = ({ data }) => {
          const message = JSON.parse(data)
          if (message.type === 'seat') {
            sessionStorage.setItem('proof', message.token)
            window.driver = {
              seat: message.seat,
              url: message.url,
              changed: message.token !== prior,
            }
          }
          if (message.type === 'state') window.grid = message
        }
        const pulse = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN)
            window.send({ type: 'ping', sent: performance.now() })
        }, 1000)
        ws.onclose = ({ code }) => {
          window.closedCode = code
          clearInterval(pulse)
        }
        return {
          status: response.status,
          hasPrior: !!prior,
          shortLived: remaining > 0 && remaining <= 15000,
        }
      }, action)
      assert.deepEqual(result, { status: 200, hasPrior: action === 'resume', shortLived: true })
      await page.waitForFunction(() => !!(window.driver && window.grid) || !!window.closedCode)
      assert.equal(await page.evaluate(() => window.closedCode), undefined)
      assert.equal(page.url(), game)
      assert.ok(await page.evaluate(() => window.driver.changed))
      return page.evaluate(() => window.driver.seat)
    }
    const [a, b, c] = pages
    await a.goto(game)
    assert.equal(await enter(a, 'host'), 0)
    await a.evaluate(() => window.send({ type: 'choose', size: 3 }))
    await a.waitForFunction(() => window.grid.size === 3)
    const link = await a.evaluate(() => window.driver.url)
    await Promise.all([b.goto(link), c.goto(link)])
    const seats = await Promise.all([enter(b, 'join'), enter(c, 'join')])
    assert.deepEqual([...seats].sort(), [1, 2])
    await Promise.all(
      pages.map(async (page) => {
        await page.waitForFunction(() => window.grid.online.every(Boolean))
        await page.evaluate(() => window.send({ type: 'ready', round: 0 }))
        await page.waitForFunction(() => window.grid.phase === 'running')
      })
    )
    const start = await a.evaluate(() => window.grid.startAt)
    await c.reload()
    await a.waitForFunction((seat) => !window.grid.online[seat], seats[1])
    // The browser still has its tab proof, but the server must not restore
    // anyone from a URL or cookies when the request omits that proof.
    assert.equal(
      await c.evaluate(
        async () =>
          (
            await fetch('/api/race-night/ticket', {
              method: 'POST',
              headers: { 'X-Race-Action': 'resume' },
            })
          ).status
      ),
      403
    )
    assert.equal(await enter(c, 'resume'), seats[1])
    await Promise.all(
      pages.map(async (page) => {
        await page.waitForFunction(() => window.grid.online.every(Boolean))
        assert.equal(await page.evaluate(() => window.grid.startAt), start)
        assert.deepEqual(await page.context().storageState(), { cookies: [], origins: [] })
      })
    )
    assert.deepEqual(host.counts(), { rooms: 1, sockets: 3, tickets: 0 })
    await a.evaluate(() => window.send({ type: 'leave' }))
    await b.waitForFunction(() => window.closedCode === 1000)
  }
)

function model() {
  const siteOrigin = 'https://example.test'
  let now = 1000
  const service = createRaceService({ siteOrigin, clock: () => now })
  function issue(action, key, client = 'client', origin = siteOrigin, byo, grid) {
    return service.issue(
      new Request(siteOrigin + ticketPath, {
        method: 'POST',
        headers: {
          ...headers(origin, action, key),
          ...(byo && { 'X-Race-BYO': byo }),
          ...(grid && { 'X-Race-Grid': grid }),
        },
      }),
      client
    )
  }
  function start(origin = siteOrigin) {
    const socket = {
      close: (code) => (socket.closed = code),
      send(data) {
        const message = JSON.parse(data)
        socket[message.type] = message
      },
      origin,
    }
    const peer = service.connect(socket)
    return peer && Object.assign(socket, peer)
  }
  async function connect(action, key, byo, grid) {
    const { ticket } = await issue(action, key, 'client', siteOrigin, byo, grid).json()
    const socket = start()
    socket.message(ticket)
    return socket
  }
  return {
    issue,
    start,
    connect,
    counts: service.counts,
    step(ms) {
      now += ms
      service.tick()
    },
  }
}

test('The ticket adapter passes the road physics version to the room', async () => {
  const m = model()
  const a = await m.connect('host')
  const b = await m.connect('join', invited(a.seat))
  a.message(JSON.stringify({ type: 'choose', vote: 1 }))
  for (const p of [a, b]) p.message(JSON.stringify({ type: 'ready', round: 0 }))
  assert.equal(b.state.phase, 'running')
  assert.equal(b.state.raceTrack, 1)
  assert.equal(b.state.blackpine, 2)
  assert.equal(b.state.byo, false)
})

test('The same grid version is required to join and reclaim a Tern in a Balanced room', async () => {
  const m = model()
  const host = await m.connect('host', null, '1', '2')
  assert.equal(host.state.rule, 'balanced')
  const invite = invited(host.seat)
  host.message(JSON.stringify({ type: 'choose', car: 'tern' }))
  for (const version of [undefined, '1', '2, 1', '4', '03', '3, 2']) {
    const old = await m.connect('join', invite, '1', version)
    assert.equal(old.closed, 1008)
    assert.match(old.error.message, /Reload/)
    assert.deepEqual(host.state.occupied, [true, false])
  }
  const guest = await m.connect('join', invite, '1', '2')
  guest.message(JSON.stringify({ type: 'choose', car: 'relay' }))
  for (const p of [host, guest])
    p.message(JSON.stringify({ type: 'ready', round: 0, revision: p.state.revision }))
  const start = guest.state
  assert.equal(start.phase, 'running')
  assert.equal(start.grid, 2)
  assert.equal(start.raceRule, 'balanced')
  assert.deepEqual(start.raceCars, ['tern', 'relay'])
  host.disconnect()
  const old = await m.connect('resume', host.seat.token, '1')
  assert.equal(old.closed, 1008)
  assert.match(old.error.message, /Reload/)
  const back = await m.connect('resume', host.seat.token, '1', '2')
  assert.equal(back.seat.seat, 0)
  assert.notEqual(back.seat.token, host.seat.token)
  assert.equal(back.state.startAt, start.startAt)
  assert.deepEqual(back.state.raceCars, start.raceCars)
  assert.deepEqual(back.state.players, start.players)
})

test('The ticket adapter negotiates Bring Your Own for joining and resuming a tuned seat', async () => {
  const m = model()
  const host = await m.connect('host', null, '1')
  const invite = invited(host.seat)
  const old = await m.connect('join', invite, '2')
  assert.equal(host.state.byo, false)
  old.message(JSON.stringify({ type: 'leave' }))
  const guest = await m.connect('join', invite, '1')
  assert.equal(guest.state.byo, true)
  const kit = {
    id: 'comet',
    name: 'Ridge',
    number: '07',
    paint: '#36cbb2',
    plate: 'NIGHT',
    style: { livery: 3 },
    parts: ['brake', 'grip'],
  }
  host.message(JSON.stringify({ type: 'choose', rule: 'tuned' }))
  guest.message(JSON.stringify({ type: 'choose', kit }))
  for (const p of [host, guest]) {
    p.message(JSON.stringify({ type: 'ready', round: 0, revision: p.state.revision }))
  }
  const start = guest.state
  assert.equal(start.phase, 'running')
  assert.equal(start.raceRule, 'tuned')
  assert.deepEqual(start.players[1].car.tune, Club.spec('comet', kit).tune)
  guest.disconnect()
  const outdated = await m.connect('resume', guest.seat.token)
  assert.equal(outdated.closed, 1008)
  const back = await m.connect('resume', guest.seat.token, '1')
  assert.equal(back.seat.seat, 1)
  assert.equal(back.state.startAt, start.startAt)
  assert.equal(back.state.raceKits[1].name, kit.name)
  assert.deepEqual(back.state.players[1].car.tune, start.players[1].car.tune)
})

test('Origins, admission windows and idle sockets are bounded before a room opens', async () => {
  const m = model()
  assert.equal(m.start('https://other.test'), null)
  assert.equal(m.issue('host', null, 'client', 'https://other.test').status, 403)
  const ticket = (await m.issue('host').json()).ticket
  for (let i = 0; i < 2; i++) assert.equal(m.issue('host').status, 200)
  assert.equal(m.issue('host').status, 429)
  for (let i = 0; i < 3; i++) assert.equal(m.issue('host', null, 'neighbor').status, 200)
  assert.equal(m.issue('host', null, 'third').status, 503)
  const pending = Array.from({ length: 18 }, () => m.start())
  assert.equal(m.start(), null)
  m.step(5000)
  assert.ok(pending.every((s) => s.closed === 1001))
  m.step(10000)
  const stale = m.start()
  stale.message(ticket)
  assert.equal(stale.closed, 1008)
  assert.deepEqual(m.counts(), { rooms: 0, sockets: 0, tickets: 0 })
  m.step(45000)
  assert.equal(m.issue('host').status, 200)
})

test('Only the assigned room and seat are restored and a retired room invalidates pending tickets', async () => {
  const m = model()
  const a = await m.connect('host')
  const b = await m.connect('host')
  const guest = await m.connect('join', invited(b.seat))
  assert.equal(guest.seat.code, b.seat.code)
  guest.message(JSON.stringify({ type: 'join', code: a.seat.code }))
  assert.deepEqual(a.state.online, [true, false])
  const pending = (await m.issue('join', invited(a.seat)).json()).ticket
  a.message(JSON.stringify({ type: 'leave' }))
  const stale = m.start()
  stale.message(pending)
  assert.equal(stale.closed, 1008)
  b.disconnect()
  const back = await m.connect('resume', b.seat.token)
  assert.equal(back.seat.seat, 0)
  assert.equal(back.seat.code, b.seat.code)
  guest.message(JSON.stringify({ type: 'leave' }))
  assert.equal(m.issue('resume', guest.seat.token).status, 403)
  back.disconnect()
  m.step(61000)
  assert.equal(m.counts().rooms, 0)
})

test('An expiring link cannot mint a longer ticket and heartbeats cannot hold an idle room', async () => {
  const m = model()
  const host = await m.connect('host')
  function heartbeat() {
    host.message(JSON.stringify({ type: 'ping', sent: 42 }))
    m.step(10000)
  }
  for (let i = 0; i < 29; i++) heartbeat()
  const invite = invited(host.seat)
  const { ticket, expiresAt } = await m.issue('join', invite).json()
  assert.equal(expiresAt, host.seat.inviteUntil)
  heartbeat()
  assert.equal(m.issue('join', invite).status, 403)
  const late = m.start()
  late.message(ticket)
  assert.equal(late.closed, 1008)
  assert.equal(m.counts().rooms, 1)
  for (let i = 0; i < 30; i++) heartbeat()
  assert.equal(host.closed, 1001)
  assert.deepEqual(m.counts(), { rooms: 0, sockets: 0, tickets: 0 })
})

test('Only the host can replace an invite, including any outstanding guest passes', async () => {
  const m = model()
  const a = await m.connect('host')
  const original = invited(a.seat)
  const b = await m.connect('join', original)
  m.step(6000)
  const renew = JSON.stringify({ type: 'renew' })
  b.message(renew)
  assert.equal(b.invite, undefined)
  const { ticket } = await m.issue('join', original).json()
  a.message(renew)
  const replacement = invited(a.invite)
  assert.notEqual(replacement, original)
  assert.equal(m.issue('join', original).status, 403)
  const old = m.start()
  old.message(ticket)
  assert.equal(old.closed, 1008)
  assert.deepEqual(a.state.online, [true, true])
  b.message(JSON.stringify({ type: 'leave' }))
  const c = await m.connect('join', replacement)
  assert.equal(c.seat.seat, 1)
  assert.equal(c.seat.code, a.seat.code)
})

test('A seat proof rotates on return and cannot extend a 30-second reservation', async () => {
  const m = model()
  const host = await m.connect('host')
  const guest = await m.connect('join', invited(host.seat))
  const first = guest.seat.token
  assert.equal(m.issue('resume', first).status, 403)
  guest.disconnect()
  const duplicate = await m.issue('resume', first).json()
  const back = await m.connect('resume', first)
  assert.equal(back.seat.seat, 1)
  assert.notEqual(back.seat.token, first)
  back.disconnect()
  assert.equal(m.issue('resume', first).status, 403)
  const stale = m.start()
  stale.message(duplicate.ticket)
  assert.equal(stale.closed, 1008)
  const advance = () => {
    host.message(JSON.stringify({ type: 'ping', sent: 5 }))
    m.step(10000)
  }
  advance()
  advance()
  const expiring = await m.issue('resume', back.seat.token).json()
  advance()
  const late = m.start()
  late.message(expiring.ticket)
  assert.equal(late.closed, 1008)
  assert.equal(m.issue('resume', back.seat.token).status, 403)
  m.step(100)
  const c = await m.connect('join', invited(host.seat))
  assert.equal(c.seat.seat, 1)
})
