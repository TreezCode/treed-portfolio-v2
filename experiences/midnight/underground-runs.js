// Private double headers. Both cars use the same fixed Race Night setups.
// Commit the rival's line, launch and signature attack before the lights.
// Racing.rival still has to drive, avoid traffic and find room to pass.
;(function (root) {
  'use strict'
  const road = root.Pass
  const names = [
    'House Rules',
    'The Other Side',
    'The Lookout',
    'Mill Teeth',
    'Night Freight',
    'Double Stamp',
    'Parallel Lines',
    'Terminal Velocity',
    'Home Signal',
    'The Last Word',
  ]
  const models = ['tr33z', 'comet', 'tern', 'relay', 'meridian']
  const lines = [0, 1, 1, 0, 1]
  const starts = [740, 580, 400, 0, 872]
  const speeds = [45, 44, 47, 34, 49]
  const radar = 250
  const sunrise = 3
  const mill = [road.pins[2].start, road.pins[3].end]
  // Swing is a steering target in metres. Rest is the time between charges.
  const strategies = [
    { level: 3, swing: 2.1, charge: 0.26, rest: 0.25 },
    { level: 3, swing: 2.1, charge: 0.26, rest: 0.25 },
    { level: 4, swing: 2.8, charge: 0.31, rest: 0.25 },
    { level: 4, swing: 3.45, charge: 0.31, rest: 0.15 },
    { level: 4, swing: 3.25, charge: 0.31, rest: 0.15 },
    { level: 4, swing: 3.45, charge: 0.31, rest: 0.15 },
    { level: 4, swing: 3, charge: 0.28, rest: 0.15 },
    { level: 4, swing: 3.25, charge: 0.28, rest: 0.15 },
    { level: 4, swing: 3.25, charge: 0.28, rest: 0.15 },
    { level: 4, swing: 2.8, charge: 0.26, rest: 0.08 },
  ]
  const attacks = [
    // Pip holds one clean arc rather than pumping the slide at the Needle.
    {
      from: 2840,
      until: 3090,
      cue: 'Pip holds',
      style: { swing: 0, charge: 0, apex: 3.1, lift: 0.15 },
    },
    // Vale cuts across the two opposing hairpins at the mill.
    {
      from: 2480,
      until: 3036,
      cue: 'Vale cuts in',
      style: { swing: 0, charge: 0, apex: 2.9, lateBrake: 2.6 },
    },
    // Rook saves rapid releases for the acceleration lane to Aurora.
    {
      from: 2060,
      until: 2650,
      cue: 'Rook pushes',
      style: { swing: 3.05, charge: 0.27, rest: 0.07 },
    },
    // Iris gets her first release away on the train platform.
    { from: 0, until: 900, cue: 'Iris launches', style: { swing: 3.06, charge: 0.27, rest: 0.07 } },
    // Astra saves the shortest transitions for the final descent.
    {
      from: 3120,
      until: 4200,
      cue: 'Astra pushes',
      style: { swing: 3.2, charge: 0.29, rest: 0.08 },
    },
  ]
  const recovery = [
    'Pip holds one line at the Needle. Boost as the road opens.',
    'Brake before Mill Wheel. Start the next slide past the Spillway.',
    'Start a slide at the merge. Release on the straight to Aurora.',
    'Chain two short slides on the station straight to catch Iris.',
    'Astra attacks at the lighthouse. Keep alternating all the way to the quay.',
  ]
  const branch = (driver, lane) => {
    if (driver === 2) return lane ? 'Yard' : 'Quay'
    if (driver === 3) return lane ? 'Arcade' : 'Skyway'
    return lane ? 'Service' : 'Ridge'
  }
  function config(index, model, previousLane, profile) {
    if (!Number.isInteger(index) || !names[index]) throw Error('Unknown private race')
    const driver = Math.floor(index / 2)
    const second = index % 2 === 1
    const opponent = root.Club.rivals[driver]
    const route =
      second && (previousLane === 0 || previousLane === 1) ? previousLane : lines[driver]
    const rivalCar = models[driver]
    const raceCar = model || root.Club.spec('tr33z')
    const spec = root.CrewKit.car(raceCar.id, null, 'balanced')
    const goals = [
      route ? 'Take Ridge left and beat Pip.' : 'Take Service right and beat Pip.',
      'Beat Vale without hitting a rail from Mill Wheel through Spillway.',
      'Beat Rook to Aurora Pier and the finish.',
      'Cross Meridian Bridge at ' + radar + ' km/h or more and beat Iris.',
      'Link three drifts after the tunnel and beat Astra.',
    ]
    return {
      mode: 'underground',
      index,
      driver,
      opponent,
      track: driver,
      car: { ...raceCar, style: { ...raceCar.style }, tune: spec.tune, rating: spec.rating },
      rivalCar,
      rivalTune: root.CrewKit.car(rivalCar, null, 'balanced').tune,
      level: strategies[index].level,
      title: names[index],
      objective: second ? goals[driver] : 'Beat ' + opponent.name + ' to the finish.',
      from: second ? starts[driver] : 0,
      to: road.finish,
      roll: second ? speeds[driver] : 0,
      route,
      links: root.Club.voltageGoal(profile, index),
      clean: 0,
    }
  }

  // The judge and the driver both see the same mill signs, speed trap and pier.
  // Two cars may reach the pier in the same 1/120 s tick. Interpolate both.
  const crossed = (before, car, at) => before < at && car.s >= at
  const fraction = (before, car, at) => (at - before) / (car.s - before)
  const arrival = (before, car, at) => car.time - road.dt * (1 - fraction(before, car, at))
  // Pass.step caps both odometers at the flag. For a same-tick finish,
  // compare the time each car needed to cover its last piece of road.
  function lastStep(before, car) {
    const { scale, k } = road.path(before, car.lane)
    return ((road.finish - before) * scale * road.clamp(1 - k * car.x, 0.9, 1.1)) / car.speed
  }
  function begin(race, p, r, course) {
    const { driver, opponent, route, index } = race
    const name = opponent.name
    const attack = attacks[driver]
    p.s = r.s = race.from
    p.tune = { ...race.car.tune }
    if (!r.driver) root.Racing.setup(r, race.level, race.rivalTune, race.track)
    r.tune = { ...race.rivalTune }
    const d = r.driver
    d.duel = true
    d.fixedRoute = true
    d.route = route
    d.launch = race.roll || driver >= 2 ? 0 : 0.14
    const { swing, charge, rest } = strategies[index]
    d.style = { ...d.style, swing, charge, rest }
    d.move = { from: attack.from, until: attack.until, style: { ...d.style, ...attack.style } }
    if (race.roll) {
      for (const car of [p, r]) {
        car.speed = race.roll
        const gear = road.powertrain(car)
        car.rpm = gear.rpm
        car.gear = gear.gear
      }
    }
    const signs = course ? markRoad(course, race) : null
    let impacts = p.impacts,
      heat = p.heat,
      speed = p.speed
    let millHit = false,
      rivalPier = null,
      pier = null,
      kmh = null
    let links = 0,
      best = 0,
      rivalTime = null,
      behind = 0,
      result = null
    const cleared = () => {
      switch (index) {
        case 1:
          return p.lane !== route
        case 3:
          return !millHit
        case 5:
          return pier !== null && (rivalPier === null || pier < rivalPier)
        case 7:
          return kmh >= radar
        case 9:
          return best >= sunrise
        default:
          return true
      }
    }
    function step(p, r, before, rivalBefore) {
      if (result) return result
      const impact = p.impacts > impacts
      let trigger = false
      if (index === 1) trigger = crossed(before, p, road.commit)
      if (index === 3) {
        if (impact && p.s >= mill[0] && before < mill[1]) millHit = true
        trigger = crossed(before, p, mill[1])
      }
      if (index === 5) {
        const at = root.Club.pierStation
        if (crossed(rivalBefore, r, at)) rivalPier = arrival(rivalBefore, r, at)
        if (crossed(before, p, at)) {
          pier = arrival(before, p, at)
          trigger = true
        }
      }
      if (index === 7 && crossed(before, p, root.Lumen.gate)) {
        const part = fraction(before, p, root.Lumen.gate)
        kmh = Math.round(3.6 * road.mix(speed, p.speed, part))
        trigger = true
      }
      if (!p.links) links = 0
      if (index === 9 && p.s >= road.tunnelEnd && heat > 0.23 && !p.heat && !impact && p.links) {
        // A tunnel chain can carry boost out, but only releases beyond the exit score.
        links = p.links > 1 ? links + 1 : 1
        if (best < links) {
          best = links
          signs?.lamps(best)
        }
      }
      if (trigger) signs?.grade(cleared())
      impacts = p.impacts
      heat = p.heat
      speed = p.speed
      if (rivalTime === null && r.s >= race.to) {
        rivalTime = r.time
        behind = Math.max(0, race.to - p.s)
      }
      if (p.s < race.to) return null
      const first =
        rivalTime === null ||
        p.time < rivalTime ||
        (p.time === rivalTime && lastStep(before, p) < lastStep(rivalBefore, r))
      const passed = cleared()
      const won = first && passed
      const margin = Math.round(first ? race.to - r.s : -behind)
      const gap = !margin ? 'Photo finish' : Math.abs(margin) + ' m ' + (first ? 'ahead' : 'back')
      const task = {
        1: branch(driver, p.lane),
        3: millHit ? 'Mill rail hit' : 'Clean mill',
        5: passed ? 'Pier first' : 'Pier lost',
        7: kmh + ' km/h',
        9: best + '× after dawn',
      }[index]
      const retry = {
        1: race.objective,
        3: 'Brake at the yellow boards. Leave room on the outside of both bends.',
        5: 'Rook took the pier. Start charging as the roads merge.',
        7: 'Charge after the merge. Cross Meridian Bridge on boost.',
        9: 'Alternate three charged releases past the tunnel exit.',
      }[index]
      result = {
        time: p.time,
        won,
        first,
        lane: p.lane,
        impacts,
        links: p.bestLinks,
        margin,
        rivalTime,
        stat: task ? task + ' · ' + gap : gap + ' · ' + branch(driver, p.lane),
        reason: !passed ? retry : first ? 'You beat ' + name + '.' : recovery[driver],
      }
      return result
    }
    function hint(p) {
      if (index === 1) {
        if (p.s < road.commit) return route ? '← Ridge' : 'Service →'
        if (!cleared()) return 'Wrong fork'
      }
      if (index === 3) {
        if (millHit) return 'Rail hit'
        if (p.s < mill[1]) return p.s < mill[0] - 250 ? 'Clean mill' : 'Avoid rails'
      }
      if (index === 5) {
        if (pier === null) return 'Win at pier'
        if (!cleared()) return 'Pier lost'
        if (p.s < 2800) return 'Pier first ✓'
      }
      if (index === 7) {
        if (kmh === null) return radar + ' at bridge'
        if (!cleared() || p.s < root.Lumen.gate + 180)
          return kmh + ' km/h ' + (cleared() ? '✓' : '×')
      }
      if (index === 9) {
        if (p.s < road.tunnelEnd) return 'Exit · Link 3'
        if (!cleared()) return 'Chain ' + links + '/3'
      }
      if (p.s > road.split - 330 && p.s < road.commit) return name + (route ? ' right' : ' left')
      if (p.s >= attack.from - 150 && p.s < attack.until) return attack.cue
      // Keep the fork, rival attack and compulsory rematch cues first. The
      // live drift meter can reset while the best chain still counts.
      if (race.partner === 'voltage' && race.links)
        return p.bestLinks >= race.links
          ? 'Voltage ' + race.links + '× ✓'
          : 'Voltage ' + p.bestLinks + '/' + race.links
      return 'Beat ' + name
    }
    return { step, hint }
  }
  root.UndergroundRuns = { names, config, begin }

  // Paired pennants and timing strips live in the banked road frame, so a
  // driver can sight a target in all three cameras. No colliders or HUD hitboxes.
  // Reuse the fixtures on retry. The normal track change disposes the group.
  function markRoad(course, race) {
    const T = THREE
    const { index, driver, opponent, route } = race
    const station = (course.userData.undergroundSigns ??= new T.Group())
    if (!station.parent) course.add(station)
    const id = String(index) + (index === 1 ? '-' + route : '')
    for (const part of station.children) part.visible = part.name === id
    const previous = station.children.find((part) => part.visible)
    if (previous) {
      previous.userData.gear.reset(race.partner)
      return previous.userData.gear
    }
    const scene = new T.Group()
    scene.name = id
    station.add(scene)
    const dark = '#0d0c1c',
      paper = '#fff7e6',
      accent = opponent.paint
    function material(w, h, draw) {
      return new T.MeshBasicMaterial({
        map: INK.surface(w, h, draw),
        transparent: true,
        depthWrite: false,
      })
    }
    function label(c, text, x, y, size, width, ink = paper) {
      c.fillStyle = ink
      c.font = 'italic 1000 ' + size + 'px Arial, sans-serif'
      c.textAlign = 'center'
      c.fillText(text, x, y, width)
    }
    function panel(s, x, y, w, h, mat) {
      const a = road.path(s, 0, x)
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat)
      mesh.position.set(a.x, a.y + y, a.z)
      mesh.rotation.set(0, -a.a - Math.sign(x) * 0.22, Math.atan(a.bank), 'YXZ')
      scene.add(mesh)
    }
    function print(c, name) {
      c.fillStyle = dark
      c.fillRect(0, 0, 192, 512)
      c.fillStyle = accent
      c.fillRect(0, 0, 192, 110)
      for (let x = 0; x < 192; x += 24) c.fillRect(x, 124, 11, 6)
      label(c, String(index + 1).padStart(2, '0'), 91, 86, 92, 152, dark)
      c.save()
      c.translate(131, 281)
      c.rotate(-Math.PI / 2)
      label(c, opponent.name.toUpperCase(), 0, 0, 102, 251)
      c.restore()
      c.fillStyle = accent
      c.fillRect(0, 438, 192, 74)
      label(
        c,
        name === 'apex' ? 'APEX' : name === 'voltage' ? 'VOLTAGE' : 'MMC',
        92,
        490,
        42,
        164,
        dark
      )
    }
    let partner = race.partner
    const flag = material(192, 512, (c) => print(c, partner))
    const strut = new T.MeshBasicMaterial({ color: accent })
    function pair(at) {
      const edge = road.path(at).w - 0.08
      for (const side of [-1, 1]) {
        panel(at, side * edge, 0.46, 0.18, 0.96, strut)
        panel(at, side * edge, 2.91, 1.54, 4.14, flag)
      }
    }
    pair(race.from + 16)
    pair([2780, 2510, 2192, 860, 3200][driver])

    // Painted timing bars bracket the objective. Adapt the mesh to slope
    // and camber instead of projecting a straight plane through a bend.
    function strip(at, lane, length, mat) {
      const n = Math.ceil(length / 1.5)
      const geo = new T.PlaneGeometry(1, 1, 1, n)
      const pos = geo.attributes.position
      for (let i = 0; i <= n; i++) {
        const s = at + length * (0.5 - i / n)
        const edge = road.path(s, lane).w - 0.45
        for (let j = 0; j <= 1; j++) {
          const point = road.path(s, lane, j ? edge : -edge)
          pos.setXYZ(2 * i + j, point.x, point.y + 0.08, point.z)
        }
      }
      mat.side = T.DoubleSide
      const mark = new T.Mesh(geo, mat)
      mark.renderOrder = 1
      scene.add(mark)
    }
    const badges = []
    let verdict
    if (index % 2) {
      const demand = [
        route ? '← RIDGE' : 'SERVICE →',
        'AVOID RAILS',
        'FIRST TO PIER',
        radar + '+ KM/H',
        'LINK THREE',
      ][driver]
      const marker = material(512, 128, (c) => {
        c.fillStyle = dark + 'de'
        c.fillRect(0, 0, 512, 128)
        c.fillStyle = accent
        for (const y of [0, 118]) c.fillRect(0, y, 512, 10)
        for (const x of [12, 465]) for (let i = 0; i < 4; i++) c.fillRect(x, 20 + i * 24, 35, 16)
        label(c, demand, 256, 93, 84, 382)
      })
      const check = [road.commit, mill[1], root.Club.pierStation, root.Lumen.gate, road.tunnelEnd][
        driver
      ]
      const at = [1570, mill[0] - 40, 2530, 2820, check + 52][driver]
      strip(at, 0, 14, marker)
      // Support is bolted to the nearest rail. Skip overhead bars under a
      // tunnel roof, inside the split and at the existing Meridian gantry.
      const mount = material(768, 128, (c) => {
        c.fillStyle = accent
        c.fillRect(0, 0, 768, 128)
        c.fillStyle = dark
        c.fillRect(7, 7, 754, 114)
        label(c, demand, 384, 99, 96, 685)
      })
      const edge = road.path(at).w - 0.08
      panel(at, 0, 5.3, edge * 2 + 0.18, 1.92, mount)
      for (const k of [-1, 1]) panel(at, edge * k, 2.54, 0.18, 5.12, strut)
      if (index === 9) {
        // Light the three points beyond dawn as the driver chains exits.
        for (let i = 0; i < sunrise; i++) badges.push(new T.MeshBasicMaterial())
        for (const s of [1600, 2670, 3675]) {
          for (const k of [-1, 1]) {
            const x = k * (road.path(s).w - 0.08)
            panel(s, x, 1.9, 0.14, 3.8, strut)
            badges.forEach((light, i) => panel(s - 0.18, x, 1.56 + i * 0.95, 1.21, 0.78, light))
          }
        }
      } else {
        verdict = material(256, 256, (c) => {
          c.fillStyle = '#ffffff'
          for (let i = 0; i < 6; i++) {
            c.globalAlpha = 0.96 - i * 0.128
            for (const x of [0, 206]) c.fillRect(x, 217 - i * 41, 50, 30)
          }
        })
        strip(check + 25, 0, 42, verdict)
        if (index === 1) strip(check + 25, 1, 42, verdict)
      }
    }
    const gear = {
      grade(ok) {
        if (verdict) verdict.color.set(ok ? '#74ffbe' : '#ff4b44')
      },
      lamps(n) {
        badges.forEach((mat, i) => mat.color.set(i < n ? '#bdff62' : '#282039'))
      },
      reset(sponsor) {
        if (sponsor !== partner) {
          partner = sponsor
          print(flag.map.image.getContext('2d'), partner)
          flag.map.needsUpdate = true
        }
        if (verdict) verdict.color.set(accent)
        gear.lamps(0)
      },
    }
    scene.userData.gear = gear
    gear.reset(race.partner)
    return gear
  }
})(typeof window === 'undefined' ? globalThis : window)
