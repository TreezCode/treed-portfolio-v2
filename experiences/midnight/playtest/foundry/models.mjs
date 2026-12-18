import * as T from './three.module.min.js'
import { cars } from './setups.mjs'
const PI = Math.PI
// Body sections run from nose to tail. Dimensions are metres, including the
// cabin stations [longitudinal position, crown height, half roof span].
const shell = [
  {
    axles: [-1.37, 1.32],
    radius: 0.342,
    belt: [
      [-2.29, 0.75, 0.69],
      [-2.23, 0.9, 0.75],
      [-2.07, 0.935, 0.806],
      [-1.47, 0.968, 0.854],
      [-0.86, 0.935, 0.89],
      [0.22, 0.91, 0.904],
      [1.3, 0.968, 0.93],
      [2.12, 0.948, 0.945],
      [2.27, 0.886, 0.92],
    ],
    cabin: [
      [-1.025, 0.896, 0.797],
      [-0.4, 1.3, 0.697],
      [-0.26, 1.335, 0.68],
      [0.47, 1.342, 0.688],
      [0.73, 1.303, 0.71],
      [1.52, 0.945, 0.833],
    ],
    door: 0.38,
    spokes: 6,
  },
  {
    axles: [-1.28, 1.27],
    radius: 0.351,
    belt: [
      [-2.25, 0.53, 0.5],
      [-2.2, 0.73, 0.58],
      [-2.086, 0.854, 0.656],
      [-1.8, 0.96, 0.756],
      [-1.35, 0.988, 0.82],
      [-0.75, 0.925, 0.831],
      [-0.06, 0.894, 0.834],
      [0.53, 0.927, 0.84],
      [1.17, 0.991, 0.913],
      [1.55, 0.995, 0.947],
      [1.95, 0.957, 0.902],
      [2.1, 0.877, 0.844],
      [2.17, 0.78, 0.795],
    ],
    cabin: [
      [-1.18, 0.822, 0.78],
      [-0.55, 1.174, 0.672],
      [-0.29, 1.255, 0.659],
      [0.04, 1.292, 0.65],
      [0.43, 1.276, 0.648],
      [0.7, 1.218, 0.651],
      [1.65, 0.953, 0.787],
    ],
    door: 0.43,
    spokes: 5,
  },
  {
    axles: [-1.31, 1.31],
    radius: 0.326,
    belt: [
      [-2.187, 0.79, 0.74],
      [-2.144, 0.874, 0.797],
      [-1.8, 0.887, 0.85],
      [-0.93, 0.906, 0.924],
      [0.3, 0.879, 0.961],
      [1.21, 0.914, 0.989],
      [2.05, 0.892, 0.99],
      [2.19, 0.817, 0.963],
    ],
    cabin: [
      [-1.005, 0.935, 0.784],
      [-0.4, 1.388, 0.68],
      [-0.25, 1.429, 0.665],
      [0.777, 1.438, 0.665],
      [0.942, 1.385, 0.673],
      [1.393, 1.003, 0.801],
    ],
    door: 0.11,
    spokes: 10,
  },
  {
    axles: [-1.38, 1.21],
    radius: 0.342,
    belt: [
      [-2.26, 0.77, 0.465],
      [-2.19, 0.89, 0.546],
      [-1.94, 0.93, 0.65],
      [-1.37, 0.963, 0.795],
      [-0.82, 0.931, 0.807],
      [0.42, 0.891, 0.794],
      [1.24, 0.982, 0.86],
      [2.07, 0.961, 0.895],
      [2.26, 0.923, 0.877],
    ],
    cabin: [
      [-1.372, 0.78, 0.754],
      [-0.591, 1.11, 0.69],
      [-0.328, 1.18, 0.65],
      [0.12, 1.193, 0.661],
      [0.542, 1.149, 0.64],
      [1.594, 0.869, 0.773],
    ],
    door: 0.308,
    spokes: 7,
  },
]
const color = (c, e = 0) =>
  new T.MeshPhongMaterial({ color: c, emissive: e, shininess: 30, side: T.DoubleSide })
const lit = (c) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide })
const cube = new T.BoxGeometry()
const disk = new T.CylinderGeometry(1, 1, 1, 40)
function mesh(g, geo, m, x = 0, y = 0, z = 0) {
  const t = new T.Mesh(geo, m)
  t.position.set(x, y, z)
  g.add(t)
  return t
}
function box(g, m, x, y, z, w, h, d) {
  const t = mesh(g, cube, m, x, y, z)
  t.scale.set(w, h, d)
  return t
}
function wheelPart(g, m, x, y, z, r, d) {
  const t = mesh(g, disk, m, x, y, z)
  t.rotation.z = PI / 2
  t.scale.set(r, d, r)
  return t
}
function panel(g, m, points, index) {
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
  body.setIndex(index)
  body.computeVertexNormals()
  return mesh(g, body, m)
}
function skin(g, m, rows) {
  const w = rows[0].length,
    i = []
  for (let r = 1; r < rows.length; r++)
    for (let c = 1; c < w; c++) {
      const v = w * r + c
      i.push(v - w - 1, v - 1, v, v, v - w, v - w - 1)
    }
  return panel(g, m, rows.flat(), i)
}
function bar(g, m, a, b, r = 0.014) {
  const p = new T.Vector3(...a),
    q = new T.Vector3(...b)
  const t = box(g, m, 0, 0, 0, r, r, p.distanceTo(q))
  t.position.copy(p.lerp(q, 0.5))
  t.lookAt(q)
  return t
}
function line(g, m, points, r) {
  for (let i = 1; i < points.length; i++) bar(g, m, points[i - 1], points[i], r)
}
function interpolate(rows, z) {
  let i = 1
  while (i < rows.length - 1 && rows[i][0] < z) i++
  const a = rows[i - 1],
    b = rows[i],
    u = (z - a[0]) / (b[0] - a[0])
  return a.map((v, n) => v + u * (b[n] - v))
}
export function graphic(w, h, draw) {
  const elem = document.createElement('canvas')
  elem.width = w
  elem.height = h
  draw(elem.getContext('2d'), w, h)
  const t = new T.CanvasTexture(elem)
  t.colorSpace = T.SRGBColorSpace
  return t
}
export function shadowTexture() {
  return graphic(256, 256, (c) => {
    const grad = c.createRadialGradient(128, 128, 18, 128, 128, 128)
    grad.addColorStop(0, '#000f')
    grad.addColorStop(0.64, '#000d')
    grad.addColorStop(1, '#0000')
    c.fillStyle = grad
    c.fillRect(0, 0, 256, 256)
  })
}
// The fifth bay uses the same coachwork as Career and Quick Race. Keep the
// test scene independent of the game's road atlas and long-course camera.
function velt(spec) {
  const g = new T.Group()
  const halo = graphic(128, 128, (c) => {
    const glow = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    glow.addColorStop(0, '#ffff')
    glow.addColorStop(0.26, '#fff5')
    glow.addColorStop(1, '#fff0')
    c.fillStyle = glow
    c.fillRect(0, 0, 128, 128)
  })
  const body = window.buildCoupe(g, 'parked', T, {
    surface: graphic,
    glow: halo,
    shine: halo,
    shadow: shadowTexture(),
  })
  let distance = 0
  return {
    g,
    stage(stage) {
      body.configure('velt', spec.color, null, 'VELT', { stage })
    },
    roll(speed, steer, brake, dt) {
      distance += speed * dt
      body.roll({ speed, s: distance, steer }, 0, brake)
    },
  }
}
export function vehicle(id, env) {
  if (cars[id].model === 'velt') return velt(cars[id])
  const spec = cars[id],
    { axles, radius, belt, cabin, door, spokes } = shell[id]
  const g = new T.Group(),
    wheels = []
  const metal = (c, f, s) =>
    new T.MeshPhongMaterial({
      color: c,
      shininess: 68,
      specular: s,
      reflectivity: f,
      combine: T.MixOperation,
      envMap: env,
      side: T.DoubleSide,
    })
  const paint = metal(spec.color, 0.225, 0x9abbe2),
    trim = metal(0x10131d, 0.14, 0x393945),
    black = color(0x0a0b12),
    rubber = color(0x13151e),
    glass = metal(0x121a28, 0.41, 0x4e6e8a),
    polished = metal(0xdce2f9, 0.44, 0xe3f1ff),
    rim = metal(spec.wheel, 0.28, 0xac9682),
    rotor = color(0x4b4f61)
  const red = lit(0xff252e),
    reflex = lit(0x741022),
    lamp = lit(0xf5fffc),
    amber = lit(0xffab3a)
  const nose = belt[0][0],
    tail = belt.at(-1)[0]
  const axleY = radius + 0.004
  const cross = (z) => interpolate(belt, z)
  // Flared metal eyebrows with real cutouts and dark inner wells.
  const cut = radius + 0.055
  const sections = belt.map(([z]) => z)
  for (const z of axles) sections.push(z - cut - 0.018, z + cut + 0.018)
  for (const z of axles)
    for (let i = 0; i <= 22; i++) sections.push(z - cut * Math.cos((i * PI) / 22))
  const profile = sections
    .sort((a, b) => a - b)
    .map((z) => {
      const [, w, h] = cross(z)
      const d = Math.min(...axles.map((ax) => Math.abs(ax - z)))
      const onArch = d <= cut + 0.001
      const low = onArch ? axleY + Math.sqrt(Math.max(0, cut * cut - d * d)) : 0.161
      const arch = onArch ? 0.016 : 0
      return [
        [w * 0.942 + arch, 0.151 + low * 0.05, z],
        [w + arch, low, z],
        [w + arch, Math.max(low, h - 0.197), z],
        [w, h - 0.112, z],
        [w - 0.035, h - 0.047, z],
        [w - 0.112, h - 0.012, z],
        [w * 0.66, h, z],
      ]
    })
  // Omit the bottom lip where it would close a wheel cutout.
  const left = profile.map((row) => row.slice(1).map(([x, y, z]) => [-x, y, z]))
  const right = profile.map((row) => row.slice(1).reverse())
  skin(
    g,
    paint,
    left.map((row, i) => [...row, ...right[i]])
  )
  for (const [z, w, h] of [belt[0], belt.at(-1)]) {
    panel(
      g,
      paint,
      [
        [-w, 0.165, z],
        [w, 0.165, z],
        [w, h - 0.111, z],
        [w - 0.044, h - 0.043, z],
        [w - 0.112, h - 0.012, z],
        [w * 0.66, h, z],
        [-w * 0.66, h, z],
        [-w + 0.112, h - 0.012, z],
        [-w + 0.044, h - 0.043, z],
        [-w, h - 0.111, z],
      ],
      Array.from({ length: 8 }, (_, n) => [0, n + 1, n + 2]).flat()
    )
  }
  box(g, black, 0, 0.238, 0, 1.48, 0.248, 3.85)
  const roof = cabin.slice(1, -1)
  const top = id === 3 ? trim : paint
  skin(
    g,
    top,
    roof.map(([z, h, w]) => [
      [-w, h - 0.044, z],
      [-w * 0.8, h - 0.006, z],
      [0, h + 0.013, z],
      [w * 0.8, h - 0.006, z],
      [w, h - 0.044, z],
    ])
  )
  function edge(z, sign) {
    const [, w, h] = cross(z)
    return [sign * (w - 0.086), h - 0.025, z]
  }
  for (const back of [false, true]) {
    const group = back ? [roof.at(-1), cabin.at(-1)] : [cabin[0], roof[0]]
    skin(
      g,
      glass,
      group.map(([z, h, w]) => [
        [-w, h - 0.044, z],
        [-w * 0.8, h - 0.006, z],
        [0, h + 0.013, z],
        [w * 0.8, h - 0.006, z],
        [w, h - 0.044, z],
      ])
    )
  }
  for (const s of [-1, 1]) {
    const panes = cabin.map(([z, h, w]) => [edge(z, s), [s * w, h - 0.044, z]])
    skin(g, glass, panes)
    line(
      g,
      trim,
      panes.map((p) => p[0]),
      0.025
    )
    line(
      g,
      top,
      panes.map((p) => p[1]),
      0.047
    )
    for (const pair of [panes[0], panes.at(-1)]) bar(g, top, ...pair, 0.045)
    const z = cabin.at(-1)[0]
    const rearSide = z - (id === 1 ? 0.47 : id === 2 ? 0.222 : 0.322)
    const [, pillarH, pillarW] = interpolate(cabin, rearSide)
    const pillarFoot = edge(rearSide - 0.105, s)
    pillarFoot[0] += s * 0.012
    skin(g, top, [
      [pillarFoot, [s * (pillarW + 0.012), pillarH - 0.039, rearSide]],
      [edge(z, s), panes.at(-1)[1]],
    ])
    const [, hh, ww] = interpolate(cabin, door)
    bar(g, black, edge(door, s), [s * ww, hh - 0.04, door], id === 2 ? 0.079 : 0.043)

    for (const d of [door, -0.795, ...(id === 2 ? [0.932] : [])]) {
      const [, w, h] = cross(d)
      const shortened = d > 0.53
      line(
        g,
        trim,
        [
          edge(d, s),
          [s * (w - 0.032), h - 0.041, d],
          [s * (w + 0.004), h - 0.11, d],
          [s * (w + 0.004), shortened ? 0.608 : 0.222, shortened ? d - 0.11 : d],
        ],
        0.008
      )
      if (d > 0) box(g, trim, s * (w + 0.004), h - 0.172, d - 0.153, 0.024, 0.028, 0.165)
    }
    const mirror = edge(-0.677, s)
    bar(g, trim, mirror, [s * 1.01, mirror[1] + 0.066, -0.66], 0.044)
    const hull = box(
      g,
      id === 3 ? trim : paint,
      s * 1.052,
      mirror[1] + 0.071,
      -0.64,
      0.19,
      0.092,
      0.127
    )
    hull.rotation.y = -s * 0.16
    box(g, glass, s * 1.052, mirror[1] + 0.071, -0.571, 0.154, 0.073, 0.013).rotation.y = -s * 0.16
    for (const z of axles) {
      const ring = []
      for (let i = 0; i <= 22; i++) {
        const a = (i * PI) / 22,
          l = z - cut * Math.cos(a)
        const x = cross(l)[1] + 0.017
        ring.push([
          [s * (x + 0.007), axleY + Math.sin(a) * cut, l],
          [s * (x + 0.004), axleY + Math.sin(a) * (cut + 0.033), l - 0.033 * Math.cos(a)],
        ])
      }
      skin(g, paint, ring)
      skin(
        g,
        black,
        ring.map(([v]) => [v, [v[0] * 0.7, v[1], v[2]]])
      )
      wheelPart(g, black, s * 0.72, axleY, z, cut, 0.05)
      const y = radius,
        face = cross(z)[1] + 0.009
      const knuckle = new T.Group()
      knuckle.position.set(s * (face - 0.125), y, z)
      g.add(knuckle)
      const wheel = new T.Group()
      knuckle.add(wheel)
      wheels.push({ wheel, knuckle, front: z < 0 })
      const ringAt = (r, d, depth, m) => {
        const t = mesh(wheel, new T.TorusGeometry(r, d, 9, 40), m, depth * s, 0, 0)
        t.rotation.y = PI / 2
      }
      wheelPart(wheel, rubber, 0, 0, 0, y, 0.198)
      ringAt(y - 0.036, 0.034, 0.092, rubber)
      ringAt(y - 0.061, 0.007, 0.126, black)
      ringAt(y - 0.087, 0.015, 0.127, polished)
      wheelPart(wheel, black, 0.098 * s, 0, 0, y - 0.095, 0.038)
      wheelPart(wheel, rotor, 0.117 * s, 0, 0, y - 0.141, 0.008)
      wheelPart(wheel, black, 0.121 * s, 0, 0, y - 0.177, 0.01)
      box(knuckle, color(id === 2 ? 0xf1af16 : 0xe33722), s * 0.128, 0, 0.148, 0.023, 0.164, 0.057)
      for (let k = 0; k < spokes; k++) {
        const phi = (2 * PI * k) / spokes
        const dist = (y - 0.056) * 0.5
        box(
          wheel,
          rim,
          s * 0.147,
          dist * Math.cos(phi),
          dist * Math.sin(phi),
          0.03,
          y - 0.117,
          id === 2 ? 0.023 : 0.042
        ).rotation.x = phi + 0.09
      }
      wheelPart(wheel, rim, s * 0.153, 0, 0, 0.061, 0.023)
      wheelPart(wheel, black, s * 0.171, 0, 0, 0.026, 0.012)
      for (let k = 0; k < 5; k++)
        wheelPart(
          wheel,
          polished,
          s * 0.17,
          0.044 * Math.cos((k * 2 * PI) / 5),
          0.044 * Math.sin((k * 2 * PI) / 5),
          0.007,
          0.01
        )
    }
    box(g, id === 2 ? trim : paint, s * 0.905, 0.159, 0.003, 0.119, 0.092, 1.816)
    box(g, trim, s * 0.927, 0.114, -0.015, 0.11, 0.044, 1.77)
    if (id === 3) {
      const v = [
        [0.246, 0.522],
        [0.774, 0.668],
        [0.696, 0.274],
        [0.353, 0.293],
      ]
      panel(
        g,
        trim,
        v.map(([z, h]) => [s * (cross(z)[1] + 0.012), h, z]),
        [0, 1, 2, 0, 2, 3]
      )
      bar(g, paint, [s * 0.94, 0.314, 0.33], [s * 0.981, 0.658, 0.742], 0.034)
    }
  }
  // Front fascias and headlamp clusters differ completely between the bodies.
  const [, nw, nh] = belt[0],
    [, rw, rh] = belt.at(-1)
  box(g, trim, 0, 0.123, nose - 0.01, nw * 2.1, 0.059, 0.2)
  box(g, black, 0, 0.29, nose - 0.011, id === 1 ? 0.817 : 0.928, 0.196, 0.058)
  for (let i = 0; i < 5; i++)
    box(g, id === 2 ? black : rotor, 0, 0.22 + i * 0.032, nose - 0.047, 0.725, 0.009, 0.014)
  for (const s of [-1, 1]) {
    if (id === 0 || id === 2) {
      if (s === 1) box(g, black, 0, nh - 0.137, nose - 0.022, 0.569, 0.134, 0.042)
      if (id === 2 && s === 1) {
        box(g, polished, 0, nh - 0.22, nose - 0.038, 0.588, 0.017, 0.025)
        box(g, trim, 0, nh - 0.136, nose - 0.048, 0.572, 0.02, 0.023)
        box(g, paint, 0, 0.923, -1.357, 0.598, 0.124, 0.52).rotation.x = -0.065
        box(g, black, 0, 0.916, -1.626, 0.5, 0.081, 0.034)
      }
      const lampX = s * (nw - 0.224)
      box(g, black, lampX, nh - 0.138, nose - 0.024, 0.46, 0.145, 0.079)
      box(g, lamp, lampX, nh - 0.134, nose - 0.071, 0.382, 0.084, 0.023)
      box(g, amber, s * (nw - 0.012), nh - 0.14, nose - 0.064, 0.052, 0.093, 0.048)
      box(g, trim, s * 0.597, 0.293, nose - 0.033, 0.19, 0.114, 0.051)
      box(g, amber, s * 0.597, 0.323, nose - 0.059, 0.146, 0.018, 0.017)
    } else {
      const a = id === 1
      const lampX = s * (a ? 0.598 : 0.676)
      const holder = new T.Group()
      g.add(holder)
      holder.position.set(lampX, a ? 0.625 : 0.649, a ? -2.069 : -1.961)
      holder.rotation.y = -s * (a ? 0.44 : 0.08)
      holder.rotation.x = a ? 0.591 : 0.161
      box(holder, trim, 0, 0, 0, a ? 0.475 : 0.37, a ? 0.172 : 0.182, a ? 0.14 : 0.228)
      box(holder, lamp, 0, 0, a ? -0.076 : -0.118, a ? 0.398 : 0.328, 0.091, 0.025)
      box(holder, black, 0, 0, a ? -0.09 : -0.135, 0.012, 0.102, 0.023)
      box(g, amber, s * (nw - 0.084), 0.361, nose - 0.022, 0.142, 0.03, 0.016)
    }
    const exhaust = (x) => {
      const pipe = mesh(g, disk, polished, x, 0.188, tail - 0.025)
      pipe.rotation.x = PI / 2
      pipe.scale.set(0.059, 0.33, 0.059)
      const hollow = mesh(g, disk, black, x, 0.188, tail + 0.145)
      hollow.rotation.x = PI / 2
      hollow.scale.set(0.045, 0.014, 0.045)
    }
    if (id !== 1 || s === 1) exhaust(s * 0.601)
  }
  box(g, trim, 0, 0.234, tail - 0.004, rw * 1.9, 0.142, 0.075)
  box(g, id === 2 ? paint : trim, 0, rh - 0.189, tail + 0.013, rw * 1.97, 0.205, 0.041)
  const bulbs = []
  for (const s of [-1, 1]) {
    if (id === 0 || id === 1) {
      for (const [i, scale] of (id ? [0.075, 0.075, 0.056] : [0.088, 0.092]).entries()) {
        const x = s * (rw - 0.149 - i * (id ? 0.162 : 0.214))
        const pod = mesh(g, disk, reflex, x, rh - 0.188, tail + 0.052)
        pod.rotation.x = PI / 2
        pod.scale.set(scale, 0.032, scale)
        const ring = mesh(
          g,
          new T.TorusGeometry(scale * 0.761, 0.016, 7, 26),
          red,
          x,
          rh - 0.188,
          tail + 0.072
        )
        bulbs.push(ring)
      }
    } else {
      box(g, reflex, s * (rw - 0.212), rh - 0.178, tail + 0.044, 0.421, 0.163, 0.042)
      bulbs.push(box(g, red, s * (rw - 0.214), rh - 0.143, tail + 0.07, 0.396, 0.042, 0.019))
      box(g, amber, s * (rw - 0.125), rh - 0.212, tail + 0.066, 0.217, 0.04, 0.019)
    }
  }
  if (id === 3) bulbs.push(box(g, red, 0, rh - 0.14, tail + 0.074, 1.523, 0.026, 0.014))
  const plate = graphic(240, 80, (c, w, h) => {
    c.fillStyle = '#f6e9cc'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#0c1432'
    c.font = '900 49px Arial'
    c.textAlign = 'center'
    c.fillText('MMC 0' + (id + 1), w / 2, 58)
  })
  const badge = mesh(g, new T.PlaneGeometry(0.445, 0.148), lit(0xffffff), 0, 0.431, tail + 0.078)
  badge.material.map = plate
  const wing = new T.Group()
  g.add(wing)
  const rise = id === 1 ? 0.326 : id === 0 ? 0.223 : id === 3 ? 0.116 : 0.224
  for (const s of [-1, 1]) {
    const rx = id === 1 ? 0.821 : id === 3 ? 0.868 : 0.641
    bar(
      wing,
      paint,
      [s * rx, rh - 0.028, tail - 0.367],
      [s * rx, rh + rise, tail - 0.065],
      id === 1 ? 0.091 : 0.051
    )
    if (id === 0 || id === 2)
      box(wing, paint, s * rx, rh + rise - 0.06, tail - 0.096, 0.044, 0.176, 0.312)
  }
  box(
    wing,
    id === 0 ? trim : paint,
    0,
    rh + rise,
    tail - 0.09,
    id === 1 ? 1.718 : id === 3 ? 1.843 : 1.611,
    0.052,
    0.205
  ).rotation.x = -0.158
  bulbs.push(box(wing, red, 0, rh + rise - 0.027, tail + 0.012, 0.513, 0.015, 0.019))
  // Thin, painted air guides are fitted at stage II. The sedan stays discreet until III.
  const guides = new T.Group()
  g.add(guides)
  for (const s of [-1, 1]) {
    box(guides, trim, s * 0.976, 0.105, 0, 0.091, 0.062, 1.857)
    for (let i = 0; i < 3; i++)
      box(guides, trim, s * (0.159 + i * 0.132), 0.156, tail - 0.008, 0.022, 0.095, 0.309)
    for (let i = 0; i < 2; i++)
      box(
        guides,
        trim,
        s * 0.473,
        cross(-1.403 + i * 0.077)[2] + 0.01,
        -1.403 + i * 0.077,
        0.315,
        0.036,
        0.042
      )
  }
  const shadow = mesh(
    g,
    new T.PlaneGeometry(3.54, 6.52),
    new T.MeshBasicMaterial({
      map: shadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.95,
    }),
    0,
    0.009,
    0
  )
  shadow.rotation.x = -PI / 2
  function stage(level) {
    wing.visible = id !== 2 || level >= 3
    guides.visible = level >= 2
  }
  function roll(speed, steer, brake, dt) {
    for (const { wheel, knuckle, front } of wheels) {
      if (front) knuckle.rotation.y = -steer * 0.27
      wheel.rotation.x -= (speed * dt) / radius
    }
    red.color.set(brake ? 0xffad9e : 0xff212e)
  }
  return { g, roll, stage }
}
