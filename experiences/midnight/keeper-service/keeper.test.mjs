import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, rmdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { DatabaseSync } from 'node:sqlite'
import { createKeeper } from './local.mjs'
import worker from './worker.mjs'
import { cfRuntime } from '../room-service/preview.mjs'

const origin = 'http://127.0.0.1:4361'
const hosted = 'https://game.example.org'
const secret = () => randomBytes(32).toString('base64url')
const write = (base, money = 100) => ({
  base,
  mutation: crypto.randomUUID(),
  snapshot: { game: 'Midnight Motor Club', version: 2, profile: { money } },
})

function api(fetch, site = origin, address = origin) {
  return async (key, body, { method = body ? 'PUT' : 'GET', query = '', headers = {} } = {}) => {
    const request = new Request(address + '/v1/driver' + query, {
      method,
      headers: {
        Origin: site,
        Authorization: 'Bearer ' + key,
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...headers,
      },
      body: body ? JSON.stringify(body) : undefined,
    })
    const response = await fetch(request)
    assert.match(response.headers.get('Cache-Control'), /no-store/)
    const text = await response.text()
    if (key.length === 43) assert.ok(!text.includes(key))
    return {
      status: response.status,
      headers: response.headers,
      data: text ? JSON.parse(text) : {},
    }
  }
}

async function roundTrip(send) {
  const key = secret()
  const original = write(0)
  const created = await send(key, original)
  assert.equal(created.status, 200, JSON.stringify(created.data))
  assert.equal(created.data.revision, 1)
  assert.ok(created.data.updatedAt > 0)
  assert.deepEqual((await send(key, original)).data, created.data)
  assert.equal((await send(key, write(0))).status, 409)
  assert.equal((await send(secret())).status, 404)
  const a = write(1, 200)
  a.snapshot.version = 3
  const b = write(1, 500)
  const pair = await Promise.all([send(key, a), send(key, b)])
  assert.deepEqual(pair.map((r) => r.status).sort(), [200, 409])
  assert.equal(pair.find((r) => r.status === 409).data.revision, 2)
  const winner = pair[0].status === 200 ? a : b
  assert.deepEqual((await send(key, winner)).data.snapshot, winner.snapshot)
  assert.equal((await send(key, { ...write(1), mutation: winner.mutation })).status, 409)
  assert.equal((await send(key, original)).status, 409)
  const r3 = write(2, 300)
  r3.replaceProject = true
  const r4 = write(3, 400)
  assert.equal((await send(key, r3)).status, 200)
  const fourth = await send(key, r4)
  assert.deepEqual(
    fourth.data.history.map((v) => v.revision),
    [4, 3, 2]
  )
  assert.equal((await send(key, null, { query: '?revision=1' })).status, 404)
  const old = await send(key, null, { query: '?revision=2' })
  assert.deepEqual(old.data.snapshot, winner.snapshot)
  assert.equal(old.data.history[0].revision, 4)
  assert.deepEqual((await send(key)).data.snapshot, r4.snapshot)
  const restored = await send(key, { ...write(4), snapshot: old.data.snapshot })
  assert.equal(restored.data.revision, 5)
  assert.deepEqual(restored.data.snapshot, winner.snapshot)
  assert.equal((await send(key, { base: 4 }, { method: 'DELETE' })).status, 409)
  assert.equal((await send(key)).data.revision, 5)
  assert.deepEqual((await send(key, { base: 5 }, { method: 'DELETE' })).data, { deleted: true })
  assert.equal((await send(key)).status, 404)
  assert.equal((await send(key, write(5))).status, 404)
}

test('Two local devices race to save. Repeated writes, previous revisions, conflict, restore and erase', async (t) => {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  await roundTrip(api(service.fetch))
})

test('A stale tab with a current revision cannot silently replace a restoration', async (t) => {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  const send = api(service.fetch)
  const key = secret()
  const car = write(0, 150)
  car.snapshot.version = 3
  car.snapshot.profile.second = { version: 1, part: 'grip' }
  assert.equal((await send(key, car)).status, 200)
  const stale = write(1, 4650)
  for (const version of [1, 2]) {
    stale.snapshot.version = version
    const denied = await send(key, stale)
    assert.equal(denied.status, 409)
    assert.equal(denied.data.revision, 1)
    assert.deepEqual((await send(key)).data.snapshot, car.snapshot)
  }
  const confirmed = { ...stale, replaceProject: true }
  assert.equal((await send(key, confirmed)).data.revision, 2)
  assert.equal((await send(key, confirmed)).data.revision, 2)
  assert.deepEqual((await send(key, null, { query: '?revision=1' })).data.snapshot, car.snapshot)
  const trip = write(2, 450)
  trip.snapshot.version = 4
  trip.snapshot.profile.journey = { version: 1, tern: { times: { tags: 15 } } }
  assert.equal((await send(key, trip)).status, 200)
  const older = { ...write(3), snapshot: car.snapshot }
  assert.equal((await send(key, older)).status, 409)
  assert.deepEqual((await send(key)).data.snapshot, trip.snapshot)
  assert.equal((await send(key, { ...older, replaceProject: true })).data.revision, 4)
})

test('Underground saves preserve a trip and require confirmation to move back to v4', async (t) => {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  const send = api(service.fetch)
  const key = secret()
  const trip = write(0, 1300)
  trip.snapshot.version = 4
  trip.snapshot.profile.journey = { version: 1, tern: { times: { tags: 15 } } }
  assert.equal((await send(key, trip)).status, 200)
  const next = { ...write(1), snapshot: { ...structuredClone(trip.snapshot), version: 5 } }
  const runs = Array(10).fill(null)
  assert.equal((await send(key, next)).status, 400)
  for (const book of [
    { version: 2, sponsor: 'apex', runs },
    { version: 1, sponsor: 'forged', runs },
    { version: 1, sponsor: 'voltage', runs: [] },
    { version: 1, sponsor: null, runs },
  ]) {
    next.snapshot.profile.underground = book
    assert.equal((await send(key, next)).status, 400)
  }
  next.snapshot.profile.underground = { version: 1, sponsor: 'apex', runs }
  const concealed = { ...next, snapshot: { ...next.snapshot, version: 4 } }
  assert.equal((await send(key, concealed)).status, 400)
  assert.equal((await send(key, next)).data.revision, 2)
  const rollback = { ...write(2), snapshot: trip.snapshot }
  assert.equal((await send(key, rollback)).status, 409)
  assert.deepEqual((await send(key)).data.snapshot, next.snapshot)
  rollback.replaceProject = true
  assert.equal((await send(key, rollback)).data.revision, 3)
  assert.equal((await send(key, rollback)).data.revision, 3)
  assert.deepEqual((await send(key, null, { query: '?revision=2' })).data.snapshot, next.snapshot)
})

async function legendsBackups(send) {
  const key = secret()
  const old = write(0)
  old.snapshot.version = 5
  old.snapshot.profile.underground = { version: 1, sponsor: 'apex', runs: Array(10).fill(null) }
  assert.equal((await send(key, old)).data.revision, 1)
  const next = { ...write(1), snapshot: { ...structuredClone(old.snapshot), version: 6 } }
  const lap = { time: 6320, met: true }
  const book = { version: 1, weeks: { 2971: [lap, null, null] }, signatures: { tern: lap } }
  for (const invalid of [
    undefined,
    { ...book, version: 2 },
    { ...book, weeks: {}, signatures: {} },
    { ...book, weeks: { '01': [lap, null, null] } },
    { ...book, weeks: { 2971: [null, null, null] } },
    { ...book, weeks: { 2971: [lap] } },
    { ...book, weeks: { 2971: [lap, { time: 3500, met: 1 }, null] } },
    {
      ...book,
      weeks: Object.fromEntries(Array.from({ length: 13 }, (_, n) => [n, [lap, null, null]])),
    },
    { ...book, signatures: { tern: { ...lap, time: 10 } } },
    { ...book, signatures: { tern: { ...lap, time: 4000.5 } } },
  ]) {
    next.snapshot.profile.legends = invalid
    assert.equal((await send(key, next)).status, 400)
  }
  next.snapshot.profile.legends = book
  assert.equal(
    (await send(key, { ...next, snapshot: { ...next.snapshot, version: 5 } })).status,
    400
  )
  const badEarlier = structuredClone(next)
  badEarlier.snapshot.profile.underground.runs.pop()
  assert.equal((await send(key, badEarlier)).status, 400)
  assert.equal((await send(key, next)).data.revision, 2)
  const stale = { ...write(2), snapshot: old.snapshot }
  assert.equal((await send(key, stale)).status, 409)
  assert.deepEqual((await send(key)).data.snapshot, next.snapshot)
  stale.replaceProject = true
  assert.equal((await send(key, stale)).data.revision, 3)
  assert.deepEqual((await send(key, null, { query: '?revision=2' })).data.snapshot, next.snapshot)
  const firstRun = write(0)
  firstRun.snapshot.version = 6
  firstRun.snapshot.profile = { starter: null, legends: book }
  assert.equal((await send(secret(), firstRun)).status, 200)
}

test('Club Legends v6 permits a loaner first and prevents implicit v5 rollback', async (t) => {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  await legendsBackups(api(service.fetch))
})

async function builtBackups(send) {
  const key = secret()
  const old = write(0)
  Object.assign(old.snapshot, {
    version: 6,
    profile: {
      starter: 'tr33z',
      selected: 'tr33z',
      money: 5800,
      round: 9,
      garage: { tr33z: { parts: ['engine'] } },
      legends: { version: 1, weeks: {}, signatures: { tr33z: { time: 5500, met: true } } },
    },
    mastery: {},
    night: {},
    mill: {},
    lumen: {},
    afterburn: {},
  })
  assert.equal((await send(key, old)).data.revision, 1)
  const next = { ...write(1), snapshot: { ...structuredClone(old.snapshot), version: 7 } }
  const p = next.snapshot.profile
  p.selected = 'velt'
  p.garage.velt = { parts: ['engine'] }
  const levels = { tr33z: { engine: 3 }, velt: { engine: 3, suspension: 1, turbo: 2 } }
  const book = { version: 1, levels, proven: ['velt'] }
  for (const invalid of [
    undefined,
    { ...book, version: 2 },
    { ...book, extra: 1 },
    { ...book, proven: [] },
    { ...book, proven: ['tr33z'] },
    { ...book, proven: ['pax'] },
    { ...book, proven: ['velt', 'velt'] },
    { ...book, levels: { velt: { grip: 2 } } },
    { ...book, levels: { velt: { engine: 1 } } },
    { ...book, levels: { velt: { engine: 2.5 } } },
    { ...book, levels: { velt: { turbo: 4 } } },
    { ...book, levels: { velt: { unknown: 1 } } },
    { ...book, levels: { velt: {} } },
    { ...book, levels: { kite: { turbo: 2 } } },
  ]) {
    p.builds = invalid
    assert.equal((await send(key, next)).status, 400)
  }
  p.builds = book
  for (const change of [
    (s) => (s.version = 6),
    (s) => {
      s.version = 6
      delete s.profile.builds
    },
    (s) => (s.profile.round = 8),
    (s) => (s.profile.garage.velt.parts = ['engine', 'engine']),
    (s) => (s.profile.selected = 'pax'),
    (s) => (s.profile.legends.signatures.tr33z.met = false),
    (s) => delete s.mill,
  ]) {
    const invalid = structuredClone(next)
    change(invalid.snapshot)
    assert.equal((await send(key, invalid)).status, 400)
  }
  assert.equal((await send(key, next)).data.revision, 2)
  const stale = { ...write(2), snapshot: old.snapshot }
  assert.equal((await send(key, stale)).status, 409)
  assert.deepEqual((await send(key)).data.snapshot, next.snapshot)
  stale.replaceProject = true
  assert.equal((await send(key, stale)).data.revision, 3)
  assert.deepEqual((await send(key, null, { query: '?revision=2' })).data.snapshot, next.snapshot)
  // A stock Classifieds purchase or a Works result can arrive before either book.
  delete p.legends
  p.builds = { version: 1, levels: {} }
  assert.equal((await send(secret(), { ...next, base: 0 })).status, 200)
  p.selected = p.starter
  delete p.garage.velt
  assert.equal((await send(secret(), { ...next, base: 0 })).status, 400)
  p.builds.proven = [p.starter]
  assert.equal((await send(secret(), { ...next, base: 0 })).status, 200)
}

test('Built, Not Bought v7 validates ranks and installed parts and protects builds from v6 tabs', async (t) => {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  await builtBackups(api(service.fetch))
})

test('Only the configured origin can send private data and the service fails closed', async (t) => {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  const send = api(service.fetch)
  const key = secret()
  const valid = write(0)
  const preflight = await send(key, null, {
    method: 'OPTIONS',
    headers: {
      'Access-Control-Request-Method': 'PUT',
      'Access-Control-Request-Headers': 'authorization, content-type',
    },
  })
  assert.equal(preflight.status, 204)
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'), origin)
  for (const bad of ['null', '', 'https://untrusted.example.org', origin + '/']) {
    const r = await send(key, valid, { headers: { Origin: bad } })
    assert.equal(r.status, 403)
    assert.equal(r.headers.has('Access-Control-Allow-Origin'), false)
  }
  assert.equal(
    (
      await send(key, null, {
        method: 'OPTIONS',
        headers: {
          'Access-Control-Request-Method': 'GET',
          'Access-Control-Request-Headers': 'x-foo',
        },
      })
    ).status,
    403
  )
  assert.equal((await send(key, null, { query: '?key=not-allowed' })).status, 400)
  assert.equal((await send('short-key')).status, 401)
  assert.equal((await send(key, valid, { headers: { 'Content-Type': 'text/plain' } })).status, 415)
  assert.equal((await send(key, { ...valid, mutation: 1 })).status, 400)
  assert.equal((await send(key, { ...valid, base: -1 })).status, 400)
  assert.equal((await send(key, { ...valid, snapshot: [] })).status, 400)
  assert.equal(
    (await send(key, { ...valid, snapshot: { ...valid.snapshot, session: key } })).status,
    400
  )
  assert.equal(
    (await send(key, { ...valid, snapshot: { ...valid.snapshot, profile: { secret: key } } }))
      .status,
    400
  )
  assert.equal(
    (await send(key, { ...valid, snapshot: { ...valid.snapshot, version: 99 } })).status,
    400
  )
  assert.equal((await send(key)).status, 404)
  const localAsRemote = api(service.fetch, origin, 'https://worker.example.org')
  assert.equal((await localAsRemote(key, valid)).status, 403)
  assert.throws(() => createKeeper({ origin: hosted }), /loopback/)
  const closed = api((req) => worker.fetch(req, {}))
  assert.equal((await closed(key, valid)).status, 403)
})

test('Snapshot size counts UTF-8 bytes including multibyte names. Requests with no declared size are bounded', async (t) => {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  const send = api(service.fetch)
  const key = secret()
  const data = write(0)
  data.snapshot.profile.plate = '🚗'
  const length = Buffer.byteLength(JSON.stringify(data.snapshot))
  data.snapshot.profile.plate += 'Z'.repeat(128 * 1024 - length)
  assert.equal((await send(key, data)).status, 200)
  data.snapshot.profile.plate += 'a'
  assert.equal((await send(key, data)).status, 413)
  data.snapshot.profile.plate += 'Z'.repeat(5000)
  assert.equal((await send(key, data)).status, 413)
  assert.equal((await send(key)).data.revision, 1)
})

test('Reopen the file, retain the allowance across restarts and permit reads/deletes when capped', async (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'keeper-db-'))
  const path = join(folder, 'keeper.sqlite')
  const db = createKeeper({ origin, path })
  const key = secret()
  const first = write(0)
  assert.equal((await api(db.fetch)(key, first)).status, 200)
  db.close()
  assert.equal(readFileSync(path).includes(key), false)
  const sql = new DatabaseSync(path)
  const next = createKeeper({ origin, path })
  t.after(() => {
    next.close()
    sql.close()
    rmSync(path)
    rmdirSync(folder)
  })
  const send = api(next.fetch)
  const meter = () => sql.prepare('SELECT * FROM keeper_meter').get()
  assert.equal(meter().drivers, 1)
  assert.equal(meter().signups, 1)
  assert.equal((await send(key)).data.revision, 1)
  sql.exec('UPDATE keeper_meter SET signups=31')
  const attempts = await Promise.all([send(secret(), write(0)), send(secret(), write(0))])
  assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 429])
  assert.equal(meter().signups, 32)
  assert.equal((await send(key, write(1))).status, 200)
  sql.exec('UPDATE keeper_meter SET writes = 2000')
  assert.equal((await send(key, write(2))).status, 429)
  assert.equal((await send(key)).data.revision, 2)
  assert.equal((await send(key, { base: 2 }, { method: 'DELETE' })).status, 200)
  assert.equal(meter().drivers, 1)
  sql.exec('UPDATE keeper_meter SET day = day - 1, drivers = 600')
  assert.equal((await send(secret(), write(0))).status, 429)
  sql.exec('UPDATE keeper_meter SET drivers = 1')
  assert.equal((await send(secret(), write(0))).status, 200)
  assert.equal(meter().signups, 1)
  assert.equal(meter().writes, 1)
})

const cf = cfRuntime()
async function simulate(t, site, overrides = {}) {
  const local = site === origin
  const mf = new cf.Miniflare(
    cf.convertV4MiniflareOptions({
      modules: true,
      script: readFileSync(new URL('./worker.mjs', import.meta.url), 'utf8'),
      compatibilityDate: '2026-06-01',
      host: '127.0.0.1',
      cf: false,
      d1Databases: ['KEEPER_DB'],
      bindings: {
        KEEPER_ORIGIN: site,
        ...(local
          ? { KEEPER_LOCAL: '1' }
          : { KEEPER_SIGNUP: '1', KEEPER_TURNSTILE_SECRET: 'simulated' }),
      },
      ...overrides,
    })
  )
  t.after(() => mf.dispose())
  const db = await mf.getD1Database('KEEPER_DB')
  for (const statement of readFileSync(new URL('./schema.sql', import.meta.url), 'utf8').split(
    '-- next'
  ))
    await db.prepare(statement.trim()).run()
  const send = api(
    (req) => mf.dispatchFetch(req.url, req),
    site,
    local ? origin : 'https://worker.example.org'
  )
  return { db, send }
}
test('Miniflare executes the same CAS, retention and deletion on D1', { skip: !cf }, async (t) => {
  const { db, send } = await simulate(t, origin)
  await roundTrip(send)
  const meter = await db.prepare('SELECT * FROM keeper_meter').first()
  assert.equal(meter.drivers, 0)
  assert.equal(meter.writes, 5)
  assert.equal(meter.signups, 1)
  await legendsBackups(send)
  await builtBackups(send)
})

test(
  'Hosted signups verify hostname and action. Only a fresh account needs a challenge.',
  { skip: !cf },
  async (t) => {
    const verified = []
    const { send } = await simulate(t, hosted, {
      ratelimits: { KEEPER_LIMITER: { namespace_id: '7001', simple: { limit: 20, period: 60 } } },
      outboundService: async (req) => {
        const data = await req.json()
        assert.equal(req.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify')
        assert.equal(req.headers.has('Authorization'), false)
        assert.deepEqual(Object.keys(data).sort(), ['response', 'secret'])
        assert.equal(data.secret, 'simulated')
        verified.push(data.response)
        return cf.Response.json({
          success: data.response !== 'failed',
          action: data.response === 'wrong-action' ? 'host_race' : 'keeper_signup',
          hostname: data.response === 'wrong-host' ? 'other.example.org' : 'game.example.org',
        })
      },
    })
    const headers = { 'CF-Connecting-IP': '192.0.2.4' }
    const key = secret()
    const signup = write(0)
    for (const challenge of [undefined, 'failed', 'wrong-action', 'wrong-host'])
      assert.equal(
        (await send(key, { ...signup, challenge }, { headers })).status,
        403,
        'challenge ' + challenge
      )
    assert.equal((await send(key, { ...signup, challenge: 'ok' }, { headers })).status, 200)
    assert.equal((await send(secret(), { ...write(0), challenge: 'ok' }, { headers })).status, 403)
    assert.equal((await send(key, signup, { headers })).status, 200)
    assert.equal((await send(key, write(1), { headers })).status, 200)
    assert.equal((await send(key, null, { headers })).data.revision, 2)
    assert.deepEqual(verified, ['failed', 'wrong-action', 'wrong-host', 'ok', 'ok'])
  }
)

async function hostedStore(t, switches = {}) {
  let challenges = 0
  const { db, send } = await simulate(t, hosted, {
    bindings: {
      KEEPER_ORIGIN: hosted,
      KEEPER_SIGNUP: '1',
      KEEPER_TURNSTILE_SECRET: 'simulated',
      ...switches,
    },
    ratelimits: { KEEPER_LIMITER: { namespace_id: '7002', simple: { limit: 30, period: 60 } } },
    outboundService: async () => {
      challenges++
      return cf.Response.json({
        success: true,
        action: 'keeper_signup',
        hostname: 'game.example.org',
      })
    },
  })
  const headers = { 'CF-Connecting-IP': '192.0.2.5' }
  return {
    db,
    // Seed and inspect the same D1 independently of the hosted shutdown switches.
    loopback: api((req) =>
      worker.fetch(req, { KEEPER_DB: db, KEEPER_LOCAL: '1', KEEPER_ORIGIN: origin })
    ),
    send: (key, body, options) => send(key, body, { headers, ...options }),
    meter: () => db.prepare('SELECT writes, signups, drivers FROM keeper_meter').first(),
    challenges: () => challenges,
  }
}

test('Closing hosted registration keeps existing garages available', { skip: !cf }, async (t) => {
  const { loopback, send, meter, challenges } = await hostedStore(t, { KEEPER_SIGNUP: '0' })
  const key = secret()
  const first = write(0)
  const created = await loopback(key, first)
  assert.equal(created.status, 200)
  assert.equal((await send(secret(), { ...write(0), challenge: 'fresh' })).status, 503)
  // An interrupted signup may still claim its existing receipt after the switch.
  assert.deepEqual((await send(key, first)).data, created.data)
  assert.deepEqual(await meter(), { writes: 1, signups: 1, drivers: 1 })
  const next = write(1, 250)
  assert.equal((await send(key, next)).data.revision, 2)
  assert.deepEqual((await send(key)).data.snapshot, next.snapshot)
  assert.deepEqual((await send(key, null, { query: '?revision=1' })).data.snapshot, first.snapshot)
  assert.equal((await send(key, { base: 2 }, { method: 'DELETE' })).status, 200)
  assert.equal((await send(key)).status, 404)
  assert.deepEqual(await meter(), { writes: 2, signups: 1, drivers: 0 })
  assert.equal(challenges(), 0)
})

test('A full pause blocks hosted reads, saves, signup and deletion', { skip: !cf }, async (t) => {
  const { loopback, send, meter, challenges } = await hostedStore(t, { KEEPER_PAUSED: '1' })
  const key = secret()
  const first = write(0)
  assert.equal((await loopback(key, first)).status, 200)
  assert.equal((await send(key)).status, 503)
  assert.equal((await send(key, write(1))).status, 503)
  assert.equal((await send(key, { base: 1 }, { method: 'DELETE' })).status, 503)
  assert.equal((await send(secret(), { ...write(0), challenge: 'fresh' })).status, 503)
  assert.equal(challenges(), 0)
  assert.deepEqual(await meter(), { writes: 1, signups: 1, drivers: 1 })
  assert.deepEqual((await loopback(key)).data.snapshot, first.snapshot)
})

for (const cap of ['daily signup', 'active driver']) {
  test(`The ${cap} cap admits one final driver and preserves saves`, { skip: !cf }, async (t) => {
    const { db, send, meter } = await hostedStore(t)
    const key = secret()
    assert.equal((await send(key, { ...write(0), challenge: 'first' })).status, 200)
    const daily = cap === 'daily signup'
    await db
      .prepare('UPDATE keeper_meter SET signups = ?, drivers = ?')
      .bind(daily ? 31 : 1, daily ? 31 : 599)
      .run()
    const attempts = await Promise.all(
      ['second', 'third'].map((challenge) => send(secret(), { ...write(0), challenge }))
    )
    assert.deepEqual(attempts.map((r) => r.status).sort(), [200, 429])
    const full = { writes: 2, signups: daily ? 32 : 2, drivers: daily ? 32 : 600 }
    assert.deepEqual(await meter(), full)
    const next = write(1, 350)
    assert.equal((await send(key, next)).data.revision, 2)
    assert.deepEqual((await send(key)).data.snapshot, next.snapshot)
    assert.equal((await send(key, { base: 2 }, { method: 'DELETE' })).status, 200)
    assert.equal((await send(key)).status, 404)
    assert.deepEqual(await meter(), { ...full, writes: 3, drivers: full.drivers - 1 })
    // Deletion frees an active slot, but does not refund today's signup.
    const replacement = await send(secret(), { ...write(0), challenge: 'replacement' })
    assert.equal(replacement.status, daily ? 429 : 200)
  })
}

test('A missing rate-limit binding blocks hosted requests before reaching D1', async () => {
  const send = api(
    (req) => worker.fetch(req, { KEEPER_ORIGIN: hosted, KEEPER_DB: {} }),
    hosted,
    'https://worker.example.org'
  )
  assert.equal(
    (await send(secret(), write(0), { headers: { 'CF-Connecting-IP': '192.0.2.9' } })).status,
    503
  )
  let hits = 0
  const throttled = api(
    (req) =>
      worker.fetch(req, {
        KEEPER_ORIGIN: hosted,
        KEEPER_DB: {},
        KEEPER_LIMITER: {
          async limit() {
            hits++
            return { success: false }
          },
        },
      }),
    hosted,
    'https://worker.example.org'
  )
  assert.equal(
    (await throttled(secret(), null, { headers: { 'CF-Connecting-IP': '192.0.2.9' } })).status,
    429
  )
  assert.equal(hits, 1)
})
