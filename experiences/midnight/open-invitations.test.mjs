import assert from 'node:assert/strict'
import { createHash, randomBytes } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { request } from 'node:https'
import { test } from 'node:test'
import { raceBudget } from './room-service/budget.mjs'
import { createRaceService } from './room-service/service.mjs'
import { buildClubhouse } from './room-service/pack.mjs'
import { cfRuntime, simulate } from './room-service/preview.mjs'

const siteOrigin = 'https://arcade.example'
const key = () => randomBytes(24).toString('hex')
const digest = (s) => createHash('sha256').update(s).digest('hex')
const host = key(),
  control = key()
const config = {
  siteOrigin,
  hostDigest: digest(host),
  controlDigest: digest(control),
  openInvitations: true,
}

test('Packaging never embeds a usable credential and refuses shared keys', async () => {
  await assert.rejects(buildClubhouse({ ...config, controlDigest: digest(host) }))
  await assert.rejects(buildClubhouse({ ...config, controlDigest: '' }))
  const script = await buildClubhouse(config)
  assert.ok(!script.includes(host) && !script.includes(control))
})

test('An idle dashboard refresh after eviction counts once and does not consume public budget', () => {
  let row
  const sql = {
    exec(q, value) {
      if (q.startsWith('SELECT')) return { toArray: () => (row ? [{ summary: row }] : []) }
      if (value) row = value
    },
  }
  for (let i = 1; i <= 5; i++) {
    const meter = raceBudget({ sql, clock: () => 1000 })
    meter.charge(20)
    const panel = meter.control('status')
    assert.equal(panel.total, i)
    assert.equal(panel.used, 0)
  }
})

test('Public holds include pending hosts. Pausing still allows guests, reconnects and owner rooms', async () => {
  let now = 100
  const clock = () => now
  const budget = raceBudget({ clock })
  const service = createRaceService({ siteOrigin, clock, budget })
  const status = (action = 'status') => service.control(action)
  async function ticket(client, expected = 200, { kind = 'host', proof, challenge = key() } = {}) {
    const r = service.issue(
      new Request(siteOrigin + '/api/race-night/ticket', {
        method: 'POST',
        headers: {
          Origin: siteOrigin,
          'X-Race-Action': kind,
          'X-Blackpine-Version': String(GhostTape.version(1)),
          ...(proof ? { Authorization: 'Bearer ' + proof } : {}),
        },
      }),
      client,
      challenge
    )
    const data = await r.json()
    assert.equal(r.status, expected)
    return data.ticket || data.error
  }
  function open(t) {
    const data = {}
    const socket = service.connect({
      origin: siteOrigin,
      send(raw) {
        const m = JSON.parse(raw)
        data[m.type] = m
      },
      close(code) {
        data.closed = code
      },
    })
    socket.message(t)
    return Object.assign(data, {
      post(m) {
        socket.message(JSON.stringify(m))
      },
      disconnect: socket.disconnect,
    })
  }
  const challenge = key()
  const a = await ticket('a', 200, { challenge })
  await ticket('other', 403, { challenge })
  assert.equal(await ticket('a', 429), 'limit')
  const b = await ticket('b')
  assert.equal(status().reserved, 25000)
  assert.equal(await ticket('c', 503), 'capacity')
  const driver = open(a)
  assert.equal(status('pause').pending, 0)
  assert.equal(open(b).closed, 1008)
  assert.equal(await ticket('d', 503), 'paused')
  const owner = open(await ticket('a', 200, { challenge: '' }))
  assert.equal(status().ownerRooms, 1)
  const guest = open(
    await ticket('g', 200, { kind: 'join', proof: driver.seat.url.split('=')[1], challenge: '' })
  )
  assert.equal(status().drivers, 3)
  for (const p of [driver, guest]) p.post({ type: 'capabilities', cup: 1 })
  driver.post({ type: 'choose', format: 'cup', revision: driver.state.revision, round: 0 })
  for (const p of [driver, guest]) p.post({ type: 'ready', revision: p.state.revision, round: 0 })
  assert.equal(driver.state.phase, 'running')
  assert.equal(status().reserved, 6100)
  guest.disconnect()
  const returning = open(
    await ticket('g', 200, { kind: 'resume', proof: guest.seat.token, challenge: '' })
  )
  assert.equal(returning.seat.seat, 1)
  assert.notEqual(returning.seat.token, guest.seat.token)
  assert.equal(status('resume').publicRooms, 1)
  await ticket('e')
  now += 16000
  assert.equal(status().pending, 0)
  driver.post({ type: 'leave' })
  owner.post({ type: 'leave' })
  assert.equal(status().reserved, 0)
  assert.equal(status().drivers, 0)
})

test('Prepaid allowance survives restarts, shared duration, UTC rollover and rematch checks', () => {
  let now = 1000,
    row,
    writes = 0
  const sql = {
    exec(q, value) {
      if (q.startsWith('SELECT')) return { toArray: () => (row ? [{ summary: row }] : []) }
      if (value) {
        row = value
        writes++
      }
    },
  }
  const opts = { sql, clock: () => now }
  const b = raceBudget(opts)
  const a = { isPublic: true },
    c = { isPublic: true }
  assert.equal(b.admit(a), '')
  assert.equal(b.admit(c), '')
  assert.ok(b.reserve(a, 4, 5))
  for (let i = 0; i < 34040; i++) b.charge(1, a)
  assert.equal(b.control('status').used, 1702)
  assert.ok(writes < 25)
  now += 600000
  b.advance(true)
  assert.equal(b.control('status').activeSeconds, 600)
  b.charge(25500 * 20, c)
  assert.equal(b.admit({ isPublic: true }), 'capacity')
  b.release(c)
  assert.ok(b.reserve(a, 4, 4))
  b.finished(a)
  b.charge(10500 * 20, a)
  assert.equal(b.reserve(a, 4, 5), false)
  assert.equal(b.admit(c), 'budget')
  b.control('pause')
  const reboot = raceBudget(opts)
  assert.ok(reboot.control('status').used >= 37702)
  assert.equal(reboot.admit(c), 'paused')
  now = 86400001
  reboot.advance()
  assert.equal(reboot.control('status').used, 0)
  assert.equal(reboot.admit(c), 'paused')
  reboot.control('resume')
  reboot.charge(60000 * 20)
  assert.equal(reboot.admit(c), 'budget')
})

test(
  'Actual SQLite Worker checks origin, Turnstile action, token replay and independent operator access',
  { timeout: 45000, skip: !cfRuntime() },
  async (t) => {
    const persist = await mkdtemp(join(tmpdir(), 'mmc-meter-'))
    const verification = async (req) => {
      assert.equal(req.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
      const { secret, response } = await req.json()
      assert.equal(secret, 'simulated')
      return cfRuntime().Response.json({
        success: response !== 'invalid',
        hostname: response === 'wrong' ? 'wrong.example' : 'arcade.example',
        action: response === 'action' ? 'other' : 'host_race',
      })
    }
    const start = () => simulate({ ...config, persist, verification })
    let server = await start()
    t.after(async () => {
      await server.close()
      await rm(persist, { force: true, recursive: true })
    })
    const post = (path, headers, origin = siteOrigin) =>
      new Promise((resolve, reject) => {
        const req = request(
          server.origin + path,
          { method: 'POST', headers: { Origin: origin, ...headers }, rejectUnauthorized: false },
          (res) => {
            const chunks = []
            res.on('data', (b) => chunks.push(b))
            res.on('end', () =>
              resolve({
                status: res.statusCode,
                headers: res.headers,
                body: Buffer.concat(chunks).toString(),
              })
            )
          }
        )
        req.on('error', reject)
        req.end()
      })
    const admin = (action, pass = control, origin = server.origin) =>
      post('/control', { 'X-Clubhouse-Control': pass, 'X-Control-Action': action }, origin)
    const ticket = (token, extra = {}) =>
      post('/ticket', { 'X-Race-Action': 'host', 'X-Clubhouse-Turnstile': token, ...extra })
    assert.equal((await admin('pause', host)).status, 403)
    assert.equal((await admin('pause', control, siteOrigin)).status, 403)
    assert.equal((await admin('other')).status, 403)
    for (const token of ['wrong', 'invalid', 'action'])
      assert.equal((await ticket(token)).status, 403)
    assert.equal((await ticket('mix', { 'X-Clubhouse-Host': host })).status, 403)
    const first = await ticket('good')
    assert.equal(first.status, 200)
    assert.equal((await ticket('good')).status, 403)
    const status = await admin('status')
    assert.equal(status.headers['access-control-allow-origin'], undefined)
    assert.equal(JSON.parse(status.body).pending, 1)
    assert.ok(!status.body.includes(JSON.parse(first.body).ticket))
    assert.equal(JSON.parse((await admin('pause')).body).paused, true)
    await server.close()
    server = await start()
    assert.equal(JSON.parse((await admin('status')).body).paused, true)
    assert.equal(JSON.parse((await ticket('fresh')).body).error, 'paused')
    assert.equal(
      (await post('/ticket', { 'X-Race-Action': 'host', 'X-Clubhouse-Host': host })).status,
      200
    )
    assert.equal(JSON.parse((await admin('resume')).body).paused, false)
  }
)
