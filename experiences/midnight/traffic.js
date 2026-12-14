// A field uses one shared 120 Hz clock. All participants stay on the survey,
// including vehicles the camera can't currently see.
;(function (root) {
  'use strict'
  const P = root.Pass
  const { path, clamp, dt, divided, spawn, finish } = P
  const { abs, min, max, sign } = Math
  const deck = P.line(P.rejoin, 1)
  const across = (a) => a.x + (divided(a.s) ? (a.lane ? deck : -deck) : 0)
  const sameRoad = (a, b) => a.lane === b.lane || !divided(a.s) || !divided(b.s)
  // Signed departure stations, in metres. Negative starts on the left.
  // Keep sight lines open before the split. The denser Glass grid uses
  // alternating lanes, Blackpine leaves longer gaps around its hairpins.
  const routes = [
    [156, -381, -675, 923, -1265, 1560, 1890, -2275, 2600],
    [146, -378, 743, -1140, 1410, 1930, -2210],
    [157, -421, -725, 1030, -1490, 1810, 2030, -2440],
    [145, -322, 488, -770, 956, 1170, -1480, 1660, -1880, 2100, -2370, 2670],
    [145, -435, -688, 882, -1230, 1550, -1880, 2200, 2490],
  ]
  // Keep the original light traffic records. Each denser road gets its own
  // reproducible timetable so a rematch always starts in the same gaps.
  const record = (density) =>
    density === 'busy' || density === 'rush' ? density : density ? 'traffic' : 'empty'
  function departures(track, rush) {
    const list = []
    // Run in pairs, then leave a longer clearing to change sides. The
    // narrower mountain routes get extra space between groups.
    const spacing = [1, 1.18, 0.96, 0.88, 1.04][track]
    const gaps = rush ? [38, 85, 52, 91, 29, 63, 48, 96] : [74, 145, 115, 130, 60, 161]
    let s = 124 + track * 5
    for (let i = 0; s < 2880; i++) {
      list.push(i % 2 ? -s : s)
      s += Math.round(gaps[(i + 2 * track) % gaps.length] * spacing)
    }
    return list
  }
  function commuters(track, density) {
    const rush = density === 'rush'
    const heavy = rush || density === 'busy'
    const starts = heavy ? departures(track, rush) : routes[track]
    return starts.map((station, id) => {
      const s = abs(station),
        lane = +(station > 0)
      const pace = heavy ? 21.5 + (id % 4) * 0.35 : 22 + (id % 3) * 1.2
      const line = heavy ? [4.25, 4, 3.1, 4.25, 3.9, 4.25, 4.1, 3.25][id % 8] : 4.25
      const c = {
        ...spawn(),
        s,
        lane,
        line,
        pace,
        speed: pace,
        brake: false,
        passed: false,
        hit: false,
      }
      c.x = streetLane(c)
      return c
    })
  }
  function streetLane(c) {
    const dir = c.lane ? 1 : -1
    const edge = path(c.s, c.lane).w - 1.85
    return dir * min(edge, c.line + abs(P.line(c.s, c.lane)))
  }
  function moveCommuter(c, entrants, leader) {
    if (c.done) return
    const road = path(c.s, c.lane)
    let desired = c.pace
    // Commuters never overtake one another. Check the next one in this
    // lane and every racer instead of testing all pairs on a busy road.
    for (let i = 0; i <= entrants.length; i++) {
      const other = i === entrants.length ? leader : entrants[i]
      if (!other) break
      const gap = other.s - c.s
      if (
        other.done ||
        gap <= 0 ||
        gap > 64 ||
        !sameRoad(other, c) ||
        abs(across(c) - across(other)) > 2.75
      )
        continue
      // Give a stopped driver room. No passing or late changes of lane.
      desired = min(desired, Math.sqrt(other.speed ** 2 + 2 * 6 * max(0, gap - 8)))
    }
    c.brake = desired < c.speed - 0.01
    c.speed += clamp(desired - c.speed, -8 * dt, 2.2 * dt)
    const old = across(c)
    c.time += dt
    c.s = min(finish, c.s + (dt * c.speed) / (road.scale * clamp(1 - road.k * c.x, 0.9, 1.1)))
    c.x = streetLane(c)
    c.slide = (across(c) - old) / dt
    c.done = c.s === finish
  }
  // Each rival can see all cars in its braking window. Remove occupied
  // intervals from the lane, then choose the nearest clear passing line.
  function passingLine(vehicles) {
    return (r, ideal, edge) => {
      let left = -edge,
        right = edge
      if (r.s >= P.split - 90 && r.s < P.commit) {
        // Two drivers can arrive side by side in the reverse of their
        // preferred order. Take the open deck instead of crossing a nose.
        if (
          r.s < P.split &&
          !r.driver.fixedRoute &&
          abs(r.x) > 0.7 &&
          vehicles.some((a) => a !== r && !a.done && abs(a.s - r.s) < 6 && (r.x - a.x) * r.x > 0)
        ) {
          r.driver.route = +(r.x > 0)
          ideal = (r.driver.route ? 1 : -1) * 2.7
        }
        if (r.driver.route) left = 1.7
        else right = -1.7
      }
      let lift = false,
        brake = false,
        tight = false
      for (const other of vehicles) {
        const gap = other.s - r.s
        if (other === r || other.done || gap < -6 || gap > 92 || !sameRoad(r, other)) continue
        const closing = r.speed - other.speed
        if (gap > 10 + clamp(closing * 1.65, 0, 82)) continue
        const x = across(other) - across(r) + r.x + clamp(other.slide * 0.21, -1.1, 1.1)
        const room = 3.35 + 0.55 * max(r.drift, other.drift)
        if (x - room > right || x + room < left) continue
        const availableL = x - room >= left,
          availableR = x + room <= right
        const side =
          availableL && availableR
            ? sign(abs(r.x - x) > 1.2 ? r.x - x : -x) || 1
            : availableR
              ? 1
              : availableL
                ? -1
                : 0
        if (side > 0) left = max(left, x + room)
        if (side < 0) right = min(right, x - room)
        const crowded = !side || (r.x - x) * side < room - 0.45
        if (gap > 0 && crowded && closing > 0) {
          if (gap < 8 + closing * 0.75) lift = true
          if (gap < 6.5 + closing * 0.42) brake = true
        }
        if (gap < 20 || crowded) tight = true
      }
      return { target: clamp(ideal, left, right), brake, lift, tight }
    }
  }
  // The commuter holds its lane. A rear contact caps only the closing
  // speed. A side rub costs the boost without throwing the driver sideways.
  function contact(a, c, previous) {
    const gap = c.s - a.s
    if (a.done || c.done || abs(gap) > 6 || !sameRoad(a, c)) return false
    const road = path(a.s, a.lane)
    const dx = across(a) - across(c)
    const width = 2.35 + 0.3 * a.drift
    if (abs(dx) >= width || abs(gap) * road.scale >= 4.7) return false
    if (gap * road.scale >= 3.8 || abs(dx) < 1.8) {
      if (gap >= 0) {
        const at = max(previous, c.s - 4.7 / road.scale)
        if (divided(at) === divided(a.s)) a.s = min(a.s, at)
        if (a.speed > c.speed) a.slide *= c.speed / a.speed
        a.speed = min(a.speed, c.speed)
      } else {
        c.speed = min(c.speed, a.speed)
        c.brake = true
        return false
      }
    } else {
      const dir = sign(dx) || -sign(c.x) || 1
      a.x = clamp(a.x + dir * (width - abs(dx)), 1.19 - road.w, road.w - 1.19)
      if (a.slide * dir < 0) a.slide *= 0.4
    }
    a.boost = a.heat = a.links = a.combo = a.side = 0
    return true
  }
  function create({ p, r, level, track, traffic, grid }) {
    const racers = grid ? [spawn(true), spawn()] : []
    const cars = traffic ? commuters(track, traffic) : []
    const opponents = r ? [r, ...racers] : racers
    const entrants = [p, ...opponents]
    const front = [null, null]
    const leaders = []
    for (let i = cars.length - 1; i >= 0; i--) {
      const c = cars[i]
      leaders[i] = front[c.lane]
      front[c.lane] = c
    }
    const vehicles = [...entrants, ...cars]
    const navigate = passingLine(vehicles)
    const levels = opponents.map((a, i) => {
      const tier = max(0, level - (i === 2 ? 1 : 0))
      if (a !== r) {
        a.s = i === 1 ? 11 : 8
        root.Racing.setup(a, tier, p.tune, track)
        a.driver.route = +(a.x > 0)
      }
      return tier
    })
    const old = new Float64Array(entrants.length)
    const controls = []
    const field = {
      racers,
      cars,
      hits: 0,
      passes: 0,
      step(input) {
        controls[0] = input
        for (let i = 0; i < opponents.length; i++) {
          const a = opponents[i]
          if (!a.done) controls[i + 1] = root.Racing.rival(null, a, levels[i], track, navigate)
        }
        for (let i = 0; i < cars.length; i++) moveCommuter(cars[i], entrants, leaders[i])
        for (let i = 0; i < entrants.length; i++) {
          const a = entrants[i]
          old[i] = a.s
          if (a.done) continue
          a.brake = !!controls[i].brake
          P.step(a, controls[i])
        }
        for (let i = 0; i < entrants.length; i++) {
          const a = entrants[i]
          for (let j = i + 1; j < entrants.length; j++) P.separate(a, entrants[j])
          // Separation uses centreline speed. On the inside of a curve
          // it can move a braking car a centimetre behind its last tick.
          a.s = max(a.s, old[i])
          for (const c of cars) {
            if (contact(a, c, old[i]) && a === p && !c.hit) {
              c.hit = true
              field.hits++
            }
          }
        }
        for (const c of cars) {
          if (c.done || c.passed || c.hit || p.s - c.s < 4.7 || p.s - c.s > 6 || !sameRoad(p, c))
            continue
          c.passed = true
          field.passes++
        }
      },
    }
    return field
  }
  // Every device samples the same two streams at an absolute race tick.
  // A driver can lose a boost or get caught behind a bumper, but cannot
  // change another driver's traffic by forcing a queue or disconnecting.
  function live(track, traffic) {
    P.selectTrack(track)
    const cars = traffic ? commuters(track, traffic) : []
    // Cars in each stream keep their spacing in survey metres. The faster
    // left lane moves in and out of phase with the right. Convert to road
    // speed at the point of contact, including the longer line in a bend.
    const plan = cars.map((c, i) => ({
      start: c.s,
      lane: c.lane,
      line: c.line,
      pace: (c.lane ? 21 : 23) + (traffic === true ? 1 : 0),
      bit: 2 ** i,
    }))
    // A player's visited vehicles fit in one JSON-safe integer, even in
    // Glass District Rush. Keep the mask on the car for rewind and rejoin.
    if (plan.length > 53) throw Error('Too many scheduled vehicles')
    function pose(c, slot, s) {
      c.s = min(finish, s)
      c.done = s >= finish
      c.lane = slot.lane
      c.line = slot.line
      c.x = streetLane(c)
      const road = path(c.s, c.lane)
      c.speed = slot.pace * road.scale * clamp(1 - road.k * c.x, 0.9, 1.1)
    }
    function sync(tick) {
      P.selectTrack(track)
      const time = tick * dt
      for (let i = 0; i < plan.length; i++) {
        const slot = plan[i]
        pose(cars[i], slot, slot.start + time * slot.pace)
        cars[i].time = time
      }
    }
    // One temporary pose for the narrow contact window. Server input batches
    // can arrive in any order without mutating the renderer's current frame.
    const near = {}
    function step(player, input, tick) {
      P.selectTrack(track)
      if (player.done) return
      const previous = player.s
      P.step(player, input)
      if (!plan.length) return
      player.liveHits ??= 0
      player.livePasses ??= 0
      player.liveSeen ??= 0
      const time = (tick + 1) * dt
      for (const slot of plan) {
        const s = slot.start + time * slot.pace
        const gap = s - player.s
        if (abs(gap) > 6 || s >= finish) continue
        pose(near, slot, s)
        if (!sameRoad(player, near)) continue
        // A commuter overtaking a slow driver cannot shunt that driver
        // forward, award a pass or cut their boost from behind.
        const hit = player.speed > near.speed && contact(player, near, previous)
        if (Math.floor(player.liveSeen / slot.bit) % 2) continue
        if (hit) player.liveHits++
        else if (gap < -4.7 && previous - (s - dt * slot.pace) <= 4.7) player.livePasses++
        else continue
        player.liveSeen += slot.bit
      }
    }
    sync(0)
    return { cars, racers: [], step, sync }
  }
  root.MotorField = { create, record, live }
})(typeof window === 'undefined' ? globalThis : window)
