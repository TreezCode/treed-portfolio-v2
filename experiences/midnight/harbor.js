// Aurora Pier. The ship and cranes are static meshes. Their orthographic
// elevations share a small reflection atlas, sampled from the moving eye.
// No mirrored scene, extra camera, framebuffer or per-frame canvas uploads.
window.buildHarbor = function buildHarbor(course, startLights) {
  const T = THREE,
    { path } = Pass,
    berth = path(2660)
  const group = (parent, x = 0, y = 0, z = 0) => {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  const root = group(course, berth.x, berth.y - 1.55, berth.z)
  root.rotation.y = -berth.a
  const dockToWorld = new T.Matrix4().makeRotationY(-berth.a).setPosition(root.position)
  const inverse = dockToWorld.clone().invert()
  const ship = group(root, -39, 0, -43),
    pier = group(root, 0, 0, -115)
  ship.rotation.y = -0.38
  let seed = 343
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const atlas = INK.surface(1024, 512, () => {})
  const pen = atlas.image.getContext('2d')
  const corners = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, 1, -1],
    [-1, 1, -1],
    [-1, -1, 1],
    [1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ]
  const faces = [
    [0, 1, 2, 3],
    [0, 4, 5, 1],
    [3, 7, 6, 2],
    [0, 3, 7, 4],
    [1, 2, 6, 5],
    [4, 5, 6, 7],
  ]
  const buffer = () => ({ positions: [], colors: [], indices: [], uv: [] })
  const pile = buffer(),
    lights = buffer(),
    signals = buffer()
  const colors = new Map()
  const local = () => new T.Matrix4()
  const world = new T.Matrix4()
  const project = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(world)
  function quad(data, a, b, c, d, tint) {
    if (!colors.has(tint)) colors.set(tint, new T.Color(tint))
    const { r, g, b: blue } = colors.get(tint)
    const i = data.positions.length / 3
    for (const v of [a, b, c, d]) {
      data.positions.push(v.x, v.y, v.z)
      data.colors.push(r, g, blue)
    }
    data.uv.push(0, 0, 1, 0, 1, 1, 0, 1)
    data.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  // The top half is the hull, the bottom half the distant port.
  function elevation(target, points, color) {
    pen.fillStyle = color
    pen.beginPath()
    for (const p of points) {
      const x = target === ship ? (p.x + 30) / 60 : (p.x + 230) / 240
      const y = target === ship ? 1 - p.y / 24 : 2 - p.y / 52
      pen.lineTo(x * 1024, y * 256)
    }
    pen.closePath()
    pen.fill()
  }
  function box(g, x, y, z, w, h, d, color, rotation = null) {
    const container = g === ship || g.parent === ship ? ship : pier
    const m = local()
    if (rotation) m.makeRotationFromQuaternion(rotation)
    m.setPosition(x, y, z)
    if (g !== container) {
      g.updateMatrix()
      m.premultiply(g.matrix)
    }
    world.copy(m)
    const pts = corners.map(([i, j, k]) => project((i * w) / 2, (j * h) / 2, (k * d) / 2))
    elevation(container, pts.slice(4), color)
    container.updateMatrix()
    for (const p of pts) p.applyMatrix4(container.matrix)
    for (const [i, j, k, l] of faces) quad(pile, pts[i], pts[j], pts[k], pts[l], color)
  }
  function seg(g, a, b, r, color) {
    const v = new T.Vector3(...a),
      u = new T.Vector3(...b),
      center = v.clone().lerp(u, 0.5)
    const rotation = new T.Quaternion().setFromUnitVectors(
      new T.Vector3(0, 0, 1),
      u.clone().sub(v).normalize()
    )
    box(g, center.x, center.y, center.z, r, r, v.distanceTo(u), color, rotation)
  }
  function glow(data, g, x, y, z, tint, w, h) {
    g.updateMatrix()
    world.copy(g.matrix)
    if (g.parent !== root) {
      g.parent.updateMatrix()
      world.premultiply(g.parent.matrix)
    }
    quad(
      data,
      project(x - w, y - h, z),
      project(x + w, y - h, z),
      project(x + w, y + h, z),
      project(x - w, y + h, z),
      tint
    )
  }
  function lamp(g, x, y, z, c, s = 1) {
    glow(lights, g, x, y, z, c, 2.2 * s, 2.2 * s)
    glow(lights, g, x, y, z, c, 3.5 * s, 0.11 * s)
    box(g, x, y, z, s * 0.22, 0.11 * s, 0.08, '#fff3d1')
    if (g === ship || g === pier) {
      const u = (g === ship ? (x + 30) / 60 : (x + 230) / 240) * 1024
      const v = (g === ship ? 1 - y / 24 : 2 - y / 52) * 256
      INK.halo(pen, u, v, 21, c + 'e6')
      INK.disk(pen, u, v, 3, '#fff6ce')
    }
  }
  function hull([left, right, width, h], [l, r, d, y], c) {
    const spine = (a, b, s, j) => [
      [a, j, -s * 0.88],
      [b - 6, j, -s],
      [b, j, 0],
      [b - 6, j, s],
      [a, j, s * 0.88],
    ]
    const u = spine(left, right, width, h),
      v = spine(l, r, d, y)
    ship.updateMatrix()
    world.copy(ship.matrix)
    for (let i = 0; i < 5; i++) {
      const j = (i + 1) % 5
      const face = [u[i], u[j], v[j], v[i]]
      elevation(
        ship,
        face.map((a) => new T.Vector3(...a)),
        c
      )
      quad(pile, ...face.map((a) => project(...a)), c)
    }
  }
  const levels = [
    [-23, 19.4, 4.7, -0.4],
    [-23.2, 21.5, 5.1, 0.7],
    [-23.6, 21.9, 5.2, 1.2],
    [-24, 23.3, 5.52, 3.8],
    [-24, 24.5, 5.65, 5.65],
    [-24, 24.65, 5.7, 5.84],
    [-24, 24.8, 5.74, 6.03],
    [-24, 25, 5.8, 6.26],
  ]
  ;['#5b2443', '#ff5243', '#101432', '#232045', '#fe6a49', '#fff598', '#20213f'].forEach((c, i) =>
    hull(levels[i], levels[i + 1], c)
  )
  box(ship, -3, 6.21, 0, 41.7, 0.23, 10.3, '#773046')
  for (let j = -22; j < 19; j++) {
    let z = 5.16 + (j + 22) * 0.015
    box(ship, j, 6.52, z, 0.045, 0.57, 0.055, '#f5aac4')
    if (j % 4 === 0) {
      box(ship, j, 4.96, z, 0.62, 0.26, 0.04, '#080e24')
      lamp(ship, j, 5.87, z + 0.25, '#ff763e', 0.7)
    }
  }
  box(ship, -2, 6.8, 5.7, 40, 0.062, 0.06, '#f7aba9')
  for (let j = 0; j < 8; j++)
    box(
      ship,
      16 + j * 0.33,
      4.4 - j * 0.28,
      5.65,
      0.18,
      1.4,
      0.12,
      '#82fcff',
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -0.57)
    )
  const vessels = [
    '#a83154',
    '#087997',
    '#703873',
    '#304887',
    '#b35543',
    '#3f3480',
    '#d85a3c',
    '#188f9a',
  ]
  for (let i = 0; i < 7; i++)
    for (let j = 0; j < 2 + (i === 1 || i === 2 || i === 5 ? 1 : 0); j++) {
      const g = group(ship, -7.6 + i * 3.74, 7.12 + j * 1.65, 0)
      box(g, 0, 0, 0, 3.64, 1.55, 8.6, vessels[(rand() * 8) | 0])
      box(g, 0, 0.756, 4.32, 3.66, 0.06, 0.08, '#f17786')
      for (let k = 0; k < 10; k++) box(g, -1.65 + k * 0.35, 0, 4.315, 0.053, 1.36, 0.04, '#382348')
      box(g, 0.95, 0.34, 4.36, 0.91, 0.2, 0.08, '#ffc4a3')
      box(g, 1.83, 0.03, 0, 0.05, 1.54, 8.6, '#2b2046')
    }
  for (let k = 0; k < 4; k++) {
    const layer = group(ship, -14.5, 7.25 + k * 1.65, 0)
    box(layer, 0, 0, 0, 6 + k * 0.2, 1.6, 8, '#c689ac')
    box(layer, 0, 0.16, 4.05, 6.15 + k * 0.2, 0.96, 0.08, '#342341')
    for (let r = 0; r < 8; r++)
      box(
        layer,
        -2.54 + r * 0.73,
        0.16,
        4.12,
        0.45,
        0.58,
        0.09,
        rand() < 0.6 ? '#ffe79d' : '#87faff'
      )
    box(layer, 0, 0.8, 0, 6.6 + k * 0.2, 0.185, 8.7, '#341b48')
    box(layer, 0, 0.68, 4.31, 6.6 + k * 0.2, 0.11, 0.1, '#ffe9a5')
  }
  box(ship, -14.5, 13.98, 0, 9, 1.84, 11.7, '#9d647b')
  box(ship, -14.5, 14.06, 5.9, 8.88, 1.1, 0.11, '#162548')
  for (let r = 0; r < 12; r++) box(ship, -18.5 + r * 0.725, 14.13, 5.98, 0.6, 0.84, 0.12, '#89fbff')
  box(ship, -14.5, 15.03, 0, 9.6, 0.29, 12.2, '#293559')
  box(ship, -14.5, 15.23, 0, 9.7, 0.15, 12.26, '#6dfdff')
  for (let x of [-18.9, -14.5, -10]) lamp(ship, x, 15.37, 6.21, '#1ae9ff', 1.68)
  box(ship, -20.35, 10.6, -0.5, 2.82, 8.7, 4.1, '#151737')
  box(ship, -20.33, 13.1, -0.5, 2.91, 1.7, 4.24, '#fd534b')
  for (let x of [-17, -14.5, -12.1, 19.8]) {
    const height = x > 0 ? 12 : 20.7 - (x + 17) * 0.54
    box(ship, x, height - 3, 0, 0.12, 6, 0.13, '#21233d')
    box(ship, x, height - 1.3, 0, 1.7, 0.12, 0.16, '#fd9577')
    lamp(ship, x, height, 0, '#ff324c', 1.39)
  }
  const tex = INK.surface(1024, 196, (ctx, w) => {
    ctx.fillStyle = '#fff2c0'
    ctx.font = 'italic 900 140px Arial'
    ctx.textAlign = 'center'
    ctx.fillText('A U R O R A', w / 2, 145, 930)
  })
  const letters = new T.Mesh(
    new T.PlaneGeometry(13, 2.5),
    new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  )
  letters.position.set(5.6, 3.48, 5.85)
  ship.add(letters)
  for (let a = 0; a < 3; a++) lamp(ship, 4.33 + a * 1.6, 5.7, 5.99, '#ff6e38', 1.8)

  box(pier, -126, 0.1, 0, 217, 3.2, 15, '#211938')
  box(pier, -126, 1.75, 0, 217, 0.22, 15.1, '#ec5368')
  for (let j = 0; j < 36; j++) {
    const x = -224 + 5.7 * j,
      h = rand() * 14 + 6
    box(pier, x, h * 0.5, -9, 6, h, 10, rand() > 0.5 ? '#32234f' : '#4d2451')
    box(pier, x, h * 0.71, -3.9, 3.7, 0.34, 0.1, rand() > 0.5 ? '#79c3f5' : '#f79376')
    box(pier, x, 0.44, 7.64, 0.49, 3, 0.5, '#151836')
    lamp(pier, x, 1.97, 7.78, j % 3 ? '#ff8032' : '#00eaff', 2)
  }
  for (const [x, scale] of [
    [-148, 0.94],
    [-113, 1.16],
    [-72, 0.73],
  ]) {
    const g = group(pier, x, 0, 1)
    g.scale.setScalar(scale)
    const body = '#562342',
      truss = '#301a39',
      rim = '#ef6858'
    for (const k of [-1, 1]) {
      seg(g, [k * 6, 1, 0], [k * 2.3, 30, 0], 1.31, body)
      seg(g, [k * 6 + 0.4, 1, 0.68], [k * 2.3 + 0.4, 30, 0.68], 0.12, rim)
      seg(g, [k * 6, 1, -6], [k * 2.3, 30, -6], 1.31, truss)
      seg(g, [k * 2.3, 30, 0], [0, 42, 0], 0.56, truss)
      seg(g, [0, 42, 0], [k > 0 ? 23 : -16, 31, 0], 0.2, truss)
      seg(g, [0, 42, 0], [k > 0 ? 18 : -11, 31, 0], 0.12, body)
    }
    box(g, 3.5, 30, 0, 39, 1.55, 4, body)
    box(g, 3.5, 30.89, 0, 39, 0.17, 4.1, rim)
    for (let xx = -15; xx < 23; xx += 3) {
      seg(g, [xx, 30.7, 0], [xx + 1.5, 31.89, 0], 0.12, truss)
      seg(g, [xx + 1.5, 31.89, 0], [xx + 3, 30.7, 0], 0.12, truss)
    }
    box(g, 3.5, 31.89, 0, 39, 0.22, 0.3, truss)
    box(g, -11, 27.5, 0, 8, 3.7, 3, '#481f42')
    box(g, -11, 27.9, 1.56, 7.5, 0.62, 0.2, '#ffb77e')
    box(g, 0, 21, 0, 9, 0.66, 4, body)
    for (const dx of [16, 19]) box(g, dx, 23, 0, 0.12, 13, 0.12, truss)
    box(g, 17.5, 16.4, 0, 4, 0.85, 1, '#bc4d43')
    lamp(g, 23, 31.95, 0, '#ff5f72', 1.5)
    lamp(g, 0, 42.12, 0, '#ff3744', 2.5)
    lamp(g, -16, 31.95, 0, '#ff5385', 1.75)
    lamp(g, 6, 28.97, 0, '#ffe1ab', 2.5)
  }

  for (let i = 0; i < 2; i++) {
    const x = -20 + i * 3.8,
      y = 7 + rand() * 9
    box(pier, x, y * 0.5, -2, 4, y, 10, '#2c224b')
    box(pier, x, y * 0.62, 3, 3.1, 0.18, 0.1, '#58b0c7')
    lamp(pier, x, 2.2, 6, '#ff612f', 1.41)
  }

  // The horn turns on the bridge beam. Steady light is the reduced-motion cue.
  glow(signals, ship, -12, 15.42, 6.25, '#ffe498', 18, 10)
  glow(signals, ship, -12, 15.42, 6.25, '#fff9d0', 36, 0.4)
  glow(signals, ship, -12, 15.42, 6.25, '#ffc556', 23, 1.8)
  function batch(data, light = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(data.positions, 3))
    g.setAttribute('color', new T.Float32BufferAttribute(data.colors, 3))
    if (light) g.setAttribute('uv', new T.Float32BufferAttribute(data.uv, 2))
    g.setIndex(data.indices)
    const material = new T.MeshBasicMaterial({
      side: T.DoubleSide,
      vertexColors: true,
      ...(light
        ? { map: INK.glow, blending: T.AdditiveBlending, depthWrite: false, transparent: true }
        : {}),
    })
    const mesh = new T.Mesh(g, material)
    root.add(mesh)
    return mesh
  }
  batch(pile)
  batch(lights, true)
  const horn = batch(signals, true)
  horn.visible = false
  startLights.visible = false
  // Follow the rendered left edge through the Quay and then the berth.
  // All wave displacement is confined to the reflection, never the mesh.
  atlas.needsUpdate = true
  const uniforms = {
    clock: { value: 0 },
    bell: { value: 0 },
    atlas: { value: atlas },
    toDock: { value: inverse },
  }
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms,
    vertexShader: `
      uniform mat4 toDock;
      varying vec3 vPoint;
      varying vec3 vEye;
      void main(){
        vPoint=(toDock*vec4(position,1.)).xyz;
        vEye=(toDock*vec4(cameraPosition,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      varying vec3 vPoint;
      varying vec3 vEye;
      uniform sampler2D atlas;
      uniform float clock;
      uniform float bell;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
        q+=dot(q,q.yzx+19.19);
        return fract((q.x+q.y)*q.z);
      }
      float wave(vec2 p){
        vec2 u=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(hash(u),hash(u+vec2(1.,0.)),f.x),mix(hash(u+vec2(0.,1.)),hash(u+vec2(1.)),f.x),f.y);
      }
      vec3 paint(vec3 base,vec2 uv,float t,float band){
        if(t<=0.||uv.x<=0.||uv.x>=1.||uv.y<0.||uv.y>1.)return base;
        vec4 color=texture2D(atlas, vec2(uv.x,band+.5*uv.y));
        return mix(base,color.rgb,color.a*(1.-smoothstep(100.,270.,t)));
      }
      void main(){
        vec3 delta=vPoint-vEye;
        float dist=length(delta);
        vec3 ray=delta/max(.01,dist);
        float fade=1.-smoothstep(36.,310.,dist);
        vec2 q=vPoint.xz;
        float a=wave(q*vec2(1.12,5.7)+vec2(.55,.67)*clock)-.5;
        float b=wave(q*vec2(2.2,14.)+vec2(-.63,1.)*clock)-.5;
        float c=wave(q*vec2(.28,1.6)+vec2(.25,-.5)*clock)-.5;
        float ripple=(a*.09+b*.075+c*.065)*fade;
        ray.y=max(.001,abs(ray.y)+ripple);
        ray.x+=.08*ripple;
        vec3 col=mix(vec3(.17,.036,.19),vec3(.008,.026,.09),smoothstep(.04,.42,ray.y));
        float gild=pow(max(0.,1.-abs(ray.x+.04+ripple*1.8)),18.);
        col+=gild*vec3(.94,.14,.26)*(1.-smoothstep(0.,.2,ray.y));
        float wake=wave(q*vec2(1.5,2.8)+vec2(.07,.25)*clock);
        float lobe=pow(.5+.5*sin(q.x*.44+wake*3.+clock*.24),7.);
        col+=mix(vec3(.025,.16,.28),vec3(.39,.032,.095),wake)*lobe;
        if(vPoint.z<220.&&vPoint.z>-145.){
          float along=(-107.-vPoint.z)/min(-.001,ray.z);
          vec3 port=vPoint+ray*along;
          col=paint(col,vec2((port.x+230.)/240.,port.y/52.),along,0.);
          vec3 gap=vPoint-vec3(-41.,0.,-38.);
          vec3 normal=vec3(-.371,0.,.929);
          float range=-dot(gap,normal)/min(-.001,dot(ray,normal));
          vec3 boat=gap+ray*range;
          float u=dot(boat,vec3(.929,0.,.371));
          col=paint(col,vec2((u+30.)/60.,boat.y/24.),range,.5);
          col+=vec3(.9,.58,.16)*bell*max(0.,1.-abs(u+12.)*.2)*smoothstep(0.,14.,boat.y)*step(0.,range);
        }
        col=col*vec3(.82,.79,1.)+vec3(.003,.012,.047);
        col+=vec3(.15,.45,.55)*smoothstep(.42,.85,a+b);
        col=mix(vec3(.17,.05,.18),col,.19+.81*fade);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`,
  })
  // Course teardown disposes material maps. This atlas is private to the dock.
  material.map = atlas
  function surface(from, to) {
    const vertices = [],
      indices = []
    for (let s = from; s <= to; s += 4) {
      const branch = s >= Pass.commit && s < Pass.rejoin
      const road = path(s, 0),
        origin = path(s, 0, -road.w, branch)
      const dx = Math.cos(road.a),
        dz = Math.sin(road.a)
      const y = origin.y - 1.28
      const height = Pass.mix(y, root.position.y, Pass.clamp((s - 2240) / 175))
      const i = vertices.length / 3
      for (const width of [0, 10, 270])
        vertices.push(
          origin.x - width * dx,
          width === 0 ? Math.min(height, origin.y - 0.65) : height,
          origin.z - width * dz
        )
      if (i) for (const j of [i, i + 1]) indices.push(j - 3, j - 2, j + 1, j - 3, j + 1, j)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    g.setIndex(indices)
    const sea = new T.Mesh(g, material)
    sea.name = 'Basin'
    course.add(sea)
  }
  for (let s = Pass.split; s < 2944; s += 236) surface(s, Math.min(s + 236, 2944))
  course.userData.harbor = (s, time, still, signal) => {
    startLights.visible = signal === 'start' && s < 34
    root.visible = s > 1930 && s < 3110
    uniforms.clock.value = still ? 0 : time
    const on = signal === 'horn' && s > 2150 && s < 3030
    horn.visible = on
    const glow = on ? (still ? 1 : 0.85 + 0.15 * Math.sin(time * 4)) : 0
    horn.material.opacity = uniforms.bell.value = glow
  }
}
