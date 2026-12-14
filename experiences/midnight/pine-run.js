// All distances use the Blackpine survey. The short run uses exactly the
// same road, vehicle integration, grip thresholds and cues as the full race.
;(function (root) {
  const { pins, cornerSpeed, clamp, brakeForce } = root.Pass
  const start = 2400,
    finish = 3120
  const builds = [
    ['Stock', []],
    ['Brakes', ['brake']],
    ['Tires', ['grip']],
    ['Both', ['brake', 'grip']],
  ]
  function car(id, setup) {
    return root.Club.spec(id, { parts: builds[setup][1] })
  }
  function targets(tune) {
    return pins.map(({ apex }) => cornerSpeed({ s: apex, lane: 0, tune }))
  }
  function section(s, lane) {
    const { commit, join } = root.Pass
    if (s >= commit && s < join) return lane ? 'Service road' : 'Ridge road'
    return root.Club.tracks[1].zones[
      s < 710 ? 0 : s < 1480 ? 1 : s < join ? 2 : s < finish ? 3 : s < 3400 ? 4 : 5
    ]
  }
  function km(speed) {
    return Math.round(3.6 * speed)
  }
  // Estimate where to lift and brake at a fixed entry speed. The critical
  // point can be before the apex, so look at the entire tightening radius.
  function marker(pin, tune, speed) {
    let distance = 0
    for (let s = pin.start; s <= pin.apex; s += 2) {
      const safe = cornerSpeed({ s, lane: 0, tune })
      if (speed > safe)
        distance = Math.max(
          distance,
          pin.apex -
            s +
            speed * root.Pass.brakeLead(tune) +
            (speed * speed - safe * safe) / (2 * (brakeForce(tune) + 2.5))
        )
    }
    return Math.round(distance)
  }
  function preview(tune) {
    const pin = pins[3]
    return { approach: marker(pin, tune, 50), speed: km(targets(tune)[3]) }
  }
  function begin(tune, short) {
    const limits = targets(tune)
    const corners = pins
      .map((pin, i) => ({
        ...pin,
        limit: limits[i],
        brakeAt: null,
        speed: null,
        warning: false,
        settled: false,
        clean: false,
        scrub: 0,
        hit: false,
      }))
      .slice(short ? 2 : 0)
    let index = 0
    function step(p, braking, impact) {
      const c = corners[index]
      if (!c || p.s < c.apex - 245) return
      c.hit ||= impact
      if (braking && c.brakeAt == null && p.s < c.apex) {
        c.brakeAt = Math.round(c.apex - p.s)
        c.station = p.s
      }
      if (p.s >= c.start) c.scrub = Math.max(p.scrub, c.scrub)
      if (p.s >= c.apex && c.speed === null) c.speed = p.speed
      if (p.s >= c.end) {
        c.clean = !c.hit && c.scrub < 0.16 && c.speed >= c.limit * 0.87
        index++
      }
    }
    function note(p, safe) {
      const c = corners[index]
      if (!c || p.s < c.apex - 245) return null
      const delta = c.apex - p.s
      // Keep one readable cue through the stop. A rapid series of changes
      // between distance and brake is particularly distracting on touch.
      if (delta <= 0 || p.speed <= c.limit + 1) {
        if (c.warning) c.settled = true
        c.warning = false
      } else if (
        safe < tune.top - 0.1 &&
        (!c.settled ? p.speed > safe - 2.4 : p.speed > Math.max(c.limit + 5, safe + 2))
      ) {
        c.warning = true
      }
      const brake = c.warning
      const exiting = delta < -12
      const load = p.tireLoad || 0
      const sliding = p.scrub >= 0.16
      const nearLimit = load >= root.Pass.tireWarning
      const cue = exiting
        ? sliding
          ? 'Lift'
          : 'Exit'
        : brake
          ? 'Brake'
          : p.pressure && c.settled && p.speed <= c.limit + 1
            ? 'Release'
            : delta <= 20
              ? 'Apex'
              : c.settled
                ? 'Turn in'
                : Math.ceil(delta / 5) * 5 + ' m'
      return {
        dir: c.dir,
        label: c.name,
        used: clamp(load),
        grip: sliding ? 'over' : nearLimit ? 'edge' : 'free',
        target: km(c.limit),
        cue,
        state: brake || (exiting && sliding) ? 'slow' : exiting ? 'exit' : 'approach',
        progress: clamp((245 - delta) / (245 + c.end - c.apex)),
      }
    }
    function report(p) {
      const clean = corners.filter((c) => c.clean).length
      return {
        clean,
        corners,
        exit: km(p.speed),
        impacts: p.impacts,
        time: p.time,
        bestLinks: p.bestLinks,
      }
    }
    return { step, note, report }
  }
  function telemetry(stats) {
    return (
      '<span class="millData"><span>Hairpin</span><span>Brake before apex</span><span>Apex speed</span>' +
      stats.corners
        .map(
          (c) =>
            (c.clean ? '<b class="taken">✓ ' : '<b>') +
            c.name +
            '</b><b>' +
            (c.brakeAt == null ? '—' : c.brakeAt + ' m') +
            '</b><b>' +
            km(c.speed) +
            ' km/h</b>'
        )
        .join('') +
      '</span>'
    )
  }
  // Compare times at equal distance, including divergent lines on the descent.
  // Sampling by tick alone would show the wrong gain under heavy braking.
  function margin(stock, p) {
    const lap = stock.lap
    if (!lap?.length || p.time < 0.35) return 'Stock ghost'
    let lo = 0,
      hi = lap.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (lap[mid][0] < p.s) lo = mid
      else hi = mid
    }
    const span = lap[hi][0] - lap[lo][0]
    const t = (lo + (span ? clamp((p.s - lap[lo][0]) / span) : 0)) * 6 * root.Pass.dt
    const difference = Math.round((p.time - t) * 100)
    return !difference
      ? 'Level with stock'
      : 'Stock ' + (difference > 0 ? '+' : '−') + (Math.abs(difference) / 100).toFixed(2) + ' s'
  }

  // Recreate the actual brake presses on the course. The boards and broken
  // stripes follow the survey and bank and have no collision or steering code.
  function mark(course, stock) {
    const T = THREE
    let lines = course.userData.stockLines
    if (!lines) {
      lines = course.userData.stockLines = new T.Group()
      course.add(lines)
      const board = new T.MeshBasicMaterial({
        map: INK.surface(384, 112, (c) => {
          c.fillStyle = '#ffbf75'
          c.fillRect(0, 0, 384, 112)
          c.fillStyle = '#12202b'
          c.fillRect(6, 6, 372, 100)
          c.strokeStyle = c.fillStyle = '#ffbf75'
          c.lineWidth = 10
          c.beginPath()
          c.arc(60, 56, 26, 0, Math.PI * 2)
          c.stroke()
          c.font = 'italic 1000 71px Arial'
          c.fillText('STOCK', 103, 82, 249)
        }),
      })
      const paint = new T.MeshBasicMaterial({
        side: T.DoubleSide,
        transparent: true,
        depthWrite: false,
        map: INK.surface(512, 64, (c) => {
          c.fillStyle = '#ffb25144'
          c.fillRect(0, 0, 512, 64)
          c.fillStyle = '#ffbc63'
          c.fillRect(0, 6, 512, 9)
          for (let x = 0; x < 512; x += 32) c.fillRect(x, 23, 23, 26)
        }),
      })
      const panel = new T.PlaneGeometry(3.5, 1.02),
        stripe = new T.PlaneGeometry(1, 1)
      for (let i = 0; i < 4; i++) {
        const pair = new T.Group()
        pair.add(new T.Mesh(panel, board), new T.Mesh(stripe, paint))
        lines.add(pair)
      }
    }
    lines.children.forEach((pair, i) => {
      const bend = stock.corners[i]
      pair.visible = Number.isFinite(bend?.station)
      if (!pair.visible) return
      const [board, stripe] = pair.children
      const p = root.Pass.path(bend.station)
      const edge = root.Pass.path(bend.station, 0, bend.dir * (p.w + 0.5))
      board.position.set(edge.x, edge.y + 1.67, edge.z)
      board.rotation.y = -p.a
      stripe.position.set(p.x, p.y + 0.078, p.z)
      stripe.scale.set(2 * p.w, 1.35, 1)
      stripe.rotation.set(-Math.PI / 2 + p.pitch, -p.a, Math.atan(p.bank), 'YZX')
    })
  }
  root.PineRun = {
    start,
    finish,
    builds,
    car,
    section,
    targets,
    preview,
    begin,
    telemetry,
    margin,
    mark,
  }
})(typeof window === 'undefined' ? globalThis : window)
