import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request } from 'node:https'
import { test } from 'node:test'
import WebSocket from 'ws'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { buildClubhouse, stageClubhouse } from './room-service/pack.mjs'
import { cfRuntime, simulate } from './room-service/preview.mjs'

const siteOrigin = 'https://arcade.example'
const publicOrigin = 'https://buildwithtreez.com'
const clubhouse = 'https://clubhouse-012abc--buildwithtreez.netlify.app'
const keeper = 'https://safekeeping-345def--buildwithtreez.netlify.app'
const stagingProof = randomBytes(24).toString('hex')
const hostDigest = createHash('sha256').update(stagingProof).digest('hex')
const localRuntime = {
  timeout: 45000,
  skip: cfRuntime() ? false : 'The local cf CLI runtime is required for Worker simulation',
}
const ticketHeaders = {
  'X-Race-BYO': '1',
  'X-Race-Grid': '2',
  'X-Blackpine-Version': '2',
}
const hostHeaders = { ...ticketHeaders, 'X-Race-Action': 'host', 'X-Clubhouse-Host': stagingProof }

test('The remote staging bundle requires a canonical origin and a host digest', async () => {
  for (const settings of [
    { siteOrigin },
    { siteOrigin, hostDigest: stagingProof },
    { siteOrigin: siteOrigin + '/', hostDigest },
    { siteOrigin: siteOrigin + '/game', hostDigest },
    { siteOrigin: 'http://arcade.example', hostDigest },
    { siteOrigin, local: true },
  ])
    await assert.rejects(buildClubhouse(settings))
  const script = await buildClubhouse({ siteOrigin, hostDigest })
  assert.ok(script.includes('export class Clubhouse'))
  assert.ok(script.includes(hostDigest))
  assert.ok(!script.includes(stagingProof))
  assert.ok(!/\.mp3|data:audio|<!doctype html>|\bwindow\.\w+|\.key\b/.test(script))
  const closed = await buildClubhouse({ siteOrigin, closed: true })
  assert.ok(!closed.includes(hostDigest))
})

test('Production rooms require the public game origin and their own binding', async (t) => {
  const root = await mkdtemp(join(tmpdir(), 'midnight-room-package-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const options = { production: true, siteOrigin: publicOrigin, root }
  await assert.rejects(
    stageClubhouse({ ...options, hostDigest, secondaryOrigin: keeper }),
    /staging/
  )
  await assert.rejects(
    stageClubhouse({ ...options, closed: true, siteOrigin }),
    /public game origin/
  )
  await assert.rejects(
    stageClubhouse({ ...options, closed: true, production: false }),
    /public game origin/
  )
  await assert.rejects(stageClubhouse(options), /digest/)
  const out = join(root, '.cloudflare/output/v0/workers/default')
  for (const closed of [false, true]) {
    const pkg = await stageClubhouse({ ...options, closed, hostDigest: closed ? '' : hostDigest })
    const [config, script] = await Promise.all([
      readFile(join(out, 'worker.config.json'), 'utf8').then(JSON.parse),
      readFile(join(out, 'bundle/index.mjs'), 'utf8'),
    ])
    assert.equal(pkg.name, 'midnight-clubhouse')
    assert.equal(config.name, pkg.name)
    assert.equal(config.env.CLUB.worker, pkg.name)
    assert.equal(config.previewUrls, false)
    assert.ok(script.includes(publicOrigin))
    assert.ok(script.includes('const closed=' + closed))
    assert.equal(script.includes(hostDigest), !closed)
  }
})

test('Only a canonical Clubhouse and Safe Keeping staging pair can share a meter', async () => {
  for (const [primary, secondaryOrigin] of [
    [publicOrigin, keeper],
    [clubhouse, publicOrigin],
    [clubhouse, clubhouse],
    [keeper, clubhouse],
    [siteOrigin, keeper],
    [clubhouse, keeper + '/'],
    [clubhouse, keeper + '.example'],
    [clubhouse, keeper.replace('https:', 'http:')],
    [clubhouse, keeper.replace('345def', '*')],
  ])
    await assert.rejects(
      buildClubhouse({ siteOrigin: primary, secondaryOrigin, hostDigest }),
      /staging/
    )
})

// Use ephemeral loopback HTTPS with the cf simulator's local certificate.
// No external addresses or real credentials are involved.
async function worker(
  t,
  {
    closed = false,
    trustedOrigin = siteOrigin,
    proof = stagingProof,
    secondaryOrigin,
    controlDigest,
    verification,
  } = {}
) {
  const runtime = await simulate({
    siteOrigin: trustedOrigin,
    secondaryOrigin,
    controlDigest,
    openInvitations: !!verification,
    verification,
    hostDigest: closed ? '' : createHash('sha256').update(proof).digest('hex'),
    closed,
  })
  const root = runtime.origin
  assert.equal(new URL(root).hostname, '127.0.0.1')
  assert.equal(new URL(root).protocol, 'https:')
  const peers = []
  t.after(async () => {
    for (const ws of peers) if (ws.readyState === WebSocket.OPEN) ws.terminate()
    await runtime.close()
  })
  const http = (headers = {}, path = '/ticket', method = 'POST') =>
    new Promise((resolve, reject) => {
      const req = request(
        root + path,
        { method, rejectUnauthorized: false, headers: { Origin: trustedOrigin, ...headers } },
        (res) => {
          const data = []
          res.on('data', (chunk) => data.push(chunk))
          res.once('error', reject)
          res.on('end', () =>
            resolve({
              status: res.statusCode,
              headers: res.headers,
              body: Buffer.concat(data).toString('utf8'),
            })
          )
        }
      )
      req.on('error', reject)
      req.end()
    })
  const issue = async (headers) => {
    const result = await http(headers)
    assert.equal(result.status, 200)
    assert.equal(result.headers['access-control-allow-origin'], headers.Origin || trustedOrigin)
    assert.match(result.headers['cache-control'], /no-store/)
    const data = JSON.parse(result.body)
    assert.deepEqual(Object.keys(data).sort(), ['expiresAt', 'ticket'])
    assert.ok(/^[a-f0-9]{48}$/.test(data.ticket))
    return data.ticket
  }
  function socket(path = '/live', origin = trustedOrigin) {
    const ws = new WebSocket(root.replace('https:', 'wss:') + path, {
      origin,
      rejectUnauthorized: false,
    })
    peers.push(ws)
    return ws
  }
  async function join(ticket, origin = trustedOrigin) {
    const ws = socket('/live', origin)
    await once(ws, 'open')
    const first = waitFor(ws, 'seat')
    ws.send(ticket)
    const seat = await first
    assert.ok(!JSON.stringify(seat).includes(proof))
    return { ws, seat }
  }
  return { http, socket, join, issue, root }
}

function waitFor(ws, type, match = () => true) {
  return new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(Error('Missing ' + type + ' message')), 12000)
    function incoming(raw) {
      const msg = JSON.parse(raw)
      if (msg.type === type && match(msg)) {
        clearTimeout(timeout)
        ws.off('message', incoming)
        resolve(msg)
      }
    }
    ws.on('message', incoming)
  })
}
const visitor = (action, key) => ({
  ...ticketHeaders,
  'X-Race-Action': action,
  Authorization: 'Bearer ' + key,
})
const send = (ws, message) => ws.send(JSON.stringify(message))

test(
  'Safe Keeping is owner-only and shares Race Control without sharing tickets, invitations or seats',
  localRuntime,
  async (t) => {
    const admin = randomBytes(24).toString('hex')
    const verified = []
    const { http, issue, socket, join, root } = await worker(t, {
      trustedOrigin: clubhouse,
      secondaryOrigin: keeper,
      controlDigest: createHash('sha256').update(admin).digest('hex'),
      verification: async (request) => {
        const { response } = await request.json()
        verified.push(response)
        return cfRuntime().Response.json({
          success: true,
          hostname: new URL(response === 'primary' ? clubhouse : keeper).hostname,
          action: 'host_race',
        })
      },
    })
    const control = async (action) => {
      const result = await http(
        { Origin: root, 'X-Clubhouse-Control': admin, 'X-Control-Action': action },
        '/control'
      )
      assert.equal(result.status, 200)
      assert.equal(result.headers['access-control-allow-origin'], undefined)
      return JSON.parse(result.body)
    }
    const preflight = {
      Origin: keeper,
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'x-race-action,x-race-byo,x-race-grid,x-clubhouse-host',
    }
    const accepted = await http(preflight, '/ticket', 'OPTIONS')
    assert.equal(accepted.status, 204)
    assert.equal(accepted.headers['access-control-allow-origin'], keeper)
    for (const Origin of [publicOrigin, keeper + '.example', keeper.replace('345def', '345de0')]) {
      const refused = await http({ ...preflight, Origin }, '/ticket', 'OPTIONS')
      assert.equal(refused.status, 403)
      assert.equal(refused.headers['access-control-allow-origin'], undefined)
    }
    const publicHost = { 'X-Race-Action': 'host', 'X-Clubhouse-Turnstile': 'secondary' }
    assert.equal((await http({ Origin: keeper, 'X-Race-Action': 'host' })).status, 403)
    assert.equal((await http({ Origin: keeper, ...publicHost })).status, 403)
    assert.deepEqual(verified, [])
    assert.equal((await http(publicHost)).status, 403)
    const primary = await join(await issue({ ...publicHost, 'X-Clubhouse-Turnstile': 'primary' }))
    assert.equal(new URL(primary.seat.url).origin, clubhouse)
    assert.deepEqual(verified, ['secondary', 'primary'])
    assert.equal((await control('pause')).paused, true)

    const pass = await issue({ ...hostHeaders, Origin: keeper })
    const wrongSocket = socket()
    await once(wrongSocket, 'open')
    const rejected = once(wrongSocket, 'close')
    wrongSocket.send(pass)
    assert.equal((await rejected)[0], 1008)
    const host = await join(pass, keeper)
    assert.equal(new URL(host.seat.url).origin, keeper)
    const secondaryInvite = visitor('join', new URL(host.seat.url).hash.slice(6))
    const primaryInvite = visitor('join', new URL(primary.seat.url).hash.slice(6))
    assert.equal((await http(secondaryInvite)).status, 403)
    assert.equal((await http({ ...primaryInvite, Origin: keeper })).status, 403)
    const guest = await join(await issue({ ...secondaryInvite, Origin: keeper }), keeper)
    const status = await control('status')
    assert.equal(status.paused, true)
    assert.equal(status.publicRooms, 1)
    assert.equal(status.ownerRooms, 1)
    assert.equal(status.drivers, 3)
    const gone = waitFor(host.ws, 'state', (state) => !state.online[1])
    guest.ws.close()
    await gone
    const resume = visitor('resume', guest.seat.token)
    assert.equal((await http(resume)).status, 403)
    const returned = await join(await issue({ ...resume, Origin: keeper }), keeper)
    assert.equal(returned.seat.seat, 1)
    assert.notEqual(guest.seat.token, returned.seat.token)
    const closed = once(returned.ws, 'close')
    send(host.ws, { type: 'leave' })
    await closed
    assert.equal((await control('status')).publicRooms, 1)
    assert.equal((await control('resume')).paused, false)
    assert.equal((await http({ Origin: keeper, ...publicHost })).status, 403)
    send(primary.ws, { type: 'leave' })
  }
)

test(
  'Clubhouse checks the exact origin, allowed headers, request paths and admission limits',
  localRuntime,
  async (t) => {
    const { http, socket } = await worker(t)
    const preflight = {
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers':
        'x-race-action, x-blackpine-version, x-race-byo, x-race-grid, authorization, x-clubhouse-host',
    }
    const approved = await http(preflight, '/ticket', 'OPTIONS')
    assert.equal(approved.status, 204)
    assert.equal(approved.headers['access-control-allow-origin'], siteOrigin)
    assert.match(approved.headers['access-control-allow-headers'], /x-race-grid/i)
    assert.ok(!approved.headers['access-control-allow-credentials'])
    const wrong = await http(
      { ...preflight, 'Access-Control-Request-Headers': 'x-invented' },
      '/ticket',
      'OPTIONS'
    )
    assert.equal(wrong.status, 403)
    assert.equal(wrong.headers['access-control-allow-origin'], undefined)
    for (const Origin of [
      'null',
      siteOrigin + '.example',
      siteOrigin + '/',
      'http://arcade.example',
    ]) {
      const result = await http({ ...hostHeaders, Origin })
      assert.equal(result.status, 403)
      assert.equal(result.headers['access-control-allow-origin'], undefined)
    }
    assert.equal((await http(hostHeaders, '/ticket?query')).status, 404)
    assert.equal((await http(hostHeaders, '/ticket/')).status, 404)
    assert.equal((await http(hostHeaders, '/live')).status, 404)
    assert.equal((await http(hostHeaders, '/ticket', 'GET')).status, 405)
    assert.equal((await http({ 'X-Race-Action': 'host' })).status, 403)
    assert.equal((await http({ ...hostHeaders, 'X-Clubhouse-Host': '0'.repeat(48) })).status, 403)
    assert.equal((await http({ ...hostHeaders, 'X-Race-Action': 'join' })).status, 403)
    for (const [path, origin] of [
      ['/live', 'https://other.example'],
      ['/ticket', siteOrigin],
      ['/live?query', siteOrigin],
    ]) {
      const ws = socket(path, origin)
      const [err] = await once(ws, 'error')
      assert.match(err.message, /Unexpected server response: 40[345]/)
    }
    for (let i = 0; i < 4; i++) {
      const result = await http({ ...hostHeaders, 'X-Clubhouse-Client': 'spoof-' + i })
      assert.equal(result.status, i === 3 ? 429 : 200)
    }
  }
)

test(
  'The packed referee accepts every earned wrap, preserves parts on resume and rejects unknown styles',
  localRuntime,
  async (t) => {
    // Exercise the code actually shipped in the Worker, not just the browser's
    // CrewKit module. A previous Grid 2 bundle accepted only the first four.
    const { issue, join } = await worker(t, { trustedOrigin: clubhouse, secondaryOrigin: keeper })
    const host = await join(await issue({ ...hostHeaders, Origin: keeper }), keeper)
    const invite = new URL(host.seat.url).hash.slice(6)
    const guest = await join(await issue({ ...visitor('join', invite), Origin: keeper }), keeper)
    const drivers = [host, guest]
    const entry = (i, livery) => ({
      id: i ? 'relay' : 'tern',
      paint: i ? '#9577ff' : '#23e8c2',
      name: i ? 'River' : 'Rowan',
      plate: i ? 'GLASS' : 'HARBOR',
      number: i ? '24' : '25',
      style: { livery, wheels: 2, accent: 3 },
      parts: i ? ['brake', 'grip'] : ['engine', 'gears'],
    })
    const expectBoth = (match) => Promise.all(drivers.map(({ ws }) => waitFor(ws, 'state', match)))
    let revision
    for (const first of [0, 2, 4, 6]) {
      const updates = expectBoth((s) => s.kits?.every((kit, i) => kit?.style.livery === first + i))
      drivers.forEach(({ ws }, i) => send(ws, { type: 'choose', kit: entry(i, first + i) }))
      const [a, b] = await updates
      revision = a.revision
      assert.deepEqual(a.kits, b.kits)
      assert.deepEqual(a.cars, ['tern', 'relay'])
    }

    // A subsequent valid ballot on the same socket is a barrier for the
    // malformed choice. Neither an invalid style nor a private field can
    // change the kit or advance the starting grid's revision.
    const current = waitFor(host.ws, 'state', (s) => s.rule === 'tuned')
    send(host.ws, { type: 'choose', kit: entry(0, 8) })
    send(host.ws, { type: 'choose', kit: { ...entry(0, 0), money: 90000 } })
    send(host.ws, { type: 'choose', rule: 'tuned' })
    const grid = await current
    assert.equal(grid.revision, revision + 1)
    assert.deepEqual(
      grid.kits.map((k) => k.style.livery),
      [6, 7]
    )
    const launch = expectBoth((s) => s.phase === 'running' && s.raceKits)
    for (const { ws } of drivers)
      send(ws, { type: 'ready', revision: grid.revision, round: grid.round })
    const [a, b] = await launch
    assert.deepEqual(a.raceKits, grid.kits)
    assert.deepEqual(b.raceKits, a.raceKits)
    assert.equal(a.players[1].car.tune.trackPads, true)
    assert.equal(a.players[1].car.tune.sportTires, true)

    const offline = waitFor(host.ws, 'state', (s) => !s.online[1])
    guest.ws.close()
    await offline
    const resume = await issue({ ...visitor('resume', guest.seat.token), Origin: keeper })
    const restored = waitFor(host.ws, 'state', (s) => s.online[1] && s.raceKits)
    const back = await join(resume, keeper)
    assert.equal(back.seat.seat, 1)
    const state = await restored
    assert.equal(state.startAt, a.startAt)
    assert.deepEqual(state.raceKits, a.raceKits)
    assert.deepEqual(state.players[1].car.tune, a.players[1].car.tune)
  }
)

test(
  'The packaged Worker enforces the Tuned class and restores both Velt builds on Blackpine',
  localRuntime,
  async (t) => {
    const { http, socket, issue, join } = await worker(t)
    const street = { 'X-Race-Grid': '3' }
    const host = await join(await issue({ ...hostHeaders, ...street }))
    const key = new URL(host.seat.url).hash.slice(6)
    const guest = await join(await issue({ ...visitor('join', key), ...street }))
    const cars = [host.ws, guest.ws]
    const both = (match) => Promise.all(cars.map((ws) => waitFor(ws, 'state', match)))
    const setup = both((s) => s.track === 1 && s.rule === 'tuned' && s.kits.every(Boolean))
    send(host.ws, { type: 'choose', vote: 1 })
    send(host.ws, { type: 'choose', rule: 'tuned' })
    cars.forEach((ws, i) =>
      send(ws, {
        type: 'choose',
        kit: {
          id: 'velt',
          name: i ? 'Rook' : 'Atlas',
          paint: i ? '#1859d8' : '#3ad9ff',
          number: i ? '09' : '12',
          plate: i ? 'TIRES' : 'TURBO',
          style: { livery: i ? 7 : 3, wheels: i ? 2 : 3, glow: i ? 2 : 5 },
          parts: ['engine', 'gears', 'grip', 'brake'],
          levels: {
            engine: 2,
            gears: 2,
            brake: 3,
            grip: i ? 3 : 2,
            turbo: i ? 2 : 3,
            suspension: 2,
          },
        },
      })
    )
    const [a, b] = await setup
    assert.equal(a.grid, 3)
    assert.deepEqual(a.kits, b.kits)
    const change = ({ round, revision }, limit) =>
      send(host.ws, { type: 'choose', round, revision, limit })
    const blocked = both((s) => s.limit === 210)
    change(a, 210)
    const [lower] = await blocked
    assert.deepEqual(lower.over, [true, true])
    for (const ws of cars) send(ws, { type: 'ready', round: lower.round, revision: lower.revision })
    const higher = both((s) => s.limit === 260)
    change(lower, 260)
    const [legal] = await higher
    assert.equal(legal.phase, 'lobby')
    assert.deepEqual(legal.ready, [false, false])
    assert.deepEqual(legal.over, [false, false])
    const start = both((s) => s.phase === 'running' && s.raceKits)
    for (const ws of cars) send(ws, { type: 'ready', round: legal.round, revision: legal.revision })
    const [first, second] = await start
    assert.equal(first.raceTrack, 1)
    assert.equal(first.raceLimit, 260)
    assert.deepEqual(first.raceKits, a.kits)
    assert.deepEqual(first.players, second.players)
    const [turbo, grip] = first.players.map((p) => p.car.tune)
    assert.ok(turbo.top > grip.top && turbo.grip < grip.grip)
    assert.ok(turbo.trackPads && grip.sportTires)

    const offline = waitFor(host.ws, 'state', (s) => !s.online[1])
    guest.ws.close()
    await offline
    const proof = visitor('resume', guest.seat.token)
    const old = socket()
    await once(old, 'open')
    const refused = once(old, 'close')
    old.send(await issue(proof))
    assert.equal((await refused)[0], 1008)
    const restored = waitFor(host.ws, 'state', (s) => s.online[1] && s.raceKits)
    const back = await join(await issue({ ...proof, ...street }))
    const state = await restored
    assert.equal(back.seat.seat, 1)
    assert.equal(state.startAt, first.startAt)
    assert.equal(state.raceLimit, 260)
    assert.deepEqual(state.raceKits, first.raceKits)
    assert.deepEqual(
      state.players.map((p) => p.car.tune),
      [turbo, grip]
    )
    assert.equal((await http({ ...proof, ...street })).status, 403)
  }
)

test(
  'Simulated TLS Clubhouse starts a three-seat heat and rotates the returning seat proof',
  localRuntime,
  async (t) => {
    const { http, socket, join, issue } = await worker(t)
    const ticket = await issue(hostHeaders)
    const host = await join(ticket)
    assert.equal(host.seat.seat, 0)
    const invitation = new URL(host.seat.url)
    assert.equal(invitation.origin, siteOrigin)
    assert.equal(invitation.pathname, '/play/midnight-motor-club')
    assert.equal(invitation.search, '')
    assert.ok(/^#join=[a-f0-9]{48}$/.test(invitation.hash))
    const invite = visitor('join', invitation.hash.slice(6))
    const spent = socket()
    await once(spent, 'open')
    const refused = once(spent, 'close')
    spent.send(ticket)
    assert.equal((await refused)[0], 1008)
    const change = waitFor(
      host.ws,
      'state',
      (s) => s.size === 3 && s.traffic === 'busy' && s.rule === 'tuned'
    )
    send(host.ws, { type: 'choose', size: 3 })
    send(host.ws, { type: 'choose', traffic: 'busy' })
    send(host.ws, { type: 'choose', rule: 'tuned' })
    await change
    const full = waitFor(host.ws, 'state', (s) => s.online.every(Boolean))
    const b = await join(await issue(invite))
    const c = await join(await issue(invite))
    const grid = await full
    assert.ok(grid.byo)
    assert.equal(grid.grid, 2)
    assert.equal(grid.blackpine, 2)
    assert.equal(b.seat.url, '')
    assert.equal(c.seat.url, '')
    const starting = [host, b, c].map(({ ws }) =>
      waitFor(ws, 'state', (s) => s.phase === 'running')
    )
    for (const { ws } of [host, b, c])
      send(ws, { type: 'ready', round: 0, revision: grid.revision })
    const [aStart, bStart, cStart] = await Promise.all(starting)
    assert.equal(aStart.startAt, bStart.startAt)
    assert.equal(aStart.startAt, cStart.startAt)
    const gone = waitFor(host.ws, 'state', (s) => !s.online[2])
    c.ws.close()
    await gone
    const proof = visitor('resume', c.seat.token)
    const resumeTicket = await issue(proof)
    const resume = socket()
    await once(resume, 'open')
    const seat = waitFor(resume, 'seat')
    const resumed = waitFor(resume, 'state')
    resume.send(resumeTicket)
    const { token, seat: index } = await seat
    assert.equal(index, 2)
    assert.ok(token !== c.seat.token)
    assert.equal((await resumed).startAt, aStart.startAt)
    assert.equal((await http(proof)).status, 403)
    const pong = waitFor(resume, 'pong')
    send(resume, { type: 'ping', sent: 1 })
    assert.equal((await pong).sent, 1)
    const done = once(resume, 'close')
    send(host.ws, { type: 'leave' })
    await done
    assert.equal((await http(invite)).status, 403)
    assert.equal((await http(visitor('resume', token))).status, 403)
  }
)

test(
  'The public-origin Worker starts an Invitational over loopback TLS and rejects the preview origin and host pass',
  localRuntime,
  async (t) => {
    const proof = randomBytes(24).toString('hex')
    const { http, socket, issue, join } = await worker(t, { trustedOrigin: publicOrigin, proof })
    const hostRequest = { ...hostHeaders, 'X-Clubhouse-Host': proof }
    const preview = await http({ ...hostRequest, Origin: siteOrigin })
    assert.equal(preview.status, 403)
    assert.equal(preview.headers['access-control-allow-origin'], undefined)
    assert.equal((await http(hostHeaders)).status, 403)
    const [denied] = await once(socket('/live', siteOrigin), 'error')
    assert.match(denied.message, /Unexpected server response: 403/)

    const host = await join(await issue(hostRequest))
    const invitation = new URL(host.seat.url)
    assert.equal(invitation.origin, publicOrigin)
    assert.equal(invitation.pathname, '/play/midnight-motor-club')
    const invite = visitor('join', invitation.hash.slice(6))
    const guest = await join(await issue(invite))
    assert.equal(guest.seat.url, '')
    const grid = [host.ws, guest.ws]
    const connected = waitFor(host.ws, 'state', (s) => s.online.every(Boolean) && s.cupReady)
    for (const ws of grid) send(ws, { type: 'capabilities', cup: 1 })
    const { round, revision } = await connected
    const chosen = grid.map((ws) => waitFor(ws, 'state', (s) => !!s.cup))
    send(host.ws, { type: 'choose', format: 'cup', round, revision })
    const [a, b] = await Promise.all(chosen)
    assert.deepEqual(a.cup, b.cup)
    assert.deepEqual(a.cup.points, [0, 0])
    assert.equal(a.grid, 2)
    assert.equal(a.rule, 'balanced')
    const picked = grid.map((ws) => waitFor(ws, 'state', (s) => s.cars[0] === 'tern'))
    send(host.ws, { type: 'choose', car: 'tern', round: a.round, revision: a.revision })
    const [next] = await Promise.all(picked)
    const start = grid.map((ws) => waitFor(ws, 'state', (s) => s.phase === 'running'))
    for (const ws of grid) send(ws, { type: 'ready', round: next.round, revision: next.revision })
    const [first, second] = await Promise.all(start)
    assert.equal(first.raceTrack, 3)
    assert.equal(first.raceRule, 'balanced')
    assert.deepEqual(second.raceCars, ['tern', 'vesper'])
    assert.equal(first.startAt, second.startAt)
    const exits = grid.map((ws) => once(ws, 'close'))
    send(host.ws, { type: 'leave' })
    for (const [code] of await Promise.all(exits)) assert.equal(code, 1000)
    assert.equal((await http(invite)).status, 403)
    assert.equal((await http(visitor('resume', guest.seat.token))).status, 403)
  }
)

test(
  'The closed package refuses new rooms and invitations while preserving browser CORS',
  localRuntime,
  async (t) => {
    const { http } = await worker(t, { closed: true })
    for (const h of [hostHeaders, visitor('join', '0'.repeat(48))]) {
      const result = await http(h)
      assert.equal(result.status, 503)
      assert.equal(result.headers['access-control-allow-origin'], siteOrigin)
    }
  }
)

test(
  'An invitation to a disabled Worker still leads back to a playable solo garage',
  localRuntime,
  async (t) => {
    // Serve a real loopback document so Chrome classifies both ports as local.
    let html
    const server = createServer((req, res) => {
      if (req.url !== '/play/midnight-motor-club') return res.writeHead(404).end()
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html)
    })
    server.listen(0, '127.0.0.1')
    await once(server, 'listening')
    t.after(() => server.close())
    const site = 'http://127.0.0.1:' + server.address().port
    const rooms = await simulate({ local: true, siteOrigin: site, closed: true })
    t.after(() => rooms.close())
    const browser = await chromium.launch({ channel: 'chrome', args: ['--no-proxy-server'] })
    t.after(() => browser.close())
    const page = await browser.newPage({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
      isMobile: true,
    })
    html = await bundleMidnight({ rooms: rooms.origin, music: 'off' })
    const path = site + '/play/midnight-motor-club'
    const sockets = [],
      errors = []
    page.on('websocket', () => sockets.push(1))
    page.on('pageerror', (error) => errors.push(error.message))
    const refused = page.waitForResponse(
      (r) => r.url() === rooms.origin + '/ticket' && r.request().method() === 'POST'
    )
    await page.goto(path + '#join=' + 'a'.repeat(48))
    assert.equal((await refused).status(), 503)
    await page.locator('#liveBack').filter({ hasText: 'Garage' }).waitFor()
    assert.match(await page.innerText('#liveStatus'), /Play solo/)
    await page.tap('#liveBack')
    assert.equal(page.url(), path)
    await page.tap('#start')
    await page.locator('#hud').waitFor()
    assert.deepEqual(sockets, [])
    assert.deepEqual(errors, [])
  }
)
