import * as T from './three.module.min.js'
import { graphic } from './models.mjs'
const box = new T.BoxGeometry()
const flat = (color) => new T.MeshBasicMaterial({ color })
const matte = (color) => new T.MeshLambertMaterial({ color })
const TAU = Math.PI * 2
const texture = (map) => new T.MeshBasicMaterial({ map, side: T.DoubleSide })
const tmp = new T.Object3D()
const place = (scene, geom, mat, x, y, z) => {
  const t = new T.Mesh(geom, mat)
  t.position.set(x, y, z)
  scene.add(t)
  return t
}
function slab(group, m, x, y, z, w, h, d) {
  const t = place(group, box, m, x, y, z)
  t.scale.set(w, h, d)
  return t
}
function deterministic(seed = 29286) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
function lights(scene) {
  scene.add(new T.HemisphereLight(0xcde1ff, 0x8882a9, 1.7))
  const spot = (rgb, x, y, z, i) => {
    const l = new T.DirectionalLight(rgb, i)
    l.position.set(x, y, z)
    scene.add(l)
  }
  spot(0xffeadb, 3, 5, -4, 2.11)
  spot(0x81bcff, -2, 2, 4, 2.05)
  spot(0xff9384, 6, 2, 3, 0.7)
}
export function studioMap() {
  const sides = Array.from(
    { length: 6 },
    (_, idx) =>
      graphic(384, 384, (c) => {
        const grad = c.createLinearGradient(0, 0, 0, 384)
        if (idx === 2) {
          grad.addColorStop(0, '#617598')
          grad.addColorStop(1, '#324365')
        } else if (idx === 3) {
          grad.addColorStop(0, '#14152b')
          grad.addColorStop(1, '#12172c')
        } else {
          for (const [d, color] of [
            [0, '#475472'],
            [0.18, '#d8ecff'],
            [0.26, '#9199aa'],
            [0.27, '#27375a'],
            [0.45, '#263757'],
            [0.5, '#020716'],
            [0.53, '#111019'],
            [0.78, '#5c6b85'],
            [1, '#14172a'],
          ])
            grad.addColorStop(d, color)
        }
        c.fillStyle = grad
        c.fillRect(0, 0, 384, 384)
        if (idx === 2) {
          c.fillStyle = '#e7f6ff'
          for (let i = 1; i < 7; i++) c.fillRect(54 * i, 16, 19, 342)
        } else if (idx !== 3) {
          for (let i = 0; i < 9; i++) {
            c.fillStyle = i === 2 ? '#ff7153' : i === 7 ? '#71ebff' : '#161933'
            c.fillRect(11 + 44 * i, 110, 12, 91)
          }
          c.fillStyle = '#ffffff'
          c.fillRect(0, 142, 384, 9)
        }
      }).image
  )
  const map = new T.CubeTexture(sides)
  map.colorSpace = T.SRGBColorSpace
  map.needsUpdate = true
  return map
}
function batches(scene) {
  const store = new Map()
  return {
    add(m, x, y, z, w, h, d, a = 0, geo = box) {
      if (!store.has(m)) store.set(m, { geo, items: [] })
      tmp.position.set(x, y, z)
      tmp.rotation.set(0, a, 0)
      tmp.scale.set(w, h, d)
      tmp.updateMatrix()
      store.get(m).items.push(tmp.matrix.clone())
    },
    finish() {
      for (const [m, { geo, items }] of store) {
        const draw = new T.InstancedMesh(geo, m, items.length)
        items.forEach((v, i) => draw.setMatrixAt(i, v))
        scene.add(draw)
      }
    },
  }
}
export function garage() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x090d1c)
  scene.fog = new T.FogExp2(0x06091a, 0.037)
  lights(scene)
  const floor = graphic(1024, 1024, (c, w, h) => {
    const rand = deterministic()
    const grad = c.createRadialGradient(w * 0.46, h * 0.45, 66, w / 2, h / 2, 551)
    grad.addColorStop(0, '#546079')
    grad.addColorStop(0.32, '#39465e')
    grad.addColorStop(0.8, '#161929')
    grad.addColorStop(1, '#0c0f1f')
    c.fillStyle = grad
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 65000; i++) {
      c.fillStyle = rand() > 0.5 ? '#4956742c' : '#10142930'
      c.fillRect(rand() * w, rand() * h, 1 + rand() * 6, rand() * 2)
    }
    c.translate(w / 2, h / 2)
    for (let i = 0; i < 9; i++) {
      c.fillStyle = '#1217288f'
      c.fillRect(-511, (i - 4) * 117 - 54, 1024, 1.5)
      c.fillRect((i - 4) * 117 - 54, -512, 1.5, 1024)
    }
    for (const r of [179, 183, 194]) {
      c.beginPath()
      c.arc(0, 0, r, 0, TAU)
      c.lineWidth = r === 183 ? 3 : 1.4
      c.strokeStyle = r === 183 ? '#899ab7' : '#171d35'
      c.stroke()
    }
    c.fillStyle = '#94aacd'
    for (let i = 0; i < 100; i++) {
      c.rotate(TAU / 100)
      c.fillRect(-1, 186, 2, i % 5 === 0 ? 6 : 3)
    }
    c.lineWidth = 3
    c.strokeStyle = '#ff8e6a'
    c.beginPath()
    c.arc(0, 0, 183, -1.8, -1.34)
    c.stroke()
  })
  const base = place(scene, new T.PlaneGeometry(19.8, 19.8), texture(floor), 0, 0, 0)
  base.rotation.x = -Math.PI / 2
  const batch = batches(scene)
  const black = flat(0x090c15),
    iron = matte(0x171b2b),
    edge = matte(0x273546),
    bulb = flat(0xd0eeff),
    ice = flat(0x50d7ef),
    orange = flat(0xff6243)
  for (let i = 0; i < 4; i++) {
    const wall = new T.Group()
    scene.add(wall)
    wall.rotation.y = (i * Math.PI) / 2
    wall.scale.set(1.69, 1.35, 1.69)
    slab(wall, black, 0, 3, -6.1, 12.2, 6, 0.1)
    slab(wall, iron, 0, 0.358, -5.997, 12.02, 0.71, 0.112)
    slab(wall, iron, 0, 4.3, -5.98, 12.02, 0.78, 0.17)
    slab(wall, edge, 0, 3.044, -5.96, 12.02, 0.093, 0.15)
    for (const s of [-1, 1]) {
      slab(wall, i % 2 ? orange : ice, s * 3.769, 2.717, -5.86, 3.761, 0.058, 0.06)
      for (let j = 0; j < 3; j++) {
        const x = s * (1.26 + 1.9 * j)
        slab(wall, iron, x, 2.217, -5.88, 0.232, 4.434, 0.25)
        slab(wall, edge, x, 2.217, -5.735, 0.123, 4.434, 0.05)
        slab(wall, i % 2 ? ice : orange, x, 0.396, -5.691, 0.12, 0.36, 0.03)
      }
    }
    const sign = graphic(650, 148, (c, w, h) => {
      c.fillStyle = '#101525'
      c.fillRect(0, 0, w, h)
      c.font = 'italic 900 78px Arial Black,Arial'
      c.textAlign = 'center'
      c.fillStyle = '#5e728f'
      c.fillText('FOUNDRY', w / 2, 104)
    })
    place(wall, new T.PlaneGeometry(2.306, 0.562), texture(sign), 0, 2.145, -5.917)
    for (let j = 0; j < 38; j++) {
      const x = -5.85 + 0.312 * j
      batch.add(
        iron,
        ...(i % 2
          ? [i === 1 ? -10.06 : 10.06, 2.46, x * 1.69]
          : [x * 1.69, 2.46, i === 0 ? -10.06 : 10.06]),
        0.041,
        3.08,
        0.062
      )
    }
    for (const x of [-3.99, 3.99]) {
      slab(wall, edge, x, 1.478, -5.784, 0.628, 1.888, 0.542)
      slab(wall, black, x, 1.476, -5.467, 0.546, 1.724, 0.143)
      for (let j = 0; j < 6; j++) slab(wall, iron, x, 0.7 + 0.242 * j, -5.383, 0.505, 0.2, 0.1)
      slab(wall, bulb, x, 2.186, -5.34, 0.416, 0.029, 0.021)
    }
  }
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * 1.3
    slab(scene, bulb, x, 4.65, 0, 0.151, 0.02, 8.5)
    slab(scene, iron, x, 4.79, 0, 0.346, 0.193, 8.66)
  }
  batch.finish()
  return scene
}

export function circuit(spec) {
  const pine = spec.id === 1,
    scene = new T.Scene(),
    length = spec.length
  lights(scene)
  const horizon = pine ? 0xb67990 : 0x97547e
  scene.background = new T.Color(horizon)
  scene.fog = new T.FogExp2(horizon, 0.0038)
  const sky = graphic(16, 512, (c, w, h) => {
    const t = c.createLinearGradient(0, 0, 0, h)
    for (const [a, b] of [
      [0, '#050c26'],
      [0.35, pine ? '#304162' : '#32265e'],
      [0.454, pine ? '#b16a8b' : '#9b407a'],
      [0.5, pine ? '#f5a575' : '#ec726d'],
      [0.54, '#5b4674'],
      [1, '#120d24'],
    ])
      t.addColorStop(a, b)
    c.fillStyle = t
    c.fillRect(0, 0, w, h)
  })
  const dome = place(
    scene,
    new T.SphereGeometry(640, 32, 32),
    new T.MeshBasicMaterial({ map: sky, fog: false, side: T.BackSide, depthWrite: false }),
    0,
    0,
    0
  )
  const batch = batches(scene)
  const neon = flat(pine ? 0xf8db77 : 0x61f0ff),
    plum = flat(0xfc345d),
    light = flat(0xfff1bb),
    white = flat(0xebebef),
    steel = matte(0x202538),
    gray = matte(0x4e556a),
    pineMat = matte(0x0c1e28),
    brake = flat(0xff713a)
  const rand = deterministic()
  const tar = graphic(512, 512, (c, w, h) => {
    c.fillStyle = pine ? '#2d2d37' : '#25263e'
    c.fillRect(0, 0, w, h)
    for (let n = 0; n < 25600; n++) {
      c.fillStyle = rand() < 0.67 ? '#080c1a22' : '#eff5ff10'
      c.fillRect(rand() * 512, rand() * 512, 1, rand() * 28)
    }
    for (const x of [132, 370])
      for (const y of [-1, 1]) {
        const g = c.createLinearGradient(x + y * 38 - 18, 0, x + y * 38 + 18, 0)
        g.addColorStop(0, '#06061a00')
        g.addColorStop(0.5, '#06061a45')
        g.addColorStop(1, '#06061a00')
        c.fillStyle = g
        c.fillRect(x + y * 38 - 18, 0, 36, 512)
      }
    c.fillStyle = '#f8eba4'
    c.fillRect(252, 56, 8, 158)
    c.fillStyle = '#efebed'
    for (const x of [22, 486]) c.fillRect(x, 0, 5, 512)
  })
  tar.wrapT = T.RepeatWrapping
  function pathSurface(left, right, y, m) {
    const points = [],
      uv = [],
      indices = []
    for (let z = -40; z <= length + 108; z += 2) {
      for (const side of [left, right]) {
        const p = Pass.path(z, 0, Pass.path(z).w * side)
        points.push(p.x, p.y + y, p.z)
        uv.push(side === left ? 0 : 1, z / 14)
      }
      const j = points.length / 3 - 2
      if (j) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    place(scene, geo, m, 0, 0, 0)
  }
  pathSurface(-1, 1, 0, texture(tar))
  pathSurface(-9, 9, -1.2, matte(pine ? 0x19212b : 0x211f45))
  const conifer = new T.LatheGeometry(
    [
      [0, -0.5],
      [0.18, -0.5],
      [0.18, -0.25],
      [1, -0.28],
      [0.54, -0.04],
      [0.838, -0.08],
      [0.44, 0.125],
      [0.668, 0.1],
      [0.29, 0.267],
      [0.472, 0.244],
      [0, 0.52],
    ].map((v) => new T.Vector2(...v)),
    9
  )
  const moon = graphic(256, 256, (c) => {
    const t = c.createRadialGradient(128, 128, 8, 128, 128, 128)
    for (const [s, color] of [
      [0, '#fff9db'],
      [0.3, '#fff5bf'],
      [0.308, '#ffbda5bb'],
      [0.45, '#f2c2ac44'],
      [1, '#faa68200'],
    ])
      t.addColorStop(s, color)
    c.fillStyle = t
    c.fillRect(0, 0, 256, 256)
  })
  const sprite = new T.Sprite(
    new T.SpriteMaterial({ map: moon, transparent: true, fog: false, depthWrite: false })
  )
  sprite.scale.set(202, 202, 1)
  sprite.position.set(pine ? -98 : 93, 91, -415)
  dome.add(sprite)
  const towers = []
  for (let i = 0; i < 4; i++) {
    const cover = graphic(128, 384, (c) => {
      c.fillStyle = ['#1f2036', '#211831', '#2a1d3c', '#171934'][i]
      c.fillRect(0, 0, 128, 384)
      for (let y = 4; y < 382; y += 12)
        for (let x = 4; x < 124; x += 10) {
          if (rand() > 0.46) continue
          c.fillStyle = rand() > 0.82 ? '#f4b678' : i % 2 ? '#974c86' : '#5499ae'
          c.fillRect(x, y, 6, 4)
        }
    })
    towers.push(texture(cover))
  }
  // Check against the entire route, including the return side of the
  // hairpins. A tree outside one bend must never obstruct the next one.
  const centers = Array.from({ length: Math.ceil((length + 150) / 4) }, (_, i) =>
    Pass.path(-40 + 4 * i)
  )
  const clear = (p, r) =>
    centers.every((q) => (p.x - q.x) ** 2 + (p.z - q.z) ** 2 > (q.w + r + 2.6) ** 2)
  for (let d = -36; d <= length + 100; d += 4) {
    const { w } = Pass.path(d)
    for (const side of [-1, 1]) {
      const p = Pass.path(d, 0, w * side)
      const pos = (material, h, width, height, depth) =>
        batch.add(material, p.x, p.y + h, p.z, width, height, depth, -p.a)
      pos(steel, 0.28, 0.21, 1.03, 4.09)
      pos(d % 16 === 0 ? gray : steel, 0.87, 0.23, 0.16, 4.13)
      pos(d % 12 === 0 ? white : side === 1 ? neon : plum, 0.743, 0.28, 0.095, 4.12)
      if (d % 32 === 0) {
        pos(steel, 3.962, 0.139, 7.924, 0.139)
        const q = Pass.path(d, 0, (w - 1.08) * side)
        batch.add(light, q.x, p.y + 7.914, q.z, 2.31, 0.09, 0.22, -p.a)
      }
      if (pine) {
        for (let a = 0; a < 3; a++) {
          const tree = Pass.path(d, 0, side * (w + 5.75 + rand() * 30))
          const h = 5.5 + rand() * 18
          if (clear(tree, h * 0.195))
            batch.add(
              pineMat,
              tree.x,
              tree.y + h * 0.25,
              tree.z,
              h * 0.195,
              h,
              h * 0.195,
              tree.a,
              conifer
            )
        }
      } else if (d % 24 === 0) {
        const q = Pass.path(d, 0, (w + 28 + rand() * 68) * side)
        const h = 25 + rand() * 83
        if (!clear(q, 11.5)) continue
        batch.add(towers[Math.floor(rand() * 4)], q.x, q.y + h / 2 - 15, q.z, 16, h, 16, -p.a)
        batch.add(side === 1 ? plum : neon, q.x, q.y + h - 15, q.z, 16, 0.6, 16.1, -p.a)
      }
      if (
        d > 0 &&
        d < length - 45 &&
        d % 16 === 0 &&
        Math.abs(p.k) > 0.009 &&
        Math.sign(p.k) === -side
      ) {
        const panel = graphic(128, 86, (c) => {
          c.fillStyle = '#15162b'
          c.fillRect(0, 0, 128, 86)
          c.fillStyle = '#ffe464'
          for (let j = 0; j < 2; j++) {
            c.beginPath()
            const dir = -side
            const x = j * 58 + 33
            c.moveTo(x - dir * 24, 6)
            c.lineTo(x, 6)
            c.lineTo(x + dir * 24, 42)
            c.lineTo(x, 78)
            c.lineTo(x - dir * 24, 78)
            c.lineTo(x, 42)
            c.fill()
          }
        })
        place(
          scene,
          new T.PlaneGeometry(2.06, 1.38),
          texture(panel),
          p.x,
          p.y + 1.821,
          p.z
        ).rotation.y = -p.a
      }
    }
  }
  const gate = (z, title, main = false) => {
    const p = Pass.path(z)
    const group = new T.Group()
    scene.add(group)
    group.position.set(p.x, p.y, p.z)
    group.rotation.y = -p.a
    for (const side of [-1, 1]) slab(group, steel, side * 7.46, 3.1, 0, 0.52, 6.2, 0.78)
    slab(group, steel, 0, 6.45, 0, 15.8, 1.8, 0.8)
    slab(group, main ? neon : brake, 0, 5.521, 0, 15.7, 0.142, 0.96)
    const label = graphic(980, 120, (c, w, h) => {
      c.fillStyle = '#10152c'
      c.fillRect(0, 0, w, h)
      c.textAlign = 'center'
      c.fillStyle = '#e8ffb6'
      c.font = 'italic 900 70px Arial Black,Arial'
      c.fillText(title, w / 2, 86)
    })
    place(group, new T.PlaneGeometry(13.9, 1.66), texture(label), 0, 6.45, 0.421)
    if (main) slab(group, white, 0, 0.035, 0, 14, 0.027, 0.41)
  }
  gate(0, 'M I D N I G H T   /   TEST  RUN', true)
  gate(length, 'F I N I S H', true)
  if (pine) {
    gate(768, 'HIGH BEND    /    BRAKE')
    gate(1118, 'LOW BEND    /    BRAKE')
  } else gate(506, 'NEON HARBOR    /    500 M')
  batch.finish()
  return { scene, dome }
}
