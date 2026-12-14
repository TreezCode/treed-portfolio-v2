// The lookout, abandoned mill and truss bridge sit on the same survey as the
// driving surface. Batch the road furniture into the pass's existing sectors.
window.buildBlackpine = function buildBlackpine(course, drawing) {
  const { quad, cross, side, strip, lamp, haloMat, material, flush } = drawing
  const { path, pins, split, commit, rejoin, join } = Pass
  const { sin, cos, PI, abs } = Math
  const { dice, surface } = INK
  const pair = [-1, 1]
  const cream = '#ffe4a1',
    amber = '#ffae49',
    moss = '#72ffce',
    dark = '#171e26'
  // Vertical lumber is plumb, independent of the camber under the wheels.
  const plumb = (p) => ({ ...p, bank: 0 })
  const local = (p) => (x, y, z) => cross(p, x, y, z)
  function timber(v, x, y, z, w, h, d, tint, shade) {
    const a = v(x - w, y - h, z - d),
      b = v(x + w, y - h, z - d),
      c = v(x + w, y + h, z - d),
      e = v(x - w, y + h, z - d)
    const f = v(x - w, y - h, z + d),
      g = v(x + w, y - h, z + d),
      j = v(x + w, y + h, z + d),
      k = v(x - w, y + h, z + d)
    quad(a, b, c, e, tint)
    quad(f, g, j, k, tint)
    quad(a, f, k, e, shade)
    quad(b, g, j, c, shade)
    quad(c, e, k, j, tint)
    quad(a, b, g, f, shade)
  }
  function board(v, x, y, z, w, h, tint, mat) {
    quad(v(x - w, y, z), v(x + w, y, z), v(x + w, y + h, z), v(x - w, y + h, z), tint, mat)
  }
  function bulb(v, x, y, z, size = 1, color = amber) {
    board(v, x, y - 0.13, z, 0.16, 0.26, '#fff7da')
    board(v, x, y - size * 2, z - 0.065, size * 2, 4 * size, color, haloMat)
    board(v, x, y - 0.12, z - 0.08, size * 4, 0.24, color, haloMat)
  }
  function spill(a, b, x, r, tint) {
    quad(
      cross(a, x - r, 0.036),
      cross(a, x + r, 0.036),
      cross(b, x + r, 0.036),
      cross(b, x - r, 0.036),
      tint,
      haloMat
    )
  }
  // An atlas of relief-cut trail signs, warning markers and advance boards.
  // One draw call per visible sector even on the switchbacks.
  const words = [
    'BLACKPINE',
    'SWITCHBACKS',
    'RIDGE   /   SERVICE',
    'OLD MILL',
    'TIMBER SPAN',
    'MILLPOND',
    'FINISH',
    'BLACKPINE   •   MILL',
    '150',
    '100',
    '50',
  ]
  const panels = material(
    surface(1024, 2048, (ctx, w) => {
      const h = 160
      for (let i = 0; i < words.length; i++) {
        const warning = i >= 8,
          width = warning ? 256 : w
        ctx.save()
        ctx.translate(0, i * 180)
        ctx.fillStyle = warning ? '#ffb343' : i === 7 ? '#633226' : '#103530'
        ctx.fillRect(0, 0, width, h)
        ctx.strokeStyle = warning ? '#241c18' : '#edc681'
        ctx.lineWidth = 6
        ctx.strokeRect(10, 10, width - 20, h - 20)
        ctx.fillStyle = warning ? '#281f15' : '#ffedbc'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.font = warning ? '1000 108px Arial, sans-serif' : 'bold 96px Georgia, serif'
        ctx.fillText(words[i], width * 0.5, 85, width - (warning ? 46 : 285))
        if (!warning)
          for (const k of pair) {
            ctx.save()
            ctx.translate(width * 0.5 + k * 432, 0)
            if (i === 2) {
              ctx.fillStyle = k < 0 ? moss : amber
              ctx.font = 'bold 126px Arial'
              ctx.fillText(k < 0 ? '↖' : '↗', 0, 85)
            } else {
              for (let j = 0; j < 3; j++) {
                const y = 30 + j * 26
                ctx.beginPath()
                ctx.moveTo(0, y)
                ctx.lineTo(22 + j * 6, y + 38)
                ctx.lineTo(-22 - j * 6, y + 38)
                ctx.fill()
              }
              ctx.fillRect(-5, 113, 10, 18)
            }
            ctx.restore()
          }
        ctx.restore()
      }
    })
  )
  panels.name = 'Blackpine trail signs'
  function sign(p, x, y, w, h, i, z = 0) {
    const v = local(p),
      top = 1 - (180 * i + 2) / 2048
    quad(
      v(x - w, y, z),
      v(x + w, y, z),
      v(x + w, y + h, z),
      v(x - w, y + h, z),
      '#ffffff',
      panels,
      [0, top - 156 / 2048, i > 7 ? 0.249 : 0.999, top]
    )
  }
  const gates = new Map([
    [28, 0],
    [708, 1],
    [1784, 2],
    [2428, 3],
    [3120, 4],
    [3640, 5],
    [4200, 6],
  ])
  function portal(p, i) {
    const v = local(p)
    for (const k of pair) {
      const x = k * (p.w + 0.86)
      timber(v, x, 3.42, 0, 0.28, 5.12, 0.36, '#6b4432', '#352929')
      board(v, x, 1.18, -0.37, 0.12, 3.17, amber)
      bulb(v, x, 5.65, -0.41, 1.26)
    }
    timber(v, 0, 7.28, 0, p.w + 1.88, 1.28, 0.36, '#583925', '#38211b')
    sign(p, 0, 6.09, 7.55, 2.36, i, -0.39)
    for (const x of [-6, -3, 0, 3, 6]) bulb(v, x, 5.96, -0.44, 0.72)
    if (i === 0 || i === 4 || i === 6)
      for (let n = 0; n < 20; n++) {
        for (let j = 0; j < 2; j++) {
          const unit = p.w / 10,
            x = (n - 10) * unit,
            z = j * unit - unit
          quad(
            v(x, 0.05, z),
            v(x + unit, 0.05, z),
            v(x + unit, 0.05, z + unit),
            v(x, 0.05, z + unit),
            (n + j) % 2 ? (i === 4 ? moss : cream) : '#253747'
          )
        }
      }
  }

  // A few varieties of Douglas fir share two intersecting planes each.
  // Serrated branch tips keep the skyline detailed without one mesh per tree.
  const firs = material(
    surface(1024, 640, (c) => {
      for (let k = 0; k < 4; k++) {
        const x = 128 + 256 * k
        c.fillStyle = '#392d2b'
        c.fillRect(x - 4, 38, 8, 604)
        for (let j = 0; j < 45; j++) {
          const y = 504 - j * 10.95 + 15 * dice(),
            span = (y * 0.185 + 7) * (dice() * 0.38 + 0.68)
          for (const d of pair) {
            const reach = span * (0.84 + 0.24 * dice()),
              tip = y + 5 + reach * (0.25 + dice() * 0.38)
            c.fillStyle = d > 0 ? (j % 3 ? '#113637' : '#183e3c') : j % 2 ? '#0d2730' : '#112e31'
            c.beginPath()
            c.moveTo(x, y - 36)
            for (let n = 0; n <= 18; n++) {
              const t = n / 18
              c.lineTo(x + d * t * reach, y + (tip - y) * t - 12 * (1 - t) + 6 * dice())
            }
            for (let n = 18; n >= 0; n--) {
              const t = n / 18
              c.lineTo(x + d * t * reach, y + (tip - y) * t + 22 * dice() * (1 - t * 0.56))
            }
            c.lineTo(x, y + 17)
            c.fill()
          }
        }
      }
    })
  )
  firs.alphaTest = 0.36
  firs.alphaToCoverage = true
  firs.map.anisotropy = 1
  function pine(p, x, y, height) {
    const w = height * (0.18 + 0.09 * dice()),
      u = Math.floor(dice() * 4) * 0.25
    const az = dice() * PI,
      col = dice() > 0.45 ? '#faf5ed' : '#88acc4'
    for (let j = 0; j < 2; j++) {
      const a = az + j * PI * 0.5,
        r = w * cos(a),
        z = w * sin(a)
      quad(
        cross(p, x - r, y, -z),
        cross(p, x + r, y, z),
        cross(p, x + r, y + height, z),
        cross(p, x - r, y + height, -z),
        col,
        firs,
        [u + 0.001, 0, u + 0.249, 1]
      )
    }
  }
  function bank(p, q, k, s, branch, clearing) {
    const x = k * p.w,
      xx = k * q.w
    const cliff = (a) => 1 + 3.4 * sin(0.035 * a) + 1.7 * sin(0.094 * a + k)
    const slope = cliff(s),
      end = cliff(s + 4)
    const ridge = k * (branch ? 18 : 26)
    const edge = (p, x, h) => cross(plumb(p), x, h)
    const a = edge(p, ridge, slope),
      b = edge(q, ridge, end)
    quad(cross(p, x, -0.67), cross(q, xx, -0.67), b, a, s % 12 ? '#11282b' : '#132d2f')
    quad(a, b, edge(q, ridge, -36), edge(p, ridge, -36), '#102126')
    const planted = plumb(p)
    if (!clearing && (s + (k < 0 ? 0 : 4)) % 8 === 0)
      pine(planted, x + k * (7 + 3 * dice()), -4, 12 + 13 * dice())
    if (!branch && s % 12 === 0) pine(planted, k * (22 + 5 * dice()), -4, 24 + 17 * dice())
    if (s % 8 === 0 && !clearing) {
      const x = k * (p.w + 2.42 + 2 * dice()),
        span = 1.35 + dice() * 1.64,
        h = 0.26 + 1.8 * dice()
      const v = local(p),
        a = v(x - k * span, -1.1, -2),
        b = v(x - k * span, -1, 2),
        c = v(x, h, 0),
        d = v(x + k * span, h * 0.48, -2)
      quad(a, b, c, c, '#1f3738')
      quad(a, c, d, d, '#354442')
    }
  }
  // Span the gap between the two separately banked road beds. All points
  // are in world space, including the 15 m drop to the service route.
  function median(a, b, s, len) {
    const u = path(s, 1, 0, true),
      w = path(s + len, 1, 0, true)
    const near = cross(a, a.w, -0.62),
      far = cross(b, b.w, -0.62)
    const opposite = cross(u, -u.w, -0.62),
      next = cross(w, -w.w, -0.62)
    const low = (v, t) => [
      (v[0] + t[0]) / 2,
      Math.min(v[1], t[1]) - Math.min(4, Math.hypot(t[0] - v[0], t[2] - v[2]) * 0.08),
      (v[2] + t[2]) / 2,
    ]
    const c = low(near, opposite),
      d = low(far, next)
    quad(near, far, d, c, '#193137')
    quad(c, d, next, opposite, '#102729')
    if (s < commit + 80 || s > rejoin - 80) return
    const spot = { x: c[0], y: c[1], z: c[2], a: 0, bank: 0 }
    if (s % 8 === 0) pine(spot, 0, -2, 22 + 12 * dice())
    if (s % 12 === 0) {
      pine(plumb(a), a.w + 7, -5, 14 + 11 * dice())
      pine(plumb(u), -u.w - 7, -5, 10 + 11 * dice())
    }
  }

  function lookout() {
    const p = plumb(path(72)),
      v = local(p),
      x = -22
    for (const d of pair) {
      for (const z of [-3.4, 3.4]) {
        timber(v, x + d * 3.4, 7, z, 0.25, 12, 0.25, '#925f39', '#3f2e24')
        for (const h of [0, 6, 12]) {
          const pt = (u, w) => v(x + u, w, z)
          quad(
            pt(-d * 3.42, h),
            pt(-d * 3.42, h + 0.42),
            pt(d * 3.42, h + 6),
            pt(d * 3.42, h + 5.58),
            '#604634'
          )
        }
      }
      for (const h of [0, 6, 12]) {
        const pt = (u, w) => v(x + d * 3.4, w, u)
        quad(pt(-3.42, h), pt(-3.42, h + 0.43), pt(3.42, h + 6), pt(3.42, h + 5.57), '#795333')
        quad(pt(3.42, h), pt(3.42, h + 0.43), pt(-3.42, h + 6), pt(-3.42, h + 5.57), '#412e23')
        timber(v, x, h, 0, 3.7, 0.17, 3.7, '#835137', '#46291f')
      }
    }
    timber(v, x, 18, 0, 5.8, 0.28, 5.8, '#d69756', '#532e26')
    timber(v, x, 19, 0, 4.3, 1, 4.3, '#a64c27', '#6b3423')
    timber(v, x, 21, 0, 4.3, 1, 4.3, cream, amber)
    for (let n = -4; n <= 4; n++) {
      timber(v, x + n, 21, -4.31, 0.07, 1, 0.08, '#6b3726', '#32201d')
      timber(v, x + 4.31, 21, n, 0.08, 1, 0.07, '#6b3726', '#32201d')
      timber(v, x + n * 1.4, 18.85, -5.74, 0.05, 0.65, 0.05, dark, dark)
      timber(v, x + 5.74, 18.85, n * 1.4, 0.05, 0.65, 0.05, dark, dark)
    }
    timber(v, x, 19.46, -5.74, 5.69, 0.07, 0.06, dark, dark)
    timber(v, x + 5.74, 19.46, 0, 0.06, 0.07, 5.69, dark, dark)
    timber(v, x, 22.23, 0, 5.6, 0.22, 5.6, '#e37142', '#632a20')
    const roof = v(x, 24.8, 0)
    for (const k of pair) {
      quad(v(x - 5.6, 22.4, k * 5.6), v(x + 5.6, 22.4, k * 5.6), roof, roof, '#713727')
      quad(v(x + 5.6 * k, 22.4, -5.6), v(x + 5.6 * k, 22.4, 5.6), roof, roof, '#432a28')
    }
    timber(v, x, 25.5, 0, 0.14, 1.4, 0.14, dark, dark)
    bulb(v, x, 26.85, -0.16, 1.44, '#ff6239')
    bulb(v, x, 21, -4.62, 3.2)
    const light = new THREE.Mesh(
      new THREE.PlaneGeometry(56, 10),
      new THREE.MeshBasicMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        map: surface(256, 96, (c, w, h) => {
          const g = c.createLinearGradient(0, 0, w, 0)
          g.addColorStop(0, '#ffb55666')
          g.addColorStop(1, '#ffb55600')
          c.fillStyle = g
          c.beginPath()
          c.moveTo(0, h * 0.45)
          c.lineTo(w, 0)
          c.lineTo(w, h)
          c.lineTo(0, h * 0.55)
          c.fill()
        }),
      })
    )
    light.geometry.translate(28, 0, 0)
    light.position.set(...v(x + 4.4, 21, 0))
    light.name = 'Lookout beacon'
    course.add(light)
    return light
  }
  function mill() {
    const p = plumb(path(2510)),
      v = local(p)
    const cedar = '#7a3d2a',
      red = '#b44e31',
      steel = '#222b33'
    const shed = (x, z, w, h) => {
      timber(v, x, h * 0.5 - 4, z, w, h * 0.5 + 4, 8, '#422725', '#2d1e25')
      for (const floor of [0, 4, h - 4.6, h - 0.4]) {
        timber(v, x, floor, z, w + 0.23, 0.18, 8.18, '#a4512f', '#6f3629')
      }
      for (let j = -w; j <= w; j += 1.5)
        timber(v, x + j, h * 0.5 - 3, z - 8, 0.09, h * 0.5 + 3, 0.09, '#9a4b2e', '#462a21')
      quad(v(x - w, h, z - 8), v(x + w, h, z - 8), v(x, h + 5, z - 8), v(x, h + 5, z - 8), cedar)
      for (const d of pair) {
        const tip = x + d * (w + 0.9)
        quad(v(x, h + 5, z - 9), v(x, h + 5, z + 9), v(tip, h, z + 9), v(tip, h, z - 9), steel)
        quad(
          v(x, h + 5, z - 9),
          v(x, h + 5.46, z - 9),
          v(tip, h + 0.46, z - 9),
          v(tip, h, z - 9),
          red
        )
        for (let i = 0; i < 7; i++) {
          const r = z - 8 + 2.5 * i
          timber(v, x + d * w, h * 0.5 - 3, r, 0.13, h * 0.5 + 3, 0.12, '#412729', '#683e2b')
          if (i < 6)
            timber(
              v,
              x + d * (w + 0.05),
              h - 3,
              r + 1.25,
              0.08,
              1.26,
              0.94,
              '#412729',
              i === 3 ? steel : amber
            )
        }
      }
      for (let n = -w + 2; n < w - 1; n += 3) {
        board(v, x + n, h - 4, z - 8.12, 1.13, 2.65, steel)
        for (let a = 0; a < 4; a++)
          if (dice() > 0.33)
            board(
              v,
              x + n + ((a % 2) - 0.5) * 0.99,
              h - 3.78 + (a >> 1) * 1.15,
              z - 8.2,
              0.44,
              1,
              dice() > 0.6 ? cream : '#f78833'
            )
      }
    }
    shed(26, 14, 11, 14)
    shed(41, 4, 7, 20)
    timber(v, 30, 17, 26, 1.35, 21, 1.35, '#83422e', '#442a2b')
    for (let i = 20; i < 40; i += 4) timber(v, 30, i, 26, 1.47, 0.27, 1.47, steel, dark)
    bulb(v, 30, 38, 24.3, 1.65, '#ff7b41')
    sign(p, 26, 14.05, 7, 2.4, 7, 5.78)
    bulb(v, 15, 12, 5.62, 1.46)
    bulb(v, 37, 12, 5.62, 1.46)
    // A stranded waterwheel. Repeated paddles join the inner and outer rims.
    const ring = (i, r, z) => v(20 + r * cos((i * PI) / 16), 3.9 + r * sin((i * PI) / 16), z)
    for (let i = 0; i < 32; i++) {
      for (const z of [-1.68, 1.68]) {
        const face = z < 0,
          hub = face ? -1.83 : 1.83
        quad(
          ring(i, 7.45, z),
          ring(i, 6.61, z),
          ring(i + 1, 6.61, z),
          ring(i + 1, 7.45, z),
          '#cd7133'
        )
        quad(
          ring(i, 7.45, z - 0.05),
          ring(i, 7.27, z - 0.05),
          ring(i + 1, 7.27, z - 0.05),
          ring(i + 1, 7.45, z - 0.05),
          '#ffbe63'
        )
        const spoke = z + (face ? 0.09 : -0.09)
        if (!(i % 2))
          quad(
            ring(i - 1, 0.85, spoke),
            ring(i + 1, 0.85, spoke),
            ring(i + 0.18, 6.8, spoke),
            ring(i - 0.18, 6.8, spoke),
            face ? '#bd632e' : '#742f1e'
          )
        quad(v(20, 3.9, hub), ring(i, 1.17, hub), ring(i + 1, 1.17, hub), v(20, 3.9, hub), steel)
      }
      quad(
        ring(i, 7.42, -1.68),
        ring(i, 7.42, 1.68),
        ring(i + 1, 7.42, 1.68),
        ring(i + 1, 7.42, -1.68),
        '#47261e'
      )
      quad(
        ring(i, 7.99, -1.8),
        ring(i, 7.99, 1.8),
        ring(i, 7.36, 1.8),
        ring(i, 7.36, -1.8),
        i % 2 ? '#9e4526' : cedar
      )
    }
    timber(v, 20, 3.9, 2.42, 0.52, 0.52, 4.48, amber, dark)
    for (const x of [12, 30]) {
      timber(v, x, -1.1, -2.4, 0.13, 3.6, 0.13, dark, dark)
      bulb(v, x, 2.56, -2.58, 1.9)
    }
  }
  function logPile(p, k) {
    const v = local(plumb(p))
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 5 - j; i++) {
        const x = k * (p.w + 2.42 + i * 1.24 + j * 0.62),
          y = -0.23 + 1.06 * j
        const end = -5 + dice() * 0.8
        const ring = (n, r, z) => v(x + r * sin(n * PI * 0.25), y + r * cos(n * PI * 0.25), z)
        for (let n = 0; n < 8; n++) {
          quad(
            ring(n, 0.63, end),
            ring(n + 1, 0.63, end),
            ring(n + 1, 0.63, 6),
            ring(n, 0.63, 6),
            n < 3 ? '#834025' : '#552f26'
          )
          quad(
            ring(n, 0.6, end - 0.02),
            ring(n + 1, 0.6, end - 0.02),
            ring(n + 1, 0.37, end - 0.02),
            ring(n, 0.37, end - 0.02),
            '#c47e48'
          )
          quad(
            ring(n, 0.37, end - 0.02),
            ring(n + 1, 0.37, end - 0.02),
            v(x, y, end - 0.02),
            v(x, y, end - 0.02),
            '#9c512d'
          )
        }
      }
  }
  const planks = material(
    surface(512, 2048, (ctx, w, h) => {
      for (let i = 0; i < 96; i++) {
        const y = (i * h) / 96
        ctx.fillStyle = ['#583d34', '#503733', '#4e3833', '#63463b'][i % 4]
        ctx.fillRect(0, y, w, 23)
        for (let n = 0; n < 110; n++) {
          ctx.fillStyle = n % 2 ? '#1d17263e' : '#d4955b3b'
          ctx.fillRect(dice() * w, y + 21 * dice(), 40 * dice(), 1.4)
        }
        ctx.fillStyle = '#151520'
        ctx.fillRect(0, y, w, 2.7)
        for (const k of pair) {
          ctx.fillStyle = '#15152041'
          ctx.fillRect(w / 2 + k * 98 - 40, y, 80, 21)
          INK.disk(ctx, w / 2 + k * 222, y + 11, 2, '#0e1720')
        }
      }
    })
  )
  planks.name = 'Blackpine timber deck'
  function span() {
    for (let j = 0; j <= 20; j++) {
      const s = 3120 + j * 14,
        a = path(s),
        b = path(s + 14),
        v = local(a)
      for (const k of pair) {
        const x = k * 8.31
        const edge = (p, y, z = 0) => cross(p, x, y, z)
        timber(v, x, 2, 0, 0.36, 9.23, 0.36, '#ad683e', '#5e3627')
        timber(v, x, 1.18, 0, 0.39, 0.22, 0.39, dark, dark)
        timber(v, x, 8.12, 0, 0.39, 0.22, 0.39, dark, dark)
        board(v, x, 7.98, -0.41, 0.12, 0.24, '#d29555')
        if (j % 4 === 0) timber(v, x, -18, 0, 0.58, 18.4, 0.68, '#553529', '#331f20')
        if (j < 20) {
          quad(edge(a, 0.8), edge(a, 1.74), edge(b, 9.38), edge(b, 8.44), '#9c5634')
          const inside = (p, y) => cross(p, x - 0.12 * k, y)
          quad(inside(a, 9.38), inside(a, 8.44), inside(b, 0.8), inside(b, 1.74), '#57312c')
          quad(edge(a, 9), edge(a, 9.78), edge(b, 9.78), edge(b, 9), '#b56b3c')
          quad(edge(a, 1.25), edge(a, 1.54), edge(b, 1.54), edge(b, 1.25), '#c37e4a')
          quad(edge(a, -1.5), edge(a, 0.02), edge(b, 0.02), edge(b, -1.5), '#412a28')
          const half = local(path(s + 7))
          timber(half, x, 5.12, 0, 0.23, 0.62, 0.62, dark, '#51332c')
          board(half, x, 4.97, -0.64, 0.15, 0.29, '#de9b52')
        }
        bulb(v, x - k * 0.37, 2.2, -0.44, 0.9)
        if (j % 2 === 0) spill(path(s - 4), path(s + 4), k * 5.9, 1.1, '#af5b25')
        quad(
          v(x - k * 0.26, 6.86, -0.24),
          v(x - k * 0.26, 7.69, -0.24),
          v(k * 5.94, 9.53, -0.24),
          v(k * 5.22, 9.53, -0.24),
          '#a3542f'
        )
      }
      timber(v, 0, 9.76, 0, 8.76, 0.34, 0.33, '#895035', '#674432')
      if (j > 0) {
        timber(v, 0, 9.33, 0, 1.61, 0.12, 0.18, cream, amber)
        bulb(v, 0, 9.32, -0.2, 1.12)
      }
      if (j % 4 === 0) flush()
    }
  }

  // The brook and millpond are below the rail. A shared ripple texture
  // scrolls with the game clock so replay and reduced motion stay deterministic.
  const water = material(
    surface(512, 512, (ctx, w, h) => {
      ctx.fillStyle = '#133844'
      ctx.fillRect(0, 0, w, h)
      for (let i = 0; i < 1900; i++) {
        ctx.fillStyle = ['#28596a', '#416476', '#091f31', '#194551'][i % 4]
        ctx.fillRect(dice() * w, dice() * h, 1 + 45 * dice(), 1 + dice())
      }
    })
  )
  function creek(p, q, k, s, pond) {
    const far = pond ? 64 : 38
    quad(
      cross(p, k * 6, -3.18),
      cross(p, k * far, -3.18),
      cross(q, k * far, -3.18),
      cross(q, k * 6, -3.18),
      '#ffffff',
      water,
      [0, s / 28, 1, (s + 4) / 28]
    )
    if (s % 12 === 0 && (pond || s < 2460 || s > 2540))
      pine(plumb(p), k * far, -6, 14 + 20 * dice())
    if (pond && (s === 3752 || s === 3904 || s === 4052)) {
      // Millpond cabins on pilings, with a short pier and a broken amber reflection.
      const v = local(plumb(p)),
        x = -28
      for (const d of pair)
        for (const z of [-4, 4]) timber(v, x + d * 5, -4.7, z, 0.27, 4, 0.27, '#3e302b', dark)
      timber(v, x, 1.2, 0, 6, 2.2, 5, '#713923', '#492820')
      timber(v, x + 1, -0.97, -6, 8.7, 0.13, 1.4, '#aa6336', '#492820')
      board(v, x, -0.94, -5.12, 0.86, 3.17, '#281e20')
      board(v, x, 0.8, -5.14, 0.46, 0.9, amber)
      timber(v, x + 3.6, 5.2, 1, 0.48, 1.83, 0.4, dark, '#473835')
      for (const d of pair) {
        quad(
          v(x, 6, -5.8),
          v(x, 6, 5.8),
          v(x + 6.65 * d, 3.32, 5.8),
          v(x + 6.65 * d, 3.32, -5.8),
          '#262632'
        )
        quad(
          v(x, 6, -5.8),
          v(x, 6.32, -5.8),
          v(x + 6.65 * d, 3.64, -5.8),
          v(x + 6.65 * d, 3.32, -5.8),
          '#b66b40'
        )
        for (const z of [-3, 0, 3])
          timber(v, x + 6 * d, 1.68, z, 0.05, 0.86, 0.94, '#573d29', amber)
        board(v, x + d * 3.2, 0.6, -5.1, 1.1, 1.55, cream)
        board(v, x + d * 3.2, 0.6, -5.16, 0.06, 1.55, dark)
        board(v, x + d * 3.2, 1.35, -5.16, 1.1, 0.09, dark)
        bulb(v, x + d * 3.2, 1.42, -5.19, 0.78)
      }
      quad(v(x - 6, 3.4, -5), v(x + 6, 3.4, -5), v(x, 6, -5), v(x, 6, -5), '#82422d')
      for (let i = 0; i < 44; i++) {
        const z = -9 - i * 0.36,
          a = x + 3.2 + sin(i) * 0.46,
          r = 0.32 + dice() * 1.19
        quad(
          v(a - r, -2.62, z),
          v(a + r, -2.62, z),
          v(a + r, -2.62, z + 0.1),
          v(a - r, -2.62, z + 0.1),
          '#eb9846'
        )
      }
    }
    if (s % 44 === 0) {
      const x = k * (15 + 18 * dice())
      side(p, x, -3.2, 0.4, 7.32, '#3e2d2a')
      lamp(p, x, 4.04, amber)
      for (let i = 0; i < 24; i++) {
        const v = local(p),
          z = -i * 0.69,
          r = 0.36 + dice() * 0.91
        quad(
          v(x - r, -3.08, z),
          v(x + r, -3.08, z),
          v(x + r, -3.08, z + 0.17),
          v(x - r, -3.08, z + 0.17),
          '#fc934f'
        )
      }
    }
  }
  const markers = pins.flatMap((b) =>
    [150, 100, 50].map((d, j) => ({ at: b.apex - d, k: -b.dir, tile: 8 + j }))
  )
  function rail(p, q, s, k, pin, lane, branch, bridge) {
    const x = k * p.w,
      curve = path(s + 10, lane).k
    const bend = pin || abs(curve) > 0.004
    const hot = pin && -pin.dir === k
    const paint = hot ? amber : k < 0 ? moss : '#eac279'
    strip(p, q, x - 0.44 * k, 0.024, 0.14 * k, 0, '#dedbc5')
    if (bend) strip(p, q, x - 0.29 * k, 0.032, 0.32 * k, 0, s % 8 ? '#ea5532' : '#f7e4bd')
    strip(p, q, x, -0.88, 0, 1.12, '#1d212b')
    strip(p, q, x, 0.64, 0, 0.28, bridge ? '#8d5430' : '#435864')
    strip(p, q, x, 0.91, k * 0.16, 0, hot ? amber : '#b4cdca')
    if (s % 8 === 0) {
      side(p, x, -0.05, 0.13, 1.24, '#201923')
      side(p, x, 1.12, 0.164, 0.31, paint)
    }
    if (bridge) return
    if (branch && k === (lane ? -1 : 1)) return
    if (markers.some((m) => m.k === k && abs(m.at - s) < 8)) return
    if ((hot || (!pin && bend && Math.sign(curve) === -k)) && s % 12 === 0) {
      const v = local(p),
        u = x + 2 * k
      board(v, u, 1.12, 0, 1.53, 1.72, hot ? '#ffb437' : '#ecdb90')
      for (const j of [-1, 1]) {
        const a = u + j * 0.69
        for (const d of pair) {
          const y = 1.98 + d * 0.79
          quad(
            v(a - 0.58 * k, 1.98, -0.04),
            v(a + 0.11 * k, 1.98, -0.04),
            v(a + 0.69 * k, y, -0.04),
            v(a, y, -0.04),
            dark
          )
        }
      }
      board(v, u, -0.4, 0.05, 0.094, 1.55, dark)
    } else if (s % 40 === 0) {
      side(p, x + 0.48 * k, -1, 0.14, 6.3, dark)
      side(p, x - 0.23 * k, 5.23, 1.56, 0.16, '#483b30')
      lamp(p, x - 0.87 * k, 5.19, amber)
      side(p, x - 0.85 * k, 1.3, 3.34, 6, '#632d13', haloMat, -0.03)
    }
  }
  const beam = lookout()
  flush()
  mill()
  flush()
  span()
  course.userData.blackpine = (_s, t, still) => {
    beam.rotation.y = still ? 0.25 : sin(t * 0.61) * 0.69
    water.map.offset.y = still ? 0 : (t * 0.084) % 1
  }
  const over = (s) => s >= 3120 && s < 3400
  function dress(s, len, lane, p, q) {
    const branch = Pass.divided(s),
      fork = s >= split && s < join
    const pin = pins.find((b) => s >= b.start && s < b.end)
    if (gates.has(s)) portal(p, gates.get(s))
    if (!fork && s % 12 === 0) strip(p, q, -0.072, 0.033, 0.144, 0, '#e6cf95')
    if (!branch)
      for (const { at: m, k, tile } of markers) {
        if (m < s || m >= s + len) continue
        const at = path(m),
          x = k * (at.w + 1.89)
        sign(at, x, 1.25, 1.72, 2.08, tile, -0.21)
        side(at, x, -0.4, 0.24, 2.24, dark)
        lamp(at, x, 3.47, amber)
      }
    if (branch && !lane) median(p, q, s, len)
    for (const k of pair) {
      rail(p, q, s, k, pin, lane, branch, over(s))
      if (over(s) || (branch && k === (lane ? -1 : 1))) continue
      if (k === 1 && s >= 2400 && s < 2588) creek(p, q, k, s, false)
      else if (k < 0 && s >= 3632 && s < 4192) creek(p, q, k, s, true)
      else if (k < 0 && s >= -16 && s < 104) {
        quad(
          cross(p, -6, -1.1),
          cross(p, -38, -1.1),
          cross(q, -38, -1.1),
          cross(q, -6, -1.1),
          '#142323'
        )
        if (s % 8 === 0) pine(p, -36, -5, 18 + dice() * 14)
      } else {
        const clearing = [1540, 2440, 2472, 2548, 3080].find((d) => abs(d - s) < 10)
        if (clearing === s) logPile(p, k)
        bank(p, q, k, s, branch, clearing || markers.some((m) => m.k === k && abs(m.at - s) < 11))
      }
    }
  }
  return { deck: (s) => (over(s) ? planks : null), dress }
}
