// The garage has its own local frame. The turntable and car share world origin.
// Geometry is created once, then trophies, shutters and fixtures follow the active save.
window.buildWorkshop = function buildWorkshop(scene) {
  const T = THREE,
    { surface, grad, glow } = INK,
    { PI, cos, sin } = Math
  const group = new T.Group()
  group.rotation.y = -0.34
  scene.add(group)
  const shutter = new T.Group(),
    lamps = new T.Group(),
    lift = new T.Group(),
    loft = new T.Group()
  const collection = new T.Group(),
    rented = new T.Group(),
    street = new T.Group(),
    power = new T.Group(),
    drawers = new T.Group(),
    rack = new T.Group(),
    signs = new T.Group()
  group.add(shutter, lamps, lift, loft, collection, rented, street, power, drawers)
  collection.add(rack, signs)
  shutter.name = 'Roller door'
  street.name = 'Service road'
  function point(x, y, z) {
    return group.localToWorld(new T.Vector3(x, y, z))
  }
  let seed = 27921
  const rand = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const dark = '#0b0e1e',
    plate = '#22253a',
    edge = '#474666',
    teal = '#99f6ff',
    amber = '#ffb47c'
  const bins = new Map(),
    block = new T.BoxGeometry(1, 1, 1).toNonIndexed()
  const baked = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const tmp = new T.Vector3(),
    light = new T.Color()
  // The beams, workbench, fixtures, tool chests and window mullions share one
  // static draw call per independently movable component. Bake the metal shading.
  function box(x, y, z, w, h, d, tint, parent = group, roll = 0) {
    let bin = bins.get(parent)
    if (!bin) {
      bin = { vertices: [], colors: [] }
      bins.set(parent, bin)
    }
    const p = block.attributes.position
    light.set(tint)
    for (let i = 0; i < p.count; i++) {
      tmp.fromBufferAttribute(p, i)
      const a = tmp.x * w,
        b = tmp.y * h
      bin.vertices.push(
        x + a * cos(roll) - b * sin(roll),
        y + b * cos(roll) + a * sin(roll),
        z + tmp.z * d
      )
      const shade = [0.38, 0.63, 1.57, 0.24, 1, 0.59][Math.floor(i / 6)]
      bin.colors.push(light.r * shade, light.g * shade, light.b * shade)
    }
  }
  function panel(map, x, y, z, w, h, parent = group, floor = false) {
    const plane = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map }))
    plane.position.set(x, y, z)
    if (floor) plane.rotation.x = -PI / 2
    parent.add(plane)
    return plane
  }
  function gleam(x, y, z, w, h, tint, power = 0.57, parent = group) {
    const item = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: tint,
        opacity: power,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
    )
    item.position.set(x, y, z)
    item.scale.set(w, h, 1)
    parent.add(item)
    return item
  }
  function tube(x, y, z, w, tint, parent = group) {
    box(x, y + 0.02, z - 0.05, w + 0.13, 0.125, 0.11, dark, parent)
    box(x, y, z + 0.024, w, 0.044, 0.046, tint, parent)
    gleam(x, y, z + 0.071, w * 1.72, 0.94, tint, 0.37, parent)
    gleam(x, y, z + 0.07, w * 1.59, 0.158, tint, 0.5, parent)
  }
  function pool(c, x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // Scored concrete with oily luminance under the windows.
  const floor = surface(1536, 1536, (c, w, h) => {
    c.fillStyle = grad(c, 0, h, ['#0e1221', '#282236', '#141324', '#0d0f1c'])
    c.fillRect(0, 0, w, h)
    pool(c, 1024, 520, 518, '#8cb4e355')
    pool(c, 502, 471, 382, '#bc3f5044')
    for (let i = 0; i < 43000; i++) {
      c.fillStyle = rand() > 0.5 ? '#a4a7e01d' : '#07081733'
      c.fillRect(w * rand(), h * rand(), 1 + rand() * 15, rand() * 2)
    }
    for (let i = 0; i <= w; i += 128) {
      c.fillStyle = '#050713aa'
      c.fillRect(i, 0, 2, h)
      c.fillRect(0, i, w, 2)
      c.fillStyle = '#a1acdd36'
      c.fillRect(i + 2, 0, 1, h)
      c.fillRect(0, i + 2, w, 1)
    }
    for (const x of [514, 1022]) {
      c.fillStyle = '#fca65b9e'
      c.fillRect(x, 382, 3, 950)
      for (let i = 384; i < 1270; i += 30) c.fillRect(x - 4, i, 7, 12)
    }
    // Contact shadows on the floor and reflected color from the inspection tubes.
    for (const [x, z, w, d] of [
      [-3.24, -3.53, 1, 0.78],
      [-4.113, -3.56, 1, 0.78],
      [6, -3.315, 1, 0.78],
      [-2.692, -4.85, 2.1, 1.24],
      [4.04, -4.46, 1.98, 0.92],
    ]) {
      c.save()
      c.translate(768 + x * 64, 768 + z * 64)
      c.scale(w, d)
      pool(c, 0, 0, 64, '#040411ff')
      c.restore()
    }
    for (const x of [-4.19, -1.09, 5.16, 8.33]) {
      c.save()
      c.translate(768 + x * 64, 768 - 4.5 * 64)
      c.scale(0.51, 2.93)
      pool(c, 0, 0, 74, x < 0 ? '#ff77464e' : '#51c1ff58')
      c.restore()
    }
  })
  // The slab ends at the sill so that the exterior puddles have depth.
  floor.repeat.y = 17.4 / 24
  panel(floor, 0, -0.082, 3.3, 24, 17.4, group, true)
  const turntable = surface(1024, 1024, (c, w, h) => {
    c.translate(512, 512)
    c.fillStyle = '#161826'
    c.fillRect(-512, -512, w, h)
    pool(c, -215, -388, 654, '#da835b88')
    pool(c, 302, -217, 688, '#9da4d19e')
    pool(c, -115, 245, 369, '#18243899')
    for (let j = 0; j < 33000; j++) {
      c.fillStyle = rand() > 0.48 ? '#aface019' : '#08071c24'
      c.fillRect(rand() * w - 512, rand() * h - 512, rand() * 6 + 1, rand() * 1.3)
    }
    function arc(radius, start, end, width, col) {
      c.strokeStyle = col
      c.lineWidth = width
      c.beginPath()
      c.arc(0, 0, radius, start, end)
      c.stroke()
    }
    for (let j = 0; j < 70; j++)
      arc(rand() * 380 + 70, rand() * PI * 2, rand() * PI * 2, rand() * 1.9, '#090c1638')
    for (const [r, size, col] of [
      [508, 8, '#070916'],
      [496, 10, '#575965'],
      [473, 32, '#10121e'],
      [453, 2, '#9794a2'],
      [420, 3, '#212536'],
    ])
      arc(r, 0, 2 * PI, size, col)
    for (let i = 0; i < 48; i++) {
      c.rotate(PI / 24)
      arc(476, 0.016, 0.119, 5, i % 3 ? '#656572' : '#d4c5b4')
      if (i % 4 === 0) {
        c.fillStyle = '#0b0d1abf'
        c.fillRect(-1, 0, 2, 452)
        c.fillStyle = '#af9b8f'
        c.fillRect(-3, 437, 6, 6)
      }
      if (i % 12 === 0) {
        c.fillStyle = '#f9af5e'
        for (let j = 0; j < 3; j++) c.fillRect(-22 + j * 17, 397, 10, 22)
      }
    }
  })
  const deck = new T.Mesh(
    new T.CircleGeometry(3.19, 96),
    new T.MeshBasicMaterial({ map: turntable })
  )
  deck.position.y = -0.003
  deck.rotation.x = -PI / 2
  group.add(deck)
  const rim = new T.Mesh(
    new T.CylinderGeometry(3.19, 3.2, 0.075, 96, 1, true),
    new T.MeshBasicMaterial({ color: '#0c0d19' })
  )
  rim.position.y = -0.041
  group.add(rim)
  // A layered port beyond the retracting door. Glass and the low skyline stay
  // behind the steel framing even at portrait field of view.
  const port = surface(2048, 768, (c, w, h) => {
    c.fillStyle = grad(c, 0, h, ['#100e27', '#291d53', '#673874', '#c36175', '#4c3569', '#13182d'])
    c.fillRect(0, 0, w, h)
    pool(c, 1400, 450, 361, '#ff8c8061')
    INK.disk(c, 1432, 397, 61, '#ffd29e')
    for (let j = 0; j < 580; j++) INK.disk(c, rand() * w, rand() * 410, 0.56 + rand(), '#dad9f799')
    for (let row = 0; row < 3; row++) {
      for (let x = 0; x < w; ) {
        const b = rand() * 61 + 22,
          y = 518 + row * 86 - 217 * rand() ** 3
        c.fillStyle = ['#493364', '#2b2a53', '#191d38'][row]
        c.fillRect(x, y, b, 650 - y)
        if (rand() > 0.5) {
          c.fillRect(x + b * 0.42, y - 24, 3, 26)
          INK.disk(c, x + b * 0.42, y - 24, 2, '#ff6877')
          c.fillStyle = rand() > 0.55 ? '#d858ab' : '#88b5df'
          c.fillRect(x, y, b, 3)
        }
        for (let a = x + 5; a < x + b - 4; a += 9)
          for (let j = y + 7; j < 641; j += 9)
            if (rand() > 0.56) {
              c.fillStyle = rand() > 0.61 ? '#ffba8b' : '#91a1d6'
              c.fillRect(a, j, 4, 3)
            }
        x += b + rand() * 6
      }
    }
    for (let i = 0; i < 1800; i++) {
      c.fillStyle = rand() > 0.5 ? '#ef87af4c' : '#8e98e62f'
      c.fillRect(rand() * w, 657 + rand() * 113, rand() * 26, 2)
    }
  })
  // The borrowed bay looks onto the same service lane throughout the story.
  // Owned bays share a second canvas repainted only when the location changes.
  const inks = ['#c5f953', '#ff9c4c', '#72fadf', '#b399fe', '#ffe794']
  const panorama = surface(1536, 704, () => {})
  const windowView = panel(panorama, 2.4, 2.6, -8.05, 15, 6.875, collection)
  function paintView(rank) {
    const c = panorama.image.getContext('2d')
    const { width: w, height: h } = c.canvas
    const ink = inks[rank]
    const [night, haze, horizon, river] = [
      ['#160f25', '#9c4147', '#ff9956', '#371628'],
      ['#080e26', '#18476c', '#58d5cf', '#0c1b31'],
      ['#131440', '#7c428a', '#ff8799', '#1c1246'],
      ['#0e1038', '#4d3267', '#ec9167', '#291d35'],
    ][rank - 1]
    // One repeatable seed per view. Visiting a different driver's garage
    // and returning should not change the skyline in a license portrait.
    let state = rank * 39217
    const noise = () => (state = (Math.imul(state, 16807) + 31) >>> 0) / 4294967296
    c.fillStyle = grad(c, 100, 600, [night, night, haze, horizon, river])
    c.fillRect(0, 0, w, h)
    const sunY = [0, 436, 376, 362, 324][rank]
    const sunX = 1020
    pool(c, sunX, sunY, 222, ink + '9c')
    INK.disk(c, sunX, sunY, rank === 4 ? 66 : 33, rank === 2 ? '#c4fdff' : '#ffe6ae')
    for (let i = 0; i < 120; i++) {
      c.fillStyle = noise() > 0.4 ? ink + '24' : night + '32'
      c.fillRect(noise() * w, 160 + noise() * 262, 23 + noise() * 146, 1 + noise() * 5)
    }
    for (let row = 0; row < 3; row++) {
      for (let x = 0; x < w; ) {
        const width = 16 + noise() * 47
        const roof = 430 + row * 28 - noise() ** 3 * (rank === 2 ? 190 : 90)
        c.fillStyle = [night + '59', night + 'ad', night][row]
        c.fillRect(x, roof, width, 504 - roof)
        if (noise() > 0.47) {
          c.fillRect(x + width / 3, roof - 22, 2, 22)
          INK.disk(c, x + width / 3, roof - 22, 1.6, '#ff544e')
        }
        c.fillStyle = ink
        if (rank === 2 || rank === 4) c.fillRect(x, roof, width, 2)
        for (let y = roof + 6; y < 500; y += 8) {
          for (let j = 2; j < width - 4; j += 7) {
            if (noise() > 0.6) {
              c.fillStyle = noise() > 0.5 ? ink : '#e7dcff99'
              c.fillRect(x + j, y, 4, 3)
            }
          }
        }
        x += width + noise() * 9
      }
    }
    if (rank === 3) {
      // A lit suspension bridge carries the expressway over the harbor.
      c.fillStyle = night
      c.fillRect(0, 416, w, 11)
      for (const x of [448, 799, 1150]) {
        c.fillRect(x - 6, 273, 12, 232)
        for (let j = 0; j < 351; j += 3) {
          const y = 286 + 119 * (1 - (j / 175.5 - 1) ** 2)
          c.fillStyle = night
          if (j % 15 === 0) c.fillRect(x + j, y, 2, 416 - y)
          c.fillStyle = '#ffca97'
          c.fillRect(x + j, y, 3, 3)
        }
        c.fillStyle = night
        INK.disk(c, x, 272, 3, '#ff4862')
      }
    }
    c.fillStyle = grad(c, 500, 680, [haze, river])
    c.fillRect(0, 501, w, h - 501)
    for (let i = 0; i < 1550; i++) {
      c.fillStyle = noise() > 0.7 ? ink + '99' : night + '88'
      c.fillRect(noise() * w, 501 + noise() * 148, 3 + noise() * 26, 2)
    }
    panorama.needsUpdate = true
  }
  box(-6.55, 3, -5.7, 11, 6.7, 0.38, plate)
  box(9.47, 3, -5.7, 8.6, 6.7, 0.38, plate)
  box(2.07, 5.07, -5.69, 6.32, 2.21, 0.38, dark)
  box(2.05, 0.27, -5.674, 6.31, 0.705, 0.32, plate, collection)
  box(9.31, 3, 0, 0.35, 8, 11, dark)
  box(0, 5.84, 0, 24, 0.4, 12, dark)
  for (let i = 0; i <= 6; i++)
    box(-1.1 + i * 1.045, 2.28, -5.628, 0.063, 3.43, 0.13, dark, collection)
  for (const y of [1.28, 3.4]) box(2.035, y, -5.598, 6.32, 0.06, 0.118, dark, collection)
  for (let i = -7; i < 21; i++) {
    box(2.035, 3.81 - i * 0.15, -5.403, 6.26, 0.153, 0.068, '#29293f', shutter)
    box(2.035, 3.731 - i * 0.15, -5.37, 6.26, 0.014, 0.062, '#56526a', shutter)
  }
  box(2.035, 0.749, -5.363, 6.27, 0.068, 0.088, dark, shutter)
  box(2.035, 4.7, -5.394, 6.33, 1.61, 0.37, dark)
  for (let i = -2; i <= 2; i++) {
    const x = 2.045 + i * 3.13
    if (!i) continue
    box(x, 2.36, -5.35, 0.276, 4.907, 0.5, dark)
    box(x, 2.36, -5.068, 0.144, 4.91, 0.072, edge)
    box(x, 2.139, -5.022, 0.034, 3.33, 0.041, i > 0 ? teal : '#ff694a', power)
    gleam(x, 2.19, -4.98, 0.64, 4.59, i > 0 ? teal : '#ff694a', 0.34, power)
    box(x, 0.347, -5.03, 0.436, 0.776, 0.537, '#272337')
    for (let j = 0; j < 3; j++) box(x, 0.147 + 0.22 * j, -4.752, 0.407, 0.088, 0.026, '#cf813c')
  }
  // Painted masonry and overhead conduit on the tool side of the bay.
  const blocks = surface(1024, 768, (c, w, h) => {
    c.fillStyle = grad(c, 0, h, ['#101223', '#211f40', '#16162b', '#0b0c20'])
    c.fillRect(0, 0, w, h)
    pool(c, 844, 461, 264, '#ff94483a')
    pool(c, 218, 370, 236, '#6894ee35')
    for (let i = 0; i < 22; i++) {
      c.fillStyle = '#05091777'
      c.fillRect(0, i * 36, w, 2)
      for (let j = 0; j < 13; j++) {
        const x = j * 86 + (i % 2) * 43
        c.fillStyle = '#07091988'
        c.fillRect(x, i * 36, 2, 36)
        c.fillStyle = rand() > 0.54 ? '#ffeabe06' : '#111a3017'
        c.fillRect(x + 1, i * 36 + 2, 84, 34)
      }
    }
    for (let j = 0; j < 9200; j++) {
      c.fillStyle = rand() > 0.5 ? '#ffc4910c' : '#7271bd12'
      c.fillRect(rand() * w, rand() * h, 1.6, 1.4)
    }
    c.fillStyle = '#ad634840'
    c.font = 'italic 900 206px Arial'
    c.fillText('MC', 226, 556)
    c.fillRect(0, 631, w, 8)
    c.fillRect(0, 650, w, 2)
  })
  panel(blocks, -5.41, 3.17, -5.49, 8.61, 6.49)
  panel(blocks, 9.57, 3.17, -5.49, 8.61, 6.49)
  // The arrival dolly and the return angle see opposite walls of the bay.
  box(0, 5.84, 8.92, 24, 0.4, 6, dark)
  panel(blocks, -9.172, 3.2, 1.961, 15, 6.6).rotation.y = PI / 2
  panel(blocks, 9.07, 3.2, 1.961, 15, 6.6).rotation.y = -PI / 2
  for (const side of [-1, 1]) {
    const x = side * 8.93
    for (const h of [1.05, 3.14, 3.34, 4.02]) box(x, h, 1.962, 0.075, 0.085, 14.935, edge)
    for (let i = 0; i < 8; i++) {
      const z = -5.35 + i * 1.91
      box(x, 2.72, z, 0.161, 5.67, 0.14, '#171932')
      box(x - side * 0.172, 1.58, z, 0.057, 3.12, 0.1, '#292641')
      if (i % 2) {
        box(x - side * 0.22, 2.09, z, 0.044, 1.88, 0.042, side < 0 ? '#ffc379' : '#47d1fd')
        gleam(x - side * 0.27, 2.09, z, 0.97, 3.9, side < 0 ? '#ff842d' : '#3f68ff', 0.42)
      }
    }
    for (let j = 0; j < 5; j++) {
      const z = -4.942 + j * 0.493
      box(x - side * 0.34, 0.89, z, 0.493, 1.88, 0.475, j % 2 ? '#3b3b60' : '#33365a')
      for (let k = 0; k < 4; k++)
        box(x - side * 0.593, 1.63 - k * 0.048, z, 0.018, 0.023, 0.267, '#101129')
      box(x - side * 0.602, 0.967, z - 0.138, 0.061, 0.16, 0.046, '#b39873')
    }
  }
  for (let i = 0; i < 3; i++) {
    box(-5.157, 3.08 + i * 0.125, -5.361, 8.099, 0.051, 0.076, '#434264')
    box(-4.77 - i * 0.124, 1.52, -5.334, 0.051, 3.28 + i * 0.29, 0.083, '#383857')
  }
  for (let y = 0.45; y < 3; y += 1.08) {
    box(-4.886, y, -5.269, 0.351, 0.045, 0.058, edge)
  }
  tube(-6.434, 2.48, -5.128, 2.49, '#a6bfff')
  // Tool wall, roller cabinet, air bottles and three stacks of fresh tyres.
  const board = surface(640, 312, (c, w, h) => {
    c.fillStyle = '#141729'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 14)
      for (let x = 0; x < w; x += 14) {
        c.fillStyle = '#35415a'
        c.fillRect(x, y, 4, 4)
      }
    for (let i = 0; i < 12; i++) {
      const x = i * 36 + 26,
        y = 45 + i * 6
      c.fillStyle = '#999da8'
      c.fillRect(x - 5, y, 10, 130 - i * 5)
      INK.disk(c, x, y, 13, '#8e9ca7')
      INK.disk(c, x, y, 7, '#121329')
      c.fillStyle = i % 3 === 1 ? '#222635' : '#e0744c'
      c.fillRect(x - 9, y + 72, 18, 74 - i * 5)
    }
    c.strokeStyle = '#d68541'
    c.lineWidth = 9
    c.beginPath()
    c.arc(532, 171, 78, 0, 2 * PI)
    c.stroke()
    c.fillStyle = '#d68541'
    c.fillRect(599, 165, 11, 137)
  })
  panel(board, -2.586, 1.721, -5.28, 2.4, 1.236)
  tube(-2.586, 2.474, -5.16, 2.6, amber)
  box(-2.692, 1.002, -4.988, 2.63, 0.096, 0.893, edge, drawers)
  for (let i = 0; i < 2; i++) {
    const x = -3.37 + 1.24 * i
    box(x, 0.525, -4.96, 1.154, 0.856, 0.691, dark, drawers)
    for (let j = 0; j < 5; j++) {
      box(x, 0.216 + 0.162 * j, -4.584, 1.097, 0.134, 0.061, '#903448', drawers)
      box(x, 0.259 + 0.162 * j, -4.529, 0.889, 0.021, 0.05, '#aaa2ac', drawers)
    }
  }
  for (let j = 0; j < 7; j++) {
    const x = -3.73 + j * 0.157
    box(x, 1.171, -4.884, 0.128, 0.254, 0.194, j % 2 ? amber : plate, drawers)
    box(x, 1.32, -4.884, 0.078, 0.058, 0.113, edge, drawers)
  }
  const rubber = new T.MeshPhongMaterial({ color: '#13121e', specular: '#24263a', shininess: 16 })
  const tire = new T.LatheGeometry(
    [
      [0.196, 0.091],
      [0.27, 0.111],
      [0.359, 0.101],
      [0.384, 0.081],
      [0.39, 0.041],
      [0.375, 0.035],
      [0.39, 0.029],
      [0.39, -0.029],
      [0.375, -0.035],
      [0.39, -0.041],
      [0.387, -0.081],
      [0.36, -0.105],
      [0.196, -0.105],
      [0.192, 0.091],
    ].map((p) => new T.Vector2(...p)),
    32
  )
  rubber.side = T.DoubleSide
  const stacks = new T.InstancedMesh(tire, rubber, 12)
  const pose = new T.Matrix4()
  let wheelIndex = 0
  for (const [x, z, n] of [
    [-3.24, -3.53, 3],
    [-4.113, -3.56, 5],
    [6, -3.315, 4],
  ])
    for (let i = 0; i < n; i++)
      stacks.setMatrixAt(
        wheelIndex++,
        pose.makeTranslation(x + 0.017 * sin(i), 0.032 + i * 0.217, z)
      )
  group.add(stacks)
  // Turntable light bridge. Later divisions add inspection rails and a loft.
  for (const x of [-0.48, 2.08, 4.64]) {
    for (const dx of [-0.66, 0.66]) box(x + dx, 3.764, -3.18, 0.024, 2.14, 0.024, plate)
    tube(x, 2.835, -3.18, 2.04, x < 0 ? '#ffc498' : teal, power)
  }
  for (const y of [3.721, 4.136]) box(1, y, -5.01, 18, 0.172, 0.263, edge)
  for (let i = -7; i < 8; i++)
    box(i + 0.32, 3.93, -5.03, 0.091, 0.61, 0.112, plate, group, (i % 2 ? 1 : -1) * 0.745)
  for (let i = -6; i < 7; i++) {
    const x = i * 1.626
    box(x, 4.52, -2, 0.184, 0.253, 7.35, dark)
    box(x, 4.362, -2, 0.22, 0.044, 7.42, '#434366')
  }
  for (const x of [-5.65, 7.88]) {
    box(x, 1.628, -2.43, 0.342, 3.441, 0.38, '#313551', lift)
    box(x, 1.714, -2.209, 0.204, 3.126, 0.09, plate, lift)
    box(x, 1.789, -2.154, 0.049, 2.958, 0.043, teal, lift)
    box(x, 0.199, -2.21, 0.442, 0.599, 0.776, dark, lift)
    box(x, 1.435, -2.011, 0.201, 0.424, 0.279, '#a55d37', lift)
    tube(x, 3.42, -2.38, 0.772, '#ebfafa', lift)
  }
  tube(6.75, 2.741, -4.984, 2.52, teal, lamps)
  for (const x of [-4.17, -1.053, 5.16, 8.33]) {
    const side = x < 0 ? -1 : 1
    box(x + side * 0.439, 0.003, -3.48, 0.036, 0.01, 5.136, teal, lamps)
  }
  for (let i = 0; i < 28; i++)
    box(-5.68 + i * 0.515, 3.652, -4.023, 0.045, 0.714, 0.056, edge, loft)
  box(1.2, 3.331, -4.579, 14.467, 0.149, 1.347, dark, loft)
  box(1.2, 3.982, -4.023, 14.467, 0.064, 0.082, '#92869a', loft)
  tube(1.2, 3.272, -3.927, 11.14, amber, loft)
  const titles = [],
    contracts = [],
    caps = []
  // A pair of tall inspection lights and the horizon reflected in spun metal.
  // The highlights follow the camera without a cube map or another scene pass.
  function alloy(tint) {
    return new T.ShaderMaterial({
      uniforms: { alloy: { value: new T.Color(tint) } },
      side: T.DoubleSide,
      vertexShader: `
        varying vec3 n, eye;
        void main(){
          vec4 p=modelViewMatrix*vec4(position,1.);
          eye=p.xyz;
          n=normalMatrix*normal;
          gl_Position=projectionMatrix*p;
        }`,
      fragmentShader: `
        uniform vec3 alloy;
        varying vec3 n, eye;
        void main(){
          vec3 r=reflect(normalize(eye),normalize(n));
          float ceiling=smoothstep(-.1,.44,r.y);
          float strip=1.-smoothstep(.05,.24,abs(abs(r.x-.1)-.6));
          float line=1.-smoothstep(.01,.07,abs(r.y+.29));
          float glow=strip+line;
          vec3 c=alloy*(.13+.98*ceiling+glow+max(0.,-r.y)*.63)+vec3(.67,.5,.31)*glow*glow;
          gl_FragColor=vec4(c,1.);
          #include <colorspace_fragment>
        }`,
    })
  }
  const handle = new T.TorusGeometry(0.078, 0.012, 6, 20)
  box(2.08, 3.64, -3.917, 5.84, 0.11, 0.08, edge, collection)
  // A low trophy cabinet keeps the distant waterfront visible as the shelf fills.
  box(4.038, 0.546, -4.46, 2.185, 1.218, 0.593, dark, collection)
  box(4.038, 1.153, -4.46, 2.25, 0.093, 0.664, edge, collection)
  tube(4.038, 1.082, -4.109, 2.16, '#ffbe61', collection)
  gleam(4.038, 1.389, -4.302, 3.5, 1.4, '#ffac49', 0.22, collection)
  for (let i = 0; i < 5; i++) {
    const x = 3.21 + i * 0.412
    box(x, 0.55, -4.134, 0.372, 0.611, 0.025, '#33334e', collection)
    box(x, 0.748, -4.111, 0.206, 0.043, 0.038, plate, collection)
    const cup = new T.Group()
    cup.name = Club.cups[i].name + ' trophy'
    cup.position.set(x, 1.199, -4.45)
    collection.add(cup)
    caps.push(cup)
    const metal = alloy(['#ff9751', '#d0e9ff', '#ffd16a', '#d59aff', '#ffbc32'][i])
    const stem = 0.15 + i * 0.032
    const waist = [0.114, 0.071, 0.131, 0.08, 0.146][i]
    const shape = [
      [0, 0],
      [0.116, 0],
      [0.116, 0.014],
      [0.095, 0.02],
      [0.094, 0.033],
      [0.037, 0.057],
      [0.025, 0.072],
      [0.022, stem - 0.022],
      [0.039, stem - 0.011],
      [0.041, stem],
      [0.027, stem + 0.009],
      [waist, stem + 0.078],
      [0.138, stem + 0.16],
      [0.152, stem + 0.175],
      [0.152, stem + 0.186],
      [0.14, stem + 0.186],
      [0.128, stem + 0.16],
      [waist - 0.01, stem + 0.083],
      [0, stem + 0.028],
    ].map((q) => new T.Vector2(...q))
    const award = new T.Mesh(new T.LatheGeometry(shape, i === 3 ? 10 : 28), metal)
    award.position.y = 0.09
    cup.add(award)
    box(0, 0.045, 0, 0.294, 0.09, 0.244, dark, cup)
    const nameplate = surface(320, 72, (c, w, h) => {
      c.fillStyle = grad(c, 0, h, ['#fffad4', '#dba45a', '#ffe3ac'])
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#372132'
      c.font = 'italic 900 48px Arial'
      c.textAlign = 'center'
      c.fillText(Club.cups[i].name.toUpperCase(), 160, 54, 278)
    })
    panel(nameplate, 0, 0.045, 0.124, 0.245, 0.056, cup)
    for (const k of [-1, 1]) {
      const ear = new T.Mesh(handle, metal)
      ear.position.set(k * 0.106, stem + 0.194, 0)
      ear.scale.set(0.91, 1.04, 1)
      cup.add(ear)
    }
    const ink = inks[i]
    const sign = INK.sign(Club.cups[i].sponsor.toUpperCase(), ink, dark, 616)
    const sponsor = panel(sign, -0.214 + i * 1.15, 3.636, -3.86, 1.074, 0.29, collection)
    contracts.push(sponsor)
    const title = surface(1024, 202, (c, w, h) => {
      c.fillStyle = '#101323'
      c.fillRect(0, 0, w, h)
      c.fillStyle = ink
      c.save()
      c.transform(1, 0, -0.35, 1, 71, 0)
      for (let j = 0; j < 3; j++) c.fillRect(32 + j * 52, 51, 32, 99)
      c.restore()
      c.font = 'italic 900 82px Arial'
      c.textAlign = 'left'
      c.fillStyle = '#e0edff'
      c.fillText(Club.cups[i].bay.toUpperCase(), 236, 135, 606)
      c.fillStyle = ink
      c.fillText('0' + (i + 1), 878, 135, 126)
      c.fillRect(0, 191, w, 8)
    })
    titles.push(panel(title, 1.013, 1.725, -4.955, 2.85, 0.563, signs))
  }
  box(1.013, 1.725, -5.034, 3.02, 0.736, 0.107, plate, signs)
  box(1.013, 0.651, -5.254, 0.132, 1.631, 0.092, dark, signs)
  tube(1.013, 2.116, -4.994, 3.022, '#ff9c6d', signs)
  // The new owner's mark goes where the old Bay 01 enamel used to hang.
  const bayNumber = surface(512, 512, () => {})
  const plaque = panel(bayNumber, 6.64, 1.63, -5.257, 1.92, 1.92, collection)
  function markBay(rank) {
    const c = bayNumber.image.getContext('2d')
    const ink = inks[rank]
    c.fillStyle = grad(c, 0, 512, ['#1f2236', '#0b1021'])
    c.fillRect(0, 0, 512, 512)
    pool(c, 226, 30, 456, ink + '54')
    c.fillStyle = ink
    c.fillRect(16, 16, 480, 7)
    c.fillRect(16, 484, 480, 8)
    c.font = 'italic 900 62px Arial'
    c.fillText(Club.cups[rank].name.toUpperCase(), 34, 96, 372)
    c.save()
    c.transform(1, 0, -0.32, 1, 459, 0)
    for (let j = 0; j < 3; j++) c.fillRect(j * 16, 45, 10, 51)
    c.restore()
    c.font = 'italic 900 392px Arial'
    c.fillText('0' + (rank + 1), 15, 403, 450)
    c.fillStyle = '#171524'
    c.fillRect(22, 322, 468, 6)
    c.fillStyle = '#f8f8fa'
    for (let i = 0; i < 33; i++) c.fillRect(33 + 14 * i, 437, i % 4 ? 2 : 5, i % 4 ? 8 : 23)
    bayNumber.needsUpdate = true
  }
  // A floor-mounted diagnostic rig beside the lift in the tuning shop.
  const diagnostics = new T.Group()
  collection.add(diagnostics)
  const chart = surface(512, 288, (c, w, h) => {
    c.fillStyle = '#0a1827'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#1c3a49'
    for (let j = 12; j < w; j += 24) c.fillRect(j, 0, 2, h)
    for (let j = 12; j < h; j += 24) c.fillRect(0, j, w, 2)
    c.lineWidth = 7
    for (const [i, color] of ['#e0ff8c', '#4af7ff'].entries()) {
      c.strokeStyle = c.shadowColor = color
      c.shadowBlur = 16
      c.beginPath()
      c.moveTo(16, 233 - 59 * i)
      c.bezierCurveTo(174, 213 - 218 * i, 291, -12 + i * 53, 481, 92 + 107 * i)
      c.stroke()
    }
    c.fillStyle = '#c1f9ff'
    for (let i = 0; i < 37; i++) c.fillRect(26 + i * 13, 258, 6, 13)
  })
  for (const x of [-5.2, -4.02]) {
    box(x, 1.07, -4.91, 0.048, 2.09, 0.062, plate, diagnostics)
    box(x, -0.034, -4.91, 0.19, 0.1, 0.81, dark, diagnostics)
  }
  box(-4.61, 1.72, -4.83, 1.66, 0.98, 0.123, '#0d1124', diagnostics)
  panel(chart, -4.61, 1.72, -4.759, 1.56, 0.87, diagnostics)
  gleam(-4.61, 1.62, -4.727, 3.1, 1.88, inks[2], 0.23, diagnostics)
  const strips = new T.Group()
  collection.add(strips)
  const floorRing = new T.Mesh(new T.RingGeometry(2.811, 2.837, 112), new T.MeshBasicMaterial())
  floorRing.rotation.x = -PI / 2
  floorRing.position.y = -0.001
  strips.add(floorRing)
  const washes = []
  for (const x of [-1.09, 5.16]) {
    washes.push(gleam(x, 1.99, -4.94, 2.73, 6.2, teal, 0.4, strips))
    const reflection = panel(glow, x, -0.073, -3.16, 1.6, 4.3, strips, true)
    Object.assign(reflection.material, {
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    })
    washes.push(reflection)
  }
  washes.push(gleam(6.54, 2.65, -4.899, 4.46, 2.9, teal, 0.28, strips))
  const rail = new T.BoxGeometry(0.069, 0.048, 1.13)
  for (const x of [-3.2, 3.2]) {
    const z = 1.355
    washes.push(gleam(x, 0.025, z, 1.99, 0.23, amber, 0.57, strips))
    const bar = new T.Mesh(rail, floorRing.material)
    bar.position.set(x, -0.055, z)
    strips.add(bar)
  }
  const brightness = washes.map((item) => item.material.opacity)
  const accent = new T.Color()
  // The second car rests on a low mechanical stacker behind the turntable.
  rack.position.set(-0.25, 0.57, -3.98)
  box(0, -0.07, 0, 5.13, 0.14, 2.51, '#202034', rack)
  box(0, -0.06, 1.284, 5.09, 0.081, 0.037, '#55718b', rack)
  box(0, -0.049, 1.314, 4.93, 0.023, 0.02, '#ffb564', rack)
  gleam(0, -0.048, 1.34, 7, 0.45, '#ffc77a', 0.33, rack)
  for (const x of [-1.56, 1.56]) {
    for (const s of [-1, 1]) box(x, -0.372, 0.79, 0.09, 1.21, 0.17, '#475071', rack, s * 1.15)
    box(x, -0.37, 0.901, 0.165, 0.165, 0.06, '#c15a32', rack)
  }
  // The borrowed bay still has the last tenant's parts, inspection tags
  // and the chalk bet that comes up again on the way to Sunbreak.
  const chalk = surface(896, 316, (c, w, h) => {
    c.fillStyle = grad(c, 0, h, ['#4b3c3e', '#423438', '#252333'])
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < h; i += 44) {
      c.fillStyle = '#ad7366'
      c.fillRect(0, i, w, 2)
      c.fillStyle = '#1a1423'
      c.fillRect(0, i + 36, w, 8)
    }
    pool(c, 125, 121, 451, '#ffa04a58')
    c.save()
    c.rotate(-0.058)
    c.font = 'bold italic 98px "Segoe Print", "Comic Sans MS", cursive'
    c.fillStyle = '#fff2c4'
    c.fillText('$20 on you.', 67, 178, 676)
    c.font = 'bold italic 77px "Segoe Print", "Comic Sans MS", cursive'
    c.fillText('Pip', 594, 282)
    c.lineWidth = 5
    c.strokeStyle = '#f6cd7b'
    c.beginPath()
    c.moveTo(76, 206)
    c.quadraticCurveTo(344, 178, 540, 205)
    c.stroke()
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++)
        if ((i + j) % 2 === 0) c.fillRect(742 + i * 23, 80 + j * 21, 23, 21)
    c.restore()
    for (let i = 0; i < 5900; i++) {
      c.fillStyle = rand() > 0.6 ? '#ffe7b630' : '#1e192848'
      c.fillRect(rand() * w, rand() * h, rand() * 7, 1 + rand() * 3)
    }
  })
  const message = panel(chalk, 2.46, 2.54, -5.31, 3.16, 1.115, shutter)
  const doorRail = new T.Group()
  shutter.add(doorRail)
  for (let i = 0; i < 20; i++)
    box(
      -0.86 + i * 0.304,
      1.012,
      -5.299,
      0.123,
      0.185,
      0.021,
      i % 2 ? '#b17241' : '#d1965c',
      doorRail,
      -0.51
    )
  const note = surface(384, 448, (c, w, h) => {
    c.fillStyle = '#f0bd75'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#ad4939'
    c.fillRect(0, 0, w, 85)
    c.fillStyle = '#ffefc9'
    c.font = 'bold 58px Arial'
    c.fillText('SABLE', 32, 62)
    c.fillStyle = '#484058'
    c.font = 'bold 29px Arial'
    c.fillText('PASS   /   00:00', 33, 130)
    c.lineWidth = 14
    c.strokeStyle = '#52516a'
    c.beginPath()
    c.moveTo(38, 395)
    c.bezierCurveTo(244, 354, 17, 274, 190, 271)
    c.bezierCurveTo(321, 278, 112, 152, 355, 173)
    c.stroke()
    c.lineWidth = 8
    c.strokeStyle = '#ce4231'
    c.beginPath()
    c.moveTo(198, 271)
    c.quadraticCurveTo(390, 265, 307, 201)
    c.stroke()
    c.fillStyle = '#a84434'
    c.font = 'italic bold 42px "Segoe Print",cursive'
    c.fillText('Pip', 239, 393)
  })
  panel(note, -1.667, 1.72, -5.17, 0.566, 0.661).rotation.z = 0.091
  box(-1.71, 2.04, -5.151, 0.237, 0.055, 0.014, '#ecd494', group, 0.16)
  // Articulated task light and a scatter of spark plugs, belts and cans.
  for (const [x, y, r] of [
    [-3.93, 1.45, 0.31],
    [-3.74, 1.94, -0.94],
  ]) {
    for (const dx of [-0.028, 0.028])
      box(x + dx, y, -4.665, 0.021, 0.757, 0.043, '#121327', group, r)
  }
  box(-3.36, 2.16, -4.656, 0.374, 0.19, 0.281, '#d37f3b', group, -0.22)
  box(-3.386, 2.068, -4.646, 0.376, 0.058, 0.286, '#fff2b1', group, -0.22)
  gleam(-3.389, 2.029, -4.476, 1.35, 1.26, '#ffac57', 0.87)
  for (let i = 0; i < 4; i++) {
    const x = -2.39 + i * 0.088
    box(x, 1.129, -4.631, 0.057, 0.15, 0.056, '#a3a3b6', drawers)
    box(x, 1.193, -4.631, 0.036, 0.097, 0.034, '#dfbf8e', drawers)
  }
  const cable = new T.TorusGeometry(0.24, 0.024, 7, 32)
  for (let i = 0; i < 3; i++) {
    const ring = new T.Mesh(cable, rubber)
    ring.position.set(-4.57, 0.92 + i * 0.07, -5.132 + i * 0.062)
    ring.scale.y = 1.5
    group.add(ring)
  }
  for (let i = 0; i < 2; i++) {
    const m = new T.Mesh(tire, rubber)
    m.rotation.set(1.34, 0, -0.21)
    m.position.set(-2.37 + i * 0.69, 0.315, -3.913)
    rented.add(m)
    const wheel = new T.Group()
    wheel.position.copy(m.position)
    rented.add(wheel)
    for (let j = 0; j < 5; j++) box(0, 0, 0.06, 0.031, 0.409, 0.066, '#836a67', wheel, j * 0.2 * PI)
    box(0, 0, 0.097, 0.096, 0.096, 0.06, '#382e37', wheel)
  }
  for (let i = 0; i < 3; i++) {
    const j = i % 2
    const x = 5.87 + j * 0.88,
      y = 0.23 + (i === 2 ? 0.64 : 0)
    box(x, y, -4.35, 0.84, 0.6, 0.95, '#875041', rented)
    for (const a of [-1, 1]) box(x + 0.29 * a, y, -3.868, 0.058, 0.596, 0.031, '#b2784e', rented)
    box(x, y, -3.844, 0.71, 0.073, 0.025, '#ce8d58', rented, 0.611)
  }
  // Chipped enamel, the old supplier's pennant and pull chains.
  const enamel = surface(448, 650, (c, w, h) => {
    c.fillStyle = '#632a31'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#dc593c'
    c.fillRect(15, 15, w - 30, h - 30)
    c.fillStyle = '#ffdda0'
    c.font = 'italic 900 93px Arial'
    c.fillText('BAY', 46, 114)
    c.font = 'italic 900 326px Arial'
    c.fillText('01', 18, 421, 392)
    c.fillRect(35, 460, 370, 10)
    c.font = 'italic 900 61px Arial'
    c.fillText('MIDNIGHT', 36, 549, 380)
    c.fillRect(36, 588, 380, 14)
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = '#42344166'
      c.fillRect(rand() * w, rand() * h, rand() * 9, rand() * 4)
    }
  })
  panel(enamel, 6.449, 2.258, -5.281, 1.36, 1.97, rented).rotation.z = -0.06
  tube(6.48, 3.34, -5.16, 1.65, '#ffbd76', rented)
  for (let i = 0; i < 41; i++)
    box(4.91, 3.6 - i * 0.065, -5.033, i % 2 ? 0.025 : 0.049, 0.054, 0.016, '#8c7b6c', rented)
  box(4.91, 0.916, -5.033, 0.217, 0.094, 0.051, '#e38b41', rented)
  // A service lane separates the garage from the 24-hour tire shop.
  // Keep real depth between the neon, parked car, rain and distant skyline.
  const skyline = panel(port, 1.5, 6.27, -24, 49, 18, street)
  skyline.material.color.set('#6e81bf')
  const windows = surface(1536, 384, (c, w, h) => {
    c.fillStyle = grad(c, 0, h, ['#070d27', '#172453', '#285080', '#93455a', '#191632'])
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < w; i += 60) {
      c.fillStyle = '#09132a'
      c.fillRect(i, 0, 5, h)
      c.fillStyle = rand() > 0.32 ? '#3914459a' : '#7979ef38'
      c.fillRect(i + 4, 0, 55, h)
      for (let j = 0; j < 10; j++) {
        c.fillStyle = rand() > 0.5 ? '#a4c5fc55' : '#100e2566'
        c.fillRect(i + 5 + rand() * 50, 0, rand() * 3, rand() * 350)
      }
    }
    pool(c, 1060, 176, 317, '#ff186bb6')
    pool(c, 506, 200, 196, '#05e2ffee')
    for (let i = 0; i < 3; i++) {
      c.fillStyle = '#08162d'
      c.fillRect(0, 47 + i * 111, w, 8)
    }
    for (let i = 0; i < 3300; i++) {
      c.fillStyle = rand() > 0.3 ? '#d8efff33' : '#34385366'
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 2, 1 + rand() * 13)
    }
  })
  panel(windows, 3.68, 1.15, -12.47, 14.4, 3.6, street)
  box(3.68, 0.035, -12.013, 14.5, 0.43, 0.42, '#0c1232', street)
  box(3.68, 0.039, -11.782, 14.5, 0.036, 0.029, '#455879', street)
  for (const y of [0.26, 2.63]) box(3.68, y, -12.23, 14.5, 0.145, 0.81, dark, street)
  for (let i = -2; i <= 10; i += 2) box(i, 0.968, -12.13, 0.11, 3.33, 0.29, '#11203c', street)
  for (let i = 0; i < 3; i++)
    box(2.94, 2.75 + i * 0.093, -12.21, 14.5, 0.071, 0.88, i === 0 ? '#df497b' : '#151332', street)
  for (const x of [-0.98, 5.8]) {
    const color = x < 0 ? '#34ecff' : '#ff3378'
    for (let i = 0; i < 3; i++) box(x + i * 0.16, 1.47, -11.86, 0.063, 2.29, 0.055, color, street)
    gleam(x, 1.48, -11.73, 2.57, 4.12, color, 0.49, street)
  }
  const neon = surface(1024, 230, (c, w, h) => {
    c.fillStyle = '#1c1128'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#c12370'
    c.lineWidth = 9
    c.strokeRect(10, 10, w - 20, h - 20)
    c.font = 'italic 900 168px Arial'
    c.textAlign = 'center'
    for (const blur of [48, 23, 3]) {
      c.shadowBlur = blur
      c.shadowColor = '#ff134e'
      c.fillStyle = '#ffceb8'
      c.fillText('APEX', 342, 174)
    }
    c.fillStyle = '#ff587b'
    for (let i = 0; i < 3; i++) {
      c.beginPath()
      c.moveTo(666 + i * 85, 42)
      c.lineTo(724 + i * 85, 42)
      c.lineTo(673 + i * 85, 174)
      c.lineTo(615 + i * 85, 174)
      c.fill()
    }
  })
  panel(neon, 3.97, 2.24, -11.846, 3.33, 0.747, street)
  gleam(3.97, 2.25, -11.75, 4.98, 2.75, '#ff1455', 0.28, street)
  for (let i = 0; i < 6; i++) {
    const x = -3.2 + i * 1.65
    box(x, 1.307, -13.71, 0.068, 4.547, 0.069, '#091632', street)
    box(x, 3.46, -13.71, 0.078, 0.026, 0.09, '#c63b56', street)
    gleam(x, 3.46, -13.71, 0.33, 0.33, '#ff404b', 0.89, street)
  }
  // Reflected light is streaked into the aggregate, away from the curb.
  const asphalt = surface(1536, 768, (c, w, h) => {
    c.fillStyle = grad(c, 0, h, ['#0d152c', '#232349', '#0e152e', '#151630'])
    c.fillRect(0, 0, w, h)
    for (const [x, col] of [
      [510, '#149fff'],
      [710, '#886ae8'],
      [868, '#ec3a84'],
      [1060, '#ff384c'],
    ]) {
      c.save()
      c.translate(x, 320)
      c.scale(1, 4)
      pool(c, 0, 0, 150, col + '80')
      c.restore()
      for (let i = 0; i < 1200; i++) {
        const y = rand() * h
        c.fillStyle = col + (rand() > 0.9 ? 'ba' : '50')
        c.fillRect(x + (rand() - 0.5) * (42 + y * 0.3), y, rand() * 38, 1 + rand() * 3)
      }
    }
    for (let i = 0; i < 39000; i++) {
      c.fillStyle = rand() > 0.5 ? '#04072650' : '#a0ddff14'
      c.fillRect(rand() * w, rand() * h, rand() * 29, rand() * 3 + 0.2)
    }
    for (let i = 0; i < 80; i++) {
      c.beginPath()
      c.ellipse(rand() * w, rand() * h, rand() * 18, rand() * 5, 0, 0, 2 * PI)
      c.strokeStyle = '#9cdcff46'
      c.lineWidth = 1.3
      c.stroke()
    }
  })
  const tarmac = panel(asphalt, 2, -0.082, -11.4, 18, 12, street, true)
  tarmac.material.transparent = true
  tarmac.material.opacity = 0.68
  tarmac.material.depthWrite = false
  tarmac.renderOrder = -2
  box(2, -2.2, -11.4, 22, 0.04, 18, '#090c22', street)
  box(2, -0.065, -5.449, 6.33, 0.054, 0.14, '#353149', street)
  for (let i = 0; i < 14; i++)
    box(-0.89 + i * 0.45, -0.032, -5.448, 0.165, 0.014, 0.138, '#e9a453', street)
  // One geometry, one clock. Each pair of endpoints falls together, so
  // crossing the top of the frame never creates a full-height rain streak.
  const rainData = []
  for (let i = 0; i < 1600; i++) {
    const x = rand() * 13 - 4.29,
      y = rand() * 4.5,
      z = -5.602 - rand() * 6.1
    rainData.push(x, y, z, x, y, z)
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.Float32BufferAttribute(rainData, 3))
  const clock = { value: 0 }
  const rain = new T.LineSegments(
    rainGeo,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      uniform float clock;
      varying float power;
      void main(){
        vec3 v=position;
        float speed=fract(v.x*8.16+v.y*2.1);
        float end=mod(float(gl_VertexID),2.);
        v.y=mod(v.y-clock*(4.5+speed*3.),4.5);
        v.y+=end*(.053+.064*speed);
        v.x+=.116*v.y;
        power=(.08+.105*speed)*(1.-end)*smoothstep(.0,.14,v.y);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
      fragmentShader: `
      varying float power;
      void main(){gl_FragColor=vec4(.53,.82,1.,power);}`,
    })
  )
  rain.renderOrder = 2
  street.add(rain)
  // The street is the reverse angle in the last scene. Keep the exterior
  // trim, back wall and bench out of the normal garage draw list.
  const frontage = new T.Group()
  group.add(frontage)
  const face = (map, x, y, z, w, h) => {
    const p = panel(map, x, y, z, w, h, frontage)
    p.rotation.y = PI
    return p
  }
  const trim = (x, y, z, w, h, d, color) => box(x, y, z, w, h, d, color, frontage)
  face(blocks, 0, 3, 8.66, 19, 6.4)
  for (const x of [-18.6, -6.95, 11.08]) face(blocks, x, 3, -5.896, 11.72, 6.75)
  trim(-12, -0.15, -8, 16, 0.12, 6, '#151433')
  face(enamel, -2.28, 2.28, -5.95, 1.49, 2.16)
  const sign = surface(1024, 268, (c, w, h) => {
    c.fillStyle = '#151429'
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#ff9255'
    c.lineWidth = 6
    c.strokeRect(9, 9, w - 18, h - 18)
    c.fillStyle = '#ffda9d'
    c.textAlign = 'center'
    c.font = 'italic 900 149px Arial'
    c.shadowColor = '#ff450d'
    c.shadowBlur = 32
    c.fillText('PIP’S', w * 0.5, 161)
    c.fillStyle = '#b0f3f8'
    c.font = 'bold 42px Arial'
    c.fillText('A F T E R   H O U R S', w * 0.5, 221)
  })
  face(sign, -2.58, 3.49, 8.49, 7.23, 1.89)
  gleam(-2.58, 3.5, 8.18, 11, 4.4, '#ff6720', 0.24, frontage)
  for (const x of [-1.12, 5.18]) {
    const color = x < 0 ? '#ff7444' : teal
    trim(x, 2, -5.94, 0.19, 4.2, 0.2, dark)
    trim(x, 2, -6.056, 0.069, 3.82, 0.042, color)
    gleam(x, 2, -6.11, 0.99, 5.42, color, 0.57, frontage)
    for (let j = 0; j < 5; j++)
      trim(x, 0.15 + j * 0.19, -6.1, 0.23, 0.086, 0.13, j % 2 ? dark : amber)
  }
  for (const z of [1.8, 4.5, 7.1]) {
    trim(-2, 4.84, z, 13, 0.2, 0.27, edge)
    trim(-2, 4.75, z - 0.15, 8, 0.061, 0.06, teal)
    gleam(-2, 4.7, z - 0.17, 10, 0.86, teal, 0.49, frontage)
  }
  for (let i = 0; i < 9; i++) {
    const x = -8 + i * 1.85
    trim(x, 0.69, 7.54, 1.79, 1.39, 1.15, i % 3 ? '#9d3c31' : '#2d4465')
    trim(x, 1.48, 7.54, 1.85, 0.12, 1.32, '#d28d68')
    for (let j = 0; j < 5; j++) trim(x, 0.27 + j * 0.25, 6.949, 1.47, 0.05, 0.03, '#da997c')
    for (let j = 0; j < i % 5; j++) {
      trim(x - 0.57 + j * 0.29, 1.78, 7.3, 0.23, 0.5, 0.22, j % 2 ? teal : amber)
      trim(x - 0.57 + j * 0.29, 2.06, 7.3, 0.16, 0.08, 0.14, dark)
    }
  }
  trim(-1, 2.51, 8.29, 16, 0.08, 0.1, amber)
  gleam(-1, 2.51, 8.16, 16, 1.8, '#ff713d', 0.7, frontage)
  for (const [owner, { vertices, colors }] of bins) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    owner.add(new T.Mesh(geometry, baked))
  }
  block.dispose()
  // A single, inverted batch of the actual body and wheels is visible
  // through the wet asphalt. No second camera or render pass is required.
  function reflect(car) {
    const vertices = [],
      colors = []
    car.updateMatrixWorld(true)
    const inverse = car.matrixWorld.clone().invert(),
      matrix = new T.Matrix4()
    car.traverse((o) => {
      if (!o.isMesh || o.material.transparent || !o.material.color) return
      const attr = o.geometry.attributes.position,
        index = o.geometry.index
      const { r, g, b } = o.material.color
      matrix.multiplyMatrices(inverse, o.matrixWorld)
      for (let i = 0; i < (index?.count ?? attr.count); i++) {
        tmp.fromBufferAttribute(attr, index ? index.getX(i) : i).applyMatrix4(matrix)
        vertices.push(tmp.x, -0.01 - tmp.y, tmp.z)
        colors.push(r, g, b)
      }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    const mat = new T.ShaderMaterial({
      uniforms: { clock },
      vertexColors: true,
      side: T.DoubleSide,
      vertexShader: `
        varying vec3 tint;
        varying float depth;
        void main(){
          tint=color;
          depth=-position.y;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        uniform float clock;
        varying vec3 tint;
        varying float depth;
        void main(){
          float groove=fract(sin(floor(gl_FragCoord.y)*.73)*183.67);
          float wave=sin(gl_FragCoord.x*.09+groove*32.+clock*1.7);
          if(wave<-.95+depth*.35)discard;
          gl_FragColor=vec4(tint*(.29+.59*groove)*(1.-.41*depth),1.);
          #include <colorspace_fragment>
        }`,
    })
    car.add(new T.Mesh(geo, mat))
  }
  const beams = new T.Group()
  street.add(beams)
  const glint = gleam(-0.55, 0.42, -6, 1.87, 0.89, '#357fff', 0, beams)
  const headlight = gleam(-0.55, 0.42, -6, 3.25, 0.097, '#74ccff', 0, beams)
  const splash = panel(glow, 0, -0.052, -5.89, 4, 1.46, beams, true)
  Object.assign(splash.material, {
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  splash.material.color.set('#79cfff')
  const spill = new T.PointLight('#65caff', 0, 5, 1.6)
  beams.add(spill)
  const response = new T.PointLight('#fff1cf', 0, 7.22, 1.36)
  response.position.set(0.78, 1.15, -4.048)
  beams.add(response)
  const workLight = new T.PointLight('#ffce89', 0, 7, 1.95)
  workLight.position.set(-2.43, 2.6, -2.4)
  group.add(workLight)
  const flash = gleam(1.64, 0.13, -5.74, 6.33, 2.44, '#ffecb9', 0, beams)
  const flare = gleam(1.64, 0.26, -5.65, 6.83, 0.26, '#ffdaa1', 0, beams)
  const trailMap = surface(512, 96, (c, w, h) => {
    const falloff = c.createLinearGradient(0, 0, w, 0)
    falloff.addColorStop(0, '#ffffff')
    falloff.addColorStop(0.39, '#ffffff8f')
    falloff.addColorStop(1, '#ffffff00')
    c.fillStyle = falloff
    for (const r of [46, 27, 12, 5, 2]) {
      c.globalAlpha = 2 / r
      c.fillRect(0, h / 2 - r, w, 2 * r)
    }
  })
  const trails = []
  for (const [y, tint, offset] of [
    [0.75, '#ff174a', 2.31],
    [0.67, '#ff682f', 2.12],
    [0.28, '#2a8aff', 2.4],
    [0.1, '#11bcff', 1.94],
  ]) {
    const ray = panel(trailMap, 0, y, -7.31, 1, 0.58, beams)
    ray.material.color.set(tint)
    Object.assign(ray.material, {
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    trails.push({ ray, offset })
  }
  let visitor,
    spare,
    level = 0
  const rest = 2.33
  const smooth = (a, b, x) => {
    const n = Math.min(1, Math.max(0, (x - a) / (b - a)))
    return n * n * (3 - 2 * n)
  }
  function set(rank = 0, cupsWon = 0, signed = [], spareModel = null) {
    if (rank > 0 && level !== rank) {
      paintView(rank)
      markBay(rank)
      for (const wash of washes) wash.material.color.set(inks[rank])
      accent.set(inks[rank])
    }
    level = rank
    if (rank > 0 && spareModel) {
      if (!spare) {
        spare = window.buildCoupe(rack, 'you')
        spare.group.name = 'Second car'
      }
      const { id, paint, plate, style } = spareModel
      spare.configure(id, paint, null, plate, style)
      spare.set({ s: 0, x: 0, lane: 0 }, 0)
      spare.group.position.set(0, 0.005, 0)
      spare.group.rotation.set(0, -PI / 2, 0)
    }
    if (spare) spare.group.visible = Boolean(rank > 0 && spareModel)
    rack.visible = Boolean(rank > 0 && spareModel)
    signs.position.y = rack.visible ? 0.82 : 0
    drawers.position.x = rack.visible ? -1.48 : 0
    diagnostics.visible = rank === 2
    for (let i = 0; i < 5; i++) {
      titles[i].visible = i === rank
      contracts[i].visible = signed.includes(i)
      caps[i].visible = i < cupsWon
    }
    frame()
  }
  // A deterministic timeline lets replay, skip and reduced motion settle
  // on the same scene without leaving a light, car or door in the wrong state.
  function frame({
    time = 0,
    calm = false,
    phase = 'garage',
    seconds = 0,
    reply = '',
    guest = false,
    reveal = 1,
  } = {}) {
    const arrival = phase === 'arrival',
      gone = phase === 'gone'
    const shop = phase === 'garage',
      first = !shop || level === 0
    const active = arrival || phase === 'astra' || gone
    const t = arrival ? (calm ? 3.53 : seconds) : active ? 3.53 : 0
    const exit = gone ? (calm ? 2 : seconds) : 0
    const ready = shop || phase === 'invite'
    const progress = first || calm ? 1 : reveal
    const open = ready ? smooth(0.03, 0.96, progress) : smooth(0.47, 2.04, t)
    const light = ready ? smooth(0, 0.65, progress) : smooth(0.04, 0.53, t)
    lamps.visible = !first && progress > 0.23
    lift.visible = !first && level > 1
    loft.visible = !first && level > 2
    const glowUp = smooth(0.27, 0.73, progress)
    strips.visible = glowUp > 0
    if (!first) {
      plaque.material.color.setScalar(0.09 + 0.91 * light)
      titles[level].material.color.setScalar(0.04 + 0.96 * smooth(0.42, 0.82, progress))
      floorRing.material.color.copy(accent).multiplyScalar(glowUp)
      for (let i = 0; i < washes.length; i++) washes[i].material.opacity = brightness[i] * glowUp
    }
    windowView.material.color.setScalar(0.33 + 0.67 * open)
    collection.visible = !first
    rented.visible = first
    message.visible = doorRail.visible = first
    street.visible = first && open > 0.001
    frontage.visible = guest
    clock.value = calm ? 0 : time
    power.visible = light > 0.19
    workLight.position.set(first ? -2.43 : 2.67, 2.6, -2.4)
    workLight.color.set(first ? '#ffce89' : inks[level])
    workLight.intensity = first ? 2 + light * 8 : light * 13
    baked.color.setScalar(0.58 + 0.42 * light)
    deck.material.color.setScalar(0.47 + 0.53 * light)
    shutter.position.y = -0.802 + (first ? 3.97 : [0, 3.29, 3.69, 4.01, 4.32][level]) * open
    beams.visible = active
    if (visitor) visitor.group.visible = false
    // A homecoming has its own visiting car and a different cue at the door.
    if (guest) {
      beams.visible = false
      return
    }
    if (!active) return
    if (!visitor) {
      visitor = window.buildCoupe(street, 'rival')
      visitor.group.name = 'Astra'
      visitor.configure('solstice', '#198bff', Club.rivals[4], null, { glow: 1, rim: 1, wheels: 2 })
      // The road-length headlight decals would spill onto the raised
      // concrete sill. Use the garage spill lights for this close-up.
      visitor.group.traverse((o) => {
        if (o.isMesh && o.material.map === INK.shine && o.position.z < 0) o.visible = false
      })
      visitor.set({ s: 0, lane: 0, x: 0 }, 0)
      reflect(visitor.group)
    }
    const approach = Math.max(0, Math.min(1, (3.5 - t) / 2.16))
    const leave = Math.max(0, exit - 0.46)
    const x = rest + 10.8 * approach * approach - 5.66 * leave * leave
    const v = 10 * approach + 11.32 * leave
    visitor.group.visible = x < 8.65 && x > -4.4
    if (visitor.group.visible) {
      // Use the real wheel pose and brake lights at the travelled distance.
      visitor.set(
        {
          s: 21.05 - x,
          speed: v,
          lane: 0,
          x: 0,
          boost: leave > 0.28 ? 1 : 0,
          tilt: calm ? 0 : Math.min(0.024, v * 0.004) * (gone ? 1 : -1),
        },
        clock.value,
        !gone || !leave
      )
      visitor.group.position.set(x, -0.079, -8.05)
      visitor.group.rotation.set(0, PI / 2 + 0.354 * (1 - smooth(0.1, 0.68, leave)), 0)
    }
    const beam = smooth(1.17, 2.23, t) * (1 - smooth(0.28, 1.2, leave))
    const wash = calm ? 0 : Math.exp(-4 * (t - 2.35) ** 2)
    const angle = visitor.group.rotation.y
    glint.position.set(
      x - 0.82 * cos(angle) - 2.19 * sin(angle),
      0.387,
      -8.05 + 0.82 * sin(angle) - 2.19 * cos(angle) + 0.1
    )
    headlight.position.copy(glint.position)
    glint.material.opacity = 0.7 * beam + 0.38 * wash
    headlight.material.opacity = 0.76 * beam + 0.48 * wash
    splash.position.x = x - 3.37
    splash.material.opacity = 0.88 * beam
    spill.position.set(x - 2.72, 0.83, -5.3)
    spill.intensity = beam * 4.3 + wash * 10
    const pulse = (center) => Math.exp(-(((exit - center) / 0.074) ** 2))
    const answer = gone && reply === 'lights' ? (calm ? 0 : pulse(0.1) + pulse(0.38)) : 0
    flash.material.opacity = 0.29 * answer
    flare.material.opacity = 0.51 * answer
    response.intensity = 46 * answer
    const length = Math.min(10, leave * leave * 7.45)
    for (const { ray, offset } of trails) {
      ray.visible = leave > 0.08 && exit < 1.86
      ray.scale.x = length
      ray.position.x = x + offset + length * 0.5
      ray.material.opacity = smooth(0.04, 0.48, leave) * (1 - smooth(1.44, 1.84, exit)) * 0.92
    }
  }
  set()
  return { group, set, frame, point }
}
