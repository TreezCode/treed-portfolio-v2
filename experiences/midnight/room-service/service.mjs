import { raceRooms } from '../race-rooms.mjs'

// One coordinator owns both ends of admission. The browser only gets an
// opaque random number. Role, invitation, room and seat stay here.
const secret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(24)), (b) =>
    b.toString(16).padStart(2, '0')
  ).join('')
const valid = (value) => typeof value === 'string' && /^[a-f0-9]{48}$/.test(value)
const minute = 60000
const response = (status, body) =>
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } })
const unavailable = () => response(403, { error: 'unavailable' })
const full = () => response(503, { error: 'capacity' })

export function createRaceService({ siteOrigin, secondaryOrigin = '', clock = Date.now, budget }) {
  const site = new URL(siteOrigin)
  if (
    site.origin !== siteOrigin ||
    !(site.protocol === 'https:' || (site.protocol === 'http:' && site.hostname === '127.0.0.1'))
  )
    throw new Error('Expected a canonical HTTPS site origin or loopback')
  const origins = new Set([siteOrigin])
  if (secondaryOrigin) {
    const other = new URL(secondaryOrigin)
    if (
      other.origin !== secondaryOrigin ||
      other.protocol !== 'https:' ||
      site.protocol !== 'https:'
    )
      throw new Error('Expected a canonical HTTPS secondary origin')
    origins.add(secondaryOrigin)
  }

  const rooms = new Set()
  const passes = new Map()
  const clients = new Map()
  const peers = new Set()
  const redeemed = new Map()

  function remove(room) {
    rooms.delete(room)
    if (room.isPublic) budget.release(room)
  }

  function control(action) {
    prune(clock())
    let pending = 0
    for (const [key, grant] of passes) {
      if (grant.kind !== 'host' || !grant.room.isPublic) continue
      if (action === 'pause') {
        passes.delete(key)
        budget.release(grant.room)
      } else pending++
    }
    const publicRooms = [...rooms].filter((room) => room.isPublic).length
    return budget.control(action, {
      pending,
      publicRooms,
      ownerRooms: rooms.size - publicRooms,
      drivers: [...peers].filter((peer) => peer.room?.seats[peer.seat]?.peer === peer).length,
    })
  }

  function prune(now) {
    for (const [key, grant] of passes) {
      if (now >= grant.until || (grant.kind !== 'host' && !rooms.has(grant.room))) {
        passes.delete(key)
        if (grant.kind === 'host' && grant.room.isPublic) budget.release(grant.room)
      }
    }
    for (const [client, use] of clients) if (now >= use.until) clients.delete(client)
    for (const [hash, until] of redeemed) if (now >= until) redeemed.delete(hash)
  }

  // client is a bounded, trusted rate-limit key supplied by the transport.
  // Never read it from user-controlled request headers or the request body.
  function issue(request, client, verified = '') {
    const origin = request.headers.get('Origin')
    if (
      request.method !== 'POST' ||
      !origins.has(origin) ||
      request.url !== origin + '/api/race-night/ticket' ||
      typeof client !== 'string' ||
      !client.length ||
      client.length > 128
    )
      return unavailable()
    const now = clock()
    prune(now)
    // Only the Worker can attach a verified one-use challenge digest. Keep
    // owner and public cooldowns independent even on a shared home network.
    const kind = request.headers.get('X-Race-Action')
    if (verified && (origin !== siteOrigin || kind !== 'host' || !budget || redeemed.has(verified)))
      return unavailable()
    if (verified) client = 'public/' + client
    const use = clients.get(client) ?? { until: now + minute, attempts: 0, hosts: 0 }
    if (!clients.has(client) && clients.size >= 256) return full()
    clients.set(client, use)
    if (++use.attempts > 24 || (kind === 'host' && ++use.hosts > 3))
      return response(429, { error: 'limit' })
    if (verified) {
      if (redeemed.size >= 1024 || now < use.retry) return response(429, { error: 'limit' })
      redeemed.set(verified, now + 5 * minute)
      use.retry = now + 30000
      use.until = Math.max(use.until, use.retry)
    }
    if (passes.size >= 18 || peers.size >= 18) return full()
    const grid = request.headers.get('X-Race-Grid')
    const grant = {
      kind,
      until: now + 15000,
      byo: request.headers.get('X-Race-BYO') === '1' ? 1 : null,
      grid: grid === '3' || grid === '2' ? Number(grid) : null,
      blackpine:
        request.headers.get('X-Blackpine-Version') === String(GhostTape.version(1))
          ? GhostTape.version(1)
          : null,
    }
    if (kind === 'host') {
      const pending = [...passes.values()].filter((item) => item.kind === 'host').length
      if (rooms.size + pending >= 6) return full()
      // Reserve a unique new room, but start no timer or engine until redeemed.
      grant.room = { id: secret(), origin, seats: [], isPublic: !!verified }
      if (verified) {
        const error = budget.admit(grant.room)
        if (error) return response(503, { error })
      }
    } else {
      const key = /^Bearer ([0-9a-f]{48})$/.exec(request.headers.get('Authorization'))?.[1]
      if (!key) return unavailable()
      if (kind === 'join') {
        grant.room = [...rooms].find(
          (r) => r.origin === origin && r.invite === key && now < r.inviteUntil
        )
        if (!grant.room) return unavailable()
        grant.invite = key
        grant.until = Math.min(grant.until, grant.room.inviteUntil)
      } else if (kind === 'resume') {
        grant.room = [...rooms].find(
          (r) =>
            r.origin === origin && r.seats.some((s) => s?.proof === key && !s.peer && now < s.until)
        )
        if (!grant.room) return unavailable()
        grant.seat = grant.room.seats.findIndex((s) => s?.proof === key)
        grant.saved = grant.room.seats[grant.seat]
        grant.until = Math.min(grant.until, grant.saved.until)
      } else return unavailable()
    }
    const ticket = secret()
    passes.set(ticket, grant)
    return response(200, { ticket, expiresAt: grant.until })
  }

  const address = (room) => room.origin + '/play/midnight-motor-club#join=' + room.invite
  function rotate(room, now) {
    room.invite = secret()
    room.inviteUntil = now + 5 * minute
    room.canRenewAt = now + 5000
  }

  function open(room, now) {
    if (room.isPublic) budget.started()
    room.active = now
    room.created = now
    rotate(room, now)
    room.engine = raceRooms({
      clock,
      invite: () => room.id,
      token: secret,
      share: true,
      beforeStart: (drivers, rounds) => !room.isPublic || budget.reserve(room, drivers, rounds),
      address: () => address(room),
      qr: () => null,
      send(peer, data) {
        if (!peer || !peers.has(peer)) return
        if (data.type === 'state' && room.isPublic) {
          const racing = data.phase === 'running'
          if (room.racing && !racing && (!data.cup || data.cup.complete)) budget.finished(room)
          room.racing = racing
        }
        if (data.type === 'seat') {
          peer.seat = data.seat
          // Rotate the browser proof on every return. The referee's seat
          // token never leaves this coordinator.
          const proof = secret()
          room.seats[data.seat] = { token: data.token, proof, peer, until: Infinity }
          room.active = clock()
          data = {
            ...data,
            token: proof,
            url: data.seat ? '' : data.url,
            inviteUntil: room.inviteUntil,
          }
        }
        peer.send(JSON.stringify(data))
      },
    })
    rooms.add(room)
  }

  function redeem(peer, ticket) {
    const grant = valid(ticket) && passes.get(ticket)
    // A ticket belongs to the same origin as the room. A socket from the
    // other preview can neither redeem nor consume it.
    if (!grant || grant.room.origin !== peer.origin) return peer.close(1008)
    // No async work between lookup and removal, including on a failed seat claim.
    passes.delete(ticket)
    const { room, kind, seat, saved, until } = grant
    const now = clock()
    if (now >= until) {
      if (kind === 'host' && room.isPublic) budget.release(room)
      return peer.close(1008)
    }
    if (kind === 'host') open(room, now)
    else if (!rooms.has(room)) return peer.close(1008)
    if (kind === 'join' && grant.invite !== room.invite) return peer.close(1008)
    if (kind === 'resume' && (room.seats[seat] !== saved || saved.peer)) return peer.close(1008)
    peer.room = room
    // Attribute this socket upgrade and ticket to its room once the
    // ticket is consumed. The coordinator counted both on arrival.
    if (room.isPublic) budget.attribute(room, 2)
    peer.link = room.engine.attach(peer, kind === 'host' || seat === 0, room.id)
    // The first engine message comes from the server, never from a client-provided role.
    const entry =
      kind === 'host' ? { type: 'create' } : { type: 'join', code: room.id, token: saved?.token }
    peer.link.message(
      JSON.stringify({ ...entry, blackpine: grant.blackpine, byo: grant.byo, grid: grant.grid }),
      false
    )
  }

  // origin is the actual WebSocket upgrade Origin. Authenticate in the first
  // frame so no credential appears in request URLs, logs or subprotocols.
  function connect({ origin, send, close }) {
    if (!origins.has(origin) || peers.size >= 18) return null
    const peer = {
      origin,
      send,
      last: clock(),
      close(code) {
        if (!peers.delete(peer)) return
        const room = peer.room
        const seat = room?.seats[peer.seat]
        if (seat?.peer === peer) {
          seat.peer = null
          seat.until = clock() + (peer.seat ? 30000 : 60000)
        }
        peer.link?.close()
        if (room && !room.engine.size) remove(room)
        if (code) close(code)
      },
    }
    peers.add(peer)
    function message(raw) {
      if (!peers.has(peer)) return
      const now = clock()
      budget?.charge(1, peer.room)
      if (typeof raw !== 'string' || raw.length > 2048) return peer.close(1008)
      if (!peer.link) {
        if (now - peer.last >= 5000) return peer.close(1008)
        peer.last = now
        return redeem(peer, raw)
      }
      if (peer.room.isPublic) {
        const room = peer.room
        // Bound sustained traffic without dropping normal driving bursts.
        const rate = room.racing ? 40 : 2
        peer.credit = Math.min(80, (peer.credit ?? 80) + ((now - peer.last) * rate) / 1000) - 1
        if (peer.credit < 0) return peer.close(1008)
        if (!room.racing && budget.exhausted(room)) {
          peer.send(
            JSON.stringify({
              type: 'error',
              message: 'Daily racing limit reached. Try Quick Play in the garage.',
            })
          )
          return peer.close(1000)
        }
      }
      peer.last = now
      let type
      try {
        type = JSON.parse(raw)?.type
      } catch {
        return peer.close(1008)
      }
      if (type === 'leave') peer.room.seats[peer.seat] = null
      if (['ready', 'choose', 'input'].includes(type)) peer.room.active = now
      peer.link.message(raw, false)
      if (type === 'renew' && peer.seat === 0 && peers.has(peer)) {
        const room = peer.room
        if (now < room.canRenewAt) return
        rotate(room, now)
        peer.send(
          JSON.stringify({ type: 'invite', url: address(room), inviteUntil: room.inviteUntil })
        )
      }
    }
    return { message, disconnect: () => peer.close() }
  }

  function tick() {
    const now = clock()
    for (const peer of peers) if (now - peer.last >= (peer.link ? 12000 : 5000)) peer.close(1001)
    for (const room of rooms) {
      const empty = room.isPublic && !room.seats.slice(1).some(Boolean)
      if (now - room.active >= 10 * minute || (empty && now - room.created >= 5 * minute)) {
        remove(room)
        for (const peer of peers) if (peer.room === room) peer.close(1001)
      } else {
        room.engine.tick()
        if (!room.engine.size) remove(room)
      }
    }
    prune(now)
  }

  // Safe counters for health checks. Never surface room IDs, tokens or addresses.
  function counts() {
    return { rooms: rooms.size, sockets: peers.size, tickets: passes.size }
  }
  return { issue, connect, tick, counts, control }
}
