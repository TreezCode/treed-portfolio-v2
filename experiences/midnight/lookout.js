// Sable Pass after the last race. The far shore is painted once on a curved
// cyclorama. The overlook, guard rail and bridge have their own parallax.
window.MidnightLookout = function (scene) {
  const T = THREE
  const { sin, cos, PI, abs, max, min, floor, exp } = Math
  const { surface, grad, halo, disk } = INK
  const group = new T.Group()
  group.name = 'Sable overlook'
  scene.add(group)
  let seed = 1203
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const pick = (colors) => colors[floor(rand() * colors.length)]
  const blue = '#8deaff',
    amber = '#ffc277',
    coral = '#ff707d'
  const windows = ['#ffb971', '#ffde94', '#e7c7ec', '#7cb9f5', '#b5ebff']
  const night = surface(4096, 1280, (c, w, h) => {
    const water = 873,
      centre = w / 2
    c.fillStyle = grad(c, 397, 874, [
      '#04071c',
      '#0c1540',
      '#222966',
      '#5c4692',
      '#c06194',
      '#ffad76',
    ])
    c.fillRect(0, 0, w, h)
    // A fine band of interstellar dust rises behind the moon.
    c.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 1200; i++) {
      const x = rand() * w
      const y = 574 + 92 * sin(x * 0.0042) + 0.19 * (x - centre) + (rand() + rand() - 1) * 164
      halo(c, x, y, 5 + rand() * 83, pick(['#3622a513', '#20499a16', '#8739810a']))
    }
    for (let i = 0; i < 12000; i++) {
      const x = w * rand(),
        y =
          i < 5000
            ? rand() * 760
            : 574 + 92 * sin(x * 0.0042) + 0.19 * (x - centre) + (rand() + rand() - 1) * 167
      c.globalAlpha = 0.22 + 0.7 * rand()
      const col = pick(windows)
      const r = i % 179 === 0 ? 1.48 : 0.23 + rand() * 0.67
      disk(c, x, y, r, col)
      if (r > 1) {
        halo(c, x, y, 12, col + 'a6')
        c.fillStyle = col
        c.fillRect(x - 0.33, y - 6, 0.66, 12)
        c.fillRect(x - 4, y - 0.33, 8, 0.66)
      }
    }
    c.globalAlpha = 1
    const moonX = centre - 133,
      moonY = 668
    halo(c, moonX, moonY, 212, '#ffa45683')
    halo(c, moonX, moonY, 83, '#ffe09b99')
    c.globalCompositeOperation = 'source-over'
    c.save()
    c.translate(moonX, moonY)
    c.rotate(-0.52)
    disk(c, 0, 0, 49, '#ffedb8')
    c.shadowColor = '#ffcf74'
    c.shadowBlur = 14
    disk(c, 0, 0, 49, '#fff7cf')
    c.shadowBlur = 0
    c.beginPath()
    c.arc(0, 0, 49, 0, 2 * PI)
    c.clip()
    disk(c, 21, -8, 49, '#3d3576')
    halo(c, -5, 13, 58, '#ffb59156')
    c.restore()
    for (let i = 0; i < 190; i++) {
      const x = rand() * w,
        y = 682 + rand() * 154
      c.save()
      c.translate(x, y)
      c.scale(8, 0.43)
      halo(c, 0, 0, 8 + rand() * 36, pick(['#ffb37629', '#be5e9236', '#291e5b42']))
      c.restore()
    }
    // Several broken ridges with a valley under the main span. Warm facets
    // face the last light above the far shoreline.
    for (let i = 0; i < 4; i++) {
      const outline = []
      let jitter = 0
      for (let x = -2; x < w + 6; x += 3) {
        const u = x - centre + i * 137
        const amp = 0.36 + 0.65 * min(1, abs(x - centre + 148) / 450)
        jitter = 0.84 * jitter + 9 * (rand() - 0.5)
        const y =
          784 +
          i * 24 -
          amp * (72 + 46 * cos(0.0101 * u) + 35 * cos(0.018 * u) + 14 * sin(0.065 * u) + jitter)
        outline.push([x, y])
      }
      const front = ['#835083', '#563e78', '#323364', '#1d244c'][i]
      c.fillStyle = grad(c, 634 + i * 33, water, [front, front, '#ba6797'])
      c.beginPath()
      c.moveTo(0, water)
      for (const [x, y] of outline) c.lineTo(x, y)
      c.lineTo(w, water)
      c.fill()
      c.save()
      c.clip()
      c.fillStyle = '#f5a08731'
      for (let j = 1; j < outline.length; j++) {
        const [x, y] = outline[j],
          [l, v] = outline[j - 1]
        if ((y - v) * Math.sign(moonX - x) < 0) continue
        c.beginPath()
        c.moveTo(l, v)
        c.lineTo(x, y)
        c.lineTo(x + 10, y + rand() * 38)
        c.fill()
      }
      c.restore()
    }
    // Three neighbourhoods. The central gap frames the bridge and keeps
    // the distant windows from competing with the cars.
    for (let layer = 0; layer < 3; layer++) {
      const base = water - 24 + 12 * layer
      for (let x = 0; x < w; ) {
        const breadth = 6 + floor(rand() * (10 + layer * 7))
        const cluster = max(
          ...[1380, 1650, 2310, 2630, 3070].map((k) => exp(-((x - k) ** 2) / 10500))
        )
        const height = floor(7 + rand() * (40 + cluster * 117)) * (1 - 0.22 * layer)
        const y = base - height
        c.fillStyle = ['#373067', '#222555', '#111841'][layer]
        c.fillRect(x, y, breadth, height + 1)
        c.fillRect(x + 2, y - 4, breadth * 0.56, 5)
        c.fillStyle = '#0e15384d'
        c.fillRect(x, y, breadth * 0.21, height)
        let tint = pick(windows)
        const band = rand() > 0.72
        for (let row = y + 3; row < base; row += 4) {
          if (rand() < 0.24) continue
          if (rand() < 0.2) tint = pick(windows)
          c.fillStyle = tint
          c.globalAlpha = 0.24 + rand() * 0.68
          if (band) c.fillRect(x + 1, row, breadth - 3, 1.2)
          else
            for (let dx = 1; dx < breadth - 3; dx += 3.5)
              if (rand() < 0.6) c.fillRect(x + dx, row, 1.7, 1.7)
        }
        c.globalAlpha = 1
        if (height > 74 && rand() > 0.48) {
          const accent = pick([coral, blue, amber])
          c.fillStyle = accent
          c.fillRect(x + 1, y, breadth - 2, 2)
          c.fillRect(x + 3, y, 1.18, height * 0.71)
          c.fillRect(x + 4, y - 18, 1, 18)
          halo(c, x + 4, y - 17, 10, accent + '8a')
          disk(c, x + 4, y - 17, 1.5, '#ffffe6')
        }
        x += breadth - 1
      }
    }
    c.globalCompositeOperation = 'lighter'
    for (let x = 0; x < w; x += 4 + rand() * 8) {
      const col = pick([coral, blue, amber, amber]),
        y = water - rand() * 12
      halo(c, x, y, 8 + rand() * 17, col + '49')
      disk(c, x, y, 1.5, col)
      if (rand() < 0.15) halo(c, x, y, 38, col + '45')
    }
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = grad(c, water, water + 164, ['#3c4382', '#192c5d', '#0d1638', '#060d22'])
    c.fillRect(0, water, w, h - water)
    for (let i = 0; i < 161; i++) {
      c.globalAlpha = (0.92 - 0.0047 * i) * (0.55 + rand() * 0.45)
      const offset = (rand() - 0.5) * (i * 0.45 + 6)
      c.drawImage(c.canvas, 0, water - 1 - floor(i * 0.73), w, 1, offset, water + i, w, 1)
    }
    c.globalAlpha = 1
    for (let i = 0; i < 2800; i++) {
      c.fillStyle = pick(['#7cbfff48', '#fdb26b4f', '#fa677e44'])
      c.fillRect(rand() * w, water + rand() ** 2 * 132, rand() * 19, 1)
    }
  })
  night.repeat.x = -1
  const panorama = new T.Mesh(
    new T.CylinderGeometry(535, 535, 668.75, 154, 1, true, PI - 2, 4),
    new T.MeshBasicMaterial({ map: night, side: T.BackSide, depthWrite: false })
  )
  panorama.position.y = ((850 - 640) * 535) / 1024
  panorama.renderOrder = -120
  panorama.name = 'Sable valley'
  group.add(panorama)
  const dome = new T.Mesh(
    new T.SphereGeometry(790, 12, 8),
    new T.MeshBasicMaterial({ color: '#04071c', side: T.BackSide, depthWrite: false })
  )
  dome.renderOrder = -121
  group.add(dome)

  const vertices = [],
    colors = [],
    indices = [],
    color = new T.Color()
  function quad(a, b, c, d, tint) {
    const i = vertices.length / 3
    color.set(tint)
    for (const p of [a, b, c, d]) {
      vertices.push(...p)
      colors.push(color.r, color.g, color.b)
    }
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  function bar(x, y, z, w, h, tint) {
    quad([x - w / 2, y, z], [x + w / 2, y, z], [x + w / 2, y + h, z], [x - w / 2, y + h, z], tint)
  }
  function cable(a, b, tint, diameter) {
    quad(a, b, [b[0], b[1] + diameter, b[2]], [a[0], a[1] + diameter, a[2]], tint)
  }
  const glowMat = new Map()
  function haloAt(x, y, z, w, h, col) {
    if (!glowMat.has(col))
      glowMat.set(
        col,
        new T.SpriteMaterial({
          map: INK.glow,
          color: col,
          blending: T.AdditiveBlending,
          depthWrite: false,
          transparent: true,
          opacity: 0.87,
        })
      )
    const bulb = new T.Sprite(glowMat.get(col))
    bulb.position.set(x, y, z)
    bulb.scale.set(w, h, 1)
    group.add(bulb)
    return bulb
  }
  const deck = (x, y = 0, z = 0) => [x - 15, -2.06 + y, -119 + x * 0.18 + z]
  for (let i = -80; i < 80; i++) {
    const arch = (x) =>
      abs(x) < 28 ? 1.4 + 12.4 * (x / 28) ** 2 : 1.4 + 12.4 * ((abs(x) - 75) / 47) ** 2
    const y = arch(i),
      next = arch(i + 1)
    for (const z of [-5, 0]) {
      cable(deck(i, y, z), deck(i + 1, next, z), z ? '#64a2c7' : amber, 0.144)
      if (i % 2 === 0) bar(...deck(i, 0, z), 0.083, y, z ? '#516097' : '#86b1dc')
    }
    if (i % 2 === 0) bar(...deck(i, 0), 0.23, 0.23, '#fff5b4')
  }
  cable(deck(-490, -1), deck(490, -1), '#101630', 1)
  cable(deck(-490, -0.08), deck(490, -0.08), '#ffe1a3', 0.147)
  for (let i = -265; i <= 265; i += 13) {
    if (abs(i) > 72) {
      bar(...deck(i, -17), 1.23, 17, '#191831')
      bar(...deck(i, 0), 0.23, 1.5, '#171738')
      bar(...deck(i, 1.5), 0.71, 0.25, '#ffe3a4')
    }
  }
  for (const x of [-28, 28]) {
    for (const z of [-5, 0]) {
      bar(...deck(x, -8, z), 1.25, 24, '#131938')
      bar(...deck(x - 0.46, -2, z + 0.08), 0.17, 17, blue)
      bar(...deck(x, 15.1, z + 0.15), 1.32, 0.33, blue)
    }
    haloAt(...deck(x, 16, 0.21), 4.2, 4.2, coral)
    bar(...deck(x, 15.85, 0.25), 0.43, 0.32, '#ff6452')
    for (const y of [5, 12, 15]) cable(deck(x, y, -5), deck(x, y), '#9abddd', 0.25)
  }
  const passing = Array.from({ length: 6 }, (_, i) =>
    haloAt(...deck(i), 1.9, 0.65, i % 2 ? blue : amber)
  )
  // Rail, reflector studs and bollards sit clear of the headlight cones.
  for (const [y, h, tint] of [
    [0, 0.17, '#22233a'],
    [0.17, 0.045, '#bfb2c7'],
    [0.48, 0.044, '#495473'],
    [0.71, 0.075, '#101831'],
    [0.785, 0.024, '#748ab0'],
  ])
    bar(0, y, -5.8, 152, h, tint)
  for (let x = -61; x <= 61; x += 2) {
    bar(x, 0, -5.76, 0.095, 0.826, '#111530')
    bar(x - 0.037, 0, -5.754, 0.013, 0.814, '#526386')
    bar(x, 0.54, -5.739, 0.075, 0.111, x < 0 ? amber : blue)
  }
  for (const k of [-1, 1]) {
    const x = 5.94 * k,
      tint = k === 1 ? blue : amber
    bar(x, 0, -4.95, 0.23, 1.05, '#14172a')
    bar(x, 0.74, -4.92, 0.193, 0.15, tint)
    haloAt(x, 0.815, -4.88, 1.87, 1.51, tint)
    haloAt(x, 0.815, -4.88, 2.04, 0.22, tint)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  group.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
  const ground = surface(1536, 1280, (c, w, h) => {
    c.fillStyle = grad(c, 0, h, ['#151929', '#363258', '#24213a', '#111127', '#0a0b1f'])
    c.fillRect(0, 0, w, h)
    for (let x = 60; x < w; x += 34 + rand() * 57) {
      c.save()
      c.translate(x, 93 + rand() * 95)
      c.scale(0.12, 2.95)
      halo(c, 0, 0, 73 + rand() * 158, pick(['#83aff237', '#ff9c851f', '#ffbd8036']))
      c.restore()
    }
    for (let i = 0; i < 46000; i++) {
      c.fillStyle = pick(['#b0daff23', '#9fadff16', '#09092068', '#03072473'])
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 7, 0.65 + rand() * 1.5)
    }
    for (let x = 48; x < w; x += 240) {
      c.fillStyle = '#bdc3d347'
      c.fillRect(x - 2, 155, 4, 412)
      c.fillRect(x - 2, 154, 240, 4)
    }
    // Rain pools in the pitted asphalt. Break up each streak of reflected
    // light with small sideways ripples, shortest beside the rail.
    for (let y = 0; y < h; y++) {
      const drift = sin(y * 0.11) * 1.6 + sin(y * 0.56) * 1.8 + (rand() - 0.5) * 15
      c.globalAlpha = 0.45
      c.drawImage(c.canvas, 0, y, w, 1, drift, y, w, 1)
      if (y > 486 || rand() < 0.31) continue
      for (const side of [-1, 1]) {
        c.globalAlpha = (1 - y / 486) * rand() * 0.85
        c.fillStyle = side < 0 ? amber : blue
        c.fillRect(768 + side * 380 + drift + rand() * 26 - 19, y, rand() * 11 + 2, 0.92)
      }
    }
    c.globalAlpha = 1
  })
  ground.repeat.x = 5
  const road = new T.Mesh(new T.PlaneGeometry(120, 20), new T.MeshBasicMaterial({ map: ground }))
  road.position.set(0, -0.004, 4.2)
  road.rotation.x = -PI / 2
  group.add(road)
  function frame(t, calm) {
    const now = calm ? 0 : t
    for (let i = 0; i < passing.length; i++) {
      const x = (((now * 4.9 + 31 * i + 198) % 145) - 72.5) * (i % 2 ? 1 : -1)
      passing[i].position.set(...deck(x, 0.25, 0.15))
    }
  }
  frame(0, true)
  return { group, frame }
}
