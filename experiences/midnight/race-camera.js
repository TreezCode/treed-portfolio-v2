// Presentation only. The clock, cars and result always belong to the referee.
;(function (root) {
  const { min, max, exp, abs } = Math
  const { clamp, mix, look, finish } = root.Pass
  const sweep = 2.35
  const rollout = 2.65
  // A separate render pose lets a driver coast through the line without
  // changing the official finish, the recorded ghost or the payout.
  function portraitPose(car, phase) {
    const q = clamp(phase)
    const remaining = 1 - q
    const settle = remaining ** 9
    const distance = car.speed * (rollout / 3) * (1 - remaining ** 3)
    const s = car.s + distance
    const edge = root.Pass.path(s, car.lane).w - 1.19
    return {
      ...car,
      s,
      x: clamp(car.x + car.slide * 0.14 * (1 - settle), -edge, edge),
      speed: car.speed * remaining ** 2,
      time: car.time + rollout * q,
      rpm: mix(1000, car.rpm, remaining ** 2),
      slide: car.slide * settle,
      drift: car.drift * settle,
      sway: car.sway * settle,
      steer: car.steer * settle,
      tilt: car.tilt * settle,
      boost: car.boost * settle,
      brake: q > 0.13,
      throttle: false,
      heat: 0,
      scrape: 0,
    }
  }
  function coast(car, elapsed) {
    const age = clamp(elapsed, 0, 4)
    const settle = exp(-age * 4)
    const slow = 1 + age * 0.65
    return {
      ...car,
      s: finish + min(155, (car.speed * age) / slow),
      speed: car.speed / (slow * slow),
      time: car.time + age,
      rpm: mix(1100, car.rpm, 1 / slow),
      boost: 0,
      heat: 0,
      scrape: 0,
      brake: age > 0.3,
      slide: car.slide * settle,
      drift: car.drift * settle,
      sway: car.sway * settle,
      steer: car.steer * settle,
    }
  }
  // Lock onto one racer through overtakes. A change of deck uses the same
  // lateral coordinates as the ghost player, never a chord through the fork.
  function channel() {
    let index = -1,
      pose,
      next = false
    function track(cars, dt) {
      const active = cars
        .map((car, i) => ({ car, i }))
        .filter(({ car }) => !car.done && !car.dnf && car.connected)
      const current = active.findIndex(({ i }) => i === index)
      const target =
        current < 0
          ? active.sort((a, b) => b.car.s - a.car.s)[0]
          : active[(current + Number(next)) % active.length]
      next = false
      if (!target) return null
      const { car, i } = target
      const changed = index !== i
      if (changed || !pose || abs(pose.s - car.s) > 22) pose = { ...car }
      else {
        const k = 1 - exp(-18 * dt)
        const prev = pose
        pose = { ...car, ...root.Pass.sample(prev, car, k) }
        for (const key of ['speed', 'slide', 'sway', 'steer', 'drift', 'rpm'])
          pose[key] = mix(prev[key], car[key], k)
      }
      index = i
      return { index, pose, changed, count: active.length }
    }
    return {
      track,
      next() {
        next = true
      },
      get index() {
        return index
      },
    }
  }
  function create({ $, time, text, off, reduced }) {
    const stage = $('stage'),
      panel = $('cast'),
      swap = $('castNext')
    let watching,
      finisher,
      skip,
      view,
      crossed,
      last,
      mode,
      winnerUntil = 0
    function cut(name) {
      if (name === mode) return
      mode = name
      if (name) stage.dataset.cameraCut = name
      else delete stage.dataset.cameraCut
      panel.hidden = !name
      swap.hidden = true
    }
    function reset() {
      cut('')
      if (finisher) {
        finisher = null
        $('panel').inert = false
        delete stage.dataset.finish
      }
      watching = channel()
      view = null
      last = crossed = null
      delete stage.dataset.celebrate
      winnerUntil = 0
    }
    reset()
    function next() {
      if (swap.hidden) return
      watching.next()
      swap.blur()
    }
    swap.onclick = next
    function badge(kind, title, sub, color) {
      text('castKicker', kind)
      text('castTitle', title)
      text('castStats', sub)
      if (panel.style.getPropertyValue('--accent') !== color)
        panel.style.setProperty('--accent', color)
    }
    function frameSolo() {
      const { player, phase } = finisher
      view = {
        pose: portraitPose(player, phase),
        phase,
        solo: true,
        side: player.x > 0 ? -1 : 1,
        index: -1,
      }
    }
    function reveal() {
      if (!finisher || mode !== 'solo') return
      finisher.phase = 1
      frameSolo()
      cut('')
      $('panel').inert = false
      $('options').firstElementChild?.focus({ preventScroll: true })
    }
    function present(player, race, title, win, { still = false, clock = player.time } = {}) {
      const moving = !still && !reduced.matches
      stage.dataset.finish = win ? 'won' : 'complete'
      finisher = { player, phase: moving ? 0 : 1 }
      frameSolo()
      if (!moving) return
      if (!skip) {
        panel.insertAdjacentHTML(
          'beforeend',
          '<button id="finishSkip" type="button" aria-keyshortcuts="Escape Enter Space">Skip to results <span aria-hidden="true">»</span></button>'
        )
        skip = $('finishSkip')
        skip.onclick = reveal
      }
      cut('solo')
      badge(
        Club.tracks[race.track].name,
        title,
        time(clock) + '  /  ' + Club.getCar(race.car.id).name,
        win ? '#deff62' : '#98edff'
      )
      $('panel').inert = true
      skip.focus({ preventScroll: true })
    }
    function animateFinish(dt) {
      if (!finisher || mode !== 'solo') return false
      finisher.phase += dt / rollout
      if (reduced.matches || finisher.phase >= 1) reveal()
      else frameSolo()
      return true
    }
    function grid(race, count, name) {
      if (
        count <= 1.15 ||
        race.solo ||
        !['race', 'live', 'career', 'night', 'underground'].includes(race.mode)
      ) {
        if (mode === 'grid') cut('')
        return
      }
      const live = race.mode === 'live'
      const names = live ? race.opponents.map((d) => d.label).join('  /  ') : name
      if (mode !== 'grid') {
        cut('grid')
        badge(
          (race.cupLeg ? 'Invitational  ·  ' + race.cupLeg + '/5  ·  ' : '') +
            Club.tracks[race.track].name,
          live && race.opponents.length > 1 ? 'Your rivals' : 'Vs. ' + names,
          live && race.opponents.length > 1
            ? names
            : Club.getCar(race.car.id).name + '   /   ' + (race.title || 'Race Night'),
          '#deff62'
        )
      }
      view = {
        grid: true,
        lanes: live ? race.opponents.length + 1 : race.grid ? 4 : 2,
        phase: clamp(1 - (count - 1.15) / (live ? 2.35 : 1.25)),
        index: -1,
      }
    }
    function update(race, frame, count, name) {
      view = null
      if (!frame?.finished && !frame?.dnf) {
        if (mode && mode !== 'grid') reset()
        grid(race, count, name)
        return
      }
      const now = performance.now()
      const dt = last === null ? 0 : clamp((now - last) / 1000, 0, 0.15)
      last = now
      if (crossed === null) {
        off()
        crossed = now
      }
      const age = (now - crossed) / 1000
      const duration = reduced.matches ? 0.85 : sweep
      const player = frame.player
      const subject = frame.dnf ? player : coast(player, age)
      const waiting = frame.rivals.some((car) => !car.done && !car.dnf)
      const finishText = frame.dnf ? 'Out of time' : time(player.time)
      const target = !frame.dnf && age < duration ? null : watching.track(frame.rivals, dt)
      if (target) {
        const driver = race.opponents[target.index]
        cut('spectate')
        swap.hidden = target.count < 2
        const left = max(0, Math.ceil(finish - target.pose.s))
        badge(
          frame.lost ? 'Reconnecting…' : 'Spectating',
          driver.label,
          Club.getCar(driver.id).name +
            '  ·  ' +
            left +
            ' m left  ·  ' +
            Math.round(target.pose.speed * 3.6) +
            ' km/h',
          driver.paint
        )
        text(
          'castClock',
          'You  /  ' + finishText + (frame.dnf ? '' : '   ·   ' + frame.remaining + ' s left')
        )
        view = target
        return
      }
      // Stay on the last racer over their stripe, even if a result arrives
      // in the same packet. Don't teleport back to our parked car.
      const i = watching.index
      const other = frame.rivals[i]
      if (i >= 0 && other?.done && !waiting) {
        cut('flag')
        badge('Across the line', race.opponents[i].label, time(other.time), race.opponents[i].paint)
        view = { index: i, pose: coast(other, frame.endingAge), phase: 0.9 }
      } else {
        const wait = age >= duration && waiting
        cut(wait ? 'waiting' : 'flag')
        badge(
          frame.lost
            ? 'Reconnecting…'
            : wait
              ? 'Waiting for a driver'
              : Club.tracks[race.track].name,
          frame.dnf ? 'Time up' : wait ? 'Finish recorded' : 'Finish',
          finishText,
          '#deff62'
        )
        view = { pose: subject, index: -1, phase: clamp(age / duration) }
      }
    }
    // One low tracking shot along the car's inside shoulder. Stay within
    // the usable roadway even when the finish was against a guardrail.
    function lens(camera, p, portrait, w, h) {
      const q = view.phase
      if (view.solo) {
        // Ride the inside shoulder, then frame the front three-quarter
        // portrait beside the receipt. The road constrains both endpoints.
        const sweep = 1 - (1 - q) ** 3
        const settle = clamp((q - 0.43) / 0.57)
        const shift = settle * settle * (3 - 2 * settle)
        const focus = look(p, 0)
        const eye = look(p, mix(4.8, 6.7, sweep), 1, view.side * mix(2.2, 4.7, sweep))
        camera.position.set(eye.x, eye.y + mix(0.68, 1.92, sweep), eye.z)
        camera.lookAt(focus.x, focus.y + 0.69, focus.z)
        const fit = (2 * Math.atan(3.7 / (8 * camera.aspect)) * 180) / Math.PI
        camera.fov = portrait ? max(64, fit) : max(36, fit + 16 * shift)
        camera.setViewOffset(
          w,
          h,
          portrait ? 0 : -0.241 * shift * w,
          portrait ? 0.277 * shift * h : 0.04 * (1 - shift) * h,
          w,
          h
        )
        return
      }
      const grid = view.grid
      const side = p.x > 0 ? -1 : 1
      const widen = portrait ? 1.45 : 1
      const span = view.lanes === 4 ? 6.7 : view.lanes === 3 ? 5.7 : 4
      const range = grid
        ? max(8, 2.9 + span / ((portrait ? 0.61 : 0.41) * camera.aspect)) + 1.8 * (1 - q)
        : widen * (4.8 + 2 * q)
      const focus = look(p, 0, grid ? 0 : 1)
      const eye = look(p, range, grid ? 0 : 1, side * (grid ? 3.4 - 2.1 * q : 3.6 - 2.4 * q))
      const height = grid ? 1.1 + 0.48 * q : 0.8 + 0.98 * q
      camera.position.set(eye.x, eye.y + height, eye.z)
      camera.lookAt(focus.x, focus.y + (grid ? 0.64 : 0.7), focus.z)
      camera.fov = grid ? (portrait ? 68 : 47) : portrait ? 54 : 36 + q * 1.5
    }
    function celebrate() {
      stage.dataset.celebrate = 'win'
      winnerUntil = performance.now() + 2600
    }
    function confetti(fx, w, h) {
      if (!winnerUntil || reduced.matches) return
      const phase = 1 - (winnerUntil - performance.now()) / 2600
      if (phase >= 1) {
        winnerUntil = 0
        return
      }
      fx.save()
      fx.globalAlpha = clamp((1 - phase) * 4)
      const unit = Math.min(h, w) / 780
      const colors = ['#fff5bd', '#ffd278', '#ff7546', '#aaf5ff', '#e6ff82']
      for (let i = 0; i < 96; i++) {
        const t = phase - (i % 8) * 0.014
        if (t < 0) continue
        const twist = i * 2.39
        const x = (0.45 + 0.54 * Math.cos(twist) + Math.sin(7 * t + twist) * 0.06) * t
        const y = 0.8 - (1.65 + 0.8 * Math.sin(i * 4.4)) * t + 2.46 * t * t
        fx.save()
        fx.fillStyle = colors[i % colors.length]
        fx.translate(w * (i % 2 ? 1 - x : x), h * y)
        fx.rotate(t * (6 + (i % 17)) + i)
        fx.fillRect(-6 * unit, 0, 12 * unit, 4 * unit * Math.cos(i + t * 21))
        fx.restore()
      }
      fx.restore()
    }
    return {
      reset,
      update,
      present,
      reveal,
      animateFinish,
      get finishing() {
        return mode === 'solo'
      },
      lens,
      next,
      celebrate,
      confetti,
      get view() {
        return view
      },
      delay() {
        if (mode === 'spectate') return 720
        return max(
          0,
          (reduced.matches ? 850 : sweep * 1000) -
            (crossed === null ? 0 : performance.now() - crossed)
        )
      },
    }
  }
  root.RaceCamera = { create, coast, channel, portraitPose }
})(typeof window === 'undefined' ? globalThis : window)
