// Lumen 03. Six rigid cars follow a deck measured in metres along the rail,
// independently of the changing length of the two expressway alignments.
window.buildExpress = function buildExpress(course) {
  const T = THREE
  const { rail } = Pass
  const { sin, cos, PI, hypot, atan2 } = Math
  const pitch = 18,
    count = 6
  const cyan = '#5cffff',
    ivory = '#fff2cb',
    ice = '#cef5ff',
    midnight = '#121631'
  const sides = [-1, 1]
  const solid = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const halo = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: INK.glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const batch = () => ({ positions: [], colors: [], uv: [], indices: [] })
  const colors = new Map()
  function quad(b, a, d, e, f, color, uv = [0, 0, 1, 1]) {
    if (!colors.has(color)) colors.set(color, new T.Color(color))
    const { r, g, b: blue } = colors.get(color)
    const base = b.positions.length / 3
    for (const v of [a, d, e, f]) {
      b.positions.push(...v)
      b.colors.push(r, g, blue)
    }
    const [u, v, w, h] = uv
    b.uv.push(u, v, w, v, w, h, u, h)
    b.indices.push(base, base + 1, base + 2, base, base + 2, base + 3)
  }
  function mesh(b, mat, parent, name) {
    const geo = new T.BufferGeometry()
    for (const [name, values, stride] of [
      ['position', b.positions, 3],
      ['color', b.colors, 3],
      ['uv', b.uv, 2],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(values, stride))
    geo.setIndex(b.indices)
    geo.computeBoundingSphere()
    const m = new T.Mesh(geo, mat)
    m.name = name
    parent.add(m)
    return m
  }
  // Keep the station-to-arc lookup local. Bent track on the inside of a
  // turn shortens, but the distance between bogies must remain constant.
  const low = -132,
    high = 4400
  const stations = []
  const arc = []
  for (let s = low; s <= high; s++) {
    const p = rail(s)
    const last = stations.at(-1)
    arc.push(last ? arc.at(-1) + hypot(p.x - last.x, p.y - last.y, p.z - last.z) : 0)
    stations.push(p)
  }
  function metres(s) {
    const i = Pass.clamp(Math.floor(s) - low, 0, arc.length - 2)
    return Pass.mix(arc[i], arc[i + 1], s - low - i)
  }
  function point(d) {
    let lo = 0,
      hi = stations.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (arc[mid] <= d) lo = mid
      else hi = mid
    }
    const a = stations[lo],
      b = stations[hi],
      t = (d - arc[lo]) / (arc[hi] - arc[lo])
    return { x: Pass.mix(a.x, b.x, t), y: Pass.mix(a.y, b.y, t), z: Pass.mix(a.z, b.z, t) }
  }
  const local =
    (p) =>
    (x, y, z = 0) => [p.x + cos(p.a) * x - sin(p.a) * z, p.y + y, p.z + sin(p.a) * x + cos(p.a) * z]
  // Where the lower deck cuts beneath the rails, keep supports out of the
  // entire swept road envelope, not just the centreline at the same station.
  const lower = []
  for (let s = Pass.commit; s < Pass.rejoin; s += 2) lower.push(Pass.path(s, 1))
  function supportClear(p) {
    return !lower.some((q) => hypot(p.x - q.x, p.z - q.z) < q.w + 4)
  }
  let spans = batch()
  const viaduct = new T.Group()
  viaduct.name = 'Lumen viaduct'
  course.add(viaduct)
  for (let s = low; s < high; s += 4) {
    const p = stations[s - low],
      q = stations[s - low + 4]
    const a = local(p),
      b = local(q)
    function edge(x, y, w, h, col) {
      quad(spans, a(x, y), a(x + w, y + h), b(x + w, y + h), b(x, y), col)
    }
    edge(-2.42, 0, 4.84, 0, '#343d63')
    edge(-1.48, -1.55, 2.96, 0, '#131637')
    for (const k of sides) {
      edge(k * 1.48, -1.55, k * 0.94, 0.79, midnight)
      edge(k * 2.42, -0.76, 0, 0.93, '#252e59')
      edge(k * 2.42, 0.17, -k * 0.24, 0, '#aabedc')
      edge(k * 2.43, -0.12, 0, 0.1, s % 32 ? '#4396bc' : cyan)
      edge(k * 0.88, 0.13, k * 0.14, 0, '#bcd6ff')
      edge(k * 1.02, 0, 0, 0.13, '#10122e')
    }
    if (s % 32 === 0 && supportClear(p)) {
      quad(spans, a(-1, -72), a(1, -72), a(1, -1.53), a(-1, -1.53), '#1f2149')
      quad(spans, a(1, -72), a(1, -1.53), a(1, -1.53, -2), a(1, -72, -2), '#161938')
      quad(spans, a(1.01, -15), a(1.01, -2), a(1.01, -2, -0.16), a(1.01, -15, -0.16), '#7083ce')
    }
    // Track signals are always on the far shoulder, leaving the train visible.
    if (s % 88 === 0) {
      const marker = (x, y, w, h, color, z = 0) =>
        quad(spans, a(x, y, z), a(x + w, y, z), a(x + w, y + h, z), a(x, y + h, z), color)
      marker(-2.42, 0, 0.16, 6.1, midnight)
      marker(-2.45, 5.94, 4.4, 0.2, '#23235b')
      marker(-2.32, 5.91, 4.19, 0.045, '#b3d7fb', 0.05)
      marker(-2.56, 4.8, 0.48, 1.13, '#0c1128', 0.08)
      marker(-2.45, 5.52, 0.26, 0.24, '#35fbc3', 0.12)
      marker(-2.45, 5.09, 0.26, 0.24, '#35172c', 0.12)
    }
    if (s % 176 === 0 || s + 4 === high) {
      mesh(spans, solid, viaduct, 'Lumen deck')
      spans = batch()
    }
  }

  // One illuminated elevation for all six cars. The windows include a
  // reflected skyline, handrails, seats and commuters behind the glass.
  const skin = INK.surface(2048, 512, (ctx, w, h) => {
    function rect(x, y, width, height, tint) {
      ctx.fillStyle = tint
      ctx.fillRect(x, y, width, height)
    }
    function word(str, x, y, size, col) {
      ctx.fillStyle = col
      ctx.font = 'italic 1000 ' + size + 'px Arial, sans-serif'
      ctx.fillText(str, x, y)
    }
    function ribbon(x, y, width, height, offset, tint) {
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + width, y)
      ctx.lineTo(x + width + offset, y + height)
      ctx.lineTo(x + offset, y + height)
      ctx.closePath()
      ctx.fillStyle = tint
      ctx.fill()
    }
    rect(0, 0, w, h, INK.grad(ctx, 0, h, ['#ffffff', '#acc6e0', '#4255ab', '#b5e5ed', '#5871af']))
    rect(0, 30, w, 277, '#131c43')
    rect(0, 23, w, 8, cyan)
    rect(0, 39, w, 6, '#5b66b6')
    rect(0, h - 48, w, 48, midnight)
    rect(0, h - 41, w, 13, cyan)
    rect(0, h - 23, w, 4, '#129bce')
    for (let i = 0; i < 6; i++) {
      const x = 320 + i * 235
      ctx.save()
      ctx.beginPath()
      ctx.roundRect(x, 70, 218, 192, 22)
      ctx.clip()
      rect(
        x,
        70,
        218,
        192,
        INK.grad(ctx, 60, 290, ['#2d478a', '#7cf3fc', '#76d7db', '#387da9', '#101b4b'])
      )
      rect(x, 87, 218, 9, '#fefcdc')
      rect(x, 112, 218, 9, '#39a7cf')
      rect(x + 113, 80, 7, 190, '#2372a4')
      rect(x + 119, 80, 3, 190, '#b1f3ed')
      for (let j = 0; j < 4; j++) {
        const left = x + 8 + j * 60
        const y = 189 + Math.sin(i * 4 + j * 5) * 5
        if ((i + j * 2) % 3 === 1) {
          INK.disk(ctx, left + 18, y - 24, 17, '#212856')
          rect(left - 1, y - 8, 38, 75, '#202853')
        }
        rect(left, y, 37, 84, '#1b416b')
        rect(left, y, 37, 7, '#50b7c1')
      }
      ribbon(x + 50 + i * 33, 59, 31, 220, -135, '#c4ffff55')
      ribbon(x + 88 + i * 33, 59, 7, 220, -135, '#ecffff3b')
      ctx.restore()
    }
    for (const x of [40, 1762]) {
      rect(x, 20, 247, 450, '#122143')
      for (let i = 0; i < 2; i++) {
        const u = x + 5 + i * 121
        rect(u, 27, 116, 431, '#8eadd2')
        rect(u + 9, 57, 99, 230, '#1e3765')
        rect(
          u + 16,
          65,
          85,
          208,
          INK.grad(ctx, 45, 295, ['#3288d3', '#b6fbff', '#437e9e', '#183569'])
        )
        rect(u + 12, 289, 93, 12, ivory)
        rect(u + 4, 313, 108, 5, '#496399')
        rect(u + 3 + i * 103, 328, 10, 129, '#6f8eaf')
      }
      rect(x + 79, 31, 90, 12, '#d7ffa4')
    }
    for (const x of [311, 1421]) {
      for (let i = 0; i < 3; i++)
        ribbon(x + 57 + i * 104, 324, 72, 117, -64, ['#607bb7', '#2c55a8', '#12316a'][i])
    }
    for (let j = 0; j < 3; j++) ribbon(707 + 40 * j, 335, 29, 92, -45, '#133672')
    word('LUMEN', 815, 421, 113, '#101945')
    ribbon(1297, 320, 130, 125, -45, '#171c4a')
    word('03', 1286, 415, 94, cyan)
  })
  const siding = new T.MeshBasicMaterial({ map: skin, side: T.DoubleSide })
  const train = new T.Group()
  train.name = 'Lumen 03'
  course.add(train)
  // Both cab ends use the same loft. Local travel is toward -Z. End cars
  // taper into a swept, smoked-glass canopy and a raised centre headlight.
  function carriage(cab, last = false) {
    const parent = new T.Group()
    const body = batch(),
      light = batch(),
      paint = batch()
    const lamp = last ? '#ff3049' : cyan
    const start = cab ? -2.55 : -8.62
    const axle = (z) => {
      for (const k of sides) {
        const x = k * 1.07
        quad(
          body,
          [x, 0.22, z - 1.55],
          [x, 0.22, z + 1.55],
          [x, 1.05, z + 1.55],
          [x, 1.05, z - 1.55],
          '#13132d'
        )
        for (const at of [z - 1, z + 1]) {
          for (let j = 0; j < 10; j++) {
            const p = (i, r) => [
              x + k * 0.04,
              0.56 + r * sin((i * PI) / 5),
              at + r * cos((i * PI) / 5),
            ]
            quad(body, p(j, 0.43), p(j + 1, 0.43), p(j + 1, 0.22), p(j, 0.22), '#565d7c')
          }
        }
      }
    }
    axle(-5.65)
    axle(5.65)
    const line = (k, x, y, width, height, col, minZ = start, maxZ = 8.62, b = body) => {
      const a = k * x,
        d = k * (x + width)
      quad(
        b,
        [a, y, minZ],
        [a, y, maxZ],
        [d, y + height, maxZ],
        [d, y + height, minZ],
        col,
        b === paint && k > 0 ? [1, 0, 0, 1] : undefined
      )
    }
    for (const k of sides) {
      line(k, 0, 0.65, 1.21, 0, '#0f132b')
      line(k, 1.21, 0.65, 0.45, 0.5, '#252d60')
      line(k, 1.66, 1.15, 0, 2.91, '#fff', start, 8.62, paint)
      line(k, 1.66, 4.06, -0.26, 0.42, '#e7faff')
      line(k, 1.4, 4.48, -1.4, 0, '#708dc6')
      line(k, 1.618, 1.024, 0.01, 0.106, '#56f9ff')
      line(k, 1.704, 0.68, 0, 0.9, '#20aec6', start, 8.57, light)
      line(k, 1.43, 4.48, -0.18, 0.03, cyan)
      line(k, 1.53, 4.33, -0.17, 0.31, '#32addf', start, 8.42, light)
      line(k, 0.96, 4.48, -0.07, 0.09, midnight)
      line(k, 0.89, 4.57, -0.89, 0, '#465883')
      line(k, 1.29, 0.98, 0, 3.08, '#171935', 8.62, 9.28)
      line(k, 1.29, 4.06, -1.29, 0, '#232747', 8.62, 9.28)
      if (!cab) line(k, 1.29, 1, 0, 3.06, '#13142b', -9.13, -8.62)
      for (let i = 0; i < 4; i++)
        line(k, 1.36, 1, 0, 3, '#515878', 8.64 + i * 0.16, 8.71 + i * 0.16)
    }
    quad(
      body,
      [-1.66, 1.1, 8.62],
      [1.66, 1.1, 8.62],
      [1.66, 4.05, 8.62],
      [-1.66, 4.05, 8.62],
      midnight
    )
    if (cab) {
      const sections = [
        [-9, 0.69, 1.04, 1.45],
        [-8.4, 1.12, 0.82, 1.91],
        [-7.5, 1.34, 0.74, 2.21],
        [-6.5, 1.52, 0.66, 2.93],
        [-4.2, 1.64, 0.65, 4.32],
        [-2.55, 1.66, 0.65, 4.48],
      ]
      for (const k of sides) {
        const section = ([z, w, base, top]) => {
          const v = (ratio, a) => [k * w * ratio, base + (top - base) * a, z]
          return [
            v(0, 0),
            v(0.71, 0),
            v(1, 0.21),
            v(1, 0.31),
            v(1, 0.36),
            v(0.99, 0.41),
            v(0.99, 0.79),
            v(0.845, 0.93),
            v(0.68, 1),
            v(0, 1),
          ]
        }
        for (let i = 0; i < sections.length - 1; i++) {
          const a = section(sections[i]),
            b = section(sections[i + 1])
          const colors = [
            midnight,
            '#27305b',
            '#3181b4',
            lamp,
            '#d7ffff',
            i > 1 ? '#1d2d59' : '#90cfe7',
            i > 1 ? '#466fa0' : '#94d7e9',
            i > 1 ? '#273660' : '#e5f9ff',
            i === 2 || i === 3 ? '#142347' : ice,
          ]
          for (let j = 0; j < colors.length; j++)
            quad(body, a[j], a[j + 1], b[j + 1], b[j], colors[j])
        }
        // Frosted roof trim, reflected towers on the windshield and lip
        // of the driver's side window define the cab at close range.
        const cabPoint = (u, v) => {
          const a = section(sections[3]),
            b = section(sections[4])
          const x = Pass.mix(a[8][0], b[8][0], u) * v
          return [x, Pass.mix(a[8][1], b[8][1], u) + 0.014, Pass.mix(a[8][2], b[8][2], u)]
        }
        quad(body, cabPoint(0.86, 0), cabPoint(0.86, 1), cabPoint(0.94, 1), cabPoint(0.94, 0), lamp)
        quad(
          body,
          cabPoint(0.17, 0.45),
          cabPoint(0.17, 0.73),
          cabPoint(0.82, 0.91),
          cabPoint(0.82, 0.65),
          '#273d72'
        )
        const v = (x, y, z) => [k * x, y, z]
        quad(
          body,
          v(1.54, 1.73, -6.47),
          v(1.68, 2.39, -2.56),
          v(1.68, 2.49, -2.56),
          v(1.54, 1.79, -6.47),
          '#64bddc'
        )
        quad(
          body,
          v(1.575, 2.12, -5.87),
          v(1.661, 2.53, -2.63),
          v(1.661, 3.69, -2.63),
          v(1.575, 2.59, -5.87),
          '#101529'
        )
        quad(
          body,
          v(1.603, 2.43, -5.09),
          v(1.63, 2.55, -4.64),
          v(1.655, 3.32, -3.42),
          v(1.638, 3.18, -3.9),
          '#273e67'
        )
        const n = k * 0.53
        const emit = (dest, half, h, col, z) =>
          quad(
            dest,
            [n - half, 1.45 - h, z],
            [n + half, 1.45 - h, z],
            [n + half, 1.45 + h, z],
            [n - half, 1.45 + h, z],
            col
          )
        emit(body, 0.19, 0.097, last ? '#ff335e' : '#fffee8', -9.015)
        emit(light, 2, 1.36, lamp, -9.02)
        emit(light, 2.6, 0.14, lamp, -9.025)
        line(k, 1.655, 1.49, 0, 0.65, lamp, -5.85, -2.55, light)
        line(k, 1.69, 3.56, 0, 1.15, cyan, -2.55, 3, light)
      }
      quad(body, [-0.69, 1.04, -9], [0.69, 1.04, -9], [0.69, 1.45, -9], [-0.69, 1.45, -9], midnight)
      quad(body, [-0.69, 1.49, -9], [0.69, 1.49, -9], [0.69, 1.55, -9], [-0.69, 1.55, -9], lamp)
    }
    mesh(body, solid, parent, 'Car shell')
    mesh(paint, siding, parent, 'Lumen windows')
    mesh(light, halo, parent, 'Lamp bloom')
    return parent
  }
  const mid = carriage(false)
  const cars = [carriage(true), mid, mid.clone(), mid.clone(), mid.clone(), carriage(true, true)]
  cars.forEach((car, i) => {
    car.name = 'Lumen car ' + (i + 1)
    train.add(car)
  })
  function update(frontS, playerS, time, calm) {
    const head = metres(frontS),
      gap = head - metres(playerS)
    train.visible = gap > -350 && gap < count * pitch + 650
    if (!train.visible) return
    let front = point(head)
    for (let i = 0; i < count; i++) {
      const car = cars[i]
      const back = point(head - pitch * (i + 1))
      const x = back.x - front.x,
        y = back.y - front.y,
        z = back.z - front.z
      const reverse = i === count - 1 ? -1 : 1
      car.position.set(front.x + x / 2, front.y + y / 2, front.z + z / 2)
      car.rotation.set(-atan2(y * reverse, hypot(x, z)), atan2(reverse * x, reverse * z), 0, 'YXZ')
      front = back
    }
    halo.opacity = calm ? 0.82 : 0.84 + 0.08 * sin(time * 4)
  }
  update(0, 0, 0, true)
  return update
}
