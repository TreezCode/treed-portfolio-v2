// Second Keys. Every sprint uses the Blackpine survey and the same 120 Hz
// vehicle steps as a normal race. The loaner is separate from the driver's garage.
;(function (root) {
  'use strict'
  const road = root.Pass
  const events = [
    {
      title: 'Cold Start',
      objective: 'Take one clean hairpin.',
      from: 2400,
      to: 3120,
      need: 1,
    },
    {
      title: 'The Other Line',
      objective: 'Take Service and beat Vale to the bridge.',
      from: 1450,
      to: 3120,
      need: 0,
    },
    {
      title: 'Lights at the Mill',
      objective: 'Beat Vale with three clean hairpins.',
      from: 0,
      to: 4200,
      need: 3,
    },
  ]
  // Both cars and the pace notes see the same loss of lateral grip in rain.
  // Do not change a borrowed starter or the garage tune when previewing.
  function conditions(tune, index) {
    return index === 2 ? { ...tune, grip: tune.grip * 0.95 } : { ...tune }
  }
  function config(index, part = 'brake', starterSpec = null) {
    if (!Number.isInteger(index) || !events[index] || !['brake', 'grip'].includes(part))
      throw Error('Unknown restoration run or setup')
    const loaner = root.Club.spec('rookery', { parts: index === 2 ? ['brake', 'grip'] : [part] })
    loaner.style = { ...loaner.style, projectStage: index }
    const spec = index === 1 && starterSpec ? starterSpec : loaner
    return {
      ...events[index],
      mode: 'second',
      second: index,
      part,
      track: 1,
      level: [1, 3, 4][index],
      solo: index === 0,
      opponent: root.Club.rivals[1],
      car: { ...spec, tune: conditions(spec.tune, index) },
    }
  }

  // Use sub-tick times for the timber span, including simultaneous arrivals.
  // The full course uses the same finish clock as the season and ghosts.
  function crossing(car, previous, finish) {
    if (finish === road.finish || car.s <= previous) return car.time
    return car.time - road.dt * road.clamp((car.s - finish) / (car.s - previous))
  }

  function correction(c) {
    if (c.hit) return 'Leave room at the rail.'
    if (c.scrub >= 0.16) return 'Brake earlier to keep the tires out of the red.'
    return 'Carry more speed through the apex.'
  }

  function begin(race, p, r, course) {
    const { second, from, to, solo, need } = race
    p.s = r.s = from
    if (!solo) {
      // Vale keeps her ridge line. No catching up by changing her speed or
      // moving the other car once the driver has picked a route.
      r.tune = conditions(root.Club.spec('comet').tune, second)
      r.driver.fixedRoute = true
      r.driver.route = 0
      if (second === 2) {
        // Her signature move is a short charge off the last left at the mill.
        r.driver.move = {
          from: road.pins[3].apex,
          until: 3400,
          style: {
            ...r.driver.style,
            swing: 3.18,
            charge: 0.26,
            rest: 0.025,
          },
        }
      }
    }
    const lights = course ? signals(course, second) : null
    let clean = 0,
      next = from ? 2 : 0,
      feedbackUntil = 0,
      feedback = ''
    let rivalTime = null,
      margin = null,
      finished = null,
      exit = null
    function step(p, r, before, rivalBefore, mountain) {
      if (finished) return finished
      // Sample the final turn at the same station on all three slips. Both
      // loaner setups can already be at top speed by the bridge itself.
      if (exit === null && p.s >= road.pins.at(-1).end) exit = Math.round(p.speed * 3.6)
      // A gate can only be counted once and only after PineRun has resolved
      // the exit. Use the exact same scrub, contact and speed thresholds.
      if (need && next < road.pins.length && p.s >= road.pins[next].end) {
        const report = mountain.report(p)
        const c = report.corners[next - (from ? 2 : 0)]
        clean = report.clean
        lights?.gate(next, c.clean, clean)
        feedback = c.clean
          ? 'Clean'
          : c.hit
            ? 'Rail contact'
            : c.scrub >= 0.16
              ? 'Brake sooner'
              : 'Too slow'
        feedbackUntil = p.time + 1.15
        next++
      }
      if (!solo && rivalTime === null && r.s >= to) {
        rivalTime = crossing(r, rivalBefore, to)
        margin = Math.min(0, p.s - to)
      }
      if (p.s < to) return null
      const stats = mountain.report(p)
      const time = crossing(p, before, to)
      const first = rivalTime === null || time < rivalTime
      const route = second !== 1 || p.lane === 1
      const won = first && route && stats.clean >= need
      const reason = !route
        ? 'Take the right fork for Service.'
        : stats.clean < need
          ? correction(stats.corners.find((c) => !c.clean))
          : !first
            ? 'Vale got there first. Link drifts on the straights.'
            : ['First test passed.', 'You beat Vale to the span.', 'The mill lights are on.'][
                second
              ]
      finished = {
        ...stats,
        won,
        time,
        exit,
        reason,
        lane: p.lane,
        brakeAt: stats.corners.at(-1).brakeAt,
        rivalTime,
        margin: solo ? null : Math.round(first ? Math.max(0, to - r.s) : margin),
      }
      return finished
    }
    function hint(p) {
      if (second === 1) {
        if (p.s < road.commit) return 'Service →'
        if (!p.lane) return 'Service ✕'
        return p.s < road.join ? 'Service ✓' : 'Beat Vale'
      }
      // Share the top row with the pause controls on a narrow phone.
      if (p.time < feedbackUntil && feedback !== 'Clean') return feedback
      if (clean >= need) return clean + ' clean ✓'
      return 'Clean ' + clean + '/' + need
    }
    return { step, hint }
  }
  root.SecondRuns = { events, config, begin }

  // The exit signals hang beyond the point scored by PineRun. A driver can see
  // the result through the windscreen before passing under the lights. All five
  // states share one atlas and stay attached to the course for GPU disposal.
  function signalAtlas(c, w) {
    const brass = '#d39456'
    const bulb = (x, y, r, hue) => {
      const glow = c.createRadialGradient(x, y, 0, x, y, r * 5)
      glow.addColorStop(0, '#fffce7')
      glow.addColorStop(0.21, hue + 'e0')
      glow.addColorStop(1, hue + '00')
      c.fillStyle = glow
      c.fillRect(x - r * 5, y - r * 5, r * 10, r * 10)
      c.fillStyle = '#fffde2'
      c.beginPath()
      c.arc(x, y, r, 0, 2 * Math.PI)
      c.fill()
    }
    for (let row = 0; row < 5; row++) {
      const hue = ['#ffae43', '#64ffbb', '#ff563b', '#ffbd54', '#ffbf64'][row]
      c.save()
      c.translate(w / 2, row * 200)
      c.beginPath()
      c.rect(-w / 2, 2, w, 196)
      c.clip()
      const sag = (x) => 18 + 43 * (1 - (x / 512) ** 2)
      c.strokeStyle = '#161420'
      c.lineWidth = 7
      c.beginPath()
      c.moveTo(-512, sag(-512))
      c.quadraticCurveTo(0, 104, 512, sag(512))
      c.stroke()
      const gap = row === 4 ? 40 : 64
      for (let x = -448; x <= 455; x += gap) {
        if (row !== 4 && Math.abs(x) < 150) continue
        const y = sag(x)
        c.fillStyle = '#21171d'
        c.fillRect(x - 2, y, 4, 22)
        c.fillStyle = brass
        c.fillRect(x - 6, y + 14, 12, 8)
        bulb(x, y + 29, row === 4 ? 7 : 9, row === 1 || row === 3 ? hue : '#ffb15e')
      }
      if (row !== 4) {
        c.fillStyle = '#0c1520'
        c.strokeStyle = brass
        c.lineWidth = 4
        c.beginPath()
        c.roundRect(-146, 45, 292, 121, 12)
        c.fill()
        c.stroke()
        c.fillStyle = hue
        c.shadowColor = hue
        c.shadowBlur = 14
        if (row === 3) {
          // Lead the player to the right. Vale has the opposite trail.
          c.font = 'italic 1000 50px Arial, sans-serif'
          c.textAlign = 'center'
          c.fillText('SERVICE', -27, 124, 185)
          c.beginPath()
          c.moveTo(80, 71)
          c.lineTo(119, 105)
          c.lineTo(80, 139)
          c.lineWidth = 14
          c.strokeStyle = hue
          c.stroke()
        } else {
          for (const side of [-1, 1]) {
            c.fillRect(side * 106 - 17, 73, 34, 6)
            c.fillRect(side * 106 - 17, 130, 34, 6)
            bulb(side * 106, 105, 9, hue)
          }
          c.strokeStyle = hue
          c.lineWidth = 16
          c.beginPath()
          if (row === 0) c.arc(0, 105, 34, 0, 2 * Math.PI)
          else if (row === 1) {
            c.moveTo(-42, 102)
            c.lineTo(-12, 132)
            c.lineTo(44, 76)
          } else {
            c.moveTo(-32, 73)
            c.lineTo(32, 137)
            c.moveTo(-32, 137)
            c.lineTo(32, 73)
          }
          c.stroke()
        }
      }
      c.restore()
    }
  }

  function createSignals(course) {
    const T = THREE,
      group = new T.Group()
    group.name = 'Second Keys · mill signals'
    course.add(group)
    const signMaterial = new T.MeshBasicMaterial({
      map: INK.surface(1024, 1024, signalAtlas),
      transparent: true,
      depthWrite: false,
    })
    const postMaterial = new T.MeshBasicMaterial({ color: '#614237' })
    const post = new T.BoxGeometry(0.2, 9, 0.2)
    function arch(s, row, span = false) {
      const base = new T.Group()
      const at = road.path(s)
      const half = span ? 8.31 : at.w + 0.72
      base.position.set(at.x, at.y, at.z)
      base.rotation.y = -at.a
      group.add(base)
      if (!span)
        for (const side of [-1, 1]) {
          const pole = new T.Mesh(post, postMaterial)
          pole.position.set(side * half, 2.8, 0)
          base.add(pole)
        }
      const panel = new T.Mesh(new T.PlaneGeometry(2 * half, 3.25), signMaterial)
      panel.position.y = span ? 6.88 : 5.86
      base.add(panel)
      base.userData.setLamp = (state) => {
        const uv = panel.geometry.attributes.uv
        for (let i = 0; i < 4; i++) uv.setY(i, 1 - (200 * state + (i < 2 ? 2 : 198)) / 1024)
        uv.needsUpdate = true
      }
      base.userData.setLamp(row)
      return base
    }
    // One stretch of festoon lamps for each clean corner earned. The bridge
    // beams are 14 metres apart. Mount on every other truss, clear of the deck.
    // Reflected lamps get progressively fainter towards the center of the
    // wooden deck. One long transparent strip per bank instead of many lights.
    const reflected = new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      map: INK.surface(512, 512, (c, w, h) => {
        for (let row = 0; row < 3; row++) {
          c.save()
          c.translate(w / 2, (h * (row + 0.5)) / 3)
          c.scale(w / 2, h / 6)
          const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
          glow.addColorStop(0, '#ffb15050')
          glow.addColorStop(1, '#ff711200')
          c.fillStyle = glow
          c.fillRect(-1, -1, 2, 2)
          c.restore()
          for (let i = -12; i <= 12; i++) {
            const x = w / 2 + i * 20
            const y = (h * (row + 0.5)) / 3
            const highlight = c.createRadialGradient(x, y, 0, x, y, 10)
            highlight.addColorStop(0, '#fff1af83')
            highlight.addColorStop(1, '#ff902200')
            c.save()
            c.translate(0, y)
            c.scale(1, 4.5)
            c.translate(0, -y)
            c.fillStyle = highlight
            c.fillRect(x - 10, y - 10, 20, 20)
            c.restore()
          }
        }
      }),
    })
    const boards = new T.PlaneGeometry(14.5, 84)
    const banks = [0, 1, 2].map((bank) => {
      const first = 3120 + 84 * bank + 28
      const center = road.path(first + 28)
      const glow = new T.Mesh(boards, reflected)
      glow.rotation.set(-Math.PI / 2, -center.a, 0, 'YZX')
      glow.position.set(center.x, center.y + 0.06, center.z)
      group.add(glow)
      return [glow, ...[0, 1, 2].map((i) => arch(first + 28 * i - 0.32, 4, true))]
    })
    // Clear the existing 150 m board on approach to Spillway.
    const exits = road.pins.map((pin, i) => arch(pin.end + [56, 56, 38, 48][i], 0))
    const service = arch(1712, 3)
    group.userData = { exits, banks, service }
    return group
  }
  function signals(course, index) {
    const group = (course.userData.secondSigns ??= createSignals(course))
    const { banks, exits, service } = group.userData
    group.visible = true
    service.visible = index === 1
    for (const [i, exit] of exits.entries()) {
      exit.visible = index === 2 || (index === 0 && i >= 2)
      exit.userData.setLamp(0)
    }
    for (const bank of banks) for (const line of bank) line.visible = false
    return {
      gate(i, clean, count) {
        exits[i].userData.setLamp(clean ? 1 : 2)
        if (index === 2 && clean && banks[count - 1])
          for (const line of banks[count - 1]) line.visible = true
      },
    }
  }
})(typeof window === 'undefined' ? globalThis : window)
