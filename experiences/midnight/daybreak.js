// Sunbreak. Keep the existing road survey and heading, and build out from
// the same banked edge the tyres follow. One set of batches per 144 metres.
window.buildDaybreak = function (scene, draw, sky) {
  const T = THREE
  const { sin, cos, PI, abs } = Math
  const { path, divided, tunnelStart, tunnelEnd, split, join, finish } = Pass
  const { quad, cross, side, strip, lamp, haloMat, material } = draw
  const { dice } = INK
  const light = SunbreakLight(sky)
  const pilot = CoastBeacon({ scene, at: 734, offset: -32, height: 0.8, scale: 0.64 })
  const keeper = CoastBeacon({ scene })
  // A flock crosses the opening high above the racing line. Each pair
  // of articulated wings shares one small mesh and a common thermal.
  const gulls = new T.BufferGeometry()
  const wing = new T.BufferAttribute(new Float32Array(9 * 4 * 9), 3).setUsage(T.DynamicDrawUsage)
  gulls.setAttribute('position', wing)
  const flight = new T.Mesh(
    gulls,
    new T.MeshBasicMaterial({ side: T.DoubleSide, color: '#462d4a' })
  )
  flight.name = 'Windward gulls'
  flight.frustumCulled = false
  scene.add(flight)
  function soar(s, t, calm) {
    flight.visible = s > 1230 && s < 1570
    if (!flight.visible) return
    const at = path(1498)
    const chord = Pass.clamp((s - 1230) / 340)
    const beat = calm ? 0 : t
    const across = calm ? -6 : 19 - 38 * chord
    flight.position.set(at.x, at.y + 26, at.z)
    flight.rotation.y = -at.a
    let index = 0
    for (let i = 0; i < 9; i++) {
      const x = across - 20 + i * 5.5,
        z = sin(i * 21) * 11 + i * 1.3
      const y = 3.5 * sin(i * 1.45) + 2.4 * cos(i * 4.3 + beat * 0.92) - x * 0.115
      const glide = sin(beat * 1.36 + i * 1.39) * 0.31
      const flap = 0.32 + sin(beat * 7.2 + i * 4) * 0.53 * (0.54 + 0.46 * sin(i + beat * 1.77))
      for (const k of [-1, 1]) {
        const rise = y + flap * 0.65 + k * glide
        wing.setXYZ(index++, x, y, z - 0.37)
        wing.setXYZ(index++, x + k * 0.92, rise, z - 0.26)
        wing.setXYZ(index++, x, y, z + 0.29)
        wing.setXYZ(index++, x + k * 0.92, rise, z - 0.26)
        wing.setXYZ(index++, x + k * 1.86, rise + flap - 0.49 + k * glide, z + 0.2)
        wing.setXYZ(index++, x, y, z + 0.29)
      }
    }
    wing.needsUpdate = true
  }
  const arctic = '#7aeeef',
    orange = '#ff9950',
    chalk = '#ffebbd',
    plum = '#332d4b'
  const words = [
    'SUNBREAK',
    'COAST  TUNNEL',
    '‹  RIDGE    /    SERVICE  ›',
    'SEA  BRIDGE',
    'LIGHTHOUSE',
    'SUNRISE  QUAY',
    '200 M',
    'FINISH',
  ]
  const signs = material(
    INK.surface(1024, 1024, (c, w) => {
      words.forEach((word, i) => {
        c.save()
        c.translate(0, i * 128)
        c.fillStyle = '#15203b'
        c.fillRect(0, 0, w, 128)
        c.lineWidth = 4
        c.strokeStyle = i === 1 ? arctic : orange
        c.strokeRect(6, 6, w - 12, 116)
        c.fillStyle = chalk
        c.textAlign = 'center'
        c.font = 'italic 1000 83px Arial'
        c.fillText(word, 560, 95, 816)
        if (i === 7) {
          for (let y = 0; y < 4; y++)
            for (let x = 0; x < 4; x++)
              if ((x + y) % 2) c.fillRect(26 + x * 23, 18 + y * 23, 23, 23)
        } else {
          c.fillStyle = i === 1 ? arctic : orange
          c.beginPath()
          c.arc(76, 65, 37, PI, 2 * PI)
          c.fill()
          for (let j = 0; j < 3; j++) c.fillRect(24 + j * 9, 71 + j * 10, 104 - j * 18, 5)
        }
        c.restore()
      })
    })
  )
  signs.name = 'Sunbreak wayfinding'
  const gates = new Map([
    [44, 0],
    [784, 1],
    [1676, 2],
    [1784, 2],
    [2424, 3],
    [3112, 5],
    [4000, 6],
    [finish, 7],
  ])
  function panel(p, n) {
    const x = p.w + 0.48,
      width = n === 2 ? 7.25 : 6.7
    for (const k of [-1, 1]) {
      side(p, k * x, -1, 0.52, 9.2, plum)
      side(p, k * (x - 0.18), 1, 0.083, 5.6, n === 1 ? arctic : orange, undefined, -0.04)
      lamp(p, k * (x - 0.17), 6.64, n === 1 ? arctic : orange)
    }
    side(p, 0, 6.32, x * 2 + 0.8, 1.91, plum)
    quad(
      ...[
        [-width, 6.39],
        [width, 6.39],
        [width, 8.13],
        [-width, 8.13],
      ].map(([u, v]) => cross(p, u, v, -0.04)),
      '#fff',
      signs,
      [0, (7 - n) / 8, 1, (8 - n) / 8]
    )
    if (n === 7) {
      for (let j = 0; j < 20; j++)
        for (let k = 0; k < 2; k++)
          sideFloor(p, -7.5 + j * 0.75, 0.024, k * 0.75, 0.76, 0.77, (j + k) % 2 ? chalk : plum)
    }
  }
  function sideFloor(p, x, y, z, w, d, col) {
    quad(
      cross(p, x, y, z),
      cross(p, x + w, y, z),
      cross(p, x + w, y, z + d),
      cross(p, x, y, z + d),
      col
    )
  }
  const arrow = material(INK.sign('❯  ❯  ❯', chalk, '#24233b', 480))
  function bend(p, k) {
    const x = k * (p.w + 1.69)
    side(p, x, 0.12, 0.15, 1.49, plum)
    quad(
      ...[
        [-1.57, 1.34],
        [1.57, 1.34],
        [1.57, 2.44],
        [-1.57, 2.44],
      ].map(([u, v]) => cross(p, x - k * u, v, -0.08)),
      '#fff',
      arrow
    )
  }
  // Deep blue stone and the oxidised copper lining of the barrel vault.
  const arch = Array.from({ length: 15 }, (_, i) => [
    8.22 * cos((i * PI) / 14),
    3.07 + 6.39 * sin((i * PI) / 14),
  ])
  function tube(p, q, s) {
    const opening = Pass.clamp((s - 1260) / 76)
    const rib = s % 20 === 0
    const edge = s === tunnelStart || s === tunnelEnd - 4
    const flare = s >= 1292
    const brace = (u, v, y) => cross(p, u[0] * v, u[1] * v, y)
    for (let j = 0; j < 14; j++) {
      const a = arch[j],
        b = arch[j + 1]
      const color = ['#293348', '#202d44', '#111c32', '#182137', '#282543', '#192039', '#362e43']
      const paint = color[Math.min(j, 13 - j)]
      quad(
        cross(p, ...a),
        cross(p, ...b),
        cross(q, ...b),
        cross(q, ...a),
        flare ? (s % 8 ? '#70495a' : '#a6604e') : paint
      )
      if (rib || edge) {
        const trim = edge ? 1.52 : 1.018
        quad(
          brace(a, 0.978, -0.06),
          brace(b, 0.978, -0.06),
          brace(b, trim, -0.06),
          brace(a, trim, -0.06),
          edge ? '#1f2030' : '#457085'
        )
        quad(
          brace(a, 0.978, -0.06),
          brace(b, 0.978, -0.06),
          brace(b, 0.978, 0.35),
          brace(a, 0.978, 0.35),
          edge ? orange : '#22223b'
        )
      }
      if (j === 2 || j === 11) {
        const c = flare ? '#ffe8a2' : j === 2 ? '#ffbe74' : '#7ff4ff'
        const a2 = a.map((n, i) => n * 0.78 + b[i] * 0.22)
        quad(
          brace(a, 0.97, 0),
          brace(a2, 0.97, 0),
          cross(q, a2[0] * 0.97, a2[1] * 0.97),
          cross(q, a[0] * 0.97, a[1] * 0.97),
          c
        )
        if (rib) lamp(p, a[0] * 0.958, a[1] * 0.968, c)
      }
    }
    for (const k of [-1, 1]) {
      const col = flare ? '#ffdc81' : k < 0 ? arctic : orange
      strip(p, q, k * 8.22, -0.6, 0, 3.69, s % 16 ? '#2d334b' : '#333858')
      strip(p, q, k * 8.19, 1.1, 0, 0.61, '#17192e')
      strip(p, q, k * 8.15, 1.47, 0, 0.079, col)
      strip(p, q, k * 8.15, 2.82, 0, 0.072, col)
      if (rib || flare) {
        side(p, k * 8.02, 1.07, 0.27, 1.88, plum)
        side(p, k * 7.92, 1.44, 0.08, 1.49, col, undefined, -0.02)
      }
      if (s % 16 === 0 && Math.sign(p.k) === -k && abs(p.k) > 0.005) {
        const v = (y, z) => cross(p, k * 7.83, y, z)
        for (const i of [0, 1, 2]) {
          const h = i * 1.34
          quad(v(2, h), v(2.28, h + 0.52), v(2.28, h + 0.84), v(2, h + 0.32), chalk)
          quad(v(2.55, h), v(2.28, h + 0.52), v(2.28, h + 0.84), v(2.55, h + 0.32), chalk)
        }
      }
    }
    if (opening > 0) strip(p, q, -7.36, 0.032, 14.72, 0, '#ffa147', haloMat, 0.19, 0.21)
    if (s % 24 === 0) {
      side(p, 0, 8.95, 3.64, 0.11, '#ffe8b8')
      side(p, 0, 7.9, 6.12, 2.19, '#ff9e50', haloMat, -0.04)
    }
  }

  // Stepped basalt with a different sunward face and heather on its brow.
  function cliff(p, q, s, k, h) {
    function face(v, a) {
      const top = h * (0.81 + 0.15 * sin(a * 0.058) + 0.18 * cos(a * 0.123) + 0.11 * sin(a * 0.23))
      const out = cos(a * 0.081) * 1.25
      return [
        [9.8, -276],
        [9.3, -3],
        [10.8 + out, top * 0.43],
        [12.9 + out, top * 0.47],
        [13.4 + out, top * 0.86],
        [16 + out, top],
        [24 + out, top * 0.97],
        [27, -276],
      ].map(([x, y]) => cross(v, x * k, y))
    }
    const a = face(p, s),
      b = face(q, s + 4)
    const early = s < 1340
    const shades = early
      ? ['#171a35', '#303052', '#454362', '#252843', '#39415d', '#25465b', '#181b37']
      : ['#5d4056', '#86525a', '#ec8b60', '#684459', '#aa5a50', '#927051', '#45304c']
    for (let j = 0; j < 7; j++) {
      const alternate = j === 1 || j === 3
      const color = shades[j]
      if (alternate) {
        quad(a[j], a[j + 1], b[j + 1], b[j + 1], color)
        quad(a[j], b[j + 1], b[j], b[j], s % 12 ? color : shades[j - 1])
      } else quad(a[j], a[j + 1], b[j + 1], b[j], color)
    }
    if (s % 12 === 0) cypress(p, k * 17, h * 0.56 - 2, 5.9 + dice() * 6.8, early)
    if (!early && s % 8 === 0) cypress(p, k * 11.6, 0, 1.7 + dice() * 2.8, false)
  }
  function cypress(p, x, y, h, early) {
    const spire = [
      [0, 0.24],
      [0.13, 0.69],
      [0.5, 0.81],
      [0.77, 0.54],
      [1, 0],
    ]
    for (let j = 0; j < 4; j++) {
      const [a, w] = spire[j],
        [b, v] = spire[j + 1]
      const q = (k, r, z) => cross(p, x + r - 0.38 * k, y + k * h, z)
      for (const k of [-1, 1]) {
        quad(
          q(a, k * w, 0),
          q(b, k * v, 0),
          q(b, 0, -v),
          q(a, 0, -w),
          early ? (k < 0 ? '#18203e' : '#131532') : k < 0 ? '#536142' : '#2c3b46'
        )
      }
    }
  }
  // Coastal cottages, with roofs stepping back up the slope from the quay.
  function house(p, k, x, y, w, h) {
    const v = (a, b, z) => cross(p, k * (x + a), y + b, z)
    const dark = dice() < 0.37
    const color = dark ? '#de876e' : '#ffcf9d'
    const wall = dark ? '#80505c' : '#ad676b'
    quad(v(0, -32, -w), v(w * 1.6, -32, -w), v(w * 1.6, h, -w), v(0, h, -w), wall)
    quad(v(0, -32, -w), v(0, -32, w), v(0, h, w), v(0, h, -w), color)
    quad(
      v(-0.14, h, -w - 0.2),
      v(-0.14, h, w + 0.2),
      v(w * 0.76, h + 1.4, w + 0.2),
      v(w * 0.76, h + 1.4, -w - 0.2),
      '#bc5346'
    )
    quad(
      v(-0.14, h, -w - 0.2),
      v(w * 1.72, h, -w - 0.2),
      v(w * 0.76, h + 1.4, -w - 0.2),
      v(w * 0.76, h + 1.4, -w - 0.2),
      '#713849'
    )
    for (let j = 0; j < 2; j++) {
      const top = h - 1 - j * 2.62
      for (let i = -1; i <= 1; i++) {
        const z = i * w * 0.56
        const tint = dice() < 0.43 ? '#fff598' : '#3d3854'
        quad(
          v(-0.055, top, z - 0.59),
          v(-0.055, top, z + 0.59),
          v(-0.055, top - 1.3, z + 0.59),
          v(-0.055, top - 1.3, z - 0.59),
          tint
        )
        quad(
          v(-0.125, top - 1.39, z - 0.84),
          v(-0.125, top - 1.39, z + 0.84),
          v(-0.125, top - 1.26, z + 0.84),
          v(-0.125, top - 1.26, z - 0.84),
          chalk
        )
      }
      side(p, k * (x + w * 0.63), y + top - 1.4, w * 0.65, 1.3, plum, undefined, -w - 0.05)
      for (const step of [0.1, 0.37, 0.64])
        side(
          p,
          k * (x + w * (0.35 + step)),
          y + top - 1.45,
          0.09,
          1.54,
          color,
          undefined,
          -w - 0.09
        )
      const u = top - 1.44
      quad(v(-0.95, u, -w), v(-0.95, u, w), v(0.1, u, w), v(0.1, u, -w), chalk)
      for (const dy of [-0.17, 0.67])
        quad(
          v(-0.94, u + dy, -w),
          v(-0.94, u + dy, w),
          v(-0.94, u + dy + 0.12, w),
          v(-0.94, u + dy + 0.12, -w),
          wall
        )
      for (let f = -w; f <= w; f += 0.72)
        quad(
          v(-0.96, u, f),
          v(-0.96, u, f + 0.06),
          v(-0.96, u + 0.72, f + 0.06),
          v(-0.96, u + 0.72, f),
          plum
        )
    }
    side(p, k * (x + w * 0.5), y + h, 0.9, 1.85, wall)
  }
  function bridge(s, p, q, k) {
    const edge = p.w + 1.32
    const u = k * edge
    const rise = (z) => 3.8 + 21 * ((z - 2512) / 88) ** 2
    const y = rise(s),
      z = rise(s + 4)
    quad(cross(p, u, y), cross(q, u, z), cross(q, u, z + 0.28), cross(p, u, y + 0.28), '#eb7651')
    side(p, u, -0.75, 0.096, y + 0.75, '#653c55')
    strip(p, q, u, -0.83, 0, 0.59, '#943952')
    if (s === 2424 || s === 2600) {
      side(p, u, -45, 1.96, 73, '#723248')
      side(p, u - k * 0.64, 1, 0.36, 26, orange, undefined, -0.1)
      lamp(p, u, 28, orange)
      if (k === 1)
        for (const j of [16, 22]) {
          side(p, 0, j, u * 2, 1.21, '#8b4054')
          side(p, 0, j + 1.18, u * 2, 0.13, orange, undefined, -0.08)
        }
    }
  }
  function sloop(p, x, tint) {
    const v = (u, y, z = 0) => [
      p.x + cos(p.a) * (x + u) + sin(p.a) * z,
      y - 257,
      p.z + sin(p.a) * (x + u) - cos(p.a) * z,
    ]
    const mast = 24 + dice() * 14
    quad(v(-13, 2), v(11, 2.4), v(8, -0.6), v(-10, -0.5), '#493951')
    quad(v(-13, 2), v(11, 2.4), v(10, 3), v(-12, 2.6), chalk)
    quad(v(-0.1, 2), v(0.16, 2), v(0.16, mast), v(-0.1, mast), plum)
    const tip = v(0.31, mast - 1)
    quad(v(0.32, 5), v(6, 5.5, -1.4), tip, tip, chalk)
    quad(v(6, 5.5, -1.4), v(11, 5), tip, tip, tint)
    quad(v(-0.33, 5), v(-11, 4.2), v(-0.33, mast * 0.82), v(-0.33, mast * 0.82), '#ffdfaf')
    quad(v(0, mast), v(-3, mast - 0.87), v(0, mast - 1.2), v(0, mast - 1.2), '#f65720')
    quad(v(-23, 0.2), v(28, 0.2), v(17, 0.035, -3), v(-16, 0.035, -2), '#e7c396')
  }
  // An open barrier leaves a strip of water visible below the horizon.
  function dress(s, len, lane, p, q) {
    const branch = divided(s)
    const fork = s >= split && s < join
    const tunnel = s >= tunnelStart && s < tunnelEnd
    const night = s < tunnelEnd
    const spans = s >= 2424 && s < 2604
    if (!lane && gates.has(s)) panel(p, gates.get(s))
    if (s === 3956 || s === 4076 || s === 4204 || s === 4364)
      sloop(p, s === 4076 ? -71 : -108, s === 4204 ? orange : '#e8b188')
    if (s % 12 === 0 && !fork) strip(p, q, -0.067, 0.033, 0.134, 0, night ? '#b6c6c7' : '#fbe1c0')
    if (tunnel) tube(p, q, s)
    for (const k of [-1, 1]) {
      const x = p.w * k
      const tint = night ? (k < 0 ? arctic : orange) : lane ? orange : chalk
      const outer = !branch || k === (lane ? 1 : -1)
      strip(p, q, x - 0.55 * k, 0.027, 0.14 * k, 0, tint)
      strip(p, q, x - k * 0.29, 0.018, k * 0.32, 0, s % 8 ? (night ? '#5d6076' : '#a34e46') : chalk)
      strip(p, q, x, -1.24, 0, 1.51, night ? '#26304b' : '#594354')
      strip(p, q, x, 0.27, 0.26 * k, 0, night ? '#8da4c0' : '#e8ad80')
      strip(p, q, x, 0.65, 0, 0.18, night ? '#385172' : '#734c52')
      strip(p, q, x, 0.83, 0.18 * k, 0.04, tint)
      if (s % 8 === 0) {
        side(p, x, 0.21, 0.13, 0.74, plum)
        side(p, x, 0.96, 0.14, 0.19, tint)
      }
      if (tunnel) continue
      if (!outer) continue
      if (s % 16 === 0 && k === -Math.sign(p.k) && abs(p.k) > 0.006) bend(p, k)
      if (spans) bridge(s, p, q, k)
      if (s < tunnelStart && k > 0)
        cliff(p, q, s, k, 12 + 7 * sin(s * 0.018) + 14 * Pass.clamp((s - 716) / 100))
      if (s >= 772 && s < tunnelStart && k < 0) cliff(p, q, s, k, 3 + (s - 772) * 0.34)
      if (k === -1 && branch && !lane && s > 1920 && s < 2296) cliff(p, q, s, k, 15)
      if (s > 2648 && s < 2956 && k === 1) cliff(p, q, s, k, 6.5 + 3.5 * cos(s * 0.05))
      if (s >= 3032 && s < 3472 && k > 0) cliff(p, q, s, k, 12)
      if (s >= 3472 && s < 4232 && k === 1) {
        strip(p, q, x + 0.18, -0.47, 31, 0, '#a86259')
        strip(p, q, x + 0.21, -100, 0, 99.61, '#644155')
        strip(p, q, x + 0.2, -3.8, 0, 0.49, '#b26d54')
        strip(p, q, x + 0.2, -1.14, 0, 0.3, '#ca8560')
        strip(p, q, 37, -118, 0, 124, '#79516a')
        strip(p, q, 42, -100, 0, 116, '#76435b')
        if (s % 12 === 0) cypress(p, 10.05, -1, 4 + dice() * 5, false)
        if (s % 16 === 0) house(p, k, 12 + dice() * 5, 1, 4.5 + dice() * 2, 3.5 + dice() * 7)
        if (s % 24 === 0) house(p, k, 26 + dice() * 7, 9, 7 + dice() * 2, 5 + dice() * 12)
      }
      if (s % 40 === 0) {
        side(p, k * (p.w - 1.82), -274, 1.5, 273.47, '#493148')
        side(p, k * (p.w - 1.82), -4, 2.65, 3.14, '#675064')
      }
      if ((night || s > 3460 || fork) && s % 36 === 0 && (!fork || branch)) {
        const edge = x + k * 0.64
        side(p, edge, -0.26, 0.134, 6.5, plum)
        side(p, edge - k * 0.61, 6.16, 1.56, 0.114, plum)
        side(p, edge - k, 6.05, 0.91, 0.11, chalk)
        if (night) lamp(p, edge - k, 5.94, '#ffd29a')
      }
    }
  }
  scene.userData.coast = {
    reset: light.reset,
    frame(s, t, calm, rig) {
      const value = light.frame(s, t, calm, rig)
      soar(s, t, calm)
      pilot(s, t, calm, value)
      keeper(s, t, calm, value)
    },
  }
  return { dress, deck: () => light.deck }
}
