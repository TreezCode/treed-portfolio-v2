// The Long Way Home. Contract cars are stock loaners. The player's owned
// parts, season purse, racing line and ghost records stay in their own modes.
;(function (root) {
  'use strict'
  const road = root.Pass
  const { abs, min, max, round } = Math
  // Survey stations in metres. The yellow dock scanners score the centre of
  // the car, never the edges of a sprite or a screen-space hit box.
  const docks = [
    [152, -3.2],
    [336, 3.2],
    [512, -3.2],
    [704, 3.2],
  ]
  const ferry = [...docks, [2220, -3.2], [2512, 3.2]]
  const opening = 2.9
  const towers = [1530, 1840, 2240]
  // Each loading apron accepts one release. A long slide across the whole
  // yard cannot pay three times, even if it carries boost into the next bay.
  const bays = [
    [1160, 1340],
    [1410, 1590],
    [1690, 1930],
  ]
  const events = {
    tern: [
      {
        id: 'tags',
        title: 'Slip Tags',
        objective: 'Drive through 3 of the 4 glowing dock gates.',
        from: 0,
        to: 892,
        gates: docks,
        need: 3,
      },
      {
        id: 'yard',
        title: 'Yard Shift',
        objective: 'Take the Yard right. Release one boost in each lit bay.',
        from: 700,
        to: 2190,
        need: 3,
      },
      {
        id: 'ferry',
        title: 'Last Ferry',
        objective: 'Hit 4 of 6 gates and beat Rook to Aurora Pier.',
        from: 0,
        to: 2650,
        gates: ferry,
        need: 4,
      },
    ],
    relay: [
      {
        id: 'signal',
        title: 'Green Signal',
        objective: 'Beat Lumen 03 to the first signal. Start at 166 km/h.',
        from: 0,
        to: 1000,
        roll: 46,
        schedule: 14.8,
      },
      {
        id: 'voltage',
        title: 'High Voltage',
        objective: 'Take Skyway left. Hit 260 km/h at 2 of the 3 speed traps.',
        from: 840,
        to: 2680,
        roll: 55,
        schedule: 26,
        need: 2,
      },
      {
        id: 'express',
        title: 'Night Express',
        objective: 'Beat Iris and Lumen 03 to Meridian Bridge.',
        from: 0,
        to: 3000,
        roll: 46,
        schedule: 42.8,
      },
    ],
    meridian: [
      {
        id: 'light',
        title: 'First Light',
        objective: 'Cross the tunnel exit on boost at 260 km/h or more.',
        from: 460,
        to: 1460,
      },
      {
        id: 'air',
        title: 'Clean Air',
        objective: 'Reach the quay in under 28 seconds without a rail hit.',
        from: 2410,
        to: 4200,
        deadline: 28,
      },
      {
        id: 'home',
        title: 'The Long Way Home',
        objective: 'Link 4 drifts and beat Astra down the coast.',
        from: 0,
        to: 4200,
        need: 4,
      },
    ],
  }
  const routes = { tern: 2, relay: 3, meridian: 4 }
  function config(chapter, leg) {
    if (!Object.hasOwn(events, chapter) || !Number.isInteger(leg) || !events[chapter][leg])
      throw Error('Unknown road test')
    const track = routes[chapter]
    return {
      ...events[chapter][leg],
      mode: 'way',
      chapter,
      leg,
      track,
      car: root.Club.spec(chapter),
      rivalCar: ['vesper', 'specter', 'solstice'][track - 2],
      opponent: root.Club.rivals[track],
      solo: leg !== 2,
      level: track === 2 ? 4 : 5,
    }
  }

  // A separate fixed, continuous timetable for the rolling starts. Use the
  // very same function for the train model, its sound, the HUD and the judge.
  function train(race, time) {
    const start = race.from + 28
    const avg = (race.to - start) / race.schedule
    const endSpeed = avg * 0.96
    if (time >= race.schedule)
      return { front: race.to + endSpeed * (time - race.schedule), speed: endSpeed }
    const t = time / race.schedule
    const a = race.roll - avg,
      b = avg - endSpeed
    return {
      front: start + time * (avg + (1 - t) * ((1 - t) * a + t * b)),
      speed: avg + (1 - t) * (1 - 3 * t) * a + t * (2 - 3 * t) * b,
    }
  }

  function crossing(car, before, at) {
    if (at === road.finish || car.s <= before) return car.time
    return car.time - road.dt * road.clamp((car.s - at) / (car.s - before))
  }

  function begin(race, p, r, course) {
    const { from, to, solo, id, gates, need, schedule } = race
    p.s = r.s = from
    if (race.roll) {
      p.speed = r.speed = race.roll
      for (const car of [p, r]) {
        const engine = road.powertrain(car)
        car.rpm = engine.rpm
        car.gear = engine.gear
      }
    }
    if (!solo) {
      // Each champion picks a route in advance. Rook goes round the basin,
      // Iris cuts under the expressway, Astra takes the line past the cliffs.
      r.tune = root.Club.spec(race.rivalCar).tune
      r.driver.fixedRoute = true
      r.driver.route = +(id !== 'ferry')
      r.driver.launch = 0
      if (id === 'home') r.driver.style = { ...r.driver.style, lateBrake: 3.5 }
      if (id === 'home')
        r.driver.move = {
          from: 3050,
          until: 4200,
          style: { ...r.driver.style, swing: 3.35, charge: 0.26, rest: 0.02 },
        }
    }
    const props = course ? setCourse(course, race) : null
    let x = p.x,
      v = p.speed,
      heat = p.heat
    let next = 0,
      count = 0,
      fast = 0,
      exitSpeed = 0,
      exitBoost = false
    let loaded = 0
    let rivalTime = null,
      margin = null,
      result = null
    let note = '',
      until = 0
    function signal(text, now) {
      note = text
      until = now + 0.92
    }
    function step(p, r, before, rivalBefore) {
      if (result) return result
      const fraction = (at) => road.clamp((at - before) / (p.s - before))
      if (gates && next < gates.length && p.s >= gates[next][0]) {
        const [at, center] = gates[next]
        const hit = abs(x + (p.x - x) * fraction(at) - center) <= opening
        count += Number(hit)
        props?.flash(next, hit)
        signal(
          count >= need
            ? hit
              ? 'Tags ✓'
              : 'Enough tags'
            : (hit ? 'Tag ' : 'Miss ') + count + '/' + need,
          p.time
        )
        next++
      }
      if (id === 'yard' && p.lane === 1 && next < need) {
        const [start, end] = bays[next]
        if (p.s > end) {
          if (!(loaded & (1 << next))) {
            props?.flash(next, false)
            signal('Bay ' + (next + 1) + ' missed', p.time)
          }
          next++
        } else if (
          p.s >= start &&
          !(loaded & (1 << next)) &&
          heat > 0.23 &&
          p.heat === 0 &&
          p.boost > 0
        ) {
          loaded |= 1 << next
          props?.flash(next, true)
          count++
          signal('Bay ' + (next + 1) + ' ✓', p.time)
        }
      }
      if (id === 'voltage' && next < towers.length && p.s >= towers[next]) {
        const kmh = round(3.6 * (v + (p.speed - v) * fraction(towers[next])))
        const hit = kmh >= 260 && p.lane === 0
        fast = max(fast, kmh)
        count += Number(hit)
        props?.flash(next, hit)
        signal(kmh + ' km/h ' + (hit ? '✓' : '×'), p.time)
        next++
      }
      if (id === 'light' && before < road.tunnelEnd && p.s >= road.tunnelEnd) {
        exitSpeed = round(3.6 * (v + (p.speed - v) * fraction(road.tunnelEnd)))
        exitBoost = p.boost > 0
        props?.flash(0, exitBoost && exitSpeed >= 260)
      }
      x = p.x
      if (id === 'home' && props)
        while (count < need && p.bestLinks > count) props.flash(count++, true)
      v = p.speed
      heat = p.heat
      if (!solo && rivalTime === null && r.s >= to) {
        rivalTime = crossing(r, rivalBefore, to)
        margin = min(0, p.s - to)
      }
      if (p.s < to) return null
      const time = crossing(p, before, to)
      const first = rivalTime === null || time < rivalTime
      const seconds = (n) => abs(n).toFixed(2) + ' s'
      const trainGap =
        schedule &&
        seconds(schedule - time) + (time < schedule ? ' ahead of Lumen' : ' behind Lumen')
      const links = p.bestLinks + '× chain'
      const tags = count + ' / ' + (gates?.length || 3)
      const opponent = race.opponent.name
      const gap = first ? round(max(0, to - r.s)) : round(margin)
      const delta =
        gap === 0 ? 'Photo finish' : abs(gap) + ' m ' + (first ? 'ahead of ' : 'behind ') + opponent
      const slip = (won, stat, success, retry) => {
        result = {
          time,
          won,
          stat,
          reason: won ? success : retry,
          rivalTime,
          margin: solo ? null : gap,
        }
        return result
      }
      switch (id) {
        case 'tags':
          return slip(
            count >= need,
            tags + ' tags',
            'Rook stamped the lot ticket.',
            'Line up the middle of the car with each lit opening.'
          )
        case 'yard':
          return slip(
            p.lane === 1 && count >= need,
            count + ' / 3 bays · ' + (p.lane ? 'Yard' : 'Quay'),
            'All three bays are green. Meet Rook at the ferry.',
            p.lane
              ? 'Bay ' +
                  (bays.findIndex((_, i) => !(loaded & (1 << i))) + 1) +
                  ' needs a boost. Release a charged slide on the lit strip.'
              : 'Turn right at the fork. Only Yard releases count.'
          )
        case 'ferry':
          return slip(
            first && count >= need,
            tags + ' tags · ' + delta,
            'You beat Rook. The last slot on the ferry is yours.',
            count < need
              ? 'Get four tags. Two more gates wait after the merge.'
              : 'Bank a boost for the merge and chase the last two gates.'
          )
        case 'signal':
          return slip(
            time < schedule,
            trainGap,
            'You caught the first green.',
            'Release your first slide on green to get ahead of the train.'
          )
        case 'voltage':
          return slip(
            !p.lane && count >= need,
            tags + ' traps · ' + fast + ' km/h',
            'Skyway cleared. Iris is waiting at the station.',
            p.lane
              ? 'Take the left fork. All three traps are on Skyway.'
              : 'Start each slide early. Release before the violet arches.'
          )
        case 'express':
          return slip(
            first && time < schedule,
            trainGap + ' · ' + delta,
            'Iris and the express are behind you.',
            !first
              ? 'Iris takes Arcade. Try an earlier boost on Skyway.'
              : 'Release out of the merge. Lumen slows at the bridge.'
          )
        case 'light':
          return slip(
            exitBoost && exitSpeed >= 260,
            exitSpeed + ' km/h · ' + (exitBoost ? 'On boost' : 'No boost'),
            'You broke through in full sun.',
            'Release a charged slide just before the end of the tunnel.'
          )
        case 'air':
          return slip(
            !p.impacts && time < race.deadline,
            p.impacts + (p.impacts === 1 ? ' rail hit · ' : ' rail hits · ') + seconds(time),
            'The lighthouse keeper saw a blur of white.',
            p.impacts
              ? 'Set up earlier for the bend after the lighthouse.'
              : 'Release from one slide into the next. Hold the inside line.'
          )
        case 'home':
          return slip(
            first && p.bestLinks >= need,
            links + ' · ' + delta,
            'Astra left you the road home.',
            p.bestLinks < need
              ? 'Alternate four releases. Start in the tunnel.'
              : 'Astra pushes after the lighthouse. Save a boost for the last bend.'
          )
      }
    }
    function hint(p) {
      if (id === 'voltage' && p.s >= road.commit && p.lane) return 'Skyway missed'
      if (p.time < until) return note
      if (gates) {
        if (count >= need) return id === 'tags' ? 'Tags ✓' : 'Beat Rook'
        const side = next < gates.length ? (gates[next][1] < 0 ? '← LEFT' : 'RIGHT →') : 'tags'
        return count + '/' + need + ' · ' + (p.s > 790 && p.s < 2056 ? 'Either fork' : side)
      }
      switch (id) {
        case 'yard': {
          if (p.s < road.commit) return 'Yard →'
          if (!p.lane) return 'Yard missed'
          if (next === need) return count + '/3 bays'
          const action =
            loaded & (1 << next)
              ? '✓'
              : p.s < bays[next][0] || p.heat <= 0.23
                ? 'Charge'
                : 'Release'
          return 'Bay ' + (next + 1) + ' · ' + action
        }
        case 'signal':
          return 'Catch Lumen'
        case 'voltage':
          return p.s < road.commit
            ? '← Skyway'
            : count >= need
              ? 'Traps ✓'
              : count + '/2 · 260 km/h'
        case 'express':
          return 'Beat both'
        case 'light':
          return p.s < road.tunnelEnd
            ? 'Boost · 260 km/h'
            : exitSpeed + ' km/h ' + (exitBoost && exitSpeed >= 260 ? '✓' : '×')
        case 'air':
          return p.impacts
            ? 'Rail hit'
            : p.time >= race.deadline
              ? 'Time up'
              : (race.deadline - p.time).toFixed(1) + ' s · Clean'
        case 'home':
          return p.bestLinks >= need ? 'Beat Astra' : 'Chain ' + p.bestLinks + '/' + need
      }
    }
    return { step, hint }
  }
  root.LongRuns = { events, config, begin, train }

  // The same surveyed stations drive the timers and the projected light
  // curtains. No collision geometry: a missed tag leaves the road open.
  function setCourse(course, race) {
    const T = THREE
    const group = (course.userData.waySigns ??= new T.Group())
    if (!group.parent) {
      group.name = 'The Long Way Home · course equipment'
      course.add(group)
    }
    group.visible = true
    const { chapter, id, gates, to } = race
    for (const part of group.children) part.visible = part.name === id
    const cached = group.children.find((part) => part.visible)
    if (cached) {
      cached.userData.signs.reset()
      return cached.userData.signs
    }
    const leg = new T.Group()
    leg.name = id
    group.add(leg)
    const dock = chapter === 'tern',
      rail = chapter === 'relay'
    const accent = dock ? '#37ffe0' : rail ? '#c79cff' : '#ffbd52'
    const hot = dock ? '#ff9950' : rail ? '#68efff' : '#ff4f2e'
    const ink = '#11152a'
    const white = '#fff8e3'
    const marks = []
    const resets = []
    function material(w, h, paint) {
      return new T.MeshBasicMaterial({
        map: INK.surface(w, h, paint),
        transparent: true,
        depthWrite: false,
        side: T.DoubleSide,
      })
    }
    function panel(s, lane, offset, up, w, h, mat) {
      const a = road.path(s, lane, offset)
      const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat)
      mesh.position.set(a.x, a.y + up, a.z)
      mesh.rotation.set(0, -a.a, Math.atan(a.bank), 'YXZ')
      leg.add(mesh)
      return mesh
    }
    // Tessellate the approach every two metres, including height, grade
    // and camber. A single flat quad would dip into the wet tarmac.
    function paintRoad(s, lane, center, width, length, mat) {
      const steps = Math.ceil(length / 2)
      const geo = new T.PlaneGeometry(width, length, 1, steps)
      const pts = geo.attributes.position
      for (let i = 0; i <= steps; i++)
        for (let j = 0; j < 2; j++) {
          const a = road.path(s - (length * i) / steps, lane, center + (j - 0.5) * width)
          pts.setXYZ(2 * i + j, a.x, a.y + 0.073, a.z)
        }
      const mesh = new T.Mesh(geo, mat)
      mesh.renderOrder = 1
      leg.add(mesh)
      return mesh
    }
    function path(c, xy, fill) {
      c.beginPath()
      c.moveTo(xy[0], xy[1])
      for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1])
      c.closePath()
      c.fillStyle = fill
      c.fill()
    }
    function lettering(c, word, x, y, size, color, width) {
      c.fillStyle = color
      c.font = 'italic 1000 ' + size + 'px Arial,sans-serif'
      c.textAlign = 'center'
      c.fillText(word, x, y, width)
    }
    // A deep rectangular gap in a pair of stacks, an overhead strobe sensor,
    // or a sweep of rising sun. All use the same road-space width as scoring.
    function arch(at, lane, center, width, word, hue = accent) {
      const narrow = width < 9
      const head = material(512, 256, (c) => {
        const shade = c.createLinearGradient(0, 26, 0, 256)
        shade.addColorStop(0, hue + '4c')
        shade.addColorStop(0.6, hue + '07')
        shade.addColorStop(1, hue + '33')
        c.fillStyle = shade
        c.fillRect(26, 55, 460, 201)
        for (const sign of [1, -1]) {
          c.save()
          if (sign < 0) {
            c.translate(512, 0)
            c.scale(-1, 1)
          }
          const edge = c.createLinearGradient(0, 0, 68, 0)
          edge.addColorStop(0, hue + '00')
          edge.addColorStop(0.4, hue + 'e3')
          edge.addColorStop(1, hue + '00')
          c.fillStyle = edge
          c.fillRect(0, 48, 68, 208)
          c.fillStyle = white
          c.fillRect(24, 54, narrow ? 8 : 4, 202)
          if (dock) {
            c.fillStyle = ink
            c.fillRect(40, 18, 126, 24)
            for (let k = 45; k < 152; k += 16)
              path(c, [k, 22, k + 9, 22, k + 16, 38, k + 7, 38], hot)
            for (let y = 116; y < 225; y += 32) {
              path(c, [42, y - 11, 69, y, 42, y + 11, 51, y], hue)
            }
          } else if (rail) {
            for (let k = 0; k < 5; k++) {
              c.fillStyle = k === 0 ? white : hot
              c.fillRect(30 + 23 * k, 19, 19, 15)
              c.fillRect(40, 63 + 8 * k, 4, 5)
            }
          } else {
            c.fillStyle = ink
            c.fillRect(38, 29, 112, 16)
            c.fillStyle = hot
            for (let i = 0; i < 4; i++) c.fillRect(39 + i * 25, 31, 21, 12)
          }
          c.restore()
        }
        c.shadowBlur = 12
        c.shadowColor = hue
        c.fillStyle = hue
        c.fillRect(22, 45, 468, 11)
        c.shadowBlur = 0
        c.fillStyle = white
        c.fillRect(22, 47, 468, 4)
        const wing = narrow ? 138 : 107
        path(c, [205 - wing, 5, 307 + wing, 5, 274 + wing, 67, 238 - wing, 67], ink)
        path(c, [211 - wing, 10, 298 + wing, 10, 270 + wing, 62, 238 - wing, 62], hue)
        lettering(c, word, 254, 53, 48, ink, 2 * wing + 9)
      })
      const height = narrow ? 5.35 : 6.6
      // The two beams lie at texture columns 26 and 486.
      panel(at, lane, center, height / 2, (width * 512) / 460, height, head)
    }
    let approach
    function lights(s, lane, center, width, len = 36) {
      approach ??= material(256, 512, (c) => {
        const fade = c.createLinearGradient(0, 0, 0, 512)
        fade.addColorStop(0, accent + '77')
        fade.addColorStop(1, accent + '00')
        c.fillStyle = fade
        c.fillRect(0, 0, 256, 512)
        for (let i = 0; i < 6; i++) {
          c.globalAlpha = 1 - i * 0.145
          c.fillStyle = accent
          for (const x of [3, 246]) c.fillRect(x, i * 82, 7, 62)
          const y = 25 + i * 82
          path(
            c,
            [72, y + 25, 128, y, 184, y + 25, 184, y + 38, 128, y + 13, 72, y + 38],
            i === 0 ? white : accent
          )
        }
        c.globalAlpha = 1
        c.fillStyle = white
        c.fillRect(0, 0, 256, 6)
      })
      paintRoad(s, lane, center, width, len, approach)
    }
    // The road carries the receipt just beyond the scanner, in the driver's
    // sight line after the car has crossed the overhead sign.
    let pulse
    function receipt(index, s, lane, center, width) {
      pulse ??= material(256, 512, (c) => {
        for (let i = 0; i < 7; i++) {
          c.globalAlpha = 0.9 - i * 0.11
          for (const x of [0, 198]) {
            c.fillStyle = white
            c.fillRect(x, 450 - i * 70, 58, 43)
          }
          c.globalAlpha *= 0.45
          c.fillRect(58, 450 - i * 70, 140, 43)
        }
      })
      const mat = pulse.clone()
      const strip = paintRoad(s + 43, lane, center, width, 42, mat)
      strip.visible = false
      resets.push(() => {
        strip.visible = false
      })
      marks[index] = (hit) => {
        strip.visible = true
        mat.color.set(hit ? '#41ffbd' : '#ff3c42')
      }
    }
    function splitArrow(s, right, text) {
      const x = right ? 3.6 : -3.6
      const mat = material(512, 256, (c) => {
        c.fillStyle = ink
        c.fillRect(16, 24, 480, 204)
        c.strokeStyle = hot
        c.lineWidth = 8
        c.strokeRect(16, 24, 480, 204)
        lettering(c, text, 256, 111, 92, white, 422)
        if (!right) {
          c.translate(512, 0)
          c.scale(-1, 1)
        }
        path(c, [84, 151, 307, 151, 307, 123, 431, 169, 307, 215, 307, 187, 84, 187], hot)
      })
      truss(s)
      panel(s, 0, x, 4.9, 6.9, 2.7, mat)
      lights(s, 0, x, 6.4)
    }
    function truss(s) {
      const rig = material(512, 256, (c) => {
        c.fillStyle = ink
        for (const x of [7, 492]) {
          c.fillRect(x, 9, 13, 247)
          c.fillStyle = accent
          c.fillRect(x + 4, 14, 3, 152)
          c.fillStyle = ink
        }
        c.fillRect(7, 5, 498, 5)
        c.fillRect(7, 27, 498, 7)
        for (let x = 15; x < 487; x += 24) path(c, [x, 27, x + 16, 10, x + 22, 10, x + 6, 27], ink)
        c.fillStyle = hot
        c.fillRect(21, 27, 470, 2)
      })
      panel(s + 0.25, 0, 0, 3.37, 2 * road.path(s).w + 1.2, 7.4, rig)
    }
    // A mast on each shoulder keeps the sky clear at the tunnel mouth.
    function flags(s, word) {
      const banners = material(128, 512, (c) => {
        path(c, [6, 12, 120, 34, 120, 478, 6, 500], hot)
        path(c, [12, 20, 112, 40, 112, 472, 12, 490], ink)
        c.fillStyle = accent
        c.fillRect(17, 36, 87, 26)
        c.fillRect(17, 448, 87, 26)
        c.translate(64, 256)
        c.rotate(-Math.PI / 2)
        lettering(c, word, 0, 26, 77, white, 346)
      })
      for (const side of [-1, 1])
        panel(s, 0, side * (road.path(s).w - 0.37), 4.1, 1.68, 6.4, banners)
    }
    function lampBank(s, slots) {
      truss(s)
      const badge = material(128, 128, (c) => {
        c.fillStyle = ink
        c.beginPath()
        c.arc(64, 64, 60, 0, 2 * Math.PI)
        c.fill()
        c.lineWidth = 6
        c.strokeStyle = white
        c.stroke()
        path(c, [58, 16, 101, 16, 69, 56, 92, 56, 36, 114, 54, 72, 31, 72], white)
      })
      for (let i = 0; i < slots; i++) {
        const mat = badge.clone()
        const dim = () => mat.color.set('#977794')
        dim()
        resets.push(dim)
        marks[i] = (hit) => mat.color.set(hit ? '#85ffac' : '#ff454b')
        panel(s, 0, (i - (slots - 1) / 2) * 2.3, 5.4, 2.15, 2.15, mat)
      }
    }
    if (gates) {
      for (const [i, [s, target]] of gates.entries()) {
        arch(s, 0, target, opening * 2, '0' + (i + 1))
        lights(s, 0, target, opening * 2, 44)
        receipt(i, s, 0, target, opening * 2)
      }
      if (id === 'tags') arch(to, 0, 0, 14, 'DOCK  01', hot)
    }
    if (id === 'yard') {
      splitArrow(895, true, 'YARD')
      arch(to, 0, 0, 14, 'YARD', hot)
      lampBank(to - 52, race.need)
      for (const [i, [start, end]] of bays.entries()) {
        arch(start, 1, 0, 10.5, 'BAY  0' + (i + 1), hot)
        const roadInk = material(128, 512, (c) => {
          c.fillStyle = white
          c.fillRect(0, 0, 128, 4)
          c.fillRect(0, 508, 128, 4)
          for (let j = 0; j < 32; j++) {
            for (const x of [1, 106]) {
              c.globalAlpha = 0.95
              path(c, [x, 16 * j, x + 20, 16 * j + 6, x + 20, 16 * j + 13, x, 16 * j + 7], white)
            }
            c.globalAlpha = 0.12
            c.fillRect(20, j * 16, 88, 16)
          }
        })
        const reset = () => roadInk.color.set('#ffac48')
        resets.push(reset)
        reset()
        paintRoad(end, 1, 0, 9.5, end - start, roadInk)
        const lamp = marks[i]
        marks[i] = (hit) => {
          lamp(hit)
          roadInk.color.set(hit ? '#41ffbd' : '#ff3c42')
        }
      }
    }
    if (id === 'signal') {
      arch(to, 0, 0, 14, 'L03   /   01', hot)
      lights(to, 0, 0, 13.6)
    }
    if (id === 'voltage') {
      splitArrow(1020, false, 'SKYWAY')
      for (const [i, s] of towers.entries()) {
        arch(s, 0, 0, 14, '260')
        lights(s, 0, 0, 13.7)
        receipt(i, s, 0, 0, 13.7)
      }
      arch(to, 0, 0, 14, 'SKYWAY', hot)
    }
    if (id === 'express') {
      for (const s of [2530, 2720, 2900]) flags(s, 'LUMEN')
      lights(to, 0, 0, 13)
    }
    if (id === 'light') {
      arch(1180, 0, 0, 12, 'CHARGE')
      flags(1284, 'RELEASE')
      lights(1336, 0, 0, 12)
      receipt(0, 1336, 0, 0, 12)
      flags(to, 'FINISH')
      lights(to, 0, 0, 12, 16)
    }
    if (id === 'air') {
      flags(2700, '1500 M')
      flags(3200, '1000 M')
      flags(3700, '500 M')
    }
    if (id === 'home') {
      flags(650, 'LINK')
      flags(1610, 'LINK')
      lampBank(3460, race.need)
      flags(3460, 'ASTRA')
      lights(to, 0, 0, 13)
    }
    const signs = {
      reset: () => {
        for (const clear of resets) clear()
      },
      flash: (i, hit) => marks[i]?.(hit),
    }
    leg.userData.signs = signs
    return signs
  }
})(typeof window === 'undefined' ? globalThis : window)
