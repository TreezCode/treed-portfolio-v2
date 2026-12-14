// Road ribbons and buildings are merged into short sectors, culled as a group.
window.buildPass = function buildPass(scene) {
  const T = THREE,
    { PI, abs, sin, cos } = Math,
    { path, split, join, finish, commit, rejoin, divided, track } = Pass,
    { dice, sign } = INK
  delete scene.userData.harbor
  delete scene.userData.blackpine
  delete scene.userData.glass
  delete scene.userData.coast
  const district = window.Club.tracks[track]
  const palette = [
    ['#ff7981', '#77caff', '#c681f0', '#abcfeb', '#d56da0'],
    ['#5fddba', '#bcff78', '#8de2ff', '#7fffd5', '#96dbef'],
    ['#ff6965', '#19ffe3', '#fd8760', '#39edee', '#ffaa6b'],
    ['#c685ff', '#69ecff', '#86ccfe', '#a4deff', '#ff91de'],
    ['#ffaa66', '#fcde89', '#ffa15f', '#ffe599', '#fb867c'],
  ][track]
  const name = (n) => district.zones[n].toUpperCase()
  const harbor = track === 2,
    urban = track === 3,
    pines = track === 1,
    coast = track === 4
  const base = { side: T.DoubleSide, vertexColors: true }
  const material = (map) => new T.MeshBasicMaterial({ ...base, map: map || null })
  const solid = material(),
    asphalt = material(INK.road),
    lumen = material(INK.tunnel)
  const skySphere = new T.Mesh(
    new T.SphereGeometry(780, 64, 36),
    new T.MeshBasicMaterial({
      map: INK.sky,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    })
  )
  skySphere.rotation.y = PI + 0.17
  skySphere.renderOrder = -100
  scene.add(skySphere)
  const haloMat = new T.MeshBasicMaterial({
    ...base,
    map: INK.glow,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const gate = (word, color, width) => material(sign(word, color, '#0e1231', width))
  const startLights = harbor ? haloMat.clone() : null
  const custom = pines || urban || coast
  const arrows = custom ? [] : [gate('❮  ❮  ❮', '#ffb049', 448), gate('❯  ❯  ❯', '#ffb049', 448)]
  const corner = path(2930).k
  const panels = custom
    ? []
    : harbor
      ? [
          [30, gate('01    /    ' + name(0), '#ffe2a1')],
          [560, gate('02    /    ' + name(1), '#ff9975')],
          [split - 240, gate('↖  QUAY    /    YARD  ↗', '#78fff5')],
          [split - 60, gate('↖  OPEN QUAY    /    TIGHT YARD  ↗', '#fff9ba')],
          [join + 8, gate('03    /    ' + name(2), '#aef3ff')],
          [2400, gate('04    /    ' + name(3), '#ffdea2')],
          [Pass.tunnelStart - 76, gate('05    /    ' + name(4), '#74ffe4')],
          [Pass.tunnelEnd + 22, gate('06    /    ' + name(5), '#ffc56c')],
          [finish - 200, gate('200 M    /    FINAL PUSH', '#dcff56')],
          [finish, gate('▨    F I N I S H    ▨', '#fff7df')],
        ]
      : [
          [30, gate('01   /   ' + name(0), '#ffeeca')],
          [765, gate('02   /   ' + name(1), '#8ffef7')],
          [1640, gate('KEEP LEFT    /    CUT RIGHT  ↗', '#fff0ac')],
          [1782, gate('↖   RIDGE    /    SPUR   ↗', '#fff0ac')],
          [2425, gate('04   /   ' + name(3), '#f0ebfd')],
          [
            2780,
            gate(
              abs(corner) < 0.009 ? name(4) : corner < 0 ? 'SLOW     ❮  ❮  ❮' : 'SLOW     ❯  ❯  ❯',
              '#ff9164'
            ),
          ],
          [3465, gate('05   /   ' + name(5), '#abe6ff')],
          [4000, gate('200  M    /    FINAL PUSH', '#c6ff66')],
          [finish, gate('▨    F I N I S H    ▨', '#fff8ee')],
        ]
  const flag = custom
    ? []
    : [
        gate('01', '#fff6bd', 160),
        gate('02', '#81fced', 160),
        gate('03', '#ffc662', 160),
        gate('04', '#ff917c', 160),
      ]
  let bin = new Map()
  const colors = {}
  function quad(a, b, c, d, color, mat = solid, uv = [0, 0, 1, 1]) {
    let g = bin.get(mat)
    if (!g) {
      g = { p: [], c: [], u: [], ix: [] }
      bin.set(mat, g)
    }
    const tint = colors[color] || (colors[color] = new T.Color(color)),
      n = g.p.length / 3
    for (const v of [a, b, c, d]) {
      g.p.push(...v)
      g.c.push(tint.r, tint.g, tint.b)
    }
    const [u, v, r, w, u2 = u, r2 = r] = uv
    g.u.push(u, v, r, v, r2, w, u2, w)
    g.ix.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  function flush() {
    for (const [mat, data] of bin) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(data.p, 3))
      geo.setAttribute('color', new T.Float32BufferAttribute(data.c, 3))
      geo.setAttribute('uv', new T.Float32BufferAttribute(data.u, 2))
      geo.setIndex(data.ix)
      geo.computeBoundingSphere()
      scene.add(new T.Mesh(geo, mat))
    }
    bin.clear()
  }
  function cross(p, x, y, fore = 0) {
    const h = cos(p.a),
      t = sin(p.a)
    return [p.x + x * h + fore * t, p.y + y + p.bank * x, p.z + x * t - fore * h]
  }
  function side(p, x, y, w, h, color, mat = solid, z = 0) {
    const l = x - w * 0.5,
      r = x + w * 0.5,
      t = y + h
    quad(cross(p, l, y, z), cross(p, r, y, z), cross(p, r, t, z), cross(p, l, t, z), color, mat)
  }
  function strip(a, b, x, y, w, h, color, mat = solid, l = 0, r = 1) {
    const dx = abs(x) > a.w - 0.7 ? Math.sign(x) * (b.w - a.w) : 0
    quad(
      cross(a, x, y),
      cross(a, x + w, y + h),
      cross(b, x + dx + w, y + h),
      cross(b, x + dx, y),
      color,
      mat,
      [0, l, 1, r]
    )
  }
  function beam(a, b, x, y, tint, glow) {
    strip(a, b, x, y, 0.09, 0, tint)
    strip(a, b, x, y, 0, 0.09, tint)
    strip(a, b, x, y - 0.43, 0, 0.96, glow, haloMat, 0.5, 0.51)
  }
  function lamp(p, x, y, c) {
    side(p, x, y - 0.105, 0.2, 0.21, '#fff9d8')
    side(p, x, y - 1.46, 3.4, 2.92, c, haloMat, -0.045)
    side(p, x, y - 0.075, 3.8, 0.16, c, haloMat, -0.05)
  }
  function tree(p, x, top) {
    const y = -1 - dice() * 5
    top += 2
    side(p, x, -14, 0.49, 15 + top * 0.69, '#14162c')
    const offset = dice() * 1.22
    for (let k = 0; k < 3; k++) {
      const h = top - (top - y) * (0.66 - k * 0.18),
        span = (top - h) * 0.52
      const l = cross(p, x - span, h, offset),
        r = cross(p, x + span, h, offset)
      const u = cross(p, x - 0.2, top - 1.7 * (2 - k), offset),
        f = cross(p, x, h - 0.54, offset - span)
      quad(l, f, u, u, '#12172d')
      quad(f, r, u, u, '#0a1121')
    }
  }
  const cities = ['#11152b', '#1d223e', '#222245', '#19213c']
  function tower(p, x, w, h) {
    const y = h - 96
    const l = x - w * 0.5,
      r = x + w * 0.5,
      tip = w * 0.62
    const v = (a, b, c) => cross(p, a, b, c)
    const dir = x > 0 ? l : r,
      accent = dice() < 0.45 ? '#59c8f5' : '#ff6776'
    side(p, x, y, w, h - y, cities[~~(dice() * 4)])
    quad(v(dir, y, 0), v(dir, y, tip), v(dir, h, tip), v(dir, h, 0), '#111933')
    quad(v(l, h, 0), v(r, h, 0), v(r, h, tip), v(l, h, tip), '#292345')
    for (let j = h - 1.5; j > h - 42; j -= 2.5) {
      if (dice() < 0.25) continue
      for (let k = l + 1; k < r - 1; k += 2.6)
        if (dice() < 0.52)
          side(p, k, j, 1.46, 0.7, dice() < 0.5 ? '#ffd087' : '#6f90cf', solid, -0.06)
      if (dice() < 0.5)
        quad(
          v(dir - Math.sign(x) * 0.07, j, 0.3),
          v(dir - Math.sign(x) * 0.07, j, tip - 0.3),
          v(dir - Math.sign(x) * 0.07, j + 0.4, tip - 0.3),
          v(dir - Math.sign(x) * 0.07, j + 0.4, 0.3),
          accent
        )
    }
    side(p, x, h - 0.63, w, 0.32, accent, solid, -0.08)
    side(p, x, h - 0.72, 0.22, 4.2, '#15132d')
    lamp(p, x, h + 3.5, accent)
  }
  function gantry(p, mat) {
    for (const k of [-1, 1]) {
      side(p, k * (p.w + 0.36), 0, 0.5, 8.8, '#171629')
      side(p, k * (p.w + 0.14), 0.5, 0.08, 7.5, '#99f8ff', solid, -0.07)
      lamp(p, k * (p.w + 0.14), 7.48, '#78faff')
    }
    side(p, 0, 5.92, p.w * 2 + 1.18, 2.98, '#171629')
    side(p, 0, 6.19, p.w * 2.02, 2.42, '#fff', mat, -0.045)
    for (let x = -6; x < 7; x += 3) lamp(p, x, 5.98, '#fff4bb')
    if (harbor && mat === panels[0][1]) {
      for (let x = -6; x < 7; x += 3) {
        side(p, x, 4.42, 5.2, 3.12, '#60ffca', startLights, -0.08)
        side(p, x, 5.9, 5.2, 0.2, '#abffeb', startLights, -0.09)
      }
    }
  }
  // These objects share the road's opaque and glow batches.
  function crane(p, k) {
    const x = 27 * k
    side(p, x, -24, 1.65, 49, '#4c2d3f')
    side(p, x + k * 3, -24, 1.15, 49, '#72364e')
    side(p, x + k * 4, 24, 32, 1.75, '#d65745')
    side(p, x + k * 4, 25.7, 32, 0.15, '#ffab65')
    side(p, x, 25.7, 2.17, 6.5, '#582536')
    side(p, x - k * 6, 20, 3.5, 3.5, '#41354b')
    side(p, x - k * 6, 22, 3.3, 0.68, '#53e4e0')
    side(p, x - k * 10, 10, 0.16, 14, '#382339')
    side(p, x - k * 10, 8.5, 1.1, 2, '#fca142')
    const v = (l, h) => cross(p, x + k * l, h)
    for (let i = 0; i < 7; i++) {
      const low = i * 3
      quad(v(0, low), v(0, low + 0.35), v(3, low + 3.35), v(3, low + 3), '#bd5b52')
      quad(v(3, low), v(3, low + 0.35), v(0, low + 3.35), v(0, low + 3), '#843b4d')
    }
    for (const end of [-12, 20]) quad(v(0, 32), v(0, 32.2), v(end, 25.85), v(end, 25.7), '#312b45')
    lamp(p, x, 32, '#ff5945')
    lamp(p, x - k * 12, 25, '#ffeea3')
  }
  function containers(p, k) {
    const x = k * (p.w + 4 + dice() * 8),
      levels = 1 + Math.floor(dice() * 3)
    const colors = ['#a33b49', '#214a68', '#45466e', '#417076', '#613960']
    side(p, x, -12, 5.3, 11.4, '#222341')
    for (let row = 0; row < levels; row++) {
      const h = row * 2.55 - 0.6
      const c = colors[Math.floor(dice() * colors.length)]
      side(p, x, h, 5.2, 2.5, c)
      for (const off of [-2.38, -1.25, 0, 1.25, 2.38])
        side(p, x + off, h + 0.08, 0.12, 2.32, '#27233c', solid, -0.035)
      side(p, x - k * 1.7, h + 1.95, 0.72, 0.19, '#edc997', solid, -0.052)
      side(p, x, h + 2.4, 5.2, 0.1, palette[k < 0 ? 0 : 1], solid, -0.04)
      const inside = x - k * 2.6
      const v = (forward, y) => cross(p, inside, h + y, forward)
      quad(v(0, 0), v(11, 0), v(11, 2.5), v(0, 2.5), '#2c294a')
      quad(v(0, 2.4), v(11, 2.4), v(11, 2.5), v(0, 2.5), c)
    }
  }
  function waterfront(p, q, k) {
    quad(
      cross(p, k * 7, -6),
      cross(p, k * 38, -6),
      cross(q, k * 38, -6),
      cross(q, k * 7, -6),
      '#12415b'
    )
    if (dice() > 0.3) {
      const start = 9 + dice() * 15
      quad(
        cross(p, k * start, -5.95),
        cross(p, k * (start + 7), -5.95),
        cross(p, k * (start + 5), -5.95, 0.24),
        cross(p, k * (start - 1), -5.95, 0.24),
        '#227484'
      )
    }
  }
  function chevron(p, k, tint) {
    const x = 4.8 * k,
      d = k * 1.45
    const v = (dx, z) => cross(p, x + dx, 0.07, z)
    for (const z of [-1, 1]) quad(v(-d, z * 1.6), v(-d, z * 2.3), v(d, z * 0.32), v(d, 0), tint)
  }
  function island(s, atEnd) {
    const p = path(s, 0, 0, false),
      sign = atEnd ? -1 : 1
    // The fork descends sharply through Blackpine. Follow the road bed so
    // the painted island cannot appear above the wheels after the merge.
    const v = (x, d, h = 0.08) =>
      custom ? cross(path(s + d * sign, 0, 0, false), x, h) : cross(p, x, h, d * sign)
    quad(v(-1.38, 0), v(1.38, 0), v(0.11, -15), v(-0.11, -15), '#372637')
    for (let d = 1; d < 15; d += 2) {
      const width = 1.4 - d * 0.085
      quad(
        v(-width, -d, 0.093),
        v(width, -d, 0.093),
        v(width - 0.08, -d - 0.94, 0.093),
        v(0.08 - width, -d - 0.94, 0.093),
        '#ffbc60'
      )
    }
    side(p, 0, 0, 0.47, 0.94, '#15122a')
    side(p, 0, 0.31, 0.43, 0.28, '#ffb037')
    lamp(p, 0, 1.02, '#ffac35')
  }
  // Quay-side raised curb. Bollards and the light line read at bumper
  // height, without a full-height rail obscuring the ship or its reflection.
  function quay(p, q, s) {
    const x = -p.w
    strip(p, q, x, -3.25, 0, 3.53, '#191736')
    strip(p, q, x, 0.28, 0.38, 0, '#59638b')
    strip(p, q, x + 0.06, 0.07, 0.1, 0.12, '#80fbff')
    strip(p, q, x + 0.55, 0.035, 0.15, 0, '#efe7c5')
    strip(p, q, x + 0.1, -0.2, 0.18, 0.88, '#06b7e5', haloMat, 0.5, 0.51)
    if (s % 8 === 0) {
      side(p, x - 0.5, -3, 0.26, 3.72, '#201932')
      side(p, x - 0.5, 0.7, 0.29, 0.1, '#7efbff')
      if (s % 16 === 0) lamp(p, x - 0.5, 0.83, '#21efff')
    }
  }
  const yardSign = harbor ? gate('Y A R D', '#ffc35c', 448) : null
  const quaySign = harbor ? gate('Q U A Y', '#62faff', 448) : null
  const pierSign = harbor ? gate('AURORA   /   PIER', '#aafff5', 864) : null
  function pierLine(p) {
    for (let i = 0; i < 20; i++) {
      const x = (i * p.w) / 10 - p.w
      for (let j = 0; j < 2; j++) {
        const z = j * 0.72 - 0.72
        quad(
          cross(p, x, 0.056, z),
          cross(p, x + p.w / 10, 0.056, z),
          cross(p, x + p.w / 10, 0.056, z + 0.72),
          cross(p, x, 0.056, z + 0.72),
          (i + j) % 2 ? '#30f6e0' : '#ffffff'
        )
      }
    }
    const x = p.w + 0.35
    side(p, x, 0, 0.58, 8.22, '#143242')
    side(p, x - 0.17, 0, 0.14, 8.22, '#64ffe6', solid, -0.05)
    side(p, x - 4, 5.95, 9.1, 2.28, '#142437')
    side(p, x - 4, 6.09, 8.9, 2.03, '#fff', pierSign, -0.075)
    lamp(p, x, 8.24, '#62fff1')
    lamp(p, x - 8.33, 5.89, '#6affed')
  }
  function crossing(p, mat, color) {
    for (const k of [-1, 1]) {
      side(p, k * (p.w + 0.68), -1, 0.85, 10.48, '#3e1b37')
      side(p, k * (p.w + 0.32), 0.7, 0.12, 7.02, color, solid, -0.08)
      for (let y = 1; y < 7; y += 0.86)
        side(p, k * (p.w + 0.68), y, 0.66, 0.29, '#bd493c', solid, -0.05)
      lamp(p, k * (p.w + 0.13), 7.54, color)
    }
    side(p, 0, 7.35, 2 * p.w + 2.18, 2.36, '#402442')
    side(p, 0, 9.68, 2 * p.w + 2.18, 0.12, color)
    side(p, 0, 7.36, 6.45, 2.3, '#fff', mat, -0.09)
  }
  function harborSide(s, p, q, k, branch, lane) {
    const yard = branch && lane === 1
    const outer = !branch || k === (yard ? 1 : -1)
    const between = branch && s > commit + 105 && s < rejoin - 105
    if (yard && (outer || between)) {
      if (s % 16 === 0) containers(p, k)
      if (s % 12 === 0) lamp(p, k * (p.w + 0.44), 1.18, '#ff7831')
      if (s % 80 === 0 && k > 0) crane(p, k)
    } else if (branch) {
      if (!lane && between && s % 192 === 0) crane(p, k)
      if (!lane && between && s % 64 === 0) containers(p, k)
    } else if (s < split) {
      if ((s + (k > 0 ? 28 : 0)) % 148 === 0) crane(p, k)
      const interval = s > spot ? 20 : 44
      if ((s + (k > 0 ? 8 : 0)) % interval === 0) containers(p, k)
      if (s > spot && s % 92 === 0) lamp(p, k * (p.w + 1), 3.35, '#ff9b55')
    } else if (s >= join && s < Pass.tunnelStart) {
      if ((s - 2544) % 164 === 0) crane(p, k)
      if (s % 44 === 0) containers(p, k)
      if (s > 2870 && s % 32 === 0) tower(p, k * (18 + 15 * dice()), 12, 14 + dice() * 33)
    } else if (s >= Pass.tunnelEnd) {
      if (k < 0 && s % 148 === 0) crane(p, k)
      if (k > 0 && s % 40 === 0) containers(p, k)
    }
  }
  const spot = 560
  const drawing = { quad, cross, side, strip, lamp, haloMat, material, flush }
  const forest = pines ? window.buildBlackpine(scene, drawing) : null
  const glass = urban ? window.buildGlass(scene, drawing) : null
  const seaRoad = coast ? window.buildDaybreak(scene, drawing, skySphere) : null
  function isTunnel(s) {
    if (custom) return false
    return harbor ? s >= Pass.tunnelStart && s < Pass.tunnelEnd : s >= 848 && s < 1208
  }
  function make(s, lane, len) {
    const branch = divided(s),
      p = path(s, lane, 0, branch),
      q = path(s + len, lane, 0, branch),
      wide = p.w
    const fork = !branch && s >= split && s < join,
      f = branch || fork
    const valley = !harbor && s >= 2410 && s <= 2760
    const tunnel = isTunnel(s),
      v = s / 48,
      up = 0
    // Every collinear shared section is drawn just once. Split the UVs at
    // the centre to grow the texture naturally as the roadway flares.
    function pave(a, b, u, w, u2, w2) {
      quad(
        cross(p, a * wide, 0),
        cross(p, b * wide, 0),
        cross(q, b * q.w, 0),
        cross(q, a * q.w, 0),
        '#fff',
        forest?.deck(s) || seaRoad?.deck(s) || (tunnel ? lumen : asphalt),
        [u, v, w, v + len / 48, u2, w2]
      )
    }
    if (fork) {
      pave(-1, 0, 0, wide / 15, 0, q.w / 15)
      pave(0, 1, 1 - wide / 15, 1, 1 - q.w / 15, 1)
    } else if (coast && (branch || abs(p.bank - q.bank) > 0.001)) {
      // A full-width triangle cuts across the changing bank at the merge.
      for (let i = 0; i < 6; i++) pave(-1 + i / 3, -1 + (i + 1) / 3, i / 6, (i + 1) / 6)
    } else pave(-1, 1, 0, 1)
    if (custom) {
      ;(forest || glass || seaRoad).dress(s, len, lane, p, q)
      if (fork && s < commit && s % 12 === 0) {
        chevron(p, -1, urban ? '#4df4ff' : '#9df6d6')
        chevron(p, 1, '#ffbb52')
      }
      return
    }
    if (harbor && branch) {
      if (lane && Pass.gates.some((d) => s <= d && d < s + len)) crossing(p, yardSign, '#ffac49')
      if (!lane && (s === commit + 64 || s === rejoin - 188)) crossing(p, quaySign, '#54f9f4')
    }
    if (fork && s < commit && s % 12 === 0) {
      chevron(p, -1, harbor ? '#5ffbf7' : '#85c9ff')
      chevron(p, 1, '#ffc562')
    }
    const curvature = path(s + 14, lane).k
    if (s % 12 === 0 && !(fork && s > commit - 18 && s < rejoin + 17))
      strip(p, q, -0.063, up + 0.035, 0.126, 0, '#c9c8cb')
    for (const k of [-1, 1]) {
      const x = k * wide
      const basin = harbor && k === -1 && !lane && s >= split && s < 2944
      if (basin) {
        quay(p, q, s)
        if (!fork && s % 16 === 0 && curvature > 0.005) {
          side(p, x - 0.5, 0.86, 0.12, 0.43, '#26233b')
          side(p, x - 1.6, 1.27, 2.88, 1.07, '#fff', arrows[1])
        }
        continue
      }
      // Shared divider. One sign seen from the other leg can indicate the
      // opposite direction and its posts can occlude a tight chase camera.
      const median = branch && k === (lane ? -1 : 1) && (s < commit + 48 || s > rejoin - 48)
      const accent = tunnel
        ? k < 0
          ? '#ff43a3'
          : '#61faff'
        : lane
          ? '#ffbf47'
          : valley
            ? palette[2]
            : palette[k > 0 ? 1 : 0]
      strip(p, q, x - k * 0.54, up + 0.025, k * 0.12, 0, '#b8d5ea')
      const dark = s % 8 === 0,
        curve = abs(curvature) > 0.005
      strip(
        p,
        q,
        x - k * 0.35,
        up + 0.015,
        k * 0.55,
        0,
        curve ? (dark ? '#f44853' : '#c9bac1') : '#594967'
      )
      strip(p, q, x, up - 1.1, 0, 1.48, '#171b31')
      strip(p, q, x, 0.38 + up, k * 0.22, 0, '#81859f')
      strip(p, q, x, 0.66 + up, 0, 0.26, tunnel ? '#32264c' : '#58617c')
      strip(p, q, x, 0.92 + up, k * 0.21, 0, '#a8cadf')
      if (s % 8 === 0) {
        side(p, x, 0, 0.14, 1.05, '#363553')
        side(p, x, 1.04, 0.135, 0.207, accent)
      }
      if (harbor && branch && lane) beam(p, q, x - k * 0.16, 0.91, '#fc6a28', '#fa4c2a')
      if (tunnel || valley || curve || lane) strip(p, q, x - k * 0.018, 0.68 + up, 0, 0.08, accent)
      if (tunnel) {
        strip(p, q, x + 0.4 * k, 0, 0, 5.25, '#161a32')
        strip(p, q, x + 0.4 * k, 5.25, -k * 2.6, 2.32, '#271c3c')
        if (s % 12 === 0) {
          side(p, x + 0.26 * k, 0.9, 0.17, 4.26, accent)
          side(p, x + 0.26 * k, 0.9, 2, 4.26, accent, haloMat, -0.08)
          lamp(p, x, 4.86, accent)
        }
        beam(p, q, x + 0.3 * k, 2.5, accent, accent)
        beam(p, q, x - 0.4 * k, 5.74, accent, accent)
      } else {
        if (!median && ((s % 32 === 0 && !f) || (s % 40 === 0 && f))) {
          side(p, x + k * 0.39, -0.32, 0.125, 7.4, '#171933')
          side(p, x - k * 0.54, 6.88, 1.99, 0.14, '#363454')
          side(p, x - k * 1.04, 6.78, 0.96, 0.13, '#e4eeff')
          lamp(p, x - k * 1.04, 6.76, accent)
        }
        if (!fork && !median && s % 12 === 0 && curve && Math.sign(curvature) === -k) {
          side(p, x + k * 1.55, 1.34, 2.99, 1.09, '#fff', arrows[curvature > 0 ? 1 : 0])
          side(p, x + k * 0.22, 0.8, 0.12, 0.55, '#26233b')
        }
        if (harbor) harborSide(s, p, q, k, branch, lane)
        const outside = !branch || k === (lane ? 1 : -1)
        if (outside && !fork) {
          if (harbor && s > 3470 && k < 0) waterfront(p, q, k)
          if (!harbor && !valley && s < 3440) {
            if (
              (k < 0 && s < 1780) ||
              (k > 0 && s > 1800 && s < 2400) ||
              (k === 1 && s > 2800 && s < 3130)
            ) {
              const h = 8 + sin(s * 0.037) * 4 + dice() * 4
              const t = 9 + cos(s * 0.04) * 2
              const left = cross(p, x + k * (3 + dice()), -3),
                right = cross(q, x + k * (3 + dice()), -3)
              const top = cross(p, x + k * t, h),
                top2 = cross(q, x + k * (t + dice()), h + 1)
              quad(left, right, top2, top, dice() < 0.5 ? '#141730' : '#1c2038')
              quad(left, top, cross(p, x + k * 13, h + 2), cross(p, x + k * 12, -4), '#121629')
              if (s % 8 === 0) tree(p, x + k * (13 + dice() * 4), h + 9)
            } else if (s > 64 && dice() > 0.59) tree(p, x + k * (5 + dice() * 8), dice() * 10)
          }
          if (s >= 3430 && s % 20 === 0 && (!harbor || k > 0))
            tower(p, k * (16 + dice() * 34), 8 + dice() * 12, 5 + dice() * 43)
        }
      }
    }
    if (tunnel) {
      if (harbor && s % 24 === 0) {
        for (const k of [-1, 1]) {
          side(p, k * (p.w + 0.22), 0.14, 0.57, 5.3, '#352849')
          side(
            p,
            k * (p.w - 0.025),
            0.36,
            0.12,
            4.93,
            k === 1 ? '#59f6f3' : '#ff4b90',
            solid,
            -0.09
          )
        }
        side(p, 0, 7.26, 10.8, 0.28, '#60fff1')
        side(p, 0, 7.25, 10.8, 1.45, '#32ffdb', haloMat, -0.11)
      }
      strip(p, q, -5.3, 7.57, 10.6, 0, '#100b22')
      if (s % 12 === 0) strip(p, q, -5.1, 7.43, 10.2, 0, '#9761ff')
    }
    if (valley && s % 52 === 0) {
      for (const k of [-1, 1]) {
        side(p, k * 8, -10, 0.96, 34, '#332645')
        side(p, k * 7.58, 1, 0.14, 22, palette[2], solid, -0.05)
        lamp(p, k * 7.6, 22, palette[4])
      }
      side(p, 0, 20, 16, 0.55, palette[3])
    }
    if (harbor && s <= 2650 && s + len > 2650) pierLine(path(2650))
    if (!lane) for (const [d, mat] of panels) if (d >= s && d < s + len) gantry(p, mat)
    if (!harbor && s % 200 === 0 && s >= 200 && !f)
      side(p, 8.23, 1.5, 1.26, 1.27, '#fff', flag[~~(s / 1100)])
  }
  for (let s = -116; s < 4400; ) {
    const next = Math.min(
      (Math.floor(s / 4) + 1) * 4,
      s < rejoin ? rejoin : Infinity,
      harbor && s < Pass.tunnelStart ? Pass.tunnelStart : Infinity,
      harbor && s < Pass.tunnelEnd ? Pass.tunnelEnd : Infinity
    )
    make(s, 0, next - s)
    if (divided(s)) make(s, 1, next - s)
    if (s === commit || s === rejoin) island(s, s === rejoin)
    if (s % 144 === 0) flush()
    s = next
  }
  flush()
  if (harbor) window.buildHarbor(scene, startLights)
  return skySphere
}
