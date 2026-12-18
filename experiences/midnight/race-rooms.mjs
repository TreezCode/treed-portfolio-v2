// Room ownership, score and input validation are shared by LAN and online play.
// Transports authenticate the connection and supply a clock and invite format.
import { referee } from './referee.mjs'
import './invitational.js'

// A ballot belongs to a reserved seat. Empty seats do not influence the
// route. With at most four drivers, a tie always includes the host's vote.
function selectedRoad(room) {
  if (room.cup) {
    const { roads } = Invitational
    return roads[Math.min(room.cup.history.length, roads.length - 1)]
  }
  const counts = Array(Club.tracks.length).fill(0)
  room.votes.forEach((vote, i) => {
    if (room.tokens[i]) counts[vote]++
  })
  const lead = Math.max(...counts)
  return counts[room.votes[0]] === lead ? room.votes[0] : counts.indexOf(lead)
}

// Preserve the chosen car when the host temporarily matches the grid. A
// reserved seat keeps both its garage entry and client version on disconnect.
const selectedCars = (room) =>
  room.rule === 'matched' ? Array(room.size).fill(room.cars[0]) : [...room.cars]
// Count reserved seats even while disconnected. Grid 1 supports the original
// garage, 2 adds Balanced and four cars, 3 adds project cars and staged parts.
const gridVersion = (m) => (m.byo === 1 ? ([2, 3].includes(m.grid) ? m.grid : 1) : 0)
const commonGrid = (room) =>
  room.tokens.reduce((v, token, i) => (token ? Math.min(v, room.grid[i]) : v), 3)
const admitsCar = (id, grid) => Club.raceNightCar(id, grid >= 2, grid >= 3)
function requiredGrid(rule, cars, kits, limit) {
  // Matched races can hide an individual pick behind the host's model.
  if (limit || cars.some(Club.isUsed) || kits.some((k) => k && (k.levels || Club.isUsed(k.id))))
    return 3
  if (
    rule === 'balanced' ||
    cars.some((id) => !admitsCar(id, 1)) ||
    kits.some((k) => k && !admitsCar(k.id, 1))
  )
    return 2
  return rule !== 'stock' || kits.some(Boolean) ? 1 : 0
}
const customGrid = (room) => requiredGrid(room.rule, room.cars, room.kits, room.limit) > 0
// Compare final ratings reconstructed from the submitted part IDs. A driver
// can stage an over-limit car, but the room cannot ready or reserve a start.
const overLimit = (room) =>
  room.cars.map(
    (id, i) =>
      !!(room.limit && room.tokens[i] && CrewKit.car(id, room.kits[i], 'tuned').rating > room.limit)
  )

function resetSeries(room, cup = !!room.cup) {
  room.race = referee(room.size)
  room.wins = Array(room.size).fill(0)
  room.scored = 0
  room.cup = cup ? Invitational.create(room.size) : null
}

// A finish may be observed by a room action before the next broadcast.
// Commit it exactly once, ahead of any changes to Ready or the next grid.
function snapshot(room, now) {
  const state = room.race.snapshot(now)
  if (state.phase === 'result' && state.round > room.scored) {
    room.scored = state.round
    if (room.cup) {
      room.cup = Invitational.record(room.cup, state)
      state.places.forEach((place, i) => {
        if (place === 1) room.wins[i]++
      })
      room.revision++
    } else if (Number.isInteger(state.winner)) room.wins[state.winner]++
  }
  return state
}

function resize(room, size) {
  room.size = size
  const indexes = Array.from({ length: size }, (_, i) => i)
  room.peers = indexes.map((i) => room.peers?.[i] ?? null)
  room.tokens = indexes.map((i) => room.tokens?.[i] ?? null)
  room.away = indexes.map((i) => room.away?.[i] ?? 0)
  room.cars = indexes.map((i) => room.cars?.[i] ?? 'vesper')
  room.kits = indexes.map((i) => room.kits?.[i] ?? null)
  room.grid = indexes.map((i) => room.grid?.[i] ?? 0)
  room.votes = indexes.map((i) => room.votes?.[i] ?? room.votes?.[0] ?? 3)
  resetSeries(room)
}

export function raceRooms({ clock, invite, token, send, address, qr, share, beforeStart }) {
  const rooms = new Map()
  // A shelf tab may be newer than the LAN server, or an older tab can
  // reconnect to a freshly restarted host. Only Blackpine changed.
  const blackpine = GhostTape.version(1)
  const compatible = new WeakSet()
  const sameHandling = (room) => room.peers.every((peer) => !peer || compatible.has(peer))
  // The capability handshake follows seat assignment on every transport.
  // A returning socket must support the same five roads as the original.
  const entrants = new WeakSet()
  const cupReady = (room) =>
    room.peers.every((peer, i) => !room.tokens[i] || (entrants.has(peer) && compatible.has(peer)))
  function broadcast(room, now, joining = false) {
    const grid = commonGrid(room)
    const data = {
      type: 'state',
      now,
      ...snapshot(room, now),
      size: room.size,
      online: room.peers.map(Boolean),
      occupied: room.tokens.map(Boolean),
      cars: selectedCars(room),
      byo: grid >= 1,
      grid: Math.max(1, grid),
      revision: room.revision,
      rule: room.rule,
      votes: [...room.votes],
      track: selectedRoad(room),
      blackpine: sameHandling(room) ? blackpine : null,
      traffic: room.traffic,
    }
    if (grid < 3) delete data.raceLimit
    else {
      data.limit = room.limit
      if (data.phase !== 'running') data.over = overLimit(room)
    }
    // Share the full roster on launch, on reconnect and occasionally to
    // recover if a busy socket dropped the launch packet. Keep the normal
    // 20 Hz driving updates independent of the size of the liveries.
    if (data.phase !== 'running' || joining || now >= room.nextRoster) {
      data.kits = [...room.kits]
      data.picks = [...room.cars]
      data.cupReady = cupReady(room)
      data.cup = room.cup
      room.nextRoster = data.phase === 'running' ? now + 2000 : 0
    } else delete data.raceKits
    // A dropout can change the next ballot, never the course in play.
    if (data.phase === 'running') {
      data.track = data.raceTrack
      data.cars = data.raceCars
    }
    data.wins = [...room.wins]
    for (const ws of room.peers) send(ws, data)
    room.next = now + (data.phase === 'running' ? 46 : 950)
  }
  function retire(room, message = 'Room closed. Start a new race on the host computer.') {
    rooms.delete(room.code)
    for (const ws of room.peers) {
      send(ws, { type: 'error', message })
      ws?.close(1000)
    }
  }
  // Both drivers must confirm the grid again after an interruption. During a
  // race, the referee keeps the seat alive while its driver reconnects.
  function clearVotes(room, now) {
    if (snapshot(room, now).phase === 'running') return
    room.revision++
    for (let i = 0; i < room.size; i++) room.race.abandon(i, now)
  }
  function unseat(room, seat, now) {
    room.race.abandon(seat, now)
    clearVotes(room, now)
    if (room.cup && !room.cup.complete && snapshot(room, now).round > 0)
      room.cup = { ...room.cup, interrupted: true }
    room.peers[seat] = room.tokens[seat] = null
    room.away[seat] = 0
    room.cars[seat] = 'vesper'
    room.kits[seat] = null
    room.grid[seat] = 0
    room.votes[seat] = room.votes[0]
  }
  function choose(room, seat, m, now) {
    const state = snapshot(room, now)
    if (state.phase === 'running' || (m.round !== undefined && m.round !== state.round)) return
    // A choice changes one setting for the authenticated seat. Never mix
    // a personal entry with a loaner or let it carry separate tune values.
    const fields = Object.keys(m).filter((k) => !['type', 'round', 'revision'].includes(k))
    if (fields.length !== 1) return
    const grid = commonGrid(room)
    if (m.format !== undefined) {
      if (seat !== 0 || m.round !== state.round || m.revision !== room.revision) return
      if (m.format === 'cup' && !room.cup && cupReady(room)) resetSeries(room, true)
      else if (m.format === 'single' && room.cup && !state.round) resetSeries(room, false)
      else if (m.format === 'cancel' && room.cup && state.round) resetSeries(room, false)
      else if (m.format === 'restart' && room.cup && state.round) resetSeries(room, true)
      else return
    } else if (room.cup && (room.cup.complete || room.cup.interrupted || m.round !== state.round))
      return
    else if (m.kit !== undefined) {
      if (!grid) return
      const kit = CrewKit.read(m.kit)
      if (
        (m.kit !== null && !kit) ||
        (kit && (!admitsCar(kit.id, grid) || (kit.levels && grid < 3)))
      )
        return
      if (JSON.stringify(kit) === JSON.stringify(room.kits[seat])) return
      room.kits[seat] = kit
      if (kit) room.cars[seat] = kit.id
    } else if (m.rule !== undefined && !seat) {
      if (!grid || !['matched', 'stock', 'tuned', 'balanced'].includes(m.rule)) return
      if (m.rule === 'balanced' && grid < 2) return
      if (room.rule === m.rule) return
      room.rule = m.rule
      room.explicitRule = true
      room.limit = 0
    } else if (m.limit !== undefined && !seat) {
      if (
        grid < 3 ||
        room.rule !== 'tuned' ||
        m.round !== state.round ||
        m.revision !== room.revision ||
        !CrewKit.limits.includes(m.limit) ||
        room.limit === m.limit
      )
        return
      room.limit = m.limit
    } else if (m.car !== undefined) {
      if (!admitsCar(m.car, grid) || (m.car === room.cars[seat] && !room.kits[seat])) return
      room.cars[seat] = m.car
      room.kits[seat] = null
    } else if (m.vote !== undefined) {
      if (room.cup) return
      if (!Number.isInteger(m.vote) || !Club.tracks[m.vote] || room.votes[seat] === m.vote) return
      room.votes[seat] = m.vote
      if (!seat) for (let i = 1; i < room.size; i++) if (!room.tokens[i]) room.votes[i] = m.vote
    } else if (m.traffic !== undefined && !seat) {
      if (![false, true, 'busy', 'rush'].includes(m.traffic) || room.traffic === m.traffic) return
      room.traffic = m.traffic
    } else if (m.size !== undefined && !seat) {
      if (
        (room.cup && state.round) ||
        ![2, 3, 4].includes(m.size) ||
        room.size === m.size ||
        room.tokens.slice(m.size).some(Boolean)
      )
        return
      resize(room, m.size)
    } else return
    // No driver's consent carries over to a changed starting grid.
    clearVotes(room, now)
    broadcast(room, now)
  }
  function attach(ws, local, allowedRoom) {
    let room, seat
    let limit = 0,
      windowAt = clock()
    const reject = (message) => {
      send(ws, { type: 'error', message })
      ws.close(1008)
    }
    function message(raw, binary) {
      const now = clock()
      if (now - windowAt > 1000) {
        windowAt = now
        limit = 0
      }
      if (binary || raw.length > 2048 || ++limit > 110) return ws.close(1008)
      let m
      try {
        m = JSON.parse(raw.toString())
      } catch {
        return ws.close(1008)
      }
      if (!m || typeof m.type !== 'string') return ws.close(1008)
      if (!room) {
        if (m.type === 'create' && local) {
          if (rooms.size >= 6) return reject('Close an unused room and try again.')
          let code
          do {
            code = invite()
          } while (rooms.has(code))
          room = {
            code,
            traffic: false,
            rule: gridVersion(m) >= 2 ? 'balanced' : 'stock',
            limit: 0,
            revision: 0,
            nextRoster: 0,
            created: now,
            next: 0,
          }
          resize(room, 2)
          rooms.set(code, room)
          seat = 0
        } else {
          const found = rooms.get(m.code)
          if (!found || m.type !== 'join' || (allowedRoom && m.code !== allowedRoom))
            return reject('This invite has expired. Scan a fresh code.')
          let state
          if (m.token) {
            seat = found.tokens.indexOf(m.token)
            if (seat < 0 || (seat === 0 && !local))
              return reject('This seat has expired. Open the latest invite.')
            state = snapshot(found, now)
            if (state.phase === 'running' && state.raceTrack === 1 && m.blackpine !== blackpine)
              return reject('Blackpine handling changed. Reload the game before rejoining.')
          } else {
            seat = found.tokens.indexOf(null)
            if (seat < 1) return reject('All seats are taken. Ask the host to open another seat.')
            state = snapshot(found, now)
            if (state.phase === 'running')
              return reject('A race is still running. Join after the finish.')
            if (found.cup && state.round)
              return reject('The Invitational has started. Ask the host to start a new series.')
          }
          // Let an older browser join a fresh default lobby. Never silently
          // replace a driver's pick, change a race in progress or hand an
          // incompatible finish sheet to a returning driver.
          const grid = gridVersion(m)
          const fresh =
            !state.round &&
            !found.explicitRule &&
            !found.kits.some(Boolean) &&
            found.cars.every((id) => id === 'vesper')
          const rule = grid < 2 && found.rule === 'balanced' && fresh ? 'stock' : found.rule
          const required = Math.max(
            requiredGrid(rule, found.cars, found.kits, found.limit),
            m.token
              ? requiredGrid(state.raceRule, state.raceCars, state.raceKits, state.raceLimit)
              : 0
          )
          if (required > grid)
            return reject(
              required === 1
                ? 'This room uses Bring Your Own. Reload the latest Race Night invitation.'
                : 'This grid needs the latest Race Night. Reload the game to join.'
            )
          found.rule = rule
          // Rematch scores and the previous finish belong to this roster.
          // A returning driver takes the token branch and keeps both.
          if (!m.token) resetSeries(found)
          room = found
        }
        if (m.blackpine === blackpine) compatible.add(ws)
        room.tokens[seat] ||= token()
        room.grid[seat] = gridVersion(m)
        const old = room.peers[seat]
        room.peers[seat] = ws
        room.away[seat] = 0
        clearVotes(room, now)
        if (old) {
          send(old, { type: 'error', message: 'Your seat moved to another tab.' })
          old.close(1000)
        }
        const url = address(room.code)
        send(ws, {
          type: 'seat',
          seat,
          token: room.tokens[seat],
          code: room.code,
          url,
          qr: seat === 0 ? qr(url) : null,
          lan: share,
        })
        broadcast(room, now, true)
        return
      }
      if (room.peers[seat] !== ws || !rooms.has(room.code)) return
      if (m.type === 'capabilities' && m.cup === 1 && !entrants.has(ws)) {
        entrants.add(ws)
        broadcast(room, now, true)
        return
      }
      if (m.type === 'ping' && Number.isFinite(m.sent))
        return send(ws, { type: 'pong', sent: m.sent, now })
      if (m.type === 'leave') {
        if (!seat) retire(room)
        else {
          unseat(room, seat, now)
          ws.close(1000)
          broadcast(room, now)
        }
        return
      }
      if (m.type === 'choose') return choose(room, seat, m, now)
      if (m.type === 'ready' && room.peers.every(Boolean)) {
        const state = snapshot(room, now)
        if (state.phase === 'running' || m.round !== state.round) return
        if (room.cup && (!cupReady(room) || room.cup.complete || room.cup.interrupted)) return
        // A late confirmation for an earlier build must not consent to
        // a new grid. Unmodified stock rooms still admit older clients.
        if (
          (room.cup || customGrid(room) || m.revision !== undefined) &&
          m.revision !== room.revision
        )
          return
        if (selectedRoad(room) === 1 && !sameHandling(room)) return
        if (room.limit && overLimit(room).some(Boolean)) return
        if (state.ready[seat]) room.race.abandon(seat, now)
        else if (
          beforeStart &&
          state.ready.every((ready, i) => i === seat || ready) &&
          !beforeStart(
            room.size,
            room.cup ? Invitational.roads.length - room.cup.history.length : 1
          )
        ) {
          return retire(room, 'Daily racing limit reached. Try Quick Play in the garage.')
        } else
          room.race.ready(seat, now, {
            cars: selectedCars(room),
            kits: room.kits,
            rule: room.rule,
            limit: room.limit,
            track: selectedRoad(room),
            traffic: room.traffic,
          })
        broadcast(room, now)
      }
      if (m.type === 'input') room.race.input(seat, m.round, m.start, m.codes, now)
    }
    function close() {
      if (!room || !rooms.has(room.code) || room.peers[seat] !== ws) return
      room.peers[seat] = null
      const now = clock()
      room.away[seat] = now
      clearVotes(room, now)
      broadcast(room, now)
    }
    return { message, close, joined: () => !!room }
  }
  function tick() {
    const now = clock()
    for (const room of rooms.values()) {
      if ((room.away[0] && now - room.away[0] > 60000) || now - room.created > 4 * 3600000) {
        retire(room)
        continue
      }
      for (let i = 1; i < room.size; i++) {
        if (room.away[i] && now - room.away[i] > 30000) unseat(room, i, now)
      }
      if (now >= room.next) broadcast(room, now)
    }
  }
  return {
    attach,
    tick,
    has: (code) => rooms.has(code),
    get size() {
      return rooms.size
    },
  }
}
