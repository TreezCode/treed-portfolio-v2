// Club Legends runs use a stock car on the full, empty road. Reading a
// schedule must never select a track or change the current garage preview.
;(function (root) {
  'use strict'
  const week = (ms = Date.now()) => Math.floor((ms - Date.UTC(1970, 0, 5)) / 604800000)
  const opening = week(Date.UTC(2026, 11, 14))
  const mod = (x, n) => ((x % n) + n) % n
  // Explicit running order keeps existing dates stable when the catalog grows.
  const lineup = [
    'tern',
    'kestrel',
    'specter',
    'rookery',
    'meridian',
    'tr33z',
    'vesper',
    'hammer',
    'relay',
    'comet',
    'solstice',
  ]
  const roads = [2, 1, 4, 0, 3]
  const fork = [null, null, ['← Quay', 'Yard →'], ['← Skyway', 'Arcade →']]
  const gates = (points, km) => ({ type: 'gates', points, km })
  const hold = (km, seconds, section) => ({ type: 'hold', km, seconds, section })
  const sprint = (section, seconds) => ({ type: 'sprint', section, seconds })
  const chain = (count) => ({ type: 'chain', count })
  const signatures = {
    tr33z: [0, 'Double Take', 'Build two separate drift chains of 3× or more.', chain(2)],
    kestrel: [1, 'Snap Turn', 'Exit all four hairpins at 170 km/h or faster.', gates('pins', 170)],
    hammer: [
      2,
      'Heavy Freight',
      'Take Quay left. Cross Aurora Pier at 235+ km/h.',
      { ...gates('pier', 235), lane: 0 },
    ],
    comet: [
      1,
      'Four Corners',
      'Clear all four hairpins in 16.5 s combined. No rail hits in the turns.',
      sprint('corners', 16.5),
    ],
    vesper: [
      3,
      'Blue Hour',
      'Take Arcade right. Hold 245+ km/h for 8 s on the lower deck.',
      { ...hold(245, 8, 'fork'), lane: 1 },
    ],
    specter: [
      3,
      'Flash Point',
      'Hit 270+ km/h at both speed traps, off the line and at Meridian Bridge.',
      gates('launch', 270),
    ],
    solstice: [
      4,
      'Two Suns',
      'Hit 280+ km/h at the tunnel exit and the finish.',
      gates('sun', 280),
    ],
    rookery: [
      1,
      'Tailwind',
      'Cross both Mill Wheel and Spillway exits on boost.',
      gates('boost', 0),
    ],
    tern: [
      2,
      'Dock Rat',
      'Take Yard right. Clear the fork in 19 s with no rail hits.',
      { ...sprint('yard', 19), lane: 1 },
    ],
    relay: [
      3,
      'Red Eye',
      'Take Skyway left. Beat Lumen 03 to Meridian Bridge by at least 1 s.',
      { ...sprint('train'), lane: 0 },
    ],
    meridian: [
      0,
      'High Wire',
      'Stay at 225+ km/h between the markers through the Needle.',
      { type: 'floor', km: 225 },
    ],
  }
  function signature(id) {
    if (typeof id !== 'string' || !Object.hasOwn(signatures, id))
      throw Error('Unknown signature car')
    const [track, title, objective, rule] = signatures[id]
    return { kind: 'signature', id, track, title, objective, rule: { ...rule } }
  }
  function weekly(week, leg) {
    if (!Number.isSafeInteger(week) || ![0, 1, 2].includes(leg))
      throw Error('Unknown circuit round')
    const n = week - opening
    const id = lineup[mod(n, lineup.length)]
    const track = roads[mod(n * 2 + leg, roads.length)]
    const top = root.Club.getCar(id).base.top
    // Each five-week block visits all roads in all three positions. The
    // alternate book changes the task each time the road order returns.
    const speed = 5 * Math.floor((top * 3.6 * 0.92) / 5)
    const alternate = mod(Math.floor(n / roads.length), 2)
    const [title, objective, rule] = alternate
      ? [
          [
            'Tunnel Vision',
            'Hold ' + speed + '+ km/h for 3 s inside Ion Tunnel.',
            hold(speed, 3, 'tunnel'),
          ],
          ['Exit Velocity', 'Leave all four hairpins at 150+ km/h.', gates('pins', 150)],
          [
            'Breakwater',
            'Cover the last stretch from the tunnel exit in 13 s. No rail hits.',
            sprint('tail', 13),
          ],
          ['Live Wire', 'Build a 3× drift chain before Meridian Bridge.', chain(1)],
          [
            'Twin Beacons',
            'Hit ' + speed + '+ km/h at the tunnel exit and the finish.',
            gates('sun', speed),
          ],
        ][track]
      : [
          ['Switch Sides', 'Build a 3× drift chain on the descent.', chain(1)],
          [
            'Mill Shift',
            'Clear Mill Wheel through Spillway in 11 s with no rail hits.',
            sprint('mill', 11),
          ],
          [
            'Pier Pressure',
            'Cross Aurora Pier at ' + speed + ' km/h or faster.',
            gates('pier', speed),
          ],
          ['Last Train', 'Beat Lumen 03 to Meridian Bridge by at least 1 s.', sprint('train')],
          [
            'Dawn Patrol',
            'Hold ' + speed + '+ km/h for 4 s after the tunnel.',
            hold(speed, 4, 'dawn'),
          ],
        ][track]
    return { kind: 'weekly', week, leg, id, track, title, objective, rule }
  }

  function begin(spec, course) {
    const road = root.Pass
    const { track, rule } = spec
    const { type, section, lane, km } = rule
    const seconds =
      section === 'train' ? root.Lumen.target(root.Club.getCar(spec.id).base) - 1 : rule.seconds
    const { pins, commit, rejoin, tunnelStart, tunnelEnd, finish, dt } = road
    const bridge = root.Lumen.gate
    const pier = root.Club.pierStation
    const route = lane == null ? null : fork[track][lane]
    const marks =
      type === 'gates'
        ? {
            pins: pins.map((pin) => pin.end),
            boost: pins.slice(2).map((pin) => pin.end),
            launch: [250, bridge],
            pier: [pier],
            sun: [tunnelEnd, finish],
          }[rule.points]
        : []
    const sectors =
      type === 'sprint'
        ? {
            corners: pins.map((p) => [p.start, p.end]),
            mill: [[pins[2].start, pins[3].end]],
            yard: [[commit, rejoin]],
            tail: [[tunnelEnd, finish]],
            train: [[0, bridge]],
          }[section]
        : []
    const [from, to] =
      type === 'hold'
        ? {
            tunnel: [tunnelStart, tunnelEnd],
            dawn: [tunnelEnd, finish],
            fork: [commit, rejoin],
          }[section]
        : type === 'floor'
          ? [2600, 3380]
          : [0, track === 3 ? bridge : finish]
    const signals = course
      ? markRoad(course, spec, { marks, sectors, from, to, route, seconds })
      : null
    let speed = 0,
      heat = 0,
      hits = 0,
      progress = 0,
      count = 0,
      wrong = false,
      hit = false
    let running = 0,
      best = 0,
      slowest = Infinity,
      elapsed = 0,
      started = 0
    // Ten nanoseconds of tolerance absorbs floating-point tick drift.
    function met() {
      if (wrong) return false
      switch (type) {
        case 'chain':
          return count >= rule.count
        case 'gates':
          return count === marks.length
        case 'sprint':
          return progress === sectors.length && !hit && elapsed <= seconds + 1e-8
        case 'hold':
          return best >= seconds - 1e-8
        case 'floor':
          return progress === 1 && slowest >= km
      }
    }
    function step(p, before) {
      if (p.s <= before) {
        if (!p.done) {
          speed = p.speed
          heat = p.heat
          hits = p.impacts
          running = 0
        }
        return
      }
      // A speed trap uses the interpolated speed on the painted line,
      // rounded to the driver's integer speedometer only after sampling.
      const crossed = (at) => before < at && p.s >= at
      const fraction = (at) => (at - before) / (p.s - before)
      const atTime = (at) => p.time - dt * (1 - fraction(at))
      const atSpeed = (at) => Math.round(3.6 * road.mix(speed, p.speed, fraction(at)))
      const impact = p.impacts > hits
      if (route && crossed(commit)) {
        wrong = p.lane !== lane
        if (wrong) signals?.pass(0, false)
      }
      if (type === 'gates' && crossed(marks[progress])) {
        const v = atSpeed(marks[progress])
        slowest = Math.min(slowest, v)
        const success = km ? v >= km : p.boost > 0
        count += Number(success)
        signals?.pass(progress, success && !wrong)
        progress++
      }
      if (type === 'sprint' && sectors[progress]) {
        const [a, b] = sectors[progress]
        if (crossed(a)) started = atTime(a)
        // Pass resolves a rail impact at the car's new position.
        if (impact && section !== 'train' && p.s >= a && p.s <= b) hit = true
        if (crossed(b)) {
          elapsed += atTime(b) - started
          progress++
          signals?.pass(progress - 1, !hit && !wrong && elapsed <= seconds + 1e-8)
        }
      }
      // Charge must actually release. Count only the third link, never
      // the fourth or fifth boost of that same sequence.
      if (
        type === 'chain' &&
        count < rule.count &&
        (p.s < to || to === finish) &&
        heat > 0.23 &&
        !p.heat &&
        !impact &&
        p.links === 3
      ) {
        count++
        signals?.pass(count - 1, true)
      }
      if ((type === 'hold' || type === 'floor') && p.s >= from && before < to) {
        const a = crossed(from) ? atSpeed(from) : Math.round(speed * 3.6)
        const b = crossed(to) ? atSpeed(to) : Math.round(p.speed * 3.6)
        const valid = Math.min(a, b) >= km && !impact
        slowest = Math.min(slowest, a, b)
        if (type === 'hold') {
          // A short lift below the indicated speed resets the hold.
          // Neither part of a tick outside the measured zone adds time.
          running = valid
            ? running + dt * (fraction(Math.min(to, p.s)) - fraction(Math.max(from, before)))
            : 0
        }
        best = Math.max(best, running)
        if (!progress && (crossed(to) || (type === 'hold' && met()))) {
          progress = 1
          signals?.pass(0, met())
        }
      }
      speed = p.speed
      hits = p.impacts
      heat = p.heat
    }
    const clock = (n) => (Math.ceil(n * 10 - 1e-7) / 10).toFixed(1) + ' s'
    function hint(p) {
      if (wrong) return 'Wrong fork'
      if (route && p.s < commit) return route
      if (met()) return 'Goal met ✓'
      if (type === 'chain') {
        if (p.s >= to) return 'Chain missed'
        return rule.count === 1 ? 'Link 3 drifts' : '3× chain · ' + count + '/2'
      }
      if (type === 'gates') {
        if (count < progress) return 'Gate missed'
        if (marks.length === 1) return km + '+ km/h'
        return (km ? km + '+' : 'Boost') + ' · ' + count + '/' + marks.length
      }
      if (type === 'sprint') {
        if (hit) return 'Rail hit'
        if (!sectors[progress]) return 'Time missed'
        const ticking = p.s >= sectors[progress][0]
        if (!ticking && !progress) return 'Target ' + clock(seconds)
        const remaining = seconds - elapsed - (ticking ? p.time - started : 0)
        return remaining > 0 ? clock(remaining) + ' left' : 'Time missed'
      }
      if (type === 'floor') return slowest < km ? 'Below ' + km : 'Hold ' + km + '+'
      if (p.s >= to) return 'Hold missed'
      return km + '+ · ' + clock(seconds - running)
    }
    function result(p) {
      let stat
      if (wrong) stat = 'Wrong fork'
      else if (type === 'chain')
        stat = count + ' / ' + rule.count + ' chain' + (rule.count > 1 ? 's' : '')
      else if (type === 'sprint')
        stat = hit
          ? 'Rail hit'
          : (Math.ceil(elapsed * 100 - 1e-7) / 100).toFixed(2) + ' / ' + seconds + ' s'
      else if (type === 'gates')
        stat =
          marks.length === 1 && progress
            ? slowest + ' km/h'
            : count + ' / ' + marks.length + ' gates'
      else if (type === 'floor')
        stat = Number.isFinite(slowest) ? 'Low ' + slowest + ' km/h' : 'Reach the markers'
      else stat = clock(Math.floor(best * 10 + 1e-7) / 10) + ' at ' + km + '+'
      return { met: p.s >= finish && met(), stat }
    }
    return { step, hint, result }
  }
  root.LegendRuns = { week, weekly, signature, begin }
  // Painted gates share the judge's survey stations. No colliders, extra
  // frame loop or network. The lamp rail beyond each line lights on passage.
  function markRoad(course, spec, { marks, sectors, from, to, route, seconds }) {
    const road = root.Pass,
      T = THREE
    const rack = (course.userData.legendSigns ??= new T.Group())
    if (!rack.parent) course.add(rack)
    rack.visible = true
    const key = [spec.title, spec.id, spec.leg].join('/')
    if (rack.name === key) {
      rack.userData.signals.reset()
      return rack.userData.signals
    }
    // Keep only this challenge's kit resident even after many same-road
    // retries with different cars. The game retires the group on track change.
    const materials = new Set()
    for (const mesh of rack.children) {
      mesh.geometry.dispose()
      materials.add(mesh.material)
    }
    for (const material of materials) {
      material.map?.dispose()
      material.dispose()
    }
    rack.clear()
    rack.name = key
    const { km, lane, type, section } = spec.rule
    const accent = spec.kind === 'weekly' ? '#d9ff61' : '#ffba56'
    const dark = '#0d1026'
    const cream = '#fff4d9'
    const lights = []
    const paint = (w, h, draw) =>
      new T.MeshBasicMaterial({
        map: INK.surface(w, h, draw),
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      })
    function text(ctx, label, x, y, size, maxWidth, color) {
      ctx.fillStyle = color
      ctx.font = 'italic 1000 ' + size + 'px Arial,sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(label, x, y, maxWidth)
    }
    function star(ctx, x, y, r, color) {
      ctx.fillStyle = color
      ctx.beginPath()
      for (let n = 0; n < 10; n++) {
        const angle = Math.PI * (n / 5 - 0.5)
        const d = n % 2 ? r * 0.45 : r
        ctx.lineTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d)
      }
      ctx.fill()
    }
    function panel(at, offset, up, w, h, mat, side = 0) {
      const a = road.path(at, lane || 0, offset)
      const board = new T.Mesh(new T.PlaneGeometry(w, h), mat)
      board.position.set(a.x, a.y + up, a.z)
      board.rotation.set(0, -a.a - side * 0.18, Math.atan(a.bank), 'YXZ')
      rack.add(board)
    }
    // Top edge is farther along the route. Sample width and bank every
    // two metres, including through the tight, steep Blackpine switchbacks.
    function strip(start, end, mat) {
      const n = Math.ceil((end - start) / 2)
      const geo = new T.PlaneGeometry(1, 1, 1, n)
      const pos = geo.attributes.position
      for (let i = 0; i <= n; i++) {
        const s = end + ((start - end) * i) / n
        const edge = road.path(s, lane || 0).w - 0.42
        for (let side = 0; side < 2; side++) {
          const a = road.path(s, lane || 0, side ? edge : -edge)
          pos.setXYZ(2 * i + side, a.x, a.y + 0.08, a.z)
        }
      }
      const mesh = new T.Mesh(geo, mat)
      mesh.renderOrder = 2
      rack.add(mesh)
    }
    const flag = paint(160, 448, (c) => {
      c.fillStyle = dark
      c.fillRect(0, 0, 160, 448)
      c.fillStyle = accent
      c.fillRect(0, 0, 160, 139)
      star(c, 80, 72, 60, dark)
      c.save()
      c.translate(110, 260)
      c.rotate(-Math.PI / 2)
      text(c, 'LEGENDS', 0, 0, 77, 208, cream)
      c.restore()
      c.fillStyle = accent
      for (let i = 0; i < 12; i++) c.fillRect(i * 13, 377, 8, 8)
      text(c, spec.kind === 'weekly' ? '0' + (spec.leg + 1) : '★', 80, 437, 56, 122, accent)
    })
    function pair(at) {
      const edge = road.path(at, lane || 0).w - 0.12
      for (const side of [-1, 1]) panel(at, side * edge, 2.78, 1.4, 3.96, flag, side)
    }
    pair(15)
    // A painted instruction stays clear of existing overhead gantries.
    const labels = new Map()
    function label(at, word) {
      if (!labels.has(word))
        labels.set(
          word,
          paint(512, 192, (c) => {
            c.fillStyle = dark + 'e6'
            c.fillRect(0, 0, 512, 192)
            c.fillStyle = accent
            for (const x of [0, 494]) c.fillRect(x, 0, 18, 192)
            for (const x of [48, 464]) star(c, x, 95, 22, accent)
            text(c, word, 256, 133, 104, 351, cream)
          })
        )
      strip(at - 16, at, labels.get(word))
    }
    function gate(at, i) {
      // At a seam the dashed lead-in belongs to the incoming branch. Flip
      // the paint so the solid timing line still marks the judged crossing.
      const terminal = at === road.finish || at === road.rejoin
      const mat = paint(256, 256, (c) => {
        if (terminal) {
          c.translate(0, 256)
          c.scale(1, -1)
        }
        c.fillStyle = '#ffffff'
        c.fillRect(0, 230, 256, 26)
        for (let y = 0; y < 5; y++) {
          c.globalAlpha = 1 - y * 0.15
          for (const x of [0, 234]) c.fillRect(x, 201 - 46 * y, 22, 27)
        }
      })
      lights[i] = mat
      if (terminal) strip(at - 17, at - 0.01, mat)
      else strip(at, at + 26, mat)
    }
    if (route) label(road.split - 125, route.toUpperCase())
    if (type === 'gates') {
      for (const [i, at] of marks.entries()) {
        label(at - 48, km ? km + '+' : 'BOOST')
        gate(at, i)
      }
    } else if (type === 'sprint') {
      if (section === 'train') label(road.join + 172, '−1 SEC')
      else if (!route) label(sectors[0][0] - 50, seconds + ' SEC')
      for (const [i, [a, b]] of sectors.entries()) {
        if (a > 0) pair(a + 1)
        gate(b, i)
      }
    } else if (type === 'chain') {
      label(152, 'LINK 3')
      for (let i = 0; i < spec.rule.count; i++) gate(to - 158 - (spec.rule.count - i - 1) * 184, i)
    } else {
      if (!route) label(from - 68, km + '+')
      pair(from + 1)
      gate(to, 0)
    }
    const signals = {
      pass(index, ok) {
        lights[index]?.color.set(ok ? '#77ffb0' : '#ff4b34')
      },
      reset() {
        for (const mat of lights) mat.color.set(accent)
      },
    }
    rack.userData.signals = signals
    signals.reset()
    return signals
  }
})(typeof window === 'undefined' ? globalThis : window)
