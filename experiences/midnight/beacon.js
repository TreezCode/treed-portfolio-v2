// Two daymarks on the same headland. A smaller green pilot light marks the
// entrance and the striped keeper's station stands above the second climb.
window.CoastBeacon = function CoastBeacon({
  scene,
  at = 2880,
  offset = -40,
  height = 1,
  scale = 1,
}) {
  const T = THREE
  const { sin, cos, PI, max, min } = Math
  const small = scale < 0.85
  const pivot = Pass.path(at, 0, offset)
  const site = new T.Group()
  site.name = small ? 'Pilot light' : 'Sunbreak lighthouse'
  site.position.set(pivot.x, Pass.path(at).y + height, pivot.z)
  site.rotation.y = -pivot.a
  site.scale.setScalar(scale)
  scene.add(site)

  // Bake the facets, warm rim light and shadow under each cornice into one
  // static mesh. No textures, shadow maps or per-frame geometry for the rock.
  let seed = at
  const dice = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const vertices = [],
    colors = [],
    indices = []
  const tints = new Map()
  function face(points, color, light = 1) {
    if (!tints.has(color)) tints.set(color, new T.Color(color))
    const { r, g, b } = tints.get(color)
    const n = vertices.length / 3
    for (const p of points) {
      vertices.push(...p)
      colors.push(r * light, g * light, b * light)
    }
    indices.push(n, n + 1, n + 2)
    if (points.length === 4) indices.push(n, n + 2, n + 3)
  }
  const tau = PI * 2
  const around = (a, y, r, dx = 0) => [sin(a) * r + cos(a) * dx, y, cos(a) * r - sin(a) * dx]
  const unit = (v) => min(1, max(0, v))
  const red = small ? '#249f9c' : '#e54634'
  const shadow = small ? '#145473' : '#88223b'
  const shell = '#ffe5be',
    iron = '#322639',
    brass = '#ec995b'
  const lens = small ? '#dbfffc' : '#fffbd1',
    glow = small ? '#6af1ff' : '#ffaf49'
  function ring(y, top, r, R, color, power = 1, sides = 28) {
    for (let i = 0; i < sides; i++) {
      const a = (i * tau) / sides,
        b = ((i + 1) * tau) / sides
      const light = 0.38 + 0.7 * unit(sin((a + b) / 2 + 0.15))
      face(
        [around(a, y, r), around(b, y, r), around(b, top, R), around(a, top, R)],
        color,
        light * power
      )
    }
  }
  function panel(a, r, y, width, h, col, dr = 0, dx = 0) {
    const l = dx - width / 2,
      u = dx + width / 2
    face(
      [
        around(a, y, r, l),
        around(a, y, r, u),
        around(a, y + h, r + dr, u),
        around(a, y + h, r + dr, l),
      ],
      col
    )
  }
  function box(x, y, z, w, h, d, col) {
    const l = x - w / 2,
      r = x + w / 2,
      b = z - d / 2,
      f = z + d / 2,
      t = y + h
    face(
      [
        [l, y, f],
        [r, y, f],
        [r, t, f],
        [l, t, f],
      ],
      col,
      0.66
    )
    face(
      [
        [r, y, f],
        [r, y, b],
        [r, t, b],
        [r, t, f],
      ],
      col
    )
    face(
      [
        [r, y, b],
        [l, y, b],
        [l, t, b],
        [r, t, b],
      ],
      col,
      0.81
    )
    face(
      [
        [l, y, b],
        [l, y, f],
        [l, t, f],
        [l, t, b],
      ],
      col,
      0.42
    )
    face(
      [
        [l, t, f],
        [r, t, f],
        [r, t, b],
        [l, t, b],
      ],
      col,
      1.1
    )
  }

  // A continuous irregular skirt reaches through the water. Branching veins
  // of sunlit rock join a flatter turf shelf above the darker tidal ledges.
  const count = 29
  const perimeter = Array.from({ length: count }, (_, i) => [
    (tau * (i + dice() * 0.44)) / count,
    dice(),
  ])
  let previous
  for (const [y, rad, rough, col] of [
    // Even the high pilot light has to reach the sea below the entire pass.
    [-430, 21, 0, '#201e36'],
    [-38, 21.5, 7.5, '#232038'],
    [-23, 20, 5.4, '#463046'],
    [-18, 21.36, 3.4, '#694154'],
    [-15, 19, 3.1, '#503047'],
    [-10, 21, 3.1, '#30263e'],
    [-7, 19, 2, '#50334a'],
    [-4.8, 19, 1, '#865064'],
    [-2.2, 17, 1.6, '#44324a'],
    [-0.52, 16, 0.44, '#ac675a'],
    [-0.12, 15.4, 0.1, '#888056'],
    [0, 0, 0, '#655748'],
  ]) {
    const row = perimeter.map(([a, n]) =>
      around(a, y + rough * (dice() - 0.5), rad * (0.87 + 0.12 * n + 0.065 * dice()))
    )
    if (previous)
      for (let i = 0; i < count; i++) {
        const j = (i + 1) % count
        const light = 0.32 + 0.6 * unit(sin(perimeter[i][0]))
        face([previous[i], previous[j], row[i]], col, light * (0.7 + dice() * 0.5))
        face([row[i], previous[j], row[j]], col, light * (0.8 + dice() * 0.55))
      }
    previous = row
  }
  // A narrow stair follows the natural ledge beneath the keeper's rail.
  if (!small) {
    for (let i = 0; i < 29; i++) {
      const a = 1.42 - i * 0.032,
        b = a - 0.032
      const y = -i * 0.268
      const r = 14 + 6 * Math.sin((i * PI) / 60)
      const corner = (angle, dy, distance) => around(angle, y + dy, r + distance)
      face(
        [corner(a, 0, -1.2), corner(a, 0, 1.6), corner(b, 0, 1.6), corner(b, 0, -1.2)],
        '#ca8b68'
      )
      face(
        [corner(b, 0, -1.2), corner(b, 0, 1.6), corner(b, -0.28, 1.6), corner(b, -0.28, -1.2)],
        iron
      )
      face(
        [corner(a, 0, 1.6), corner(b, 0, 1.6), corner(b, -0.75, 1.6), corner(a, -0.75, 1.6)],
        shadow
      )
      if (i % 3 === 0) panel(a, r + 1.52, y - 0.3, 0.16, 1.46, iron)
      if (i % 3 === 0 && i > 0) {
        const upper = 14 + 6 * sin(((i - 3) * PI) / 60) + 1.52
        face(
          [
            corner(a, 1, 1.52),
            corner(a, 1.12, 1.52),
            around(a + 0.096, y + 1.924, upper),
            around(a + 0.096, y + 1.804, upper),
          ],
          iron
        )
      }
    }
  }
  for (let i = 0; i < 60; i++) {
    const a = dice() * tau,
      r = 13.5 + dice() * 1.2
    const [x, , z] = around(a, 0, r)
    const h = 0.28 + dice() ** 2 * 1.45
    if (x > 11 && z > 0) continue
    const point = (angle) => [x + sin(angle) * 0.8, -0.2, z + cos(angle) * 0.8]
    for (let k = 0; k < 3; k++) {
      const b = a + 2.1 * k
      face(
        [point(b), [x - 0.52, h, z], point(b + 2.1)],
        k === 0 ? '#ad7845' : k === 1 ? '#543c43' : '#745543'
      )
    }
  }
  ring(-0.4, 0.64, 6.7, 6.65, iron)
  ring(0.64, 0.71, 6.65, 4.65, '#b37964')
  ring(0.71, 1.48, 4.65, 4.65, shadow)
  ring(1.48, 1.73, 4.74, 4.51, red)
  const radius = (y) => 4.65 - y * 0.084
  for (let row = 0; row < 5; row++) {
    const y = 1.73 + row * 5.4,
      t = y + 5.4
    const col = (small ? row === 2 || row === 3 : row % 2 === 1) ? red : shell
    ring(y, t, radius(y), radius(t), col)
    ring(t - 0.105, t, radius(t) + 0.05, radius(t) + 0.05, col, 0.56)
    for (let k = 0; k < 11; k++) {
      const a = dice() * tau,
        h = 0.12 + dice() * 0.8
      panel(a, radius(t - h) + 0.014, t - h, 0.032 + dice() * 0.09, h, col, -h * 0.084)
    }
    for (let k = 0; k < 4; k++) {
      const a = 0.46 + (k * PI) / 2,
        base = y + 1.72
      if (!row && !k) continue
      panel(a, radius(base) + 0.03, base, 1.18, 1.96, iron, -0.16)
      panel(
        a,
        radius(base) + 0.045,
        base + 0.17,
        0.76,
        1.54,
        row === 2 || row === 4 ? '#ffce73' : '#4e374c',
        -0.13
      )
      panel(a, radius(base) + 0.04, base + 0.99, 0.86, 0.105, iron)
      panel(a, radius(base) + 0.2, base - 0.1, 1.44, 0.235, brass)
    }
  }
  panel(0.46, 4.79, 0.72, 2.74, 4.68, shell, -0.45)
  panel(0.46, 4.8, 0.72, 2.14, 4.22, iron, -0.4)
  panel(0.46, 4.84, 0.72, 1.68, 3.5, shadow, -0.35)
  panel(0.46, 4.51, 4.29, 1.72, 0.4, glow)
  // Bellied corbels, two rails and a ring of lantern panes.
  for (const [y, t, r, R, col, power] of [
    [27.5, 28.3, 2.41, 2.36, iron],
    [28.3, 29.1, 2.36, 3.4, shadow],
    [29.1, 29.45, 3.45, 3.7, red],
    [29.45, 29.72, 3.72, 3.72, iron],
    [29.72, 29.79, 3.72, 2.2, brass],
    [29.78, 30.86, 2.2, 2.2, red],
    [30.86, 31.1, 2.25, 2.25, iron],
    [31.1, 34.5, 2.08, 2.08, lens, 2.7],
    [31.11, 31.5, 2.1, 2.1, glow, 1.9],
    [34.1, 34.5, 2.1, 2.1, glow, 1.9],
    [34.5, 34.73, 2.55, 2.55, iron],
    [34.73, 34.94, 2.55, 2.55, red],
    [34.94, 36.21, 2.55, 1.36, shadow],
    [36.21, 36.72, 1.36, 0.5, red],
    [36.72, 37, 0.5, 0.28, brass],
    [37, 39, 0.15, 0.07, iron],
    [30.38, 30.48, 3.57, 3.57, iron],
    [31.02, 31.14, 3.57, 3.57, iron],
  ])
    ring(y, t, r, R, col, power)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    panel(a, 3.56, 29.69, 0.102, 1.45, iron)
    panel(a, 2.12, 31.1, 0.125, 3.46, iron)
    panel(a, 2.13, 31.4, 0.064, 2.9, glow, 0, 0.19)
  }
  if (!small) {
    // Keeper's cottage, rusted standing-seam roof and warm sash windows.
    box(9, -0.34, 1, 7.3, 0.7, 9.3, iron)
    box(9, 0.36, 1, 6.86, 4.08, 8.88, shell)
    for (const side of [-1, 1]) {
      const edge = 9 + side * 3.92
      face(
        [
          [5.57, 4.44, 1 + side * 4.44],
          [9, 6.89, 1 + side * 4.44],
          [12.43, 4.44, 1 + side * 4.44],
        ],
        shell,
        side === 1 ? 0.66 : 0.9
      )
      face(
        [
          [edge, 4.21, -3.94],
          [9, 6.99, -3.94],
          [9, 6.99, 5.94],
          [edge, 4.21, 5.94],
        ],
        side < 0 ? shadow : red
      )
      box(edge, 4.03, 1, 0.14, 0.19, 9.9, shadow)
      for (let i = 0; i < 10; i++) {
        const z = i - 3.55
        face(
          [
            [edge, 4.24, z],
            [9, 7.02, z],
            [9, 7.02, z + 0.072],
            [edge, 4.24, z + 0.072],
          ],
          shadow
        )
      }
      face(
        [
          [edge, 4.21, 5.95],
          [9, 6.99, 5.95],
          [9, 6.78, 5.95],
          [edge, 4, 5.95],
        ],
        iron
      )
    }
    box(9, 6.9, 1, 0.28, 0.19, 10, brass)
    box(10.6, 5.48, -1, 0.85, 2.24, 0.9, shadow)
    box(10.6, 7.65, -1, 1, 0.27, 1.08, iron)
    for (let i = -1; i <= 1; i++) {
      const z = 1 + i * 2.7
      box(12.47, 1.29, z, 0.12, 2.28, 1.68, iron)
      box(12.54, 1.57, z, 0.1, 1.78, 1.26, '#ffd086')
      box(12.61, 2.5, z, 0.07, 0.125, 1.29, iron)
      box(12.61, 1.57, z, 0.07, 1.78, 0.11, iron)
      const x = 9 + i * 2.34
      box(x, i ? 1.22 : 0.36, 5.48, 1.53, i ? 2.41 : 3.29, 0.12, iron)
      box(x, i ? 1.42 : 0.37, 5.55, 1.19, i ? 1.96 : 3.04, 0.09, i ? '#ffd781' : shadow)
      box(x, 2.42, 5.61, 1.2, 0.1, 0.05, i ? iron : brass)
    }
    box(9, 4.85, 5.46, 1.25, 1.08, 0.1, iron)
    box(9, 5.02, 5.55, 0.91, 0.74, 0.1, '#ffd6a0')
    for (let i = 0; i < 3; i++)
      box(9, -0.16, 5.96 + i * 0.45, 2.5, 0.56 - 0.15 * i, 0.45, '#be8a6d')
    for (let i = 0; i <= 15; i++) {
      const a = 0.33 + i * 0.135
      const [x, , z] = around(a, 0, 13.45)
      box(x, -0.2, z, 0.16, 1.46, 0.16, iron)
      if (i && i !== 8 && i !== 9)
        for (const h of [0.55, 1.15])
          face(
            [
              around(a, h, 13.45),
              around(a - 0.135, h, 13.45),
              around(a - 0.135, h + 0.074, 13.45),
              around(a, h + 0.074, 13.45),
            ],
            iron
          )
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geometry.setIndex(indices)
  const masonry = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  )
  site.add(masonry)

  // Twin light cones share a single tapered mesh. Alpha runs to zero at
  // the tips, while depth testing lets the cliffs mask the beams.
  const beamGeometry = new T.BufferGeometry()
  const positions = [],
    rgba = [],
    faces = []
  for (const sign of [-1, 1])
    for (const width of [1.25, 0.86, 0.53, 0.24]) {
      for (const [length, r, alpha] of [
        [2.07, 1.19, 0.3],
        [18, 2.5, 0.15],
        [84, 7, 0.066],
        [171, 12.6, 0],
      ]) {
        for (let i = 0; i <= 10; i++) {
          const a = (tau * i) / 10
          const n = positions.length / 3
          positions.push(sign * length, r * width * sin(a), r * width * cos(a))
          rgba.push(1, 1, 1, alpha * (1 - width * 0.7))
          if (i && length > 3) faces.push(n - 12, n - 11, n, n - 12, n, n - 1)
        }
      }
    }
  beamGeometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  beamGeometry.setAttribute('color', new T.Float32BufferAttribute(rgba, 4))
  beamGeometry.setIndex(faces)
  const optics = { transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false }
  const beam = new T.Mesh(
    beamGeometry,
    new T.MeshBasicMaterial({
      ...optics,
      side: T.DoubleSide,
      forceSinglePass: true,
      color: small ? '#abfaff' : '#ffda91',
      vertexColors: true,
    })
  )
  beam.name = 'Fresnel beam'
  beam.position.y = 32.8
  site.add(beam)
  const corona = new T.Sprite(new T.SpriteMaterial({ ...optics, map: INK.glow, color: glow }))
  site.add(corona)
  return function turn(s, seconds, calm, daylight = 0) {
    const approach = at - s
    site.visible = approach > -200 && approach < 790
    if (!site.visible) return
    const angle = calm ? 0.16 : (small ? 0.37 : 1.69) + seconds * 0.74
    beam.rotation.y = angle
    const eye = Pass.path(s)
    // Undo the parent group's negative road bearing for the front of the lens.
    const bearing = Math.atan2(eye.x - pivot.x, eye.z - pivot.z) + pivot.a
    const glint = calm ? 0 : Math.abs(sin(bearing - angle)) ** 22
    const fade = unit((730 - approach) / 390) * unit((approach + 200) / 95)
    beam.material.opacity = fade * (1 - 0.45 * daylight)
    corona.position.set(2.38 * sin(bearing), 32.8, 2.38 * cos(bearing))
    corona.scale.setScalar(22 + 10 * glint)
    corona.material.opacity = fade * (0.76 + 0.34 * glint - 0.16 * daylight)
  }
}
