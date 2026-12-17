// Second Keys · the annex at Pip's. A separate set keeps both cars on the floor
// without disturbing the selected race car, the main lift or a license portrait.
window.buildSecondBay = function buildSecondBay() {
  const T = THREE
  const { sin, cos, PI, max, min, abs, exp, atan } = Math
  const { surface, glow, grad } = INK
  const smooth = (a, b, v) => T.MathUtils.smoothstep(v, a, b)
  let seed = 23
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const scene = new T.Scene()
  scene.background = new T.Color('#0b1024')
  const camera = new T.PerspectiveCamera(42, 1, 0.1, 55)
  const reflectionCamera = new T.PerspectiveCamera()
  const clock = { value: 0 }
  const amber = '#ff9953',
    lamp = '#fff3ca',
    blue = '#72eaff',
    steel = '#3a415a',
    dark = '#111329'
  const basic = (opts) => new T.MeshBasicMaterial(opts)
  function mesh(geometry, material, x, y, z, parent = scene) {
    const o = new T.Mesh(geometry, material)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  function plane(map, x, y, z, w, h, extra) {
    return mesh(new T.PlaneGeometry(w, h), basic({ map, ...extra }), x, y, z)
  }
  function halo(x, y, z, w, h, tint, alpha) {
    const s = new T.Sprite(
      new T.SpriteMaterial({
        map: glow,
        color: tint,
        opacity: alpha,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
      })
    )
    s.position.set(x, y, z)
    s.scale.set(w, h, 1)
    scene.add(s)
    return s
  }
  // Cold mountain light and the two banks of sodium workshop lamps.
  function key(tint, strength, x, y, z) {
    const l = new T.DirectionalLight(tint, strength)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  scene.add(new T.HemisphereLight('#ebe7ff', '#8a749d', 1.26))
  key('#8ce4ff', 3.38, -2, 3, -6)
  key('#ffe8c4', 1.47, -6, 4, 3)
  const overhead = key('#ffb472', 1.9, 4, 8, 1)
  const practical = new T.PointLight('#ff9143', 8, 6)
  practical.position.set(3.7, 2.3, 1.25)
  scene.add(practical)
  const cr = new T.Color(),
    v = new T.Vector3()
  const elements = [],
    colors = []
  const cube = new T.BoxGeometry(1, 1, 1).toNonIndexed()
  function box(x, y, z, w, h, d, tint, roll = 0) {
    const p = cube.attributes.position
    cr.set(tint)
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      elements.push(
        x + v.x * w * cos(roll) - v.y * h * sin(roll),
        y + v.y * h * cos(roll) + v.x * w * sin(roll),
        z + v.z * d
      )
      const b = [0.75, 0.52, 1.18, 0.27, 1, 0.8][Math.floor(i / 6)]
      colors.push(cr.r * b, cr.g * b, cr.b * b)
    }
  }
  function pool(c, x, y, r, tint) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, tint)
    g.addColorStop(1, tint.slice(0, 7) + '00')
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  // Rain over the timber viaduct. Horizontal layers recede into the mist.
  const valley = surface(2048, 768, (c, w, h) => {
    c.fillStyle = grad(c, 0, h, ['#06091e', '#19305d', '#568bb0', '#e3b8a2', '#597398'])
    c.fillRect(0, 0, w, h)
    pool(c, 929, 271, 310, '#a5d8f889')
    c.fillStyle = '#f8f3de'
    c.beginPath()
    c.arc(929, 271, 49, 0, PI * 2)
    c.fill()
    for (let i = 0; i < 500; i++) {
      const x = rand() * w,
        y = rand() * 310
      c.fillStyle = 'rgba(239,233,224,' + rand() * 0.8 + ')'
      c.fillRect(x, y, 1.6, 1.6)
    }
    function fir(x, y, height) {
      c.fillRect(x - height * 0.019, y - height * 0.88, height * 0.038, height)
      for (let k = 0; k < 5; k++) {
        const a = 0.045 + k * 0.028
        c.beginPath()
        c.moveTo(x, y - height * (1 - k * 0.147))
        c.lineTo(x - height * a, y - height * (0.72 - k * 0.15))
        c.lineTo(x + height * a, y - height * (0.72 - k * 0.15))
        c.fill()
      }
    }
    const ridges = ['#486391', '#394f7c', '#253a63', '#16274b', '#101b32']
    for (let j = 0; j < 5; j++) {
      c.fillStyle = ridges[j]
      for (let x = 0; x <= w; x += 4) {
        const y =
          356 + j * 65 + sin(x * 0.006 + j * 1.6) * 47 + sin(x * 0.014 + j * 2) * 16 + rand() * 5
        c.fillRect(x, y, 5, h - y)
        if (j > 0 && rand() < 0.62) fir(x, y, rand() * (j > 2 ? 112 : 39) + 6)
      }
      if (j === 2) {
        c.fillStyle = '#172440'
        c.fillRect(410, 451, 1340, 13)
        for (let x = 415; x < 1730; x += 62) {
          c.fillRect(x, 451, 6, 134)
          c.fillRect(x - 1, 440, 6, 14)
          c.save()
          c.translate(x, 457)
          c.rotate(-0.49)
          c.fillRect(0, 0, 4, 137)
          c.restore()
          pool(c, x + 2, 441, 13, '#ff9319ce')
          c.fillStyle = lamp
          c.fillRect(x, 439, 4, 3)
          c.fillStyle = '#172440'
        }
      }
      c.fillStyle = grad(c, 386 + j * 60, 490 + j * 60, ['#b8d7f000', '#799aca7f'])
      c.fillRect(0, 250, w, h)
    }
    c.fillStyle = '#0c112b'
    for (let i = 0; i < 52; i++) {
      const x = rand() * w
      fir(x, 735, (0.21 + rand() * 0.79) * (x < 610 || x > 1450 ? 490 : 217))
    }
    for (let i = 0; i < 1800; i++) {
      const x = rand() * w,
        y = rand() * h
      c.fillStyle = '#9ee6ff50'
      c.fillRect(x, y, rand() * 1.6, 0.9 + rand() * 3.8)
    }
  })
  plane(valley, -1, 2.65, -8.05, 16, 6)
  // Streaks animate independently from the speckled glass.
  const rainGeo = new T.BufferGeometry(),
    drops = []
  for (let i = 0; i < 640; i++) {
    const x = rand() * 14 - 8,
      y = rand() * 4.95,
      z = -6.89 + rand() * 0.74
    drops.push(x, y, z, x, y, z)
  }
  rainGeo.setAttribute('position', new T.Float32BufferAttribute(drops, 3))
  const rain = new T.LineSegments(
    rainGeo,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock; varying float amount;
      void main(){vec3 p=position; float i=fract(p.x*7.12+p.y*2.);
        float tail=mod(float(gl_VertexID),2.);
        p.y=mod(p.y-clock*(2.65+1.7*i),4.95)+tail*(.076+.12*i);
        p.x+=p.y*.114;
        amount=(1.-tail)*(.084+.13*i);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: `varying float amount;void main(){gl_FragColor=vec4(.57,.88,1.,amount);}`,
    })
  )
  scene.add(rain)
  // Steel sash, diagonal bracing and a strip of corrugated cladding.
  box(-1, 0.54, -5.94, 18, 1.08, 0.2, steel)
  box(-1, 6.19, -5.94, 18, 2.9, 0.2, dark)
  for (let i = -9; i < 6; i += 0.15) box(i, 0.53, -5.78, 0.035, 1.06, 0.09, '#25253a')
  box(-1, 1.084, -5.79, 18, 0.05, 0.33, '#7099ab')
  for (const y of [1.16, 2.85, 4.66]) box(-1, y, -5.9, 18, 0.059, 0.23, dark)
  for (let i = -8; i < 7; i++) box(i, 2.91, -5.92, i % 3 ? 0.048 : 0.155, 3.56, 0.19, dark)
  box(-6.85, 3.05, -5.67, 0.13, 4.56, 0.18, dark, -0.68)
  box(2.35, 3.05, -5.67, 0.12, 4.56, 0.18, dark, -0.68)
  box(6.44, 3.33, 0, 0.1, 7.5, 15, '#1b2036')
  box(-9.05, 3.33, 0, 0.1, 7.5, 15, '#15172e')
  box(-1, 6.3, 0, 17, 0.12, 15, '#090d1e')
  for (let i = 0; i < 42; i++) box(6.34, 2.94, -5.85 + i * 0.31, 0.11, 6, 0.05, '#332c41')
  for (const z of [-5.32, -1.64, 2.78, 6.47]) {
    box(-1, 5.59, z, 15, 0.23, 0.28, steel)
    box(-1, 5.23, z, 15, 0.062, 0.38, dark)
    for (const x of [-8.57, 6.17]) {
      box(x, 3.19, z, 0.22, 6.38, 0.33, steel)
      box(x - Math.sign(x) * 0.48, 4.6, z, 0.119, 1.75, 0.21, steel, -Math.sign(x) * 0.68)
      for (let i = 0; i < 5; i++)
        box(x, 0.26 + i * 0.17, z + 0.17, 0.214, 0.087, 0.01, i % 2 ? amber : dark)
    }
    for (let i = -7; i <= 5; i += 2) box(i, 5.85, z, 0.1, 0.68, 0.11, dark, i % 3 ? 0.47 : -0.47)
  }
  for (const x of [-7.82, -3.85, 0.05, 3.57, 5.62]) box(x, 5.99, 0, 0.13, 0.42, 14, dark)
  function gantry(x, z, y, width, bulb, tint) {
    for (const k of [-1, 1])
      box(x + k * width * 0.38, (5.82 + y) / 2, z, 0.018, 5.82 - y, 0.018, steel)
    box(x, y, z, width + 0.14, 0.14, 0.29, '#363342')
    box(x, y - 0.08, z, width, 0.071, 0.236, bulb)
    halo(x, y - 0.108, z + 0.146, width * 1.92, 0.76, tint, 0.63)
    halo(x, y - 0.108, z + 0.146, width * 1.74, 0.19, bulb, 0.7)
  }
  gantry(-3.86, -4.3, 3.67, 3.21, '#e3fbff', blue)
  gantry(0.68, -3.88, 3.65, 2.68, '#e3fbff', blue)
  gantry(1.65, 0.74, 4.25, 3.67, lamp, amber)
  gantry(-3.41, 0.74, 4.25, 2.32, lamp, amber)
  box(4, 2.6, -5.12, 4.69, 5.3, 0.28, '#17162b')
  for (let i = 0; i < 24; i++) box(1.88 + i * 0.183, 2.63, -4.937, 0.026, 5.2, 0.06, '#382b3d')
  // Painted enamel wall insignia, repeated as the embroidered cover badge.
  const emblem = new Path2D(
    'M1 3L31 12L38 19L37 11L45 7L52 10L46 12L43 19L53 11L77 1L64 17L50 21L64 20L51 25L43 24L50 38L38 31L26 39L33 24L23 25L12 19L27 21L14 17Z'
  )
  function bird(c, x, y, size, color) {
    c.save()
    c.translate(x, y)
    c.scale(size / 42, size / 42)
    c.translate(-39, -20)
    c.fillStyle = color
    c.fill(emblem)
    c.restore()
  }
  const enamel = surface(512, 512, (c, w, h) => {
    c.fillStyle = '#361f2b'
    c.fillRect(0, 0, w, h)
    pool(c, 245, 35, 425, '#eb5420a0')
    c.strokeStyle = '#ffbf71'
    c.lineWidth = 8
    c.strokeRect(15, 15, 482, 482)
    c.fillStyle = lamp
    c.textAlign = 'center'
    c.font = 'italic 900 246px Arial'
    c.fillText('02', 244, 409)
    bird(c, 268, 142, 174, lamp)
    for (let i = 0; i < 3400; i++) {
      c.fillStyle = '#200d184f'
      c.fillRect(rand() * w, rand() * h, rand() * 3, rand() * 4)
    }
  })
  plane(enamel, 3.09, 3.29, -4.814, 1.85, 1.85)
  gantry(3.14, -4.47, 4.39, 1.93, lamp, amber)
  // Locker, tool drawers and a scarred wood bench along the dry wall.
  for (const x of [-6.75, -5.24, 2.45, 3.88, 5.33]) {
    const tint = x < 0 ? '#273c62' : '#9a382e'
    box(x, 0.65, -4.27, 1.4, 1.2, 0.79, tint)
    for (let i = 0; i < 6; i++) {
      box(x, 0.235 + i * 0.174, -3.85, 1.34, 0.03, 0.038, '#201a25')
      box(x, 0.262 + i * 0.174, -3.83, 1.06, 0.04, 0.06, i % 3 ? '#aba4a5' : lamp)
    }
    box(x, 1.315, -4.16, 1.44, 0.12, 1.05, '#965b3e')
    for (let i = 0; i < 3; i++) {
      const height = 0.12 + rand() * 0.31
      box(
        x + (x > 2.75 ? 0.14 : -0.48) + i * 0.173,
        1.37 + height / 2,
        -4.08,
        0.14,
        height,
        0.17,
        [dark, amber, steel][i]
      )
      box(x + (x > 2.75 ? 0.14 : -0.48) + i * 0.173, 1.399 + height, -4.08, 0.088, 0.05, 0.08, dark)
    }
  }
  const wood = surface(1024, 256, (c, w, h) => {
    c.fillStyle = '#893e26'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 3000; i++) {
      c.fillStyle = i % 2 ? '#18081f23' : '#ffb9851b'
      c.fillRect(rand() * w, rand() * h, rand() * 114, rand() * 2.4)
    }
    for (let y = 32; y < h; y += 32) {
      c.fillStyle = '#1a0d22a1'
      c.fillRect(0, y, w, 1.1)
      c.fillStyle = '#ff94534f'
      c.fillRect(0, y - 1, w, 1.4)
    }
    for (let i = 0; i < 160; i++) {
      c.save()
      c.translate(rand() * w, rand() * h)
      c.rotate(rand() * PI)
      c.fillStyle = '#f9ae8762'
      c.fillRect(0, 0, rand() * 28, 0.8)
      c.restore()
    }
    pool(c, 433, 0, 235, '#ff9c4786')
  })
  plane(wood, 3.9, 1.377, -4.16, 4.2, 1.03).rotation.x = -PI / 2
  for (let i = 0; i < 4; i++) {
    const iron = new T.MeshPhongMaterial({ color: '#837676', shininess: 17 })
    mesh(
      new T.TorusGeometry(0.036, 0.007, 5, 6),
      iron,
      3.55 + i * 0.096,
      1.392,
      -3.92 + 0.066 * sin(i * 2)
    ).rotation.x = PI / 2
  }
  box(3.82, 2.1, -4.43, 4.75, 0.084, 0.088, '#ee652d')
  halo(3.47, 2.1, -4.27, 5.5, 1.21, '#ff540f', 0.58)
  for (const x of [-5.86, 1.6, 4.67]) {
    box(x, 2.44, -4.56, 0.14, 4.83, 0.22, dark)
    box(x, 2.88, -4.432, 0.049, 2.58, 0.027, x < 3 ? blue : amber)
    halo(x, 2.91, -4.401, 0.53, 4.12, x < 3 ? blue : amber, 0.42)
  }
  // Each fob inherits the actual paint and registration on its car.
  const fobs = []

  // A brushed metal catchlight travels down both blades on the pullback.
  function metal(tint) {
    return new T.ShaderMaterial({
      uniforms: { pigment: { value: new T.Color(tint) } },
      vertexShader: `varying vec3 n; varying vec3 p;
        void main(){
          n=normalMatrix*normal;
          vec4 v=modelViewMatrix*vec4(position,1.);
          p=v.xyz;
          gl_Position=projectionMatrix*v;}`,
      fragmentShader: `uniform vec3 pigment; varying vec3 p; varying vec3 n;
        void main(){
          vec3 r=reflect(normalize(p),normalize(n));
          float band=sin(r.y*17.+r.x*7.);
          float key=pow(abs(band),16.);
          float brush=.07*sin(gl_FragCoord.y*2.23);
          vec3 color=pigment*(.47+.28*band+key*.39+brush)+key*.21;
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    })
  }
  const brass = metal('#ffc067'),
    nickel = metal('#b9c9ed')
  const socket = basic({ color: '#635263' })
  const plaque = surface(1024, 512, (c, w, h) => {
    c.fillStyle = '#14172b'
    c.fillRect(0, 0, w, h)
    pool(c, w * 0.4, 0, w * 0.56, '#bf6e439c')
    c.strokeStyle = '#fc9552'
    c.lineWidth = 5
    c.strokeRect(18, 18, w - 36, h - 36)
    c.strokeStyle = '#aaa5a47d'
    c.lineWidth = 1
    for (let i = 30; i < w; i += 15) {
      c.beginPath()
      c.moveTo(i, 31)
      c.lineTo(i - 11, 51)
      c.stroke()
    }
    for (let j = 0; j < 130; j++) {
      const x = rand() * w,
        y = rand() * h
      c.fillStyle = '#d1befe16'
      c.fillRect(x, y, rand() * 60, rand() * 3)
    }
    for (let i = 0; i < 2; i++) {
      c.fillStyle = '#ffa95c'
      c.textAlign = 'center'
      c.font = 'italic 900 72px Arial'
      c.fillText('0' + (i + 1), w * (0.116 + i * 0.763), 137)
      const bolt = i ? 951 : 73
      c.fillStyle = '#846250'
      c.beginPath()
      c.arc(bolt, 440, 9, 0, PI * 2)
      c.fill()
      c.fillStyle = '#ffbf85'
      c.fillRect(bolt - 6, 438, 12, 3)
      pool(c, i ? 721 : 324, 329, 172, '#050716be')
    }
    c.fillStyle = '#86808e'
    c.fillRect(w / 2, 74, 1, 365)
  })
  box(3.065, 1.777, -4.42, 1.281, 0.638, 0.149, dark)
  plane(plaque, 3.065, 1.777, -4.343, 1.278, 0.634)
  const blade = new T.Shape()
  blade.moveTo(-0.021, 0)
  for (const [x, y] of [
    [0.021, 0],
    [0.021, -0.074],
    [0.008, -0.084],
    [0.021, -0.093],
    [0.021, -0.126],
    [0.01, -0.134],
    [0.021, -0.143],
    [0.021, -0.151],
    [0, -0.169],
    [-0.021, -0.151],
  ])
    blade.lineTo(x, y)
  blade.closePath()
  const cut = new T.ExtrudeGeometry(blade, {
    depth: 0.005,
    bevelEnabled: true,
    bevelSize: 0.002,
    bevelThickness: 0.002,
    bevelSegments: 1,
  })
  const fobShadow = basic({
    map: glow,
    color: '#000313',
    transparent: true,
    opacity: 0.94,
    depthWrite: false,
  })
  for (const x of [2.82, 3.31]) {
    const second = x > 3
    const trim = second ? brass : nickel
    const hook = new T.Group()
    scene.add(hook)
    hook.position.set(x, 1.923, -4.25)
    mesh(new T.CylinderGeometry(0.014, 0.014, 0.135, 10), trim, x, 1.923, -4.285).rotation.x =
      PI / 2
    mesh(new T.CylinderGeometry(0.029, 0.027, 0.016, 16), trim, x, 1.923, -4.216).rotation.x =
      PI / 2
    mesh(new T.BoxGeometry(0.031, 0.005, 0.001), socket, x, 1.923, -4.207).rotation.z = -0.36
    mesh(new T.TorusGeometry(0.05, 0.006, 8, 32), nickel, 0, -0.039, 0, hook)
    mesh(new T.PlaneGeometry(0.39, 0.54), fobShadow, 0.019, -0.254, -0.089, hook)
    mesh(new T.BoxGeometry(0.004, 0.131, 0.004), socket, 0.06, -0.217, 0.009, hook).rotation.z =
      0.31
    mesh(cut, trim, 0.043, -0.155, 0, hook).rotation.z = 0.31
    mesh(new T.BoxGeometry(0.109, 0.074, 0.021), trim, 0.042, -0.131, 0, hook).rotation.z = 0.31
    mesh(new T.BoxGeometry(0.056, 0.064, 0.027), trim, -0.018, -0.109, 0.007, hook)
    mesh(new T.BoxGeometry(0.131, 0.154, 0.034), trim, -0.016, -0.195, 0.009, hook)
    const face = mesh(
      new T.PlaneGeometry(0.126, 0.15),
      basic({ color: '#fff' }),
      -0.016,
      -0.195,
      0.027,
      hook
    )
    fobs.push({ hook, face })
  }
  function stamp(fob, car, index) {
    const plate = car.plate || car.id.toUpperCase()
    const ref = [plate, car.paint].join('/')
    if (ref === fob.ref) return
    fob.ref = ref
    const mat = fob.face.material
    mat.map?.dispose()
    mat.map = surface(256, 310, (c, w, h) => {
      c.fillStyle = car.paint || amber
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#0c102cbc'
      c.fillRect(10, 10, w - 20, h - 20)
      pool(c, 9, 9, 289, '#fff4cc33')
      c.fillStyle = '#ffead4'
      c.strokeStyle = '#fff1c4'
      c.lineWidth = 2
      c.strokeRect(22, 22, w - 44, h - 44)
      if (index === 1) bird(c, 138, 122, 105, lamp)
      else {
        c.save()
        c.translate(76, 68)
        c.transform(1, 0, -0.48, 1, 0, 0)
        for (let i = 0; i < 3; i++) c.fillRect(10 + i * 45, 0, 31, 100)
        c.restore()
      }
      c.font = 'bold 44px Arial'
      c.textAlign = 'center'
      c.fillText(plate, w / 2, 247, w - 66)
    })
    mat.needsUpdate = true
  }
  // Spare tyres and the inspection lamp on a folding tripod.
  for (const [x, z, n] of [
    [4.94, -1.33, 3],
    [-5.66, -0.36, 4],
    [5.42, -2.35, 2],
  ]) {
    for (let i = 0; i < n; i++) {
      const tyre = mesh(
        new T.TorusGeometry(0.361, 0.133, 8, 24),
        new T.MeshPhongMaterial({ color: i % 2 ? '#15162b' : '#212034', specular: '#454452' }),
        x + 0.05 * sin(i * 2),
        0.147 + i * 0.256,
        z
      )
      tyre.rotation.x = PI * 0.5
      tyre.scale.z = 0.97
    }
  }
  box(4.23, 0.951, -0.17, 0.05, 1.43, 0.05, amber)
  for (const i of [-1, 1]) {
    box(4.23 + i * 0.17, 0.226, -0.17, 0.054, 0.56, 0.057, steel, i * 0.677)
    box(4.23 + i * 0.25, 1.726, -0.18, 0.48, 0.39, 0.194, '#cd6c36')
    box(4.23 + i * 0.25, 1.715, -0.072, 0.407, 0.289, 0.039, dark)
    box(4.23 + i * 0.25, 1.715, -0.046, 0.347, 0.24, 0.015, lamp)
  }
  const flood = halo(4.23, 1.723, 0.1, 2.78, 1.78, '#ff9d47', 0.88)
  const built = new T.BufferGeometry()
  built.setAttribute('position', new T.Float32BufferAttribute(elements, 3))
  built.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  scene.add(new T.Mesh(built, basic({ vertexColors: true, side: T.DoubleSide })))
  cube.dispose()
  // Low-resolution projected reflections. Reuse the last frame when the camera
  // and car are still. The wet floor is excluded from its own mirror pass.
  const mirror = new T.WebGLRenderTarget(512, 320, { depthBuffer: true })
  const grit = surface(1024, 1024, (c, w, h) => {
    c.fillStyle = '#202036'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 1800; i++) {
      const x = rand() * w,
        y = rand() * h
      pool(c, x, y, rand() * 38 + 2, i % 3 ? '#13132a49' : '#79739917')
    }
    for (let i = 0; i < 9; i++) {
      c.fillStyle = '#0e1020'
      c.fillRect(0, i * 128, w, 2)
      c.fillRect(i * 128, 0, 2, h)
      c.fillStyle = '#6361798c'
      c.fillRect(0, i * 128 + 2, w, 1)
    }
    c.save()
    c.translate(w * (0.5 + 0.75 * 0.065), h * (0.5 + 1.04 * 0.065))
    c.rotate(-2.245)
    for (const i of [-1, 1]) {
      c.fillStyle = '#be772f'
      c.fillRect(i * 94, -179, 4, 364)
      c.fillRect(i * 65, -179, 34 * i, 4)
      c.fillRect(i * 65, 181, 34 * i, 4)
      for (let j = 0; j < 15; j++) {
        c.fillStyle = '#07070f29'
        c.fillRect(i * (55 + j * 1.5), -110 - j, 1.5, 510)
      }
    }
    c.restore()
    for (let i = 0; i < 42000; i++) {
      c.fillStyle = i % 4 ? '#080a22a4' : '#a0909042'
      c.fillRect(rand() * w, rand() * h, rand() * 3, rand() * 3)
    }
  })
  const floor = mesh(
    new T.PlaneGeometry(31, 24),
    new T.ShaderMaterial({
      uniforms: { mirror: { value: mirror.texture }, grit: { value: grit } },
      vertexShader: `varying vec2 point;varying vec4 projected;
      void main(){point=position.xy;
        projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=projected;}`,
      fragmentShader: `uniform sampler2D mirror; uniform sampler2D grit;
      varying vec4 projected; varying vec2 point;
      void main(){
        vec2 uv=point*.065+.5;
        vec3 base=texture2D(grit,uv).rgb;
        vec4 rough=texture2D(grit,uv*vec2(1.4,7.)).rgba;
        vec2 coord=projected.xy/projected.w*vec2(.5,-.5)+.5;
        float raw=rough.b+base.b;
        coord.y+=clamp((raw-.052)*.29,-.009,.012);
        vec2 blur=vec2(.0015,.0036+max(0.,point.y)*.001);
        vec3 reflected=texture2D(mirror,coord).rgb*.34;
        reflected+=.22*(texture2D(mirror,coord+blur).rgb+texture2D(mirror,coord-blur).rgb);
        reflected+=.11*(texture2D(mirror,coord+2.*blur).rgb+texture2D(mirror,coord-2.*blur).rgb);
        float fall=1.-smoothstep(2.,7.,length(point*vec2(.7,.9)));
        float amber=exp(-.11*dot(point-vec2(1.,-1.),point-vec2(1.,-1.)));
        vec3 spill=mix(vec3(.22,.73,1.56),vec3(2.1,.96,.39),amber);
        vec3 color=base*(.31+.72*fall)*spill;
        color+=reflected*(.06+clamp(raw*.76,.012,.11))*(.46+.54*fall);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
    }),
    0,
    0,
    0
  )
  floor.rotation.x = -PI / 2
  const project = window.buildCoupe(scene, 'parked')
  const starter = window.buildCoupe(scene, 'parked')
  const stand = [0.75, 0.007, 1.04, 2.245]
  function park(car, spec, [x, y, z, angle]) {
    car.configure(spec.id, spec.paint, undefined, spec.plate, spec.style)
    car.set({ s: 0, lane: 0, x: 0 }, 0)
    car.group.position.set(x, y, z)
    car.group.rotation.set(0, angle, 0)
    // The headlight puddles were drawn for the open road, not a low lift.
    car.group.traverse((o) => {
      if (o.isMesh && o.material.map === INK.shine) o.visible = false
    })
  }
  // A rectangular cloth lofted over the wing mirrors, cabin and ducktail.
  // The front hem rises first. Every cross-section follows the roof profile
  // until it clears the rear bumper and settles in the folds on the floor.
  const rows = 64,
    columns = 48
  const tarpGeo = new T.PlaneGeometry(1, 1, columns, rows)
  const grid = tarpGeo.attributes.position
  grid.setUsage(T.DynamicDrawUsage)
  const ticking = surface(768, 1024, (c, w, h) => {
    c.fillStyle = '#657395'
    c.fillRect(0, 0, w, h)
    for (let y = 0; y < h; y += 3) {
      c.fillStyle = '#14132625'
      c.fillRect(0, y, w, 1)
    }
    for (let x = 0; x < w; x += 4) {
      c.fillStyle = '#b2bdda18'
      c.fillRect(x, 0, 1, h)
    }
    for (const i of [18, 197, w - 197, w - 18]) {
      c.fillStyle = '#272c4a'
      c.fillRect(i - 4, 0, 8, h)
      c.fillStyle = '#bbb8b3'
      for (let y = 0; y < h; y += 9) c.fillRect(i - 1, y, 2, 4)
    }
    c.fillStyle = '#daa865'
    c.fillRect(246, 0, 18, h)
    c.fillRect(269, 0, 6, h)
    c.fillStyle = '#e2dcce'
    c.fillRect(165, 39, w - 330, 8)
    c.fillRect(165, 49, w - 330, 3)
    c.save()
    c.translate(390, 110)
    bird(c, 0, 0, 87, '#f7edc5')
    c.restore()
    for (let i = 0; i < 2800; i++) pool(c, rand() * w, rand() * h, rand() * 13, '#95644f17')
  })
  const cover = mesh(
    tarpGeo,
    new T.MeshPhongMaterial({
      map: ticking,
      side: T.DoubleSide,
      shininess: 15,
      specular: '#545363',
    }),
    ...stand.slice(0, 3)
  )
  cover.rotation.y = stand[3]
  cover.frustumCulled = false
  const edge = (z) => 0.79 + 0.16 * smooth(-2.3, -1.77, z) + 0.11 * smooth(-0.1, 1.94, z)
  function drape(prog) {
    const tug = smooth(0, 0.28, prog)
    const pull = smooth(0.109, 0.929, prog)
    const tension = sin(PI * pull)
    const drop = smooth(0.68, 1, prog)
    for (let i = 0; i <= rows; i++) {
      const q = i / rows
      const a = -2.53 + 4.99 * Math.max(0, min(1, (q - 0.145) / 0.71))
      const front = smooth(0, 0.149, q)
      const rear = 1 - smooth(0.86, 1, q)
      for (let j = 0; j <= columns; j++) {
        const u = (2 * j) / columns - 1,
          s = abs(u)
        const upper = smooth(0.386, 0.586, s)
        const skirt = smooth(0.511, 1, s)
        const near = 1 - smooth(0.01, 0.189, q)
        const curl = tension * sin(5 * q + u * 2.3 + prog * 3.4)
        const z = a + pull * (5.43 - a * 0.92) + 0.34 * curl + 0.15 * tension * sin(q * 27)
        const hood = edge(z)
        const roof = (1.398 - hood) * smooth(-1.06, -0.04, z) * (1 - smooth(0.72, 2.03, z))
        const mirrors = 0.25 * exp(-10 * (z + 1.39) ** 2)
        const peak = hood + max(roof, mirrors)
        const ridge = peak - (peak - hood - min(0.193, mirrors)) * upper
        const fold = sin(q * 74 + u * 2) + 0.64 * sin(q * 48 + u * 3.2) + 0.36 * sin(u * 77 + q * 9)
        const hem = 0.064 + 0.036 * fold
        const lifted = max(front, tug) * rear
        const room = 1 - smooth(2.5, 3.06, z)
        let x = Math.sign(u) * (min(0.565, s) * 1.915 + max(0, s - 0.565) * 0.305)
        x += Math.sign(u) * (0.033 * fold * skirt + 0.014 * sin(q * 14 + s * 4))
        x *= 1 + near * 0.024 + 0.12 * tension + 0.33 * tension * skirt
        let y = hem + (ridge - hem) * lifted * (1 - skirt)
        y += 0.026 * fold * (1 - skirt) + sin(11 * u + q * 7) * 0.014
        y +=
          tension *
          (0.435 + 0.135 * curl + 0.116 * sin(q * 24 + u * 6 + prog * 23)) *
          (1 - skirt * 0.6)
        y += near * tug * (0.59 + 0.22 * cos(u * 3.92 + q * 12)) * (1 - pull)
        const land = 0.12 + 0.08 * (1 - s) + 0.044 * fold + 0.014 * sin(q * 38 + s * 16)
        const rest = max(0, min(1, 1 - room + drop))
        y += (land - y) * rest
        x *= 1 - 0.17 * rest
        const corner = (1 - front) * (1 - tug) * (1 - pull)
        const zz =
          z - 0.139 * corner + (0.022 * sin(u * 32) + 0.023 * fold) * (1 - front + (1 - rear))
        grid.setXYZ(i * (columns + 1) + j, x, max(0.018, y), zz)
      }
    }
    grid.needsUpdate = true
    tarpGeo.computeVertexNormals()
  }
  // Surface dust stirs only as the cover rolls off the roof.
  const motes = new T.BufferGeometry(),
    seeds = []
  for (let i = 0; i < 186; i++)
    seeds.push(4.5 * rand() - 1.65, rand() * 1.45 + 0.71, rand() * 2.8 - 0.68)
  motes.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      color: '#ffd397',
      size: 0.026,
      map: glow,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
  )
  scene.add(dust)
  let state = '',
    elapsed = 0,
    projectStage = 0,
    dirty = true,
    lastPose = -1,
    prevLift,
    prevFinal
  // The rolling inspection light traces the change across the real bodywork.
  // Both shells share a pose, with complementary cuts in world space.
  const edgeA = new T.Plane(new T.Vector3(-1, 0, 0), 0)
  const edgeB = new T.Plane(new T.Vector3(1, 0, 0), 0)
  const inspection = new T.PointLight('#c2edff', 0, 4.2)
  scene.add(inspection)
  const poolLight = halo(0, 0, 0, 1.55, 0.39, '#a5dfff', 0)
  const workLamp = mesh(
    new T.BoxGeometry(0.052, 0.055, 3.8),
    basic({ color: '#d3fcff' }),
    0,
    2.07,
    1.12
  )
  const railPaint = basic({ color: '#21283b' })
  const railTrim = basic({ color: '#b8753f' })
  mesh(new T.BoxGeometry(0.125, 0.085, 3.86), railPaint, 0, 0.069, 0, workLamp)
  for (const z of [-1.8, 1.8]) {
    mesh(new T.BoxGeometry(0.145, 0.105, 0.14), railTrim, 0, 0.068, z, workLamp)
    mesh(new T.CylinderGeometry(0.014, 0.014, 3, 6), railPaint, 0, 1.6, z, workLamp)
  }
  workLamp.visible = false
  const cropBody = (car, plane) =>
    car.group.traverse((o) => {
      if (o.material) o.material.clippingPlanes = plane ? [plane] : null
    })
  let oldShell
  function stopWork() {
    if (!oldShell) return
    oldShell.dispose()
    oldShell = null
    cropBody(project, null)
    inspection.intensity = poolLight.material.opacity = 0
    workLamp.visible = false
    dirty = true
  }
  function set(model, other, phase = 'open') {
    stopWork()
    park(project, model, stand)
    if (other) park(starter, other, [-2.03, 0.007, -2.319, -0.896])
    starter.group.visible = !!other
    projectStage = model.style?.projectStage ?? 3
    if (phase === 'fit' && projectStage > 0) {
      oldShell = window.buildCoupe(scene, 'parked')
      park(oldShell, { ...model, style: { ...model.style, projectStage: projectStage - 1 } }, stand)
      cropBody(project, edgeA)
      cropBody(oldShell, edgeB)
    }
    fobs[1].hook.visible = phase === 'display' || phase === 'handover'
    fobs[0].hook.visible = !!other
    if (other) stamp(fobs[0], other, 0)
    stamp(fobs[1], model, 1)
    dirty = true
    if (state !== phase || phase === 'fit' || phase === 'reveal' || phase === 'handover')
      elapsed = 0
    state = phase
  }
  function frame(renderer, delta, calm, w, h) {
    if (!w || !h) return
    elapsed += delta
    const time = calm ? 0 : elapsed
    clock.value = time
    const unveil = state === 'reveal'
    const victory = state === 'handover'
    const work = oldShell && !calm ? 1 - smooth(1.02, 1.63, time) : 0
    if (oldShell && !work) stopWork()
    if (oldShell) {
      dirty = true
      const path = smooth(0.12, 1.4, time)
      const x = -2.05 + path * 5.62
      edgeA.constant = x
      edgeB.constant = -x
      workLamp.visible = true
      workLamp.position.x = x
      inspection.position.set(x, 1.96, 1.43)
      inspection.intensity = 18 * sin(PI * path)
      poolLight.position.set(x, 2.06, 3.03)
      poolLight.material.opacity = 0.54 * sin(PI * path)
    }
    const phase = state === 'covered' ? 0 : unveil && !calm ? min(1, elapsed / 2.35) : 1
    const final = victory && !calm ? smooth(0.59, 2.8, time) : 1
    const lift = smooth(0.02, 0.86, phase)
    const swing = victory && !calm ? exp(-2.3 * time) * sin(time * 10.7 - 1.15) : 0
    fobs[1].hook.rotation.z = 0.43 * swing - 0.047
    fobs[0].hook.rotation.z = 0.098
    if (dirty || phase !== lastPose) {
      cover.visible = phase < 1 || unveil
      if (cover.visible) drape(phase)
      lastPose = phase
      project.group.visible = phase > 0.069
    }
    const jubilant = projectStage === 3
    const lampPower = jubilant ? 0.22 + 0.78 * smooth(0.25, 0.71, final) : 0.46 + lift * 0.29
    overhead.intensity = 0.61 + lampPower * 1.45
    practical.intensity = lampPower * 10
    flood.material.opacity = 0.34 + 0.65 * lampPower
    dust.visible = phase > 0 && phase < 1
    if (dust.visible) {
      dust.position.set(0.64 * phase, phase * 0.95, -phase * 0.23)
      dust.material.opacity = 0.61 * sin(phase * PI)
    }
    const portrait = h > w
    const aspect = w / h
    const focus = 1 - final
    const close = 1 - lift
    const eyeX =
      -0.39 -
      0.94 * close +
      3.445 * focus +
      sin(PI * final) * 0.54 -
      work * (projectStage === 2 ? 2.8 : 0.32)
    const eyeY = 3.06 - 0.56 * close - 1.208 * focus + 0.78 * sin(PI * final) - work * 1.5
    const eyeZ =
      10.84 - 0.29 * close - (portrait ? 13.49 : 14.14) * focus - work * (portrait ? 2.7 : 4.2)
    const targetX = -0.43 + 3.495 * focus + 1.18 * work
    const targetY = 1.01 + 0.764 * focus - 0.15 * work
    const targetZ = 0.31 - 4.568 * focus
    const span = portrait ? 8.81 : max(14.73, 7.88 * aspect)
    camera.aspect = aspect
    camera.fov =
      (360 / PI) * atan((span * final + max(12.1, 8.72 * aspect) * focus) / (2 * aspect * 10.42))
    camera.position.set(eyeX, eyeY, eyeZ)
    camera.lookAt(targetX, targetY, targetZ)
    const sweep = unveil ? smooth(0.01, 0.32, phase) * (1 - smooth(0.53, 0.85, phase)) : 0
    const ox = portrait ? 0 : (-0.204 * final + 0.129 * sweep) * w * (1 - work),
      oy = portrait
        ? (0.273 * final + 0.048 * focus - 0.208 * sweep) * h * (1 - work)
        : -0.048 * h * final
    camera.setViewOffset(w, h, ox, oy, w, h)
    // Reflected lens flips its viewing direction across the deck. Render only
    // while moving or after a resize, keeping the idle scene to one draw.
    const mirrorWidth = max(1, Math.round(470 * min(1, aspect)))
    const mirrorHeight = max(1, Math.round(470 * min(1, 1 / aspect)))
    const refresh =
      dirty ||
      prevLift !== phase ||
      prevFinal !== final ||
      mirror.width !== mirrorWidth ||
      mirror.height !== mirrorHeight
    prevLift = phase
    prevFinal = final
    if (refresh) {
      reflectionCamera.copy(camera)
      reflectionCamera.position.y = -eyeY
      reflectionCamera.lookAt(targetX, -targetY, targetZ)
      reflectionCamera.setViewOffset(w, h, ox, -oy, w, h)
      mirror.setSize(mirrorWidth, mirrorHeight)
      const prev = renderer.getRenderTarget()
      floor.visible = false
      try {
        renderer.setRenderTarget(mirror)
        renderer.render(scene, reflectionCamera)
      } finally {
        renderer.setRenderTarget(prev)
        floor.visible = true
      }
      dirty = false
    }
    renderer.render(scene, camera)
  }
  return {
    set,
    frame(renderer, ...args) {
      const previous = renderer.localClippingEnabled
      try {
        if (oldShell) renderer.localClippingEnabled = true
        frame(renderer, ...args)
      } finally {
        renderer.localClippingEnabled = previous
      }
    },
  }
}
