// The two challengers use the collection models. Civilian silhouettes
// share one opaque batch and a glow pass per visible vehicle.
window.buildMotorcade = function (scene) {
  const T = THREE,
    racers = [],
    commuters = []
  const opaque = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  const halo = new T.MeshBasicMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    map: INK.glow,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const groups = new T.Group()
  groups.visible = false
  scene.add(groups)
  function commuter(i) {
    const root = new T.Group()
    groups.add(root)
    const body = { p: [], c: [], u: [] },
      lights = { p: [], c: [], u: [] }
    function quad(a, b, c, d, color, glow = false) {
      const store = glow ? lights : body
      const rgb = new T.Color(color)
      for (const v of [a, b, c, a, c, d]) {
        store.p.push(...v)
        store.c.push(rgb.r, rgb.g, rgb.b)
      }
      if (glow) store.u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1)
    }
    function panel(z, x, y, w, h, col, glow = false) {
      quad(
        [x - w / 2, y, z],
        [x + w / 2, y, z],
        [x + w / 2, y + h, z],
        [x - w / 2, y + h, z],
        col,
        glow
      )
    }
    const wagon = i % 3 === 1,
      taxi = i % 4 === 0
    const color = taxi
      ? '#f9ac40'
      : ['#55769e', '#d1dce7', '#715b8e', '#448587', '#d58568', '#727791', '#f3ebd4'][i % 7]
    const shade = new T.Color(color).multiplyScalar(0.45)
    const roof = wagon ? 1.63 : 1.39
    const tail = wagon ? 1.8 : 1.05
    function box(x, y, z, w, h, len, top, side, end = side) {
      const l = x - w / 2,
        r = x + w / 2,
        a = z - len / 2,
        b = z + len / 2,
        t = y + h
      panel(a, x, y, w, h, end)
      panel(b, x, y, w, h, end)
      for (const k of [l, r]) quad([k, y, a], [k, t, a], [k, t, b], [k, y, b], side)
      quad([l, t, a], [r, t, a], [r, t, b], [l, t, b], top)
      quad([l, y, a], [r, y, a], [r, y, b], [l, y, b], '#0c1020')
    }
    box(0, 0.19, 0, 1.89, 0.25, 4.38, '#404454', '#1e2333', '#121425')
    box(0, 0.34, 0, 1.92, 0.52, 4.26, color, shade, color)
    box(0, 0.82, 0, 1.95, 0.055, 4.28, '#c5c6cb', color)
    panel(2.137, 0, 0.5, 1.87, 0.28, '#151a2b')
    panel(2.144, 0, 0.43, 0.52, 0.14, '#e2dacc')
    panel(2.147, 0, 0.5, 0.32, 0.04, '#4f4754')
    panel(2.208, 0, 0.28, 1.65, 0.027, '#929dac')
    panel(-2.14, 0, 0.38, 1.62, 0.21, '#151826')
    const rear = wagon ? 2.07 : 1.79
    quad([-0.9, 0.87, rear], [0.9, 0.87, rear], [0.77, roof, tail], [-0.77, roof, tail], '#202945')
    quad(
      [-0.9, 0.87, -1.24],
      [0.9, 0.87, -1.24],
      [0.77, roof, -0.52],
      [-0.77, roof, -0.52],
      '#304065'
    )
    quad([-0.77, roof, -0.52], [0.77, roof, -0.52], [0.77, roof, tail], [-0.77, roof, tail], color)
    for (const k of [-1, 1]) {
      const x = k * 0.93,
        q = k * 0.77
      quad([x, 0.87, -1.24], [q, roof, -0.52], [q, roof, tail], [x, 0.87, rear], '#161b30')
      for (const [a, b] of [
        [-1.25, -0.54],
        [0.32, 0.34],
        [rear - 0.1, tail - 0.1],
      ]) {
        quad([x, 0.87, a], [q, roof, b], [q, roof, b + 0.085], [x, 0.87, a + 0.085], color)
      }
      box(k * 0.985, 0.87, -0.75, 0.18, 0.12, 0.22, color, shade)
      box(k * 0.966, 0.74, 0.03, 0.02, 0.045, 0.29, '#cad3dc', '#9ca6bf')
      for (const z of [-1.36, 1.38]) {
        const at = (a, r, dx) => [k * dx, 0.345 + r * Math.sin(a), z + r * Math.cos(a)]
        for (let j = 0; j < 12; j++) {
          const a = (j * Math.PI) / 6,
            b = a + Math.PI / 6
          quad(
            at(a, 0.34, 0.99),
            at(b, 0.34, 0.99),
            at(b, 0.34, 0.76),
            at(a, 0.34, 0.76),
            '#090b13'
          )
          quad(
            at(a, 0.34, 0.99),
            at(b, 0.34, 0.99),
            at(b, 0.205, 0.99),
            at(a, 0.205, 0.99),
            '#121522'
          )
          quad(
            at(a, 0.205, 0.99),
            at(b, 0.205, 0.99),
            at(b, 0, 0.99),
            at(a, 0, 0.99),
            j % 2 ? '#4b5264' : '#969aab'
          )
        }
      }
      panel(2.15, k * 0.66, 0.59, 0.46, 0.13, '#ff2535')
      panel(2.156, k * 0.71, 0.626, 0.32, 0.052, '#ffbeb0')
      panel(-2.153, k * 0.68, 0.65, 0.45, 0.11, '#fffad3')
      panel(2.185, k * 0.67, -0.25, 2.65, 1.8, '#ff1f31', true)
      panel(-2.19, k * 0.68, -0.3, 3, 2.1, '#b2deff', true)
      const l = k * 0.71
      quad(
        [l - 0.56, 0.034, 1.5],
        [l + 0.56, 0.034, 1.5],
        [l + 0.56, 0.034, 5.7],
        [l - 0.56, 0.034, 5.7],
        '#fa2137',
        true
      )
    }
    if (taxi) box(0, roof, 0.32, 0.64, 0.21, 0.34, '#fff6ac', '#ffcc56', '#fff6ac')
    if (wagon)
      for (const k of [-1, 1]) box(0.69 * k, roof, 0.6, 0.065, 0.07, 2, '#bec2cf', '#393d52')
    function mesh(data, mat) {
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(data.p, 3))
      g.setAttribute('color', new T.Float32BufferAttribute(data.c, 3))
      if (data.u.length) g.setAttribute('uv', new T.Float32BufferAttribute(data.u, 2))
      const m = new T.Mesh(g, mat)
      root.add(m)
      return m
    }
    const shell = mesh(body, opaque)
    const glow = mesh(lights, halo.clone())
    // Civilians share one timetable. If one catches a stopped driver,
    // clear the camera without moving it for everyone else. One screen
    // mask keeps the windows, wheels and body on the same pixels.
    let livePaint
    return {
      group: root,
      set(c, t, brake, self) {
        const a = Pass.path(c.s, c.lane, c.x)
        root.position.set(a.x, a.y, a.z)
        root.rotation.set(a.pitch, -a.a, a.bank, 'YXZ')
        let coverage = 1
        if (self) {
          if (!livePaint) {
            livePaint = opaque.clone()
            livePaint.onBeforeCompile = (shader) => {
              shader.fragmentShader = shader.fragmentShader.replace(
                '#include <alphatest_fragment>',
                `if (opacity < 1.) {
                  float pixel = fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)));
                  if (fract(52.982 * pixel) >= opacity) discard;
                }`
              )
            }
          }
          const gap = c.s - self.s
          if (gap > -9 && gap < 4.7) {
            const side = Math.abs(
              (a.x - self.x) * Math.cos(self.a) + (a.z - self.z) * Math.sin(self.a)
            )
            const ease = T.MathUtils.smoothstep
            coverage -=
              (1 - ease(Math.abs(gap), 1.8, gap < 0 ? 9 : 4.7)) *
              (1 - ease(side, 1, 2.55)) *
              (1 - ease(Math.abs(a.y - self.y), 0.65, 1.85))
          }
          livePaint.opacity = coverage
        }
        shell.material = self ? livePaint : opaque
        glow.material.opacity = (brake ? 1.7 : 0.84) * coverage
      },
    }
  }
  function show(list, models, p, make, t, self) {
    for (let i = 0; i < Math.max(list.length, models.length); i++) {
      const c = list[i]
      const visible = !!c && !c.done && c.s > p.s - 29 && c.s < p.s + 240
      if (!models[i] && visible) models[i] = make(i)
      const m = models[i]
      if (m) m.group.visible = visible
      if (visible) m.set(c, t, c.brake, self)
    }
  }
  function buildRacer(i) {
    const m = buildCoupe(groups, 'rival')
    m.configure(i ? 'kestrel' : 'comet', undefined, Club.rivals[i ? 1 : 2], undefined, {
      wheels: i ? 1 : 2,
      livery: i ? 2 : 3,
      accent: 1,
      aero: 2,
    })
    return m
  }
  return function draw(field, p, t) {
    groups.visible = !!field
    if (!field) return
    show(field.racers, racers, p, buildRacer, t)
    const self = field.sync && field.cars.length ? { ...Pass.path(p.s, p.lane, p.x), s: p.s } : null
    show(field.cars, commuters, p, commuter, t, self)
  }
}
