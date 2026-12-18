// One capability represents one private garage. Race room credentials are never accepted.
const snapshotLimit = 128 * 1024
const bodyLimit = snapshotLimit + 4096
const day = 86_400_000
const encoder = new TextEncoder()
const privacy = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Origin',
}
const methods = ['PUT', 'GET', 'DELETE']
const plain = (item) => !!item && typeof item === 'object' && !Array.isArray(item)
const bad = (status, error, extra) => ({ status, body: { error, ...extra } })
const missing = () => bad(404, 'missing')
const busy = () => bad(503, 'unavailable')
const limit = () => bad(429, 'limited')
const local = (origin) => /^http:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?$/.test(origin)

// The client checks progression and ownership against the game catalogue.
// Reject incomplete envelopes before a write can advance the backup head.
function validLegends(book) {
  if (
    !plain(book) ||
    book.version !== 1 ||
    Object.keys(book).length !== 3 ||
    !plain(book.weeks) ||
    !plain(book.signatures)
  )
    return false
  const weeks = Object.entries(book.weeks)
  const signatures = Object.entries(book.signatures)
  const result = (r) =>
    plain(r) &&
    Object.keys(r).length === 2 &&
    Number.isSafeInteger(r.time) &&
    r.time >= 3500 &&
    r.time < 360000 &&
    typeof r.met === 'boolean'
  return (
    weeks.length + signatures.length > 0 &&
    weeks.length <= 12 &&
    signatures.length <= 11 &&
    weeks.every(
      ([id, row]) =>
        /^(?:0|[1-9]\d{0,4})$/.test(id) &&
        Array.isArray(row) &&
        row.length === 3 &&
        row.some(plain) &&
        row.every((r) => r === null || result(r))
    ) &&
    signatures.every(([id, r]) => /^[a-z][a-z0-9]{0,15}$/.test(id) && result(r))
  )
}
// The Worker is deployed separately from the game. Keep the admission rules
// here independent of the browser's rendering and handling code.
const classifieds = ['velt', 'pax', 'strata', 'caldera', 'kite']
const divisions = [
  ['tr33z', 'kestrel', 'hammer'],
  ['comet', 'rookery', 'velt', 'pax'],
  ['vesper', 'tern', 'strata', 'caldera'],
  ['specter', 'relay', 'kite'],
  ['solstice', 'meridian'],
]
const firstParts = ['engine', 'gears', 'grip', 'brake']
function validBuilds({ profile, night, mastery, mill, lumen, afterburn }) {
  const { builds, garage, round, selected, starter, money } = profile
  if (
    ![night, mastery, mill, lumen, afterburn].every(plain) ||
    !plain(builds) ||
    builds.version !== 1 ||
    !plain(builds.levels) ||
    Object.keys(builds).some((key) => !['version', 'levels', 'proven'].includes(key)) ||
    !plain(garage) ||
    !divisions[0].includes(starter) ||
    !Object.hasOwn(garage, starter) ||
    typeof selected !== 'string' ||
    !Object.hasOwn(garage, selected) ||
    !Number.isInteger(round) ||
    round < 3 ||
    round > 15 ||
    !Number.isSafeInteger(money) ||
    money < 0 ||
    money > 1e9
  )
    return false
  const rank = Math.floor(round / 3)
  for (const [id, item] of Object.entries(garage)) {
    const division = divisions.findIndex((row) => row.includes(id))
    if (
      division < 0 ||
      division > rank ||
      !plain(item) ||
      !Array.isArray(item.parts) ||
      item.parts.length > firstParts.length ||
      new Set(item.parts).size !== item.parts.length ||
      item.parts.some((key) => !firstParts.includes(key))
    )
      return false
  }
  const { proven, levels } = builds
  if (
    proven !== undefined &&
    (!Array.isArray(proven) ||
      !proven.length ||
      proven.length > Object.keys(garage).length ||
      new Set(proven).size !== proven.length ||
      proven.some((id) => typeof id !== 'string' || !Object.hasOwn(garage, id)))
  )
    return false
  if (
    !proven &&
    !Object.keys(levels).length &&
    !classifieds.some((id) => Object.hasOwn(garage, id))
  )
    return false
  for (const [id, row] of Object.entries(levels)) {
    if (!Object.hasOwn(garage, id) || !plain(row) || !Object.keys(row).length) return false
    for (const [part, level] of Object.entries(row)) {
      if (!Number.isInteger(level) || level < 1 || level > 3 || level > rank) return false
      if (firstParts.includes(part)) {
        if (level === 1 || !garage[id].parts.includes(part)) return false
      } else if (part !== 'turbo' && part !== 'suspension') return false
      if (
        level === 3 &&
        !proven?.includes(id) &&
        (classifieds.includes(id) || !profile.legends?.signatures[id]?.met)
      )
        return false
    }
  }
  return true
}
function validChapter(snapshot) {
  const { version, profile } = snapshot
  if (Object.hasOwn(profile, 'legends')) {
    if (version < 6 || !validLegends(profile.legends)) return false
  } else if (version === 6) return false
  if (version === 7) {
    if (!validBuilds(snapshot)) return false
  } else if (
    Object.hasOwn(profile, 'builds') ||
    classifieds.some((id) => Object.hasOwn(profile.garage ?? {}, id))
  )
    return false
  if (version < 5) return !Object.hasOwn(profile, 'underground')
  if (version >= 6 && !Object.hasOwn(profile, 'underground')) return true
  const book = profile.underground
  return (
    plain(book) &&
    book.version === 1 &&
    [null, 'apex', 'voltage'].includes(book.sponsor) &&
    Array.isArray(book.runs) &&
    book.runs.length === 10 &&
    (book.sponsor !== null || book.runs.some(plain)) &&
    book.runs.every(
      (r) => r === null || (plain(r) && Number.isSafeInteger(r.attempts) && r.attempts > 0)
    )
  )
}

async function digest(value) {
  const hash = await crypto.subtle.digest('SHA-256', encoder.encode(value))
  return Array.from(new Uint8Array(hash), (n) => n.toString(16).padStart(2, '0')).join('')
}

async function readBody(request, maximum) {
  if (!request.body) return bad(400, 'body')
  if (!/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(request.headers.get('Content-Type')))
    return bad(415, 'type')
  if (request.headers.has('Content-Encoding')) return bad(415, 'encoding')
  if (Number(request.headers.get('Content-Length')) > maximum) return bad(413, 'size')
  const reader = request.body.getReader()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0
  let text = ''
  try {
    for (;;) {
      const item = await reader.read()
      if (item.done) break
      size += item.value.byteLength
      if (size > maximum) {
        await reader.cancel()
        return bad(413, 'size')
      }
      text += decoder.decode(item.value, { stream: true })
    }
    const data = JSON.parse(text + decoder.decode())
    if (
      !plain(data) ||
      !Number.isSafeInteger(data.base) ||
      data.base < 0 ||
      data.base >= Number.MAX_SAFE_INTEGER
    )
      return bad(400, 'base')
    return { data }
  } catch {
    return bad(400, 'body')
  } finally {
    reader.releaseLock()
  }
}

async function challengePassed(token, env) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret: env.KEEPER_TURNSTILE_SECRET, response: token }),
    redirect: 'manual',
    signal: AbortSignal.timeout(6000),
  })
  if (!result.ok) throw Error('Verification unavailable')
  const answer = await result.json()
  return (
    answer.success === true &&
    answer.action === 'keeper_signup' &&
    answer.hostname === new URL(env.KEEPER_ORIGIN).hostname
  )
}

// The INSERT condition runs inside the same transaction as retention and the
// subsequent read. No check-then-write gap, including across Worker isolates.
// A duplicate mutation is acknowledged only while it is still the head.
const append =
  'INSERT INTO keeper_versions (account, revision, mutation, updated, snapshot) ' +
  'SELECT ?1, ?2 + 1, ?3, ?4, ?5 FROM keeper_meter WHERE id = 1 ' +
  'AND (day < ?6 OR (day = ?6 AND writes < 2000)) ' +
  'AND (?2 > 0 OR (drivers < 600 AND (day < ?6 OR signups < 32))) ' +
  'AND COALESCE((SELECT MAX(revision) FROM keeper_versions WHERE account = ?1), 0) = ?2 ' +
  // A pre-Second Keys tab can share a newer revision number through IndexedDB.
  // Refuse implicit downgrades in the same transaction as the revision check.
  'AND (?8 = 0 OR NOT EXISTS (SELECT 1 FROM keeper_versions WHERE account = ?1 ' +
  "AND revision = ?2 AND json_extract(snapshot, '$.version') > ?8)) " +
  'AND NOT EXISTS (SELECT 1 FROM keeper_versions WHERE account = ?1 AND mutation = ?3) ' +
  'AND (?7 IS NULL OR NOT EXISTS (SELECT 1 FROM keeper_spent WHERE digest = ?7))'

function view(db, id, revision = null) {
  return [
    db
      .prepare(
        'SELECT revision, updated AS updatedAt, mutation FROM keeper_versions WHERE account = ? ORDER BY revision DESC LIMIT 3'
      )
      .bind(id),
    db
      .prepare(
        'SELECT revision, updated AS updatedAt, mutation, snapshot FROM keeper_versions ' +
          'WHERE account = ?1 AND (?2 IS NULL OR revision = ?2) ORDER BY revision DESC LIMIT 1'
      )
      .bind(id, revision),
  ]
}

function snapshotResponse([history, item], write) {
  const row = item.results[0]
  if (!row) return write?.base === 0 ? limit() : missing()
  if (
    write &&
    (row.mutation !== write.mutation ||
      row.snapshot !== write.snapshot ||
      row.revision !== write.base + 1)
  ) {
    if (
      row.revision === write.base &&
      write.ceiling &&
      JSON.parse(row.snapshot).version > write.ceiling
    )
      return bad(409, 'conflict', { revision: row.revision })
    if (row.revision === write.base && !history.results.some((r) => r.mutation === write.mutation))
      return limit()
    return bad(409, 'conflict', { revision: row.revision })
  }
  return {
    status: 200,
    body: {
      revision: row.revision,
      updatedAt: row.updatedAt,
      snapshot: JSON.parse(row.snapshot),
      history: history.results.map(({ revision, updatedAt }) => ({ revision, updatedAt })),
    },
  }
}

async function handle(request, url, env, loopback) {
  const key = /^Bearer ([a-zA-Z0-9_-]{43})$/.exec(request.headers.get('Authorization'))?.[1]
  if (!key) return bad(401, 'authorization')
  const db = env.KEEPER_DB
  if (!db || env.KEEPER_PAUSED === '1') return busy()
  if (!loopback) {
    const ip = request.headers.get('CF-Connecting-IP')
    if (!env.KEEPER_LIMITER || !ip) return busy()
    const bucket = await digest(Math.floor(Date.now() / day) + '/' + ip)
    if (!(await env.KEEPER_LIMITER.limit({ key: bucket })).success) return limit()
  }
  const id = await digest('keeper/v1/' + key)
  if (request.method === 'GET') {
    const revision = url.search ? Number(url.searchParams.get('revision')) : null
    return snapshotResponse(await db.batch(view(db, id, revision)))
  }
  const parsed = await readBody(request, request.method === 'DELETE' ? 128 : bodyLimit)
  if (parsed.status) return parsed
  const { base, snapshot, mutation, challenge } = parsed.data
  if (request.method === 'DELETE') {
    if (base === 0 || Object.keys(parsed.data).length !== 1) return bad(400, 'base')
    const [deleted, remaining] = await db.batch([
      db
        .prepare(
          'DELETE FROM keeper_versions WHERE account = ?1 AND ' +
            '(SELECT MAX(revision) FROM keeper_versions WHERE account = ?1) = ?2 RETURNING revision'
        )
        .bind(id, base),
      db
        .prepare(
          'SELECT revision FROM keeper_versions WHERE account = ? ORDER BY revision DESC LIMIT 1'
        )
        .bind(id),
    ])
    if (deleted.results.length) return { status: 200, body: { deleted: true } }
    const head = remaining.results[0]
    return head ? bad(409, 'conflict', { revision: head.revision }) : missing()
  }
  if (typeof mutation !== 'string' || !/^[a-zA-Z0-9_-]{16,64}$/.test(mutation))
    return bad(400, 'mutation')
  if (
    !plain(snapshot) ||
    snapshot.game !== 'Midnight Motor Club' ||
    ![1, 2, 3, 4, 5, 6, 7].includes(snapshot.version) ||
    !plain(snapshot.profile) ||
    !validChapter(snapshot) ||
    Object.keys(snapshot).some(
      (k) =>
        ![
          'game',
          'version',
          'profile',
          'mastery',
          'night',
          'mill',
          'lumen',
          'afterburn',
          'exportedAt',
        ].includes(k)
    )
  )
    return bad(400, 'snapshot')
  let json
  try {
    json = JSON.stringify(snapshot)
  } catch {
    return bad(400, 'snapshot')
  }
  if (encoder.encode(json).byteLength > snapshotLimit) return bad(413, 'size')
  if (json.includes(key)) return bad(400, 'snapshot')
  const ceiling = parsed.data.replaceProject === true ? 0 : Math.max(2, snapshot.version)
  const write = { base, mutation: await digest(mutation), snapshot: json, ceiling }
  let receipt = null
  if (base === 0 && !loopback) {
    // An already-committed signup can be retried even after the single-use
    // verification token has expired. This path cannot create a new row.
    const existing = await db.batch(view(db, id))
    if (existing[0].results.length) return snapshotResponse(existing, write)
    if (env.KEEPER_SIGNUP !== '1' || !env.KEEPER_TURNSTILE_SECRET) return busy()
    if (!(await challengePassed(challenge, env))) return bad(403, 'verification')
    receipt = await digest(challenge)
  }
  const now = Date.now()
  // Check and redeem the proof in the same batch. Concurrent successes at
  // Siteverify can never authorize two different signups with one proof.
  const result = await db.batch([
    db
      .prepare(append)
      .bind(id, base, write.mutation, now, json, Math.floor(now / day), receipt, ceiling),
    ...view(db, id),
    ...(receipt
      ? [
          db.prepare('SELECT 1 FROM keeper_spent WHERE digest = ?').bind(receipt),
          db
            .prepare(
              'INSERT OR IGNORE INTO keeper_spent SELECT ?1, ?2 FROM keeper_versions WHERE account = ?3 AND revision = 1 AND mutation = ?4'
            )
            .bind(receipt, now, id, write.mutation),
          db.prepare('DELETE FROM keeper_spent WHERE used < ?').bind(now - 600_000),
        ]
      : []),
  ])
  if (receipt && !result[1].results.length && result[3].results.length)
    return bad(403, 'verification')
  return snapshotResponse(result.slice(1), write)
}

const keeper = {
  async fetch(request, env) {
    const refuse = (status) => new Response(null, { status, headers: privacy })
    const url = new URL(request.url)
    const origin = env.KEEPER_ORIGIN
    const loopback = env.KEEPER_LOCAL === '1'
    if (!origin || origin !== request.headers.get('Origin')) return refuse(403)
    if (loopback) {
      if (!local(url.origin) || !local(origin)) return refuse(403)
    } else if (url.protocol !== 'https:' || !/^https:\/\/[a-z0-9.-]+$/.test(origin))
      return refuse(403)
    if (url.pathname !== '/v1/driver') return refuse(404)
    if (
      url.search &&
      (!['GET', 'OPTIONS'].includes(request.method) ||
        !/^\?revision=[1-9]\d{0,14}$/.test(url.search))
    )
      return refuse(400)
    const headers = { ...privacy, 'Access-Control-Allow-Origin': origin }
    if (request.method === 'OPTIONS') {
      const asked = (request.headers.get('Access-Control-Request-Headers') || '')
        .toLowerCase()
        .split(',')
        .map((h) => h.trim())
        .filter(Boolean)
      if (
        !methods.includes(request.headers.get('Access-Control-Request-Method')) ||
        asked.some((h) => !['authorization', 'content-type'].includes(h))
      )
        return refuse(403)
      return new Response(null, {
        status: 204,
        headers: {
          ...headers,
          'Access-Control-Allow-Methods': methods.join(', '),
          'Access-Control-Allow-Headers': 'Authorization, Content-Type',
          'Access-Control-Max-Age': '600',
        },
      })
    }
    if (!methods.includes(request.method)) return refuse(405)
    try {
      const { status, body } = await handle(request, url, env, loopback)
      return Response.json(body, { status, headers })
    } catch {
      // Never echo backend faults, request credentials, or personal save data.
      return Response.json(busy().body, { status: 503, headers })
    }
  },
}

export default keeper
