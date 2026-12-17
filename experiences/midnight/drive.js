// Metres, radians, seconds. +x is driver's right, -z is down the course.
;(function (root) {
  'use strict'
  const { abs, max, min, sin, cos, PI, exp, hypot, atan2, sign } = Math
  const clamp = (x, a = 0, b = 1) => max(a, min(b, x)),
    mix = (a, b, t) => a + (b - a) * t
  const dt = 1 / 120,
    finish = 4200,
    half = 7.5,
    radius = 1.19
  let split, commit, rejoin, join
  // Stations are measured along the shared survey line. Each branch has
  // its own actual length and curvature, including the two container chicanes.
  const yard = [
    [1096, 0],
    [1248, 46],
    [1360, 5],
    [1492, 92],
    [1612, 6],
    [1760, 53],
    [1868, 7],
    [2000, 0],
  ]
  const gates = yard.slice(1, -1).map(([s]) => s)
  // Two opposed pairs. The second entry is deliberately shorter, with less
  // room for a late correction. Bearings never wrap through ±180 degrees.
  const pins = [
    { start: 848, apex: 940, end: 1032, dir: -1, name: 'High bend' },
    { start: 1196, apex: 1280, end: 1364, dir: 1, name: 'Low bend' },
    { start: 2588, apex: 2670, end: 2752, dir: 1, name: 'Mill wheel' },
    { start: 2884, apex: 2960, end: 3036, dir: -1, name: 'Spillway' },
  ]
  // Survey markers are [distance, bearing in degrees]. Each junction runs
  // tangent to the shared approach and has an independent descent and S bend.
  const surveys = [
    {
      in: [
        [104, 0],
        [285, 46],
        [395, 46],
        [662, -55],
        [800, -55],
        [984, 8],
        [1160, 8],
        [1460, -29],
        [1590, -29],
        [1780, 16],
      ],
      out: [
        [2420, 16],
        [2580, 16],
        [2800, 109],
        [2870, 109],
        [3110, -33],
        [3230, -33],
        [3380, -82],
        [3470, -82],
        [3730, 27],
        [3910, 27],
        [4100, -5],
      ],
      fork: [119.5, 19.5, 20, 9],
      slope: 0.048,
      swell: 5,
    },
    {
      in: [
        [142, 0],
        [324, -32],
        [420, -32],
        [735, 68],
        [pins[0].start, 68],
        [pins[0].end, -84],
        [pins[1].start, -84],
        [pins[1].end, 70],
        [1440, 70],
        [1740, -69],
      ],
      out: [
        [2420, -69],
        [pins[2].start, -69],
        [pins[2].end, 89],
        [pins[3].start, 89],
        [pins[3].end, -76],
        [3420, -76],
        [3690, 18],
        [3790, 18],
        [4010, -28],
        [4140, -28],
      ],
      fork: [114, 28, -19, 15],
      slope: 0.053,
      swell: 4.2,
    },
    {
      in: [
        [155, 0],
        [373, 48],
        [477, 48],
        [697, -55],
        [815, -55],
        [991, -21],
      ],
      out: [
        [2100, -21],
        [2430, 32],
        [2890, 32],
        [3060, -26],
        [3170, -26],
        [3430, 19],
        [3550, 19],
        [3710, -84],
        [3870, -84],
        [4040, 2],
      ],
      fork: [435, 0, 0, 0],
      slope: 0.007,
      swell: 1.5,
    },
    {
      in: [
        [190, 0],
        [400, 42],
        [540, 42],
        [796, -48],
        [880, -48],
        [1080, -18],
      ],
      out: [
        [2510, -18],
        [3080, -18],
        [3290, 64],
        [3390, 64],
        [3600, -50],
        [3710, -50],
        [3920, 23],
        [4070, 23],
        [4190, 4],
      ],
      fork: [0, 0, 0, 0],
      slope: 0,
      swell: 0,
    },
    {
      in: [
        [115, 0],
        [305, 61],
        [376, 61],
        [630, -43],
        [770, -43],
        [1000, 48],
        [1120, 48],
        [1360, -57],
        [1470, -57],
        [1750, 54],
      ],
      out: [
        [2420, 54],
        [2470, 54],
        [2750, -76],
        [2820, -76],
        [3080, 48],
        [3160, 48],
        [3320, -3],
        [3410, -3],
        [3620, 81],
        [3710, 81],
        [3980, -22],
        [4108, -22],
      ],
      fork: [121, 32, -21, 16],
      slope: 0.056,
      swell: 7,
    },
  ]
  const smooth = (t) => 0.5 - 0.5 * cos(clamp(t) * PI)
  const divided = (s) => s >= commit && s < rejoin
  const flare = (s) => smooth(min(s - split, join - s) / (commit - split))
  const offset = (s, lane) => (divided(s) ? (lane ? half : -half) : 0)
  const line = (s, lane) => (divided(s) ? 0 : (lane ? half : -half) * flare(s))
  let track = -1,
    roads
  // The referee switches between rooms in the same tick. Keep its immutable
  // road tables once per course. A browser only needs its current course.
  const serverRoads = typeof window === 'undefined' ? [] : null
  const start = -140,
    end = 4410
  function selectTrack(index) {
    if (!Number.isInteger(index) || !surveys[index]) index = 0
    if (index === track) return
    track = index
    const harbor = track === 2
    const glass = track === 3
    split = harbor ? 1040 : glass ? 1160 : 1820
    commit = split + 56
    join = harbor ? 2056 : glass ? 2480 : 2390
    rejoin = join - 56
    if (serverRoads?.[track]) {
      roads = serverRoads[track]
      return
    }
    const course = surveys[track],
      [rise, gap, twist, drop] = course.fork
    const marks = [[-200, 0], ...course.in, ...course.out, [4500, course.out.at(-1)[1]]]
    // The base alignment is one physical surface in both transition zones.
    // The branch tables extend past each seam to keep derivative samples centered.
    roads = [[], [], []]
    if (glass) roads.push([])
    let x = 0,
      z = 140,
      marker = 1,
      gate = 1
    for (let i = start; i <= end; i++) {
      if (i > marks[marker][0]) marker++
      const [from, a] = marks[marker - 1],
        [to, b] = marks[marker]
      const angle = (mix(a, b, smooth((i - from) / (to - from))) * PI) / 180
      const t = clamp((i - commit) / (rejoin - commit))
      const lobe = sin(t * PI) ** 2,
        center = lobe * lobe
      let short = gap * lobe + twist * center * sin(t * 4 * PI)
      if (harbor) {
        if (gate < yard.length - 1 && i > yard[gate][0]) gate++
        const [u, left] = yard[gate - 1],
          [v, right] = yard[gate]
        short = mix(left, right, smooth((i - u) / (v - u)))
      }
      const shifts = [0, -half - rise * lobe, half + short]
      // The expressway rises two levels before the lower road ducks under
      // it. Each crossing has vertical clearance even at the inside rail.
      let lift = 0
      if (glass) {
        lift = smooth(min(i - commit, rejoin - i) / 268)
        const high = 0.5 - 0.5 * cos(4 * PI * t)
        shifts[1] -= 104 * high
        shifts[2] += 12 * high - 15 * center + 32 * lift * sin(6 * PI * t)
        // The train stays outside the approach flare without a lane jump.
        shifts[3] = shifts[1] - 13.5 + half * (1 - smooth(min(i - split + 80, join + 80 - i) / 136))
      }
      const swell = harbor ? smooth((abs(i - 2660) - 255) / 260) : 1
      let elevation =
        -i * course.slope + swell * (course.swell * sin(i * 0.011) - 4 * cos(i * 0.014))
      if (track === 1) {
        // A steeper descent into each pair and a near-level trestle deck.
        elevation =
          -0.018 * i -
          31 * smooth((i - 120) / 600) -
          47 * smooth((i - 700) / 890) -
          26 * smooth((i - 1700) / 715) -
          42 * smooth((i - 2380) / 735) -
          18 * smooth((i - 3410) / 680)
      }
      if (glass)
        elevation =
          8 * smooth((i - 60) / 500) -
          5 * smooth((i - 675) / 265) +
          9 * smooth((i - 2440) / 300) -
          12 * smooth((i - 3070) / 490) +
          15 * smooth((i - 3710) / 460)
      const pinch =
        track === 1
          ? Math.max(
              0.72 * smooth(min(i - 730, 1440 - i) / 90),
              1.2 * smooth(min(i - 2450, 3130 - i) / 100)
            )
          : track === 3
            ? 0.45 * max(smooth(min(i - 180, 790 - i) / 95), smooth(min(i - 2800, 3940 - i) / 125))
            : 0
      for (let n = 0; n < roads.length; n++) {
        const shift = shifts[n]
        roads[n].push({
          x: x + cos(angle) * shift,
          z: z + sin(angle) * shift,
          y: glass
            ? elevation + (n === 0 ? 0 : n === 2 ? -5 : 13) * lift + (n === 3 ? 0.5 : 0)
            : elevation - (n === 2 ? drop * center : 0),
          w:
            n === 0
              ? half * (1 + flare(i)) - pinch
              : glass
                ? half + (n === 2 ? -1.25 : 0.35) * lift
                : half +
                  (harbor ? (n === 2 ? -2.25 : 1.5) : n === 2 ? -2.7 : -1) * smooth(lobe * 3),
        })
      }
      x += sin(angle)
      z -= cos(angle)
    }
    for (const road of roads) {
      for (let i = 0; i < road.length; i++) {
        const p = road[i],
          b = road[min(i + 1, road.length - 1)],
          a = road[max(0, i - 1)]
        p.scale = hypot(b.x - a.x, b.z - a.z) * 0.5
        p.a = atan2(b.x - a.x, a.z - b.z)
        p.pitch = atan2(b.y - a.y, p.scale * 2)
      }
      for (let i = 0; i < road.length; i++) {
        const p = road[i],
          d = 10
        const endFade =
          road === roads[0] ? 1 : smooth(min(start + i - commit, rejoin - start - i) / 18)
        p.k = (road[min(i + d, road.length - 1)].a - road[max(0, i - d)].a) / (d * 2 * p.scale)
        p.bank = road === roads[3] ? 0 : clamp(-p.k * 9, -0.115, 0.115) * endFade
      }
    }
    if (serverRoads) serverRoads[track] = roads
  }
  selectTrack(0)
  function path(s, lane = 0, dx = 0, branch = divided(s)) {
    const value = clamp(s - start, 0, end - start - 0.01),
      index = value | 0,
      t = value - index
    const road = roads[branch ? 1 + lane : 0]
    const p = road[index],
      q = road[index + 1]
    const a = mix(p.a, q.a, t),
      bank = mix(p.bank, q.bank, t)
    return {
      x: mix(p.x, q.x, t) + dx * cos(a),
      y: mix(p.y, q.y, t) + dx * bank,
      z: mix(p.z, q.z, t) + dx * sin(a),
      a,
      bank,
      pitch: mix(p.pitch, q.pitch, t),
      w: mix(p.w, q.w, t),
      k: mix(p.k, q.k, t),
      scale: mix(p.scale, q.scale, t),
    }
  }
  function sample(a, b, t) {
    const s = mix(a.s, b.s, t),
      lane = s < commit ? a.lane : b.lane
    const lateral = mix(a.x + offset(a.s, a.lane), b.x + offset(b.s, b.lane), t)
    return { s, lane, x: lateral - offset(s, lane) }
  }
  function look(p, delta, follow = 1, side = 0) {
    const s = p.s + delta
    const lane = p.s < commit && s >= commit ? +(p.x > 0) : p.lane
    const x = (p.x + offset(p.s, p.lane)) * follow + side - offset(s, lane)
    if (!side) return path(s, lane, x)
    const margin = path(s, lane).w - 1
    return path(s, lane, clamp(x, -margin, margin))
  }
  const spawn = (rival = false) => ({
    s: 0,
    x: rival ? -2.12 : 2.12,
    speed: 0,
    slide: 0,
    steer: 0,
    lane: 0,
    drift: 0,
    gear: 1,
    rpm: 940,
    shift: 0,
    scrub: 0,
    boost: 0,
    heat: 0,
    scrape: 0,
    time: 0,
    done: false,
    combo: 0,
    best: 0,
    tilt: 0,
    sway: 0,
    prev: 0,
    impacts: 0,
    links: 0,
    bestLinks: 0,
    linkTime: 0,
    lastSide: 0,
    side: 0,
    tune: { cruise: 55, top: 66, power: 1, grip: 1, braking: 1 },
  })
  function nearLane(p, other) {
    return (
      other &&
      !p.done &&
      !other.done &&
      (p.lane === other.lane || !divided(p.s) || !divided(other.s))
    )
  }
  const across = (p, other) => other.x + offset(other.s, other.lane) - offset(p.s, p.lane)
  function separate(p, r) {
    if (!nearLane(p, r) || abs(p.s - r.s) > 5) return
    const lateral = across(p, r) - p.x
    const gap = 2.46 + 0.36 * max(p.drift, r.drift) + 0.012 * max(abs(p.slide), abs(r.slide))
    if (abs(lateral) >= gap) return
    const distance = abs(p.s - r.s) * path(p.s, p.lane).scale
    if (distance >= 4.55) return
    // A rear-end hit should cost closing speed, never teleport a car sideways.
    if (distance > 3.6 && abs(lateral) < 2) {
      const tail = p.s < r.s ? p : r,
        lead = tail === p ? r : p
      const scale = path(tail.s, tail.lane).scale
      const at = max(lead.s - 4.55 / scale, tail.s - (tail.speed * dt) / scale)
      if (divided(at) === divided(tail.s)) tail.s = min(tail.s, at)
      tail.speed = min(tail.speed, lead.speed)
      return
    }
    const sign = lateral < 0 ? -1 : 1
    const pr = path(p.s, p.lane).w - radius,
      rr = path(r.s, r.lane).w - radius
    const overlap = gap - abs(lateral)
    p.x = clamp(p.x - sign * overlap * 0.5, -pr, pr)
    r.x = clamp(across(r, p) + sign * gap, -rr, rr)
    p.x = clamp(across(p, r) - sign * gap, -pr, pr)
    if (p.slide * sign > 0) p.slide *= 0.61
    if (r.slide * sign < 0) r.slide *= 0.61
  }
  function target(p, lane) {
    const shift = lane ? 1 : -1
    if (p.s > split - 230 && p.s < commit) return shift * (2.7 + 4.8 * flare(p.s + 9))
    if (p.s >= rejoin && p.s < join + 12) return (p.lane ? half : -half) * flare(p.s + 7)
    return 1.25 * sin(p.s * 0.018) + clamp(path(p.s + p.speed * 0.24, p.lane).k * 160, -2, 2)
  }
  // Speed at the shift light in each gear, relative to this car's top speed.
  // The shorter box trades earlier shifts for more thrust after a tight turn.
  const stock = [0.225, 0.395, 0.57, 0.735, 0.9, 1.04]
  const touring = [0.24, 0.424, 0.61, 0.791, 0.931, 1.06]
  const close = [0.202, 0.35, 0.505, 0.65, 0.8, 1.015]
  const leverage = [1.08, 1.045, 1.025, 1.01, 1, 0.985]
  function powertrain(p) {
    const { top = 66, power = 1, gears = false } = p.tune || {}
    const ratios = gears ? close : p.tune?.relay ? touring : stock
    const fraction = p.speed / top
    let index = (p.gear || 1) - 1
    while (index < 5 && fraction >= ratios[index]) index++
    while (index > 0 && fraction < ratios[index - 1] * 0.89) index--
    const gear = index + 1
    const rev = fraction / ratios[index]
    const rpm = clamp(index ? rev * 6400 : 940 + 5460 * rev, 940, 6800)
    const shift = p.gear && gear !== p.gear && p.time > dt ? 1 : p.shift || 0
    const band = 1.045 - 0.32 * (rpm / 6400 - 0.68) ** 2
    const torque = power * leverage[index] * band * (gears ? 1.065 - index * 0.011 : 1)
    return { gear, rpm, shift, torque }
  }

  // Lateral tire load grows with speed squared. Wider, sweeping Quay trades
  // distance for grip. Painted dock lanes and the Yard reward braking early.
  const surfaces = [44, 37, 35, 31, 38]
  // The Meridian's floor loads the tires progressively (10% at 65 m/s).
  // Use the same curve in the pace notes and the contact-patch calculation.
  const aeroLoad = 0.1 / (65 * 65)
  function traction(s, lane, tune) {
    if (track === 1) {
      // Damp shaded pavement. Preserve base chassis differences and let
      // the softer compound hold more side load before the tires scrub.
      return 25.2 * (tune.grip || 1) ** 1.35 * (tune.sportTires ? 1.165 : 1)
    }
    const limit = track === 2 && divided(s) ? (lane ? 28 : 54) : surfaces[track]
    return limit * (tune.grip || 1) ** 1.35
  }
  function brakeForce(tune) {
    // The long wet descent asks more of the pads. The same braking force
    // feeds vehicle integration, the driver's cue and every rival.
    const bite = track === 1 ? (tune.trackPads ? 26 : 14) : 22.5
    return bite * (tune.braking || 1)
  }
  // The first few ticks build pressure. Lifting the pedal releases it
  // immediately so a quick brake tap never fights the next drift.
  const brakeRise = (tune) => (tune.trackPads ? 0.012 : 0.04)
  const brakeLead = (tune) => (track === 1 ? 0.14 + brakeRise(tune) : 0.14)
  function cornerSpeed(p, ahead = 0, lane = p.lane) {
    const s = p.s + ahead
    const k = abs(path(s, lane).k)
    const grip = traction(s, lane, p.tune)
    const curve = p.tune.meridian ? k - aeroLoad * grip : k
    return min(p.tune.top || 66, Math.sqrt(grip / max(curve, 0.0001)))
  }
  // Look along the actual route, allowing time to set the car before the apex.
  function braking(p, lane = p.lane) {
    let speed = p.tune.top || 66
    const decel = track === 1 ? brakeForce(p.tune) + 2.5 : 21 * (p.tune.braking || 1)
    const lead = p.speed * brakeLead(p.tune)
    for (let i = 0; i <= (track === 1 ? 240 : 160); i += 10) {
      const limit = cornerSpeed(p, i, lane)
      speed = min(speed, Math.sqrt(limit * limit + 2 * decel * max(0, i - lead)))
    }
    return speed
  }
  function ai(p, difficulty = 1, lane = 0, other) {
    const q = path(p.s + p.speed * 0.24, p.s < commit ? lane : p.lane)
    let aim = target(p, lane)
    if (nearLane(p, other) && abs(p.s - other.s) < 15) {
      const ox = across(p, other)
      if (abs(aim - ox) < 3.3) {
        const side = p.x < ox ? -1 : 1
        const margin = path(p.s, p.lane).w - 1.38
        aim = clamp(ox + 3.44 * side, -margin, margin)
      }
    }
    const steering = clamp(
      (aim - p.x) * 0.39 - p.slide * 0.067 + (q.k * p.speed * p.speed * 0.4) / 12,
      -1,
      1
    )
    const limit = (48.6 - 10.5 * clamp(abs(path(p.s + 54, p.lane).k) * 70)) * difficulty
    return { steering, throttle: p.speed < limit, brake: p.speed > limit + 2 }
  }
  function step(p, u) {
    if (p.done) return
    p.time += dt
    const road = path(p.s, p.lane),
      speed = p.speed,
      steering = u.steering || 0
    const { cruise = 55, top = 66, grip = 1 } = p.tune
    const rack = p.tune.tern ? 12.8 : p.tune.relay ? 7.1 : 8.6
    p.steer += (steering - p.steer) * (1 - exp(-dt * rack))
    const drift = u.drift && speed > 19 && (abs(p.steer) > 0.2 || p.drift > 0.3)
    p.drift += ((drift ? 1 : 0) - p.drift) * (1 - exp(-dt * 5))
    p.linkTime = max(0, p.linkTime - dt)
    if (!p.linkTime) p.links = 0
    if (drift) {
      const cut = abs(p.steer),
        loading = clamp(abs(p.slide) / 6 + abs(road.k) * 75)
      // A banked bend already loads the tires. A straight requires a real
      // left/right transition instead of just holding the slide button.
      const bite = max(clamp(abs(road.k) * 280), clamp((cut - 0.1) * 2.5) * (0.34 + 0.66 * loading))
      p.combo += dt * speed * cut
      p.heat = clamp(p.heat + dt * (0.34 + 0.65 * cut) * bite)
      p.side += dt * p.steer
    } else {
      if (p.heat > 0.23) {
        const exit = sign(p.side)
        const linked = exit && p.lastSide === -exit && p.linkTime > 0
        p.links = linked ? p.links + 1 : 1
        p.bestLinks = max(p.links, p.bestLinks)
        p.lastSide = exit
        p.linkTime = 2.5
        const bonus = min(4, p.links - 1) * 0.065
        p.boost = max(p.boost, 0.24 + p.heat * 1.52 + bonus)
        p.best = max(p.best, p.combo)
      }
      p.combo = p.heat = p.side = 0
    }
    p.boost = u.brake ? 0 : max(0, p.boost - dt)
    p.scrape = max(0, p.scrape - dt)
    p.shift = max(0, (p.shift || 0) - dt / 0.135)
    const engine = powertrain(p)
    p.gear = engine.gear
    p.rpm = engine.rpm
    p.shift = engine.shift
    const downforce = p.tune.meridian ? 1 + aeroLoad * speed * speed : 1
    const load = (abs(road.k) * speed * speed) / (traction(p.s, p.lane, p.tune) * downforce)
    const excess = clamp(load - 1 - 0.1 * p.drift, 0, 1.5)
    // A brief brush with the limit is recoverable. Beyond the shoulder of
    // the wet curve the contact patch takes a lift or a brake to reset fast.
    const pine = track === 1
    let brakingForce = u.brake ? brakeForce(p.tune) : 0
    if (pine) {
      p.tireLoad = load / (1 + 0.1 * p.drift)
      p.pressure = u.brake ? 1 - (1 - (p.pressure || 0)) * exp(-dt / brakeRise(p.tune)) : 0
      // Braking and cornering share the same contact patch. The pads
      // deliver their strongest bite while the car is still straight.
      brakingForce *= p.pressure * (1 - 0.4 * smooth((p.tireLoad - 0.33) / 0.82))
    }
    const wet = pine ? smooth((p.scrub - 0.06) / 0.24) : 0
    const recovery = pine ? 2.45 - 1.8 * wet : 1.05
    const settle = excess > p.scrub ? 14 : u.brake ? 10 : u.throttle ? recovery : 4
    p.scrub += (excess - p.scrub) * (1 - exp(-dt * settle))
    const drag = pine ? 8 + 27 * smooth(p.scrub / 0.31) : 35
    const throttle = u.throttle && !u.brake,
      limit = p.boost > 0 ? top : cruise
    const accel =
      (throttle
        ? 14 * engine.torque * (1 - 0.63 * p.shift) - 0.187 * speed
        : -2.4 - 0.055 * speed) -
      brakingForce -
      (drift ? 4.4 : 0) +
      (p.boost ? 20 * clamp(1 - p.scrub * 2) : 0) -
      road.pitch * 10 -
      min(45, p.scrub * (drag + 15 * p.scrub)) -
      abs(road.k) * speed * 2.6
    // The touring car carries momentum after the boost cuts out. It still
    // takes the full penalty for using the brake or scrubbing through a turn.
    const decay = p.tune.relay && throttle && !drift && !p.scrub ? 7.2 : 12
    p.speed = max(0, min(max(limit, speed - decay * dt), speed + dt * accel))
    p.tilt += (clamp(accel * 0.003, -0.052, 0.038) - p.tilt) * (1 - exp(-dt * 6))
    const lateral =
      clamp((road.k * speed * speed * 0.405) / grip, -18, 18) + sign(road.k) * 7 * p.scrub
    let input = p.steer * (9 + speed * 0.09 + 6 * p.drift) * clamp(speed * 0.09)
    let response = dt * mix(6.5, 3.1, p.drift) * grip
    if (p.tune.tern) {
      // Short wheelbase. Rapid rotation on turn-in, then a quick catch
      // crossing from one side of a slalom to the other.
      response *= 1.18 + 0.25 * clamp(-p.slide * steering * 0.25)
    } else if (p.tune.relay) {
      response *= 0.92
    } else if (p.tune.meridian) {
      // Progressive bite without a sudden steering change as boost decays.
      response *= 1 + 0.4 * (downforce - 1)
    }
    // The Rookery's light rear steps out on power. Catch the slide with opposite
    // lock, or lift to let it settle. Tires narrow that gap on a wet descent.
    // The shared drift charge, chain timing and brake model remain unchanged.
    if (p.tune.rookery && p.drift > 0) {
      const unlocked = p.drift * (p.tune.sportTires ? 0.62 : 1)
      const catching = clamp(-p.slide * steering * 0.38)
      if (throttle && drift) input *= 1 + 0.135 * unlocked * (1 - catching)
      response += dt * unlocked * (2.1 * catching + (!throttle ? 1.05 : 0))
    }
    p.slide += (input - lateral - p.slide) * (1 - exp(-response))
    p.sway += (p.slide * 0.004 - lateral * 0.004 - p.sway) * (1 - exp(-dt * 4))
    p.x += p.slide * dt
    const old = p.s
    const next = p.s + (dt * p.speed) / (road.scale * clamp(1 - road.k * p.x, 0.9, 1.1))
    // The triangular island starts on painted chevrons. Increase clearance
    // progressively so a direct strike follows the driver's chosen side.
    if (next > commit - 10 && old < commit) {
      const tip = smooth((next - commit + 10) / 10) * radius
      const side = sign(p.x - p.slide * dt) || sign(p.slide) || -1
      if (p.x * side < tip) {
        p.x = tip * side
        if (p.slide * side < 0) p.slide *= -0.15
      }
    }
    if (old < commit && next >= commit) {
      p.lane = +(p.x > 0)
      p.x -= offset(next, p.lane)
    }
    if (old < rejoin && next >= rejoin) p.x += offset(old, p.lane)
    const edge = path(next, p.lane).w - radius
    if (abs(p.x) > edge) {
      const impact = abs(p.slide)
      p.x = sign(p.x) * edge
      if (impact > 2 && p.scrape <= 0) {
        p.speed *= max(0.52, 0.89 - impact * 0.022)
        p.scrape = 0.34
        p.impacts++
      }
      p.speed = max(0, p.speed - dt * 14)
      p.slide = -0.3 * p.slide
      p.combo = p.heat = p.boost = p.side = p.links = p.linkTime = 0
    }
    p.s = next
    if (p.s >= finish) {
      p.done = true
      p.s = finish
    }
  }
  root.Pass = {
    tireWarning: 0.74,
    path,
    rail: (s) => path(s, 2, 0, true),
    dt,
    spawn,
    step,
    powertrain,
    cornerSpeed,
    braking,
    brakeForce,
    brakeLead,
    pins,
    ai,
    separate,
    finish,
    get split() {
      return split
    },
    get join() {
      return join
    },
    get commit() {
      return commit
    },
    get rejoin() {
      return rejoin
    },
    get tunnelStart() {
      return track === 1 || track === 3 ? Infinity : track === 2 ? 3070 : track === 4 ? 836 : 835
    },
    get tunnelEnd() {
      return track === 1 || track === 3 ? Infinity : track === 2 ? 3470 : track === 4 ? 1336 : 1210
    },
    get gates() {
      return track === 2 ? gates : []
    },
    clamp,
    mix,
    divided,
    line,
    look,
    sample,
    target,
    selectTrack,
    get track() {
      return track
    },
  }
})(typeof window === 'undefined' ? globalThis : window)
