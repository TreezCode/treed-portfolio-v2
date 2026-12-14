// Glass District. Road furniture uses the same banked frames as the tires.
// The skyline shares a textured curtain wall atlas and one draw per sector.
window.buildGlass = function buildGlass(course, drawing) {
  const { quad, cross, side, lamp, haloMat, material } = drawing
  const { path, rail, divided, split, commit, rejoin, join } = Pass
  const { sin, cos, abs, PI } = Math
  const { dice, surface, grad } = INK
  const cyan = '#49faff',
    gold = '#ffbc52',
    white = '#ebffff',
    plum = '#d376ff'
  const pair = [-1, 1]
  const letters = [
    'NORTH TOWER',
    'PRISM ROW',
    'SKYWAY',
    'ARCADE',
    'MERIDIAN',
    'THE EXCHANGE',
    'OBSERVATORY',
    'FINISH',
  ]
  const accents = [cyan, plum, cyan, gold, white, plum, gold, white]
  const stations = new Map([
    [28, 0],
    [520, 1],
    [924, 2],
    [1108, 2],
    [3000, 4],
    [3100, 5],
    [3780, 6],
    [4200, 7],
  ])
  // Narrow, illuminated glyphs sit on the outside rail. Each array position
  // corresponds to a named wayfinding panel in the atlas.
  const signs = material(
    surface(1024, 1024, (c, w) => {
      letters.forEach((name, i) => {
        const y = 128 * i,
          col = accents[i]
        c.fillStyle = grad(c, y, y + 128, ['#19113d', '#0a0921', '#1b1635'])
        c.fillRect(0, y, w, 128)
        c.fillStyle = col
        c.fillRect(0, y + 3, w, 4)
        c.fillRect(0, y + 121, w, 4)
        c.fillStyle = col + '16'
        for (let k = 0; k < w; k += 4) c.fillRect(k, y, 1, 128)
        const fork = i === 2 || i === 3
        c.fillStyle = col
        c.textAlign = 'center'
        c.textBaseline = 'middle'
        c.font = 'italic 1000 ' + (fork ? 102 : 87) + 'px Arial'
        c.shadowColor = col
        c.shadowBlur = 13
        c.fillText(name, w * 0.5, y + 65, fork ? 850 : 785)
        c.shadowBlur = 0
        for (const x of [62, 962]) {
          c.save()
          c.translate(x, y + 64)
          c.strokeStyle = col
          c.lineWidth = 8
          c.beginPath()
          if (fork) {
            c.scale(i === 2 ? -1 : 1, 1)
            c.moveTo(-26, 26)
            c.lineTo(25, -25)
            c.lineTo(25, 11)
            c.moveTo(25, -25)
            c.lineTo(-12, -25)
          } else {
            c.moveTo(0, -33)
            c.lineTo(29, 0)
            c.lineTo(0, 33)
            c.lineTo(-29, 0)
            c.closePath()
            c.fillRect(-7, -7, 14, 14)
          }
          c.stroke()
          c.restore()
        }
      })
    })
  )
  signs.name = 'Glass District signs'
  function plate(p, x, y, w, h, index, z) {
    const v = (dx, dy) => cross(p, x + dx * w * 0.5, y + dy * h, z)
    const top = 1 - 0.125 * index - 0.002
    quad(v(-1, 0), v(1, 0), v(1, 1), v(-1, 1), white, signs, [0.002, top - 0.121, 0.998, top])
  }
  // Local glass variations use different skyline reflections, window
  // rhythms, lobby bands, illuminated office floors and vertical fins.
  const glass = material(
    surface(1024, 1024, (c, w, h) => {
      const inks = ['#69dfff', '#987bff', '#ff65b7', '#edbb88']
      for (let k = 0; k < 4; k++) {
        const x0 = k * 256,
          tint = inks[k]
        c.fillStyle = grad(c, 0, h, [tint, '#392f73', '#242047', '#18163c', '#0f112b'])
        c.fillRect(x0, 0, 256, h)
        for (let i = 0; i < 16; i++) {
          const x = x0 + i * 16
          c.fillStyle = i % 4 === 1 ? tint + '17' : '#02012635'
          c.fillRect(x, 0, 16, h)
          c.fillStyle = '#100d31a6'
          c.fillRect(x, 0, 1.9, h)
          c.fillStyle = '#15163775'
          c.fillRect(x, 90 + dice() * 300, 16, h)
        }
        for (let j = 0; j < 64; j++) {
          const y = j * 16
          c.fillStyle = '#0d1137aa'
          c.fillRect(x0, y, 256, 4)
          const busy = dice() < 0.24
          for (let i = 0; i < 16; i++) {
            const x = x0 + i * 16
            if (dice() < (busy ? 0.72 : 0.12)) {
              const bright = dice() > 0.53 ? '#fbe4ae' : '#b9eeff'
              c.fillStyle = bright + (dice() > 0.66 ? 'ca' : '64')
              c.fillRect(x + 3, y + 5, 12, 7)
              c.fillStyle = '#3024476f'
              c.fillRect(x + 3, y + 7, 12, dice() * 4)
              if (dice() > 0.5) c.fillRect(x + 4, y + 8, 3, 4)
            }
          }
          if (j % 11 === 2) {
            c.fillStyle = tint + 'ce'
            c.fillRect(x0, y, 256, 3)
            c.fillStyle = tint + '23'
            c.fillRect(x0, y - 5, 256, 12)
          }
        }
        c.fillStyle = '#fbfaff21'
        c.beginPath()
        c.moveTo(x0, 60)
        c.lineTo(x0 + 256, 300)
        c.lineTo(x0 + 256, 370)
        c.lineTo(x0, 145)
        c.fill()
        for (const i of [0, 48, 192, 251]) {
          c.fillStyle = tint + '8e'
          c.fillRect(x0 + i, 0, 4, h)
          c.fillStyle = '#f2ffff74'
          c.fillRect(x0 + i, 0, 1, h)
        }
      }
    })
  )
  glass.name = 'Glass District curtain wall'
  const inks = ['#5cecff', '#b78aff', '#ff64ae', '#ffb677']
  const reserved = []
  for (let s = -120; s < 4400; s += 6) {
    const spans = divided(s) ? [path(s), path(s, 1)] : [path(s)]
    for (const p of spans) reserved.push([p.x, p.z, p.w + 2.4])
    const r = rail(s)
    reserved.push([r.x, r.z, 4])
  }
  function free([x, , z], r) {
    for (let i = 0; i < reserved.length; i++) {
      const a = reserved[i]
      if (abs(a[0] - x) < r + 18 && (a[0] - x) ** 2 + (a[1] - z) ** 2 < (a[2] + r) ** 2)
        return false
    }
    return true
  }
  function facade(a, b, c, d, index, col) {
    const u = index * 0.25 + 0.002
    quad(a, b, c, d, col, glass, [u, 0.01, u + 0.246, 0.99])
  }
  function tower(p, k, d, w, h, far) {
    const base = { ...p, bank: 0 }
    const x = k * d,
      depth = w * 0.9,
      top = h,
      low = -47
    const v = (l, y, z = 0) => cross(base, x + k * l * w, y, z * depth)
    if (!free(v(0, 0), w * 0.72)) return
    const index = Math.floor(dice() * 4),
      tint = inks[index]
    const front = v(-0.5, low, -0.5),
      back = v(0.5, low, -0.5)
    const up = dice() < 0.4 ? w * 0.58 : 0
    const a = v(-0.5, top, -0.5),
      b = v(0.5, top + up, -0.5),
      c = v(0.5, top + up, 0.5),
      f = v(-0.5, top, 0.5)
    facade(front, back, b, a, index, far ? '#9595df' : '#fff')
    facade(front, v(-0.5, low, 0.5), f, a, index, far ? '#7674a9' : '#a1bee2')
    facade(v(-0.5, low, 0.5), v(0.5, low, 0.5), c, f, index, '#b6bff1')
    quad(a, b, c, f, '#483466')
    quad(a, b, v(0.5, top + up - 0.55, -0.501), v(-0.5, top - 0.55, -0.501), tint)
    quad(a, f, v(-0.501, top - 0.55, 0.5), v(-0.501, top - 0.55, -0.5), tint)
    if (far) return
    quad(
      v(-0.505, low, -0.51),
      v(-0.49, low, -0.51),
      v(-0.49, top, -0.51),
      v(-0.505, top, -0.51),
      tint
    )
    if (dice() > 0.4) {
      side(base, x, top + up, 0.33, 7, '#171733')
      lamp(base, x, top + up + 7, tint)
    }
    // A thin wraparound ledge catches the reflected sky one floor above the road.
    const l = Math.min(top - 2, 8 + dice() * 9)
    quad(
      v(-0.512, l, -0.512),
      v(0.5, l, -0.512),
      v(0.5, l + 1, -0.512),
      v(-0.512, l + 1, -0.512),
      '#172344'
    )
    quad(
      v(-0.512, l, -0.512),
      v(-0.512, l, 0.512),
      v(-0.512, l + 1, 0.512),
      v(-0.512, l + 1, -0.512),
      '#141432'
    )
    quad(
      v(-0.514, l, -0.515),
      v(0.5, l, -0.515),
      v(0.5, l + 0.17, -0.515),
      v(-0.514, l + 0.17, -0.515),
      tint
    )
    quad(
      v(-0.515, l, -0.515),
      v(-0.515, l, 0.5),
      v(-0.515, l + 0.17, 0.5),
      v(-0.515, l + 0.17, -0.515),
      tint
    )
  }
  function portal(p, index) {
    const col = accents[index]
    const y = 6.86
    const v = (x, h, z = 0) => cross(p, x, h, z)
    for (const k of pair) {
      const x = k * (p.w + 0.46)
      side(p, x, -0.75, 0.6, 8.5, '#1a1735')
      side(p, x, -0.75, 0.22, 8.5, index === 2 && k > 0 ? gold : col, undefined, -0.06)
      quad(v(x, 4), v(x, 4.7), v(x - k * 2, y), v(x - k * 2.6, y), '#292145')
      lamp(p, x, y, col)
    }
    side(p, 0, y - 0.36, 2 * p.w + 1.8, 2.9, '#0d1031')
    if (index === 2) {
      for (const k of pair) plate(p, k * p.w * 0.5, y - 0.16, p.w - 0.12, 2.4, k > 0 ? 3 : 2, -0.08)
    } else {
      plate(p, 0, y - 0.18, 2 * p.w + 1.44, 2.48, index, -0.08)
    }
    for (let x = -6; x < 7; x += 3) lamp(p, x, y - 0.36, col)
    if (index === 4 || index === 7) {
      const width = p.w / 11
      for (let i = -11; i < 11; i++)
        for (let j = 0; j < 2; j++) {
          const x = i * width,
            z = width * (j - 2)
          quad(
            v(x, 0.064, z),
            v(x + width, 0.064, z),
            v(x + width, 0.064, z + width),
            v(x, 0.064, z + width),
            (i + j) % 2 ? (index === 4 ? cyan : white) : '#242040'
          )
        }
    }
  }
  function guide(p, k, col) {
    const x = k * (p.w + 0.3)
    side(p, x, 0, 0.18, 7.4, '#252340')
    side(p, x, 0.42, 0.055, 6.8, col, undefined, -0.037)
    side(p, x - k * 0.88, 7.24, 2.02, 0.25, '#222446')
    side(p, x - k * 1.22, 7.2, 0.94, 0.09, white, undefined, -0.055)
    lamp(p, x - k * 1.22, 7.16, col)
  }
  // Glazed concourses link towers across both the rail and the traffic.
  // Keep the roof high enough to preserve a clear view through the launch.
  function concourse(p, y, tint) {
    const at = { ...p, bank: 0 }
    const v = (x, h, z = 0) => cross(at, x, h + y, z)
    const left = -38,
      right = 31
    for (const z of [0, 5]) {
      quad(v(left, 0, z), v(right, 0, z), v(right, 4.8, z), v(left, 4.8, z), '#16152f')
      for (let i = 0; i < 22; i++) {
        const x = left + 1 + 3 * i
        const light = i % 5 === 0 ? gold : i % 7 === 0 ? '#9993f3' : tint
        quad(
          v(x, 0.85, z - 0.03),
          v(x + 2.8, 0.85, z - 0.03),
          v(x + 2.8, 3.8, z - 0.03),
          v(x, 3.8, z - 0.03),
          light
        )
        quad(
          v(x, 1, z - 0.06),
          v(x + 2.8, 1, z - 0.06),
          v(x + 2.8, 3.27, z - 0.06),
          v(x, 3.27, z - 0.06),
          i % 6 === 0 ? '#ac7957' : '#344579'
        )
        quad(
          v(x, 1, z - 0.09),
          v(x + 0.42, 1, z - 0.09),
          v(x + 2.62, 3.81, z - 0.09),
          v(x + 2.2, 3.81, z - 0.09),
          '#212745'
        )
      }
      side(at, -3.5, y + 0.24, 69, 0.13, tint, undefined, z - 0.04)
    }
    quad(v(left, 0), v(right, 0), v(right, 0, 5), v(left, 0, 5), '#151331')
    quad(v(left, 4.8), v(right, 4.8), v(right, 4.8, 5), v(left, 4.8, 5), '#674480')
    for (let i = -18; i <= 15; i += 3) lamp(at, i, y - 0.13, tint)
  }
  function platform(s, p, q) {
    const v = (p, x, h) => cross(p, x, h)
    quad(
      v(p, -19, 0),
      v(q, -19, 0),
      v(q, -19, 7),
      v(p, -19, 7),
      '#bac5ff',
      glass,
      [0.002, 0.38, 0.038, 0.47]
    )
    quad(v(p, -19, 0.28), v(q, -19, 0.28), v(q, -15.9, 0.28), v(p, -15.9, 0.28), '#3f4763')
    quad(v(p, -16.13, 0.29), v(q, -16.13, 0.29), v(q, -15.91, 0.29), v(p, -15.91, 0.29), gold)
    quad(v(p, -19, 7), v(q, -19, 7), v(q, -10, 8), v(p, -10, 8), '#282853')
    quad(v(p, -10, 7.97), v(q, -10, 7.97), v(q, -10, 8.15), v(p, -10, 8.15), cyan)
    if (s % 12 === 0) {
      side(p, -18, 0, 0.5, 7.12, '#17173b')
      side(p, -18, 2, 0.19, 4.6, cyan, undefined, -0.04)
      side(p, -14, 6.93, 8.5, 0.28, '#46437d')
      side(p, -14, 6.8, 5.24, 0.1, white)
      lamp(p, -11, 6.8, cyan)
    }
  }
  // Expressway edges have a reflective center rib and repeating direction
  // chevrons on the outer shoulder. The rail side stays low beside the train.
  function edge(p, q, k, s, branch, lane) {
    const x = p.w * k,
      z = q.w * k
    const col = branch ? (lane ? gold : cyan) : k > 0 ? plum : cyan
    function ribbon(u, y, r, h, c, m) {
      quad(
        cross(p, x + k * u, y),
        cross(p, x + k * r, h),
        cross(q, z + k * r, h),
        cross(q, z + k * u, y),
        c,
        m,
        m ? [0, 0.45, 1, 0.55] : undefined
      )
    }
    ribbon(-0.54, 0.035, -0.35, 0.035, '#a4bbec')
    ribbon(-0.3, 0.025, 0, 0.025, s % 8 ? '#454070' : '#28254f')
    ribbon(0, -1.6, 0, 0.31, '#211e40')
    ribbon(0, 0.31, 0.31, 0.31, '#a8a5c9')
    ribbon(0.18, 0.31, 0.18, 0.68, '#252548')
    ribbon(0.18, 0.68, 0.5, 0.68, '#b7c5f0')
    ribbon(0.14, 0.48, 0.14, 0.58, col)
    ribbon(0.12, 0.12, 0.12, 0.9, col, haloMat)
    ribbon(0.52, -1.65, 0.52, -0.19, '#282452')
    ribbon(0.525, -0.51, 0.525, -0.36, col)
    if (s % 12 === 0) {
      side(p, x + 0.1 * k, 0.48, 0.16, 0.58, '#1b1941')
      side(p, x + 0.1 * k, 0.92, 0.17, 0.15, white, undefined, -0.03)
    }
    const inside = branch && k === (lane ? -1 : 1) && (s < commit + 112 || s > rejoin - 112)
    if (!inside && s % 28 === 0 && !(s >= 2590 && s <= 3070) && (!lane || !branch)) guide(p, k, col)
    if (!inside && s % 12 === 0 && p.k * k < -0.005 && !(branch && !lane && s > 1720 && s < 1930)) {
      if (!lane) side(p, x + k * 0.38, 0.5, 0.13, 0.68, '#1d1a35')
      const v = (r, h, z = 0) =>
        lane && branch
          ? cross(p, x + k * (0.035 + r * 0.18 + z), h, z - r * 1.21)
          : cross(p, x + k * r, h, z)
      quad(v(0.05, 1.06), v(2.54, 1.06), v(2.54, 2.28), v(0.05, 2.28), '#100e2b')
      for (let j = 0.2; j < 2.4; j += 0.77) {
        for (const a of [-1, 1])
          quad(
            v(j, 1.67, -0.04),
            v(j + 0.36, 1.67, -0.04),
            v(j + 0.75, 1.67 + a * 0.52, -0.04),
            v(j + 0.38, 1.67 + a * 0.52, -0.04),
            branch ? col : '#ffedaf'
          )
      }
    }
  }

  // Low and close through Arcade, with intersecting ribs carrying the light.
  // Open sections let the driver watch passing cars on the upper deck.
  function arcade(s, p, q) {
    const covered = (s > 1420 && s < 1610) || (s > 1940 && s < 2170)
    for (const k of pair) {
      if (s < 1330 || s > 2310) continue
      const x = k * (p.w + 0.72),
        r = k * (q.w + 0.72)
      quad(
        cross(p, x, -0.48),
        cross(q, r, -0.48),
        cross(q, r, 2.58),
        cross(p, x, 2.58),
        '#805b5d',
        glass,
        [0.775, 0.23, 0.824, 0.27]
      )
      quad(
        cross(p, x - 0.06 * k, 0.36),
        cross(q, r - 0.06 * k, 0.36),
        cross(q, r - 0.06 * k, 1.12),
        cross(p, x - 0.06 * k, 1.12),
        '#44284f'
      )
      quad(
        cross(p, x - 0.08 * k, 0.78),
        cross(q, r - 0.08 * k, 0.78),
        cross(q, r - 0.08 * k, 0.99),
        cross(p, x - 0.08 * k, 0.99),
        '#bb715a'
      )
      quad(
        cross(p, x - 0.04 * k, 2.29),
        cross(q, r - 0.04 * k, 2.29),
        cross(q, r - 0.04 * k, 2.41),
        cross(p, x - 0.04 * k, 2.41),
        gold
      )
      if (s % 12 === 0) {
        side(p, x, 0.5, 0.42, 4.05, '#321f42')
        side(p, x, 2.18, 0.18, 2.16, gold, undefined, -0.07)
        lamp(p, x, 4.38, gold)
      }
      if (!covered) continue
      const v = (p, x, y) => cross(p, x * k, y)
      const col = s % 8 === 0 ? '#f8725f' : '#ffb55c'
      const u = 0.753 + (s % 16) * 0.015
      quad(
        v(p, p.w + 0.81, 2.28),
        v(p, p.w + 0.81, 2.65),
        v(q, q.w + 0.81, 2.65),
        v(q, q.w + 0.81, 2.28),
        '#713959'
      )
      quad(
        v(p, p.w + 0.84, 2.58),
        v(q, q.w + 0.84, 2.58),
        v(q, q.w + 0.84, 9),
        v(p, p.w + 0.84, 9),
        '#ffb28b',
        glass,
        [u, 0.34, u + 0.059, 0.45]
      )
      quad(
        v(p, p.w + 0.84, 9),
        v(q, q.w + 0.84, 9),
        v(q, 0, 9),
        v(p, 0, 9),
        '#af5676',
        glass,
        [0.52, 0.16, 0.58, 0.31]
      )
      const a = s % 8 === 0 ? p : q,
        b = a === p ? q : p
      quad(
        v(a, a.w + 0.53, 2.58),
        v(b, b.w + 0.53, 8.16),
        v(b, b.w + 0.53, 8.89),
        v(a, a.w + 0.53, 3.31),
        '#461d37'
      )
      quad(
        v(a, a.w + 0.48, 2.63),
        v(b, b.w + 0.48, 8.2),
        v(b, b.w + 0.48, 8.35),
        v(a, a.w + 0.48, 2.78),
        col
      )
      quad(
        v(p, p.w + 0.47, 8),
        v(q, q.w + 0.47, 8),
        v(q, q.w + 0.47, 8.22),
        v(p, p.w + 0.47, 8.22),
        gold
      )
      quad(
        v(p, p.w + 0.28, 2.66),
        v(q, q.w + 0.28, 2.66),
        v(q, q.w + 0.28, 3.94),
        v(p, p.w + 0.28, 3.94),
        gold,
        haloMat,
        [0.49, 0, 0.5, 0, 0.5, 0.49]
      )
      quad(
        v(p, p.w + 0.04, 7.12),
        v(q, q.w + 0.04, 7.12),
        v(q, 5.68, 8.93),
        v(p, 5.68, 8.93),
        '#401c3d'
      )
      quad(
        v(p, p.w + 0.01, 7.06),
        v(q, q.w + 0.01, 7.06),
        v(q, q.w + 0.01, 7.16),
        v(p, p.w + 0.01, 7.16),
        col
      )
      quad(v(p, 5.3, 8.92), v(q, 5.3, 8.92), v(q, 5.68, 8.92), v(p, 5.68, 8.92), gold)
      if (s % 16 === 0) {
        if (k === 1) {
          side(p, 0, 8.58, 14, 0.26, '#df9288')
          side(p, 0, 8.57, 7, 0.14, white, undefined, -0.04)
        }
        lamp(p, x, 7.94, gold)
      }
    }
  }
  // Meridian's semicircular supports wrap both the express and the road.
  // The rings lean toward the checkpoint over the water.
  function halo(p, major, front, tint) {
    const v = (a, r, z = 0) =>
      cross({ ...p, bank: 0 }, -3 + cos(a) * r, r * sin(a) - 1, z + front * sin(a))
    const n = 30
    for (let j = 0; j < n; j++) {
      const a = (j / n) * PI,
        b = ((j + 1) / n) * PI
      const band = (l, r, z, col) => quad(v(a, l, z), v(a, r, z), v(b, r, z), v(b, l, z), col)
      band(major, major + 1.1, 0, '#262651')
      band(major + 0.09, major + 0.39, -0.04, tint)
      band(major + 0.54, major + 0.61, -0.06, white)
      quad(v(a, major, 0), v(a, major, 1.9), v(b, major, 1.9), v(b, major, 0), '#504470')
      quad(
        v(a, major + 0.08, -0.1),
        v(a, major + 0.08, -0.05),
        v(b, major + 0.08, -0.05),
        v(b, major + 0.08, -0.1),
        white
      )
      if (j % 3 === 0) {
        const [x, y, z] = v(a, major - 0.1, -0.14)
        lamp({ x, y, z, a: p.a, bank: 0 }, 0, 0, tint)
      }
    }
  }
  function span(s, p, q) {
    const v = (p, x, y) => cross({ ...p, bank: 0 }, x, y)
    // The road rises into this clear view. Distant vertical strips break up
    // the reflection of the skyline without a second camera on mobile.
    for (const k of pair) {
      const c = k < 0 ? cyan : gold
      const x = k < 0 ? -20.5 : 14.5
      if (s % 16 === 0) {
        side(p, x, -41, 0.22, 43, '#574995')
        lamp(p, x, 2, c)
      }
      for (let j = 0; j < 4; j++) {
        const start = 22 + dice() * 36
        const end = start + 4 + dice() * 26,
          y = -28 + dice() * 0.25
        quad(
          v(p, start * k, y),
          v(p, end * k, y),
          v(q, end * k, y),
          v(q, start * k, y),
          dice() > 0.5 ? '#4e4888' : '#394577'
        )
      }
    }
    quad(v(p, -115, -29), v(p, 115, -29), v(q, 115, -29), v(q, -115, -29), '#2c2c65')
    if ((s - 2624) % 64 === 0) {
      halo(p, 17.5, 8, cyan)
      halo(q, 17.5, 8, plum)
    }
  }
  // The planetarium is visible from the final climb. Rotate the segmented
  // rings in world space so the ornament is volumetric in all replay shots.
  function observatory() {
    const p = path(4136)
    const orb = new THREE.Group()
    orb.name = 'Observatory'
    orb.position.set(...cross(p, 0, 26))
    const shiny = (color) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })
    const center = new THREE.Mesh(
      new THREE.IcosahedronGeometry(7, 1),
      new THREE.MeshPhongMaterial({
        color: '#571681',
        emissive: '#411473',
        specular: '#7be5ff',
        shininess: 17,
        flatShading: true,
      })
    )
    orb.add(center)
    for (let j = 0; j < 4; j++) {
      const r = new THREE.Mesh(
        new THREE.TorusGeometry(9 + 1.8 * j, j % 2 ? 0.24 : 0.42, 6, 64),
        shiny([cyan, gold, plum, white][j])
      )
      r.rotation.x = 0.5 + j * 0.78
      r.rotation.y = 0.44 - j * 0.38
      orb.add(r)
    }
    course.add(orb)
    course.userData.glass = (s, time, calm) => {
      orb.visible = s > 3570
      orb.rotation.y = calm ? 0.5 : time * 0.27
      orb.rotation.z = calm ? 0 : time * 0.09
    }
  }
  observatory()
  function overline(p, i) {
    const sky = i === 2
    const y = sky ? 7.1 : 6.58
    const w = sky ? 12.6 : 9.75
    for (const k of pair) {
      const x = k * (p.w + 0.33)
      const top = y + 1.73
      side(p, x, 0, 0.33, top, '#1d173e')
      side(p, x, 1.2, 0.08, top - 1.2, accents[i], undefined, -0.04)
      lamp(p, x, y, accents[i])
    }
    side(p, 0, y - 0.07, p.w * 2 + 1, 1.91, '#191432')
    plate(p, 0, y, w, 1.73, i, -0.07)
  }
  function columnClear(s, p) {
    for (let i = s - 60; i <= s + 60; i += 4) {
      const lower = path(i, 1)
      if (Math.hypot(p.x - lower.x, p.z - lower.z) < lower.w + 5) return false
    }
    return true
  }
  function dress(s, len, lane, p, q) {
    const branch = divided(s)
    if (stations.has(s)) portal(p, stations.get(s))
    if (s >= -76 && s < 126) platform(s, p, q)
    if (s === 112 || s === 420 || s === 3460 || s === 3648)
      concourse(p, s === 112 ? 17 : 14, s < 600 ? cyan : plum)
    if (s % 12 === 0 && !(s >= split && s < join && !branch)) {
      quad(
        cross(p, -0.08, 0.041),
        cross(p, 0.08, 0.041),
        cross(q, 0.08, 0.041),
        cross(q, -0.08, 0.041),
        '#d7e4fc'
      )
    }
    for (const k of pair) edge(p, q, k, s, branch, lane)
    // Close the underside of each ribbon. In the stacked portion the
    // underside of Skyway is visible from Arcade and from train-side replays.
    function bottom(x, y, tint) {
      quad(
        cross(p, p.w * x, -1.57),
        cross(p, p.w * y, -1.57),
        cross(q, q.w * y, -1.57),
        cross(q, q.w * x, -1.57),
        tint
      )
    }
    bottom(-1.08, 1.08, '#1b142d')
    if (branch && !lane)
      for (const k of pair) {
        quad(
          cross(p, p.w * 0.83 * k, -1.61),
          cross(p, p.w * 0.87 * k, -1.61),
          cross(q, q.w * 0.87 * k, -1.61),
          cross(q, q.w * 0.83 * k, -1.61),
          cyan
        )
      }
    if (branch && lane) arcade(s, p, q)
    if (!lane && s >= 2540 && s < 3072) span(s, p, q)
    if ((s === 1448 || s === 2180) && !lane) overline(p, 2)
    if ((s === 1452 || s === 2020) && lane) overline(p, 3)
    if (branch && !lane && s % 12 === 0) {
      const v = (p, x, y) => cross(p, p.w * x, y)
      quad(v(p, -1, -1.65), v(p, 1, -1.65), v(q, 1, -1.65), v(q, -1, -1.65), '#313161')
      quad(v(p, -0.76, -1.69), v(p, 0.76, -1.69), v(p, 0.76, -1.94), v(p, -0.76, -1.94), cyan)
    }
    if (s % 52 === 0 && (!branch || lane || columnClear(s, p))) {
      const base = { ...p, bank: 0 }
      side(base, 0, -66, 2.68, 64.48, '#211b48')
      const v = (x, h, z) => cross(base, x, h, z)
      for (const k of pair) {
        quad(
          v(k * 1.34, -66, 0),
          v(k * 1.34, -66, 1.7),
          v(k * 1.34, -1.55, 1.7),
          v(k * 1.34, -1.55, 0),
          '#302455'
        )
        quad(
          v(k * 1.35, -6.75, 0),
          v(k * 6, -1.48, 0),
          v(k * 4.8, -1.48, 0),
          v(k * 1.35, -5.5, 0),
          '#312662'
        )
        quad(
          v(k * 1.38, -26, 0.42),
          v(k * 1.38, -26, 0.67),
          v(k * 1.38, -2, 0.67),
          v(k * 1.38, -2, 0.42),
          cyan
        )
      }
    }
    for (const k of pair) {
      if (!lane && s % 48 === 0)
        tower(p, k, 72 + dice() * 42, 25 + dice() * 27, 34 + dice() * 104, true)
      if (branch && k !== (lane ? 1 : -1)) continue
      if (s >= 2520 && s < 3072) continue
      if (s % 24 === 0) {
        const x = (k < 0 ? 29 : 19) + dice() * 11
        const high = branch ? dice() * 54 - 10 : 12 + dice() * 67
        tower(p, k, x, 12 + dice() * 9, high, false)
      }
    }
  }
  return { dress }
}
