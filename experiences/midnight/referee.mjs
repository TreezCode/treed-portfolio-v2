import './drive.js'
import './club.js'
import './crew-kit.js'
import './ghost-tape.js'
import './traffic.js'

const hz = Math.round(1 / Pass.dt)
const maxLead = 12
const stopped = (player) => player.dnf || player.car.done
const neutral = { steering: 0, throttle: false, drift: false, brake: false }

// Every start is level with the stripe. Leave usable space to both rails,
// including for the two outside lanes in a full room.
const lanes = { 2: [2.12, -2.12], 3: [4, -4, 0], 4: [1.7, -1.7, 5.1, -5.1] }
function grid(startAt, cars, kits, rule) {
  return cars.map((id, seat) => {
    const car = Pass.spawn()
    car.x = lanes[cars.length][seat]
    // The room submits model and approved part IDs. Derive all numbers from
    // the same catalogue as solo play, including the two Blackpine flags.
    car.tune = CrewKit.car(id, kits[seat], rule).tune
    return { car, tick: 0, controls: neutral, dnf: false, pending: '', lastInput: startAt }
  })
}

// Match the hundredths shown on both clocks, independent of packet order.
function podium(players) {
  const times = players.map(({ car }) => (car.done ? Math.floor(car.time * 100) : Infinity))
  const places = times.map((time) =>
    Number.isFinite(time) ? 1 + times.filter((t) => t < time).length : 0
  )
  const first = places.indexOf(1)
  const winner = first < 0 ? 'none' : first === places.lastIndexOf(1) ? first : 'tie'
  return { places, winner }
}

// The room owns the monotonic clock and associates each socket with a seat.
// Clients supply consecutive controls only. Both cars use the solo physics
// without contact, so each input history can advance independently.
export function referee(size = 2) {
  if (!Number.isInteger(size) || !lanes[size]) throw new Error('Invalid grid size')
  const valid = (seat) => Number.isInteger(seat) && seat >= 0 && seat < size
  let phase = 'lobby'
  let round = 0
  let startAt = 0
  let deadline = 0
  let raceCars = Array(size).fill('vesper')
  let raceKits = Array(size).fill(null)
  let raceRule = 'stock'
  let raceLimit = 0
  let raceTrack = 3
  let raceTraffic = false
  let field = null
  let players = grid(0, raceCars, raceKits, raceRule)
  const readyFlags = Array(size).fill(false)

  function ready(seat, now, setup) {
    if (!valid(seat) || phase === 'running' || readyFlags[seat]) return false
    readyFlags[seat] = true
    if (readyFlags.every(Boolean)) {
      phase = 'running'
      round++
      startAt = now + 3500
      deadline = startAt + 240000
      if (setup) {
        // Keep the finish sheet tied to the previous green light while the
        // room sets up a rematch or a driver gives up a reserved seat.
        raceCars = [...setup.cars]
        raceKits = raceCars.map((_, i) => CrewKit.read(setup.kits?.[i]))
        raceRule = setup.rule || 'stock'
        raceLimit = raceRule === 'tuned' ? setup.limit || 0 : 0
        raceTrack = setup.track
        raceTraffic = setup.traffic
      }
      Pass.selectTrack(raceTrack)
      field = raceTraffic ? MotorField.live(raceTrack, raceTraffic) : null
      players = grid(startAt, raceCars, raceKits, raceRule)
    }
    return true
  }

  function settle() {
    if (players.every(stopped)) {
      phase = 'result'
      readyFlags.fill(false)
    }
  }

  function elapsed(now) {
    return Math.floor(((now - startAt) * hz) / 1000 + 1e-8)
  }

  function step(player, controls) {
    if (field) field.step(player.car, controls, player.tick)
    else Pass.step(player.car, controls)
    player.controls = controls
    player.tick++
    if (player.car.done)
      deadline = Math.min(deadline, startAt + ((player.tick + 35 * hz) * 1000) / hz)
  }

  function advance(player, ticks) {
    let used = 0
    while (!player.car.done && player.tick < ticks && used < player.pending.length) {
      step(player, GhostTape.decode(player.pending.charCodeAt(used++) - 65))
    }
    player.pending = player.pending.slice(used)
    // A short outage can be recovered exactly. After five seconds, coasting
    // becomes authoritative for all but the most recent four seconds.
    if (ticks - player.tick > 5 * hz) {
      while (!player.car.done && player.tick < ticks - 4 * hz) step(player, neutral)
    }
  }

  function update(now) {
    if (phase !== 'running' || now < startAt) return
    // Other rooms may have advanced different roads since the last packet.
    Pass.selectTrack(raceTrack)
    for (const player of players) {
      if (stopped(player)) continue
      const limit = Math.min(deadline, player.lastInput + 20000)
      advance(player, elapsed(Math.min(now, limit)))
      if (!player.car.done && now >= limit) player.dnf = true
    }
    settle()
  }

  function input(seat, race, startTick, codes, now) {
    update(now)
    if (
      !valid(seat) ||
      phase !== 'running' ||
      race !== round ||
      now < startAt ||
      !Number.isInteger(startTick) ||
      startTick < 0 ||
      typeof codes !== 'string' ||
      !codes.length ||
      codes.length > 6 * hz ||
      /[^A-X]/.test(codes)
    )
      return false
    const player = players[seat]
    const next = player.tick + player.pending.length
    const end = startTick + codes.length
    if (stopped(player) || startTick > next || end <= next || end > elapsed(now) + maxLead)
      return false
    // A resend may overlap previously confirmed ticks. Ignore that prefix.
    player.pending += codes.slice(next - startTick)
    player.lastInput = now
    advance(player, elapsed(now))
    settle()
    return true
  }

  function abandon(seat, now) {
    if (!valid(seat)) return
    update(now)
    if (phase !== 'running') readyFlags[seat] = false
    else if (!stopped(players[seat])) {
      players[seat].dnf = true
      settle()
    }
  }

  function snapshot(now) {
    update(now)
    return {
      phase,
      round,
      startAt,
      deadline,
      raceTrack,
      raceTraffic,
      raceCars: [...raceCars],
      raceRule,
      raceLimit,
      raceKits: raceKits.map(
        (kit) =>
          kit && {
            ...kit,
            style: { ...kit.style },
            parts: [...kit.parts],
            ...(kit.levels && { levels: { ...kit.levels } }),
          }
      ),
      ready: [...readyFlags],
      players: players.map(({ tick, car, controls, dnf }) => ({
        tick,
        car: { ...car, tune: { ...car.tune } },
        controls: { ...controls },
        brake: controls.brake,
        dnf,
      })),
      ...(phase === 'result' ? podium(players) : { places: Array(size).fill(0), winner: 'none' }),
    }
  }

  return { ready, input, update, snapshot, abandon }
}
