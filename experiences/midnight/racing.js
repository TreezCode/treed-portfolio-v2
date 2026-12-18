// Rival drivers use the same car and inputs as the player. Each row controls
// corner entry, the preferred line and how often a driver attempts another slide.
;(function (root) {
  'use strict'
  const { abs, sign, sin, min, max } = Math
  const { clamp, mix, path, line, divided, braking } = root.Pass
  const branchOffset = line(root.Pass.rejoin, 1)
  const drivers = [
    { pace: 0.86, lift: 0.18, apex: 0.55, swing: 0, charge: 0, rest: 0 },
    { pace: 1, lift: 0.1, apex: 0.95, swing: 0, charge: 0, rest: 0 },
    { pace: 1, lift: 0, apex: 1.45, swing: 1.4, charge: 0.36, rest: 1.1 },
    { pace: 1, lift: 0, apex: 1.75, swing: 2.15, charge: 0.34, rest: 0.45 },
    { pace: 1, lift: 0, apex: 1.9, swing: 2.9, charge: 0.28, rest: 0.07 },
    { pace: 1, lift: 0, apex: 2.55, swing: 3.6, charge: 0.26, rest: 0.02 },
  ]

  function setup(r, level, tune, track) {
    r.tune = { ...r.tune, ...tune }
    r.driver = {
      style: drivers[level] || drivers[0],
      route:
        track === 2
          ? +(level >= 4 && r.tune.cruise < 57)
          : level >= 4 || (level > 0 && (track + level) % 2)
            ? 1
            : 0,
      side: 0,
      ready: 0,
      charging: false,
      scan: 0,
    }
  }

  // The same pace can feel very different on a specific stretch. All of
  // these choices are made before green, independent of the player's lead.
  // Round, road and split follow Club.career and the course survey in Pass.
  const cards = [
    [0, 0, 1660, 2420, 'steady', 'Pip takes the left fork. Follow the ridge.'],
    [0, 1, 1660, 2420, 'steady', 'Pip takes Service. Follow the gold rail.'],
    [0, 1, 2810, 3090, 'steady', 'Pip lifts for the Needle. Try the exit.'],
    [1, 0, 710, 1030, 'inside', 'Vale cuts inside at High Bend.'],
    [0, 1, 2780, 3100, 'inside', 'Vale hugs the inside of the Needle.'],
    [1, 1, 2960, 3420, 'exit', 'Vale boosts out of the Spillway.'],
    [2, 1, 2040, 2650, 'exit', 'Rook takes the Yard, then sprints to Aurora.'],
    [1, 1, 1280, 1650, 'exit', 'Rook pushes hard out of Low Bend.'],
    [2, 0, 1450, 2650, 'exit', 'Rook takes the Quay. Watch the merge.'],
    [3, 1, 0, 800, 'start', 'Iris launches on green and takes Arcade.'],
    [2, 0, 0, 850, 'start', 'Iris jumps off the line toward the Quay.'],
    [3, 0, 0, 1000, 'start', 'Iris launches on green and takes Skyway.'],
    [4, 1, 2880, 4200, 'push', 'Astra attacks after the lighthouse.'],
    [3, 1, 2470, 3340, 'push', 'Astra takes Arcade and attacks the merge.'],
    [0, 0, 2800, 4200, 'needle', 'Astra takes Ridge. Save boost for the Needle.'],
    [0, 1, 2800, 4200, 'needle', 'Astra takes Service. Watch the Needle exit.'],
  ]
  function card(race) {
    const choice = cards[race?.round]
    return race?.mode === 'career' && choice?.[0] === race.track ? choice : null
  }
  function plan(race) {
    return card(race)?.[5] || ''
  }
  // Leave Pip's opening lesson intact. From the first final, champions
  // practice alternating exits between their named moves. Pro drivers
  // launch on green and release a shorter drift more often. Every choice
  // is fixed at the starting grid and uses the normal inputs and tire model.
  const careerLines = {
    standard: {
      1: { swing: 1.45, charge: 0.4, rest: 1.5, lift: 0 },
      2: { swing: 1.85, charge: 0.32, rest: 0.65 },
      3: { swing: 2.35, charge: 0.31, rest: 0.32 },
    },
    pro: {
      2: { swing: 2.45, charge: 0.29, rest: 0.2 },
      3: { swing: 2.8, charge: 0.28, rest: 0.13 },
    },
  }
  function champion(r, race) {
    const choice = card(race)
    if (!choice) return
    const [, route, from, until, move] = choice
    const d = r.driver
    d.challenge = !race.rematch && race.round >= 2
    d.fixedRoute = true
    d.route = route
    if (race.round < 12 && (race.pro || race.round >= 2)) {
      const lines = race.pro ? careerLines.pro : careerLines.standard
      d.style = { ...d.style, ...lines[race.level] }
      if (race.pro) d.launch = 0
    }
    if (race.pro && move === 'needle') {
      d.launch = 0
      d.style = drivers[5]
    }
    const style = { ...d.style }
    if (move === 'steady') {
      style.swing = 0
      style.charge = 0
      style.lift = max(style.lift, 0.12)
    } else if (move === 'inside') {
      style.apex = 2.35
      style.swing = 0
      // Vale saves the approach boost for the exit. A second release here
      // pushes the outside tires wide at the Needle.
      if (!race.pro) {
        style.charge = 0
        style.lift = 0.1
      }
    } else if (move === 'exit') {
      style.swing = max(2.25, style.swing)
      style.charge = 0.31
      style.rest = 0.11
    } else if (move === 'start') {
      d.launch = 0
      style.charge = 0.27
      style.rest = 0.06
    } else if (move === 'needle') {
      // Turn in tighter and brake later than the suggested road speed.
      // The tyres still scrub if Astra misses that line.
      style.apex = 3.25
      style.swing = 2.72
      style.charge = 0.28
      style.rest = 0.02
      style.lateBrake = race.pro ? 6 : 4.5
    } else {
      style.swing = 3.25
      style.charge = 0.26
      style.rest = 0.02
    }
    d.move = { from, until, style }
  }

  // Pick a side before drawing level and keep it until both cars are clear.
  // If the door closes, the following car yields instead of leaning on the other car.
  function traffic(p, r, d, edge, contest, duel) {
    if (!p || p.done) return null
    const gap = p.s - r.s
    const closing = r.speed - p.speed
    const reach = sign(gap) * closing
    const playerBranch = divided(p.s)
    const rivalBranch = divided(r.s)
    if (
      abs(gap) > 9 + clamp(reach * 1.1, 0, 48) ||
      (playerBranch && rivalBranch && p.lane !== r.lane)
    ) {
      d.side = 0
      return null
    }
    // A car in the fork measures x from its own branch centre. Compare both
    // cars in the rival's frame even when just one has crossed the seam.
    const shift =
      (playerBranch ? line(root.Pass.rejoin, p.lane) : 0) -
      (rivalBranch ? line(root.Pass.rejoin, r.lane) : 0)
    const other = p.x + (duel ? clamp(p.slide * 0.24, -1.25, 1.25) : p.slide * 0.25) + shift
    if (!d.side || (abs(gap) > 7 && edge - d.side * other < 3.8)) {
      const wide = other < 0 ? 1 : -1
      d.side =
        abs(r.x - other) > 1.5 && edge - other * sign(r.x - other) > 3.8 ? sign(r.x - other) : wide
    }
    const room = duel
      ? 3.6 + 0.7 * max(p.drift, r.drift) + min(abs(p.slide) * 0.07, 0.44)
      : 3.5 + 1.1 * max(p.drift, r.drift) + min(abs(p.slide) * 0.09, 0.8)
    const boxed = edge - d.side * other < room
    const tight = (r.x - other) * d.side < room - 0.55
    // Experienced drivers hold a parallel line until the leader is half a
    // car clear. The safety check still wins when the lane closes.
    const yieldAt = contest ? 2 : 0
    const blocked =
      r.speed > 12 && gap > yieldAt && gap < 6.5 + max(closing, 0) * 0.45 && (boxed || tight)
    return { side: d.side, x: other + d.side * room, blocked, boxed }
  }

  function rival(p, r, level, track, navigate) {
    if (!r.driver) setup(r, level, r.tune, track)
    const d = r.driver
    const { split, join, commit, rejoin } = root.Pass
    const { s, speed: v, tune } = r
    const style = d.move && s >= d.move.from && s < d.move.until ? d.move.style : d.style
    const road = path(s, r.lane)
    // On the fast descent into the mill the outer passing lane disappears
    // as the two roads merge. Budget the width left after the steering lag
    // so a driver overtaking on the outside can still turn back in.
    const duel = !!d.duel
    const narrowing = (track === 1 || navigate || duel) && s >= rejoin && s < join
    const edge = (narrowing ? path(min(join, s + v * 0.36), r.lane).w : road.w) - 1.75
    const apex = level === 5
    const near = traffic(p, r, d, edge, apex || duel, duel)
    // A rival within sight can set up a pass by linking shorter slides.
    // Never change the car's power, speed, heat, grip or route to catch up.
    const racing = duel || d.challenge || !d.fixedRoute
    const gap = p ? p.s - s : 0
    const chase =
      racing &&
      style.swing &&
      level >= 2 &&
      p &&
      !p.done &&
      gap > (duel ? 2 : 6) &&
      gap < (duel ? 100 : 64) &&
      !(divided(s) && divided(p.s) && p.lane !== r.lane)
    // When two cars are pinned at cruise, staying parallel kills the
    // steering angle needed to earn a boost. Take a short run-up only
    // from a full car length back. Break off as soon as the gap closes.
    if (chase && near && gap > 5.75 && gap < 13 && !r.boost && abs(v - p.speed) < 2 && v > 35) {
      d.follow = (d.follow || 0) + root.Pass.dt
    } else d.follow = 0
    const lane = s < commit ? d.route : r.lane
    const q = path(s + v * 0.23, lane)
    const ahead = path(s + v * 0.84, lane)
    const bend = clamp(q.k * 125, -1, 1)
    const setupTurn = clamp(ahead.k * 120, -1, 1)
    // Set up alternating transitions. Above Club pace the driver recovers
    // quickly enough to link opposing exits on long, shallow bends.
    const shift =
      (chase && !near ? max(style.swing, duel ? 3.8 : 2.7) : style.swing) *
      sin(s * (0.04 + 0.012 * level) + track * 0.7) *
      (track === 2 && divided(s) && lane ? 0.5 : 1)
    const arc = style.apex * (bend - setupTurn * 0.45) + shift
    let target = arc
    const entry = s >= split - 135 && s < commit
    const exit = s >= rejoin - 60 && s < join + 45
    if (entry) {
      if (near && !d.fixedRoute && s < split - 45) d.route = near.side > 0 ? 1 : 0
      const side = d.route ? 1 : -1
      const aim = mix(
        2.7,
        branchOffset,
        abs(line(min(commit - 0.01, s + v * 0.28), d.route)) / branchOffset
      )
      target = mix(arc, side * aim, clamp((s - split + 135) / 70))
    } else if (exit) {
      target = s < rejoin ? 0 : line(min(join, s + v * 0.22), r.lane)
      target = mix(target, arc, clamp((s - join) / 45))
    }
    if (near) {
      const inside = d.follow > 0.6 && !entry && !exit && abs(q.k) < 0.008 ? 2.5 : 0
      const clear = near.x - near.side * inside
      target = near.side > 0 ? max(target, clear) : min(target, clear)
    }
    target = clamp(target, -edge, edge)
    const field = navigate?.(r, target, edge)
    if (field) target = field.target

    // Compensate for lateral load before the bend, then damp the correction
    // against the actual rear-wheel slide. No pose or velocity overrides.
    const load = clamp((q.k * v * v * 0.405) / tune.grip, -18, 18)
    const input = 9 + v * 0.09 + 6 * r.drift
    const steering = clamp(load / input + (target - r.x) * 0.34 - r.slide * 0.092, -1, 1)
    if (r.time >= d.scan) {
      d.scan = r.time + 0.05
      d.speed = braking(r, lane)
    }
    // A crowded approach can force the outside line. Reserve enough
    // lateral control to hold the car there without leaning on the rail.
    const cornerLoad = max(abs(q.k), abs(ahead.k))
    const outside =
      (field && (field.tight || abs(r.x) > 1.7)) ||
      (near && (duel ? abs(r.x) > 2.1 : style.lateBrake && abs(r.x) > 1.7))
    const sideLimit =
      outside && cornerLoad > 0.005
        ? Math.sqrt(((9 + v * 0.09) * tune.grip) / (0.405 * cornerLoad))
        : Infinity
    // A side-by-side run through the Needle needs the full stopping margin.
    const late = !near && abs(r.x) < 2 ? style.lateBrake || (chase && duel ? 1.2 : 0) : 0
    const limit = min(
      style.lift ? tune.cruise * (style.pace - style.lift * abs(setupTurn)) : tune.top,
      d.speed * (0.95 + 0.013 * level) + late,
      sideLimit
    )
    const brake =
      !!field?.brake || (near?.blocked && (near.boxed || v > p.speed + 1)) || v > limit + 2
    // Quick Play's last tier launches on green, starts charging at the
    // drift threshold and carries a final slide into the split approach.
    const launch = d.launch ?? (apex ? 0 : level === 4 ? 0.03 : 0.42 - 0.08 * level)
    const throttle = r.time >= launch && !brake && !near?.blocked && !field?.lift && v <= limit
    // A clear parallel lane still permits a release in a busy race. Do
    // not charge across the passing line, into a queue or against a rail.
    const clearLane =
      field &&
      level >= 3 &&
      !field.lift &&
      !field.brake &&
      abs(r.x) < edge - 1.2 &&
      abs(target - r.x) < 1.8
    const canDrift =
      style.charge &&
      v > (apex ? 19 : 21) &&
      (!entry || ((apex || (chase && duel)) && s < split - 36)) &&
      (!exit || (chase && duel && s > join - 28)) &&
      !brake &&
      !r.scrape &&
      (!field?.tight || clearLane) &&
      !near?.blocked &&
      (!near || (!near.boxed && abs(r.x) < edge - 1))
    if (
      d.charging &&
      (!canDrift ||
        r.heat >= (chase || (duel && near) ? min(style.charge, duel ? 0.255 : 0.29) : style.charge))
    ) {
      d.charging = false
      d.ready = r.time + (chase ? min(style.rest, duel ? 0.05 : 0.17) : style.rest)
    } else if (canDrift && r.time >= d.ready && abs(steering) > 0.24) {
      d.charging = true
    }
    return { steering, throttle, brake, drift: d.charging }
  }

  root.Racing = { setup, rival, champion, plan }
})(typeof window === 'undefined' ? globalThis : window)
