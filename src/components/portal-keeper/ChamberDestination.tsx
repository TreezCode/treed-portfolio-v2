'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Group,
  LatheGeometry,
  OctahedronGeometry,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { halo, sequence } from './observatory-paint'
import type { Chamber } from './chambers'

type Position = [number, number, number]
type Finish = 'brass' | 'enamel' | 'light'
const TAU = Math.PI * 2
const gold = '#f8bc64'
const copper = '#ad5b2c'
const midnight = '#132638'
const star = '#fff6b4'
const dawn: Record<string, string> = {
  observatory: '#52ebd1',
  glasshouse: '#52e6ae',
  tide: '#58e5ff',
  kiln: '#ff683f',
  orrery: '#ce8aff',
  garden: '#ff92ad',
}

function radial(a: number, radius: number, z: number): Position {
  return [Math.cos(a) * radius, Math.sin(a) * radius, z]
}

// Cast all the fixed details of one moving part together, one mesh per finish.
// The watch face uses local XY coordinates with its relief extending toward +Z.
class Relief {
  layers: Record<Finish, BufferGeometry[]> = { brass: [], enamel: [], light: [] }
  lights: { at: Position; size: number; color: string }[] = []

  add(geometry: BufferGeometry, color: string, at: Position, finish: Finish = 'brass') {
    geometry.translate(...at)
    const rgb = new Color(color)
    const count = geometry.attributes.position.count
    const colors = new BufferAttribute(new Float32Array(count * 3), 3)
    for (let i = 0; i < count; i++) colors.setXYZ(i, rgb.r, rgb.g, rgb.b)
    geometry.setAttribute('color', colors)
    if (!geometry.index) geometry.setIndex(Array.from({ length: count }, (_, i) => i))
    this.layers[finish].push(geometry)
  }

  ring(
    at: Position,
    radius: number,
    width: number,
    color = gold,
    tilt = 0,
    finish: Finish = 'brass'
  ) {
    this.add(new TorusGeometry(radius, width, 8, 72).rotateX(tilt), color, at, finish)
  }

  bar(at: Position, size: Position, color: string, angle = 0, finish: Finish = 'brass') {
    this.add(new BoxGeometry(...size).rotateZ(angle), color, at, finish)
  }

  pipe(path: Position[], width: number, color: string, finish: Finish = 'brass') {
    const curve = new CatmullRomCurve3(path.map((p) => new Vector3(...p)))
    this.add(new TubeGeometry(curve, path.length * 4, width, 6), color, [0, 0, 0], finish)
  }

  bead(at: Position, radius: number, color: string, finish: Finish = 'brass') {
    this.add(
      new SphereGeometry(radius, radius < 0.12 ? 8 : 32, radius < 0.12 ? 5 : 20),
      color,
      at,
      finish
    )
  }

  jewel(at: Position, size: number, color = star) {
    this.add(new OctahedronGeometry(size).scale(0.6, 1, 0.58), color, at, 'light')
    this.lights.push({ at, size: size * 6, color })
  }

  cast() {
    const merge = (key: Finish) =>
      this.layers[key].length ? mergeGeometries(this.layers[key]) : null
    return {
      brass: merge('brass'),
      enamel: merge('enamel'),
      light: merge('light'),
      lights: this.lights,
    }
  }
}

type Casting = ReturnType<Relief['cast']>

function Sculpture({ part, glow }: { part: Casting; glow: CanvasTexture }) {
  return (
    <>
      {part.brass && (
        <mesh geometry={part.brass}>
          <meshStandardMaterial vertexColors metalness={0.66} roughness={0.29} />
        </mesh>
      )}
      {part.enamel && (
        <mesh geometry={part.enamel}>
          <meshStandardMaterial vertexColors metalness={0.11} roughness={0.38} />
        </mesh>
      )}
      {part.light && (
        <mesh geometry={part.light}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      )}
      {part.lights.map(({ at, size, color }, i) => (
        <sprite key={i} position={at} scale={size} renderOrder={4}>
          <spriteMaterial
            map={glow}
            color={color}
            transparent
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </sprite>
      ))}
    </>
  )
}

// A new little night sky appears when the watch opens. The silhouette below
// the horizon is a distant mountain range seen through the moving sculpture.
function nightfall(color: string) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 768
  const brush = canvas.getContext('2d')!
  const rand = sequence(312)
  const sky = brush.createLinearGradient(0, 0, 0, 768)
  sky.addColorStop(0, '#020819')
  sky.addColorStop(0.42, '#112549')
  sky.addColorStop(0.67, color)
  sky.addColorStop(0.74, '#ffc581')
  sky.addColorStop(1, '#1f2856')
  brush.fillStyle = sky
  brush.fillRect(0, 0, 768, 768)
  for (let i = 0; i < 64; i++) {
    const x = rand() * 768,
      y = 206 + 0.23 * x + (rand() - 0.5) * 78
    const mist = brush.createRadialGradient(x, y, 0, x, y, 100)
    mist.addColorStop(0, i % 2 ? color + '16' : '#03082530')
    mist.addColorStop(1, '#00000000')
    brush.fillStyle = mist
    brush.fillRect(x - 100, y - 100, 200, 200)
  }
  for (let i = 0; i < 540; i++) {
    const x = rand() * 768,
      y = 520 * rand(),
      r = 0.36 + rand() ** 4 * 1.6
    brush.fillStyle = i % 2 ? '#fff7db' : '#b4e4efaa'
    brush.beginPath()
    brush.arc(x, y, r, 0, TAU)
    brush.fill()
    if (i % 24 === 0) {
      brush.fillRect(x - 0.55, y - 6, 1.1, 12)
      brush.fillRect(x - 4, y - 0.55, 8, 1.1)
    }
  }
  for (let i = 0; i < 4; i++) {
    brush.beginPath()
    brush.moveTo(0, 768)
    for (let x = 0; x <= 810; x += 45)
      brush.lineTo(x, 480 + 48 * i + rand() * 75 - 50 * Math.cos(x / 107 + i))
    brush.lineTo(768, 768)
    brush.fillStyle = ['#20396188', '#101f45af', '#071337ee', '#040d20'][i]
    brush.fill()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function plinth(color: string) {
  const base = new Relief()
  base.add(new CylinderGeometry(2.42, 2.55, 0.18, 96), midnight, [0, 0.11, 0])
  base.add(new CylinderGeometry(2.29, 2.39, 0.08, 96), '#254058', [0, 0.235, 0])
  for (const r of [1.55, 2.16, 2.3, 2.46, 2.56])
    base.ring([0, r > 2.4 ? 0.1 : 0.27, 0], r, r === 2.46 ? 0.081 : 0.024, gold, Math.PI / 2)
  base.ring([0, 0.28, 0], 1.65, 0.013, color, Math.PI / 2, 'light')
  for (let i = 0; i < 64; i++) {
    const a = (TAU * i) / 64
    base.add(new BoxGeometry(i % 4 ? 0.028 : 0.055, 0.04, i % 4 ? 0.15 : 0.32).rotateY(a), gold, [
      1.93 * Math.sin(a),
      0.28,
      1.93 * Math.cos(a),
    ])
  }
  base.bar([0, 0.32, 1.83], [1.98, 0.36, 0.42], copper)
  base.bar([0, 0.5, 1.83], [2.08, 0.08, 0.49], gold)
  return base.cast()
}

function watch(color: string) {
  const frame = new Relief()
  frame.add(new CylinderGeometry(2.37, 2.29, 0.18, 96).rotateX(Math.PI / 2), midnight, [0, 0, -0.1])
  frame.ring([0, 0, 0], 2.31, 0.119, copper)
  frame.ring([0, 0, 0.065], 2.27, 0.104, midnight)
  frame.ring([0, 0, 0.04], 2.4, 0.04, gold)
  frame.ring([0, 0, 0.14], 2.35, 0.024, gold)
  frame.ring([0, 0, 0.12], 2.15, 0.044, gold)
  frame.ring([0, 0, 0.132], 2.08, 0.018, color, 0, 'light')
  frame.ring([0, 0, 0.07], 2.036, 0.009, gold)
  for (let i = 0; i < 144; i++) {
    const a = (i * TAU) / 144
    if (i % 12) {
      frame.bar(
        radial(a, 2.264, 0.17),
        [i % 3 ? 0.066 : 0.133, i % 3 ? 0.016 : 0.036, 0.024],
        i % 3 ? copper : gold,
        a
      )
    } else {
      frame.add(
        new OctahedronGeometry(0.2).scale(i % 36 ? 0.6 : 1, i % 36 ? 0.36 : 0.75, 0.52).rotateZ(a),
        gold,
        radial(a, 2.26, 0.19)
      )
      frame.bead(radial(a, 2.26, 0.266), i % 36 ? 0.041 : 0.093, i % 36 ? star : color, 'light')
    }
  }
  return frame.cast()
}

// The wheel has two separate iron rims joined by twelve paddles. Its lower
// edge passes behind the wave crests as it turns.
function tidalEngine(still: Relief, moving: Relief) {
  for (const z of [-0.21, 0.21]) {
    moving.ring([0, 0, z], 1.18, 0.08, copper)
    moving.ring([0, 0, z], 1.04, 0.032, gold)
    moving.ring([0, 0, z + 0.07], 1.18, 0.018, gold)
  }
  for (let i = 0; i < 12; i++) {
    const a = (TAU * i) / 12
    moving.bar(radial(a, 0.62, 0.08), [1.18, 0.092, 0.17], gold, a)
    moving.bar(radial(a, 1.26, 0), [0.26, 0.094, 0.56], copper, a + 0.28)
    moving.bar(radial(a + 0.025, 1.386, 0), [0.04, 0.108, 0.6], gold, a + 0.28)
    moving.bead(radial(a, 1.17, 0.309), 0.039, star, 'light')
  }
  moving.add(
    new CylinderGeometry(0.28, 0.35, 0.54, 32).rotateX(Math.PI / 2),
    midnight,
    [0, 0, 0.12]
  )
  moving.ring([0, 0, 0.4], 0.265, 0.05)
  moving.jewel([0, 0, 0.49], 0.174)
  for (const side of [-1, 1]) {
    still.bar([side * 1.32, -0.48, 0.25], [0.135, 1.5, 0.18], copper)
    still.bar([side * 1.32, 0.28, 0.25], [0.22, 0.06, 0.24], gold)
    still.jewel([side * 1.32, 0.45, 0.25], 0.105)
    still.pipe(
      [
        [0, 0.17, 0.21],
        [side * 0.64, 0.11, 0.21],
        [side * 1.32, 0.12, 0.21],
      ],
      0.095,
      copper
    )
  }
  for (let i = 0; i < 10; i++) {
    const y = -0.8 - i * 0.127,
      z = 1.07 - i * 0.07,
      width = Math.sqrt(4.03 - y * y)
    const ripple = (n: number): Position => {
      const x = width * (n / 5 - 1)
      return [x, y + Math.sin(x * 3 - i * 0.58) * 0.07, z]
    }
    const row = Array.from({ length: 11 }, (_, j) => ripple(j))
    const water = ['#0fa6c3', '#157fa6', '#09678c', '#185674'][i % 4]
    still.pipe(row, 0.103, water, 'enamel')
    for (const end of [row[0], row[10]]) still.bead(end, 0.103, water, 'enamel')
    if (i % 2 === 0)
      still.pipe(
        row.map(([x, y, z]): Position => [x, y + 0.032, z + 0.09]),
        0.014,
        '#abffff',
        'light'
      )
  }
  return [0, 0.16, 0.6] satisfies Position
}

function emberBell(still: Relief, moving: Relief) {
  still.pipe(
    [
      [0, 2.15, 0.24],
      [0, 1.8, 0.46],
      [0, 1.54, 0.67],
    ],
    0.047,
    gold
  )
  still.ring([0, 1.55, 0.67], 0.156, 0.048)
  moving.ring([0, -0.075, 0], 0.175, 0.053, gold, 0)
  const outline = [
    [0, -2.19],
    [1.06, -2.19],
    [1.13, -2.13],
    [1.09, -2.04],
    [0.96, -1.94],
    [0.84, -1.69],
    [0.78, -1.28],
    [0.735, -0.82],
    [0.64, -0.55],
    [0.48, -0.39],
    [0.26, -0.31],
    [0.15, -0.18],
    [0, -0.18],
  ]
  moving.add(
    new LatheGeometry(
      outline.map(([x, y]) => new Vector2(x, y)),
      56
    ),
    '#ec6133',
    [0, 0, 0],
    'brass'
  )
  for (const [r, y, w] of [
    [0.24, -0.26, 0.05],
    [0.52, -0.43, 0.035],
    [0.72, -0.75, 0.018],
    [0.81, -1.48, 0.03],
    [0.9, -1.8, 0.03],
    [1.08, -2.05, 0.053],
    [1.1, -2.16, 0.025],
  ]) {
    moving.ring([0, y, 0], r, w, gold, Math.PI / 2)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16
    moving.add(
      new OctahedronGeometry(0.17).scale(0.59, i % 2 ? 1 : 1.56, 0.38).rotateY(a),
      i % 2 ? gold : '#842b28',
      [0.776 * Math.sin(a), -1.11, 0.776 * Math.cos(a)]
    )
    if (i % 2 === 0)
      moving.bead([0.849 * Math.sin(a), -1.11, 0.849 * Math.cos(a)], 0.04, star, 'light')
  }
  moving.add(new CylinderGeometry(0.12, 0.12, 0.32, 12), copper, [0, -2.27, 0])
  moving.bead([0, -2.51, 0], 0.205, '#ff913d', 'light')
  moving.jewel([0, -2.5, 0.215], 0.24)
  for (let i = 0; i < 22; i++) {
    const a = (TAU * i) / 22
    still.add(
      new OctahedronGeometry(0.07).scale(0.65, 1.76, 0.3).rotateZ(a - Math.PI / 2),
      '#ffc980',
      radial(a, 1.76, 0.09),
      'light'
    )
  }
  return [0, 1.39, 0.67] satisfies Position
}

function moons(still: Relief, moving: Relief) {
  for (const r of [1.22, 1.55, 1.84]) {
    moving.add(
      new TorusGeometry(r, 0.013, 6, 80).scale(1, 0.54, 1).rotateZ(0.43),
      gold,
      [0, 0, -0.63]
    )
  }
  for (const i of [-1, 0, 1]) {
    const x = i * 1.42,
      y = i * 0.66,
      r = i ? 0.337 : 0.77
    const center: Position = [x, y, 0]
    moving.bead(center, r, ['#a66add', '#b582f7', '#ed92d9'][i + 1], 'enamel')
    for (const [s, w] of [
      [1.18, 0.035],
      [1.28, 0.02],
    ]) {
      moving.add(new TorusGeometry(r * s, w, 6, 64).rotateX(1.25).rotateZ(-0.28), gold, center)
    }
    for (let n = 0; n < 9; n++) {
      const a = n * 2.4
      const d = 0.22 + 0.079 * n
      const at: Position = [
        x + Math.sin(a) * d * r,
        y + Math.cos(a) * d * r,
        Math.sqrt(1 - d * d) * r,
      ]
      moving.bead(at, r * (0.035 + 0.014 * (n % 5)), '#d3a5ff', 'enamel')
    }
  }
  for (const side of [-1, 1]) still.jewel([0.74 * side, -1.39 * side, 0.44], 0.125)
  return [0, 0, 0.82] satisfies Position
}

// Fold both halves of a leaf around its midrib. Each rib follows the curved
// surface, and the leaves meet the stem at staggered heights.
function leaf(
  part: Relief,
  origin: Position,
  angle: number,
  size: number,
  rose: boolean | 'gold' = false
) {
  const [ox, oy, oz] = origin
  const point = (along: number, across: number): Position => {
    const bow = Math.sin(Math.PI * along)
    const x = size * across * (rose ? 0.312 : 0.256) * bow ** 0.85
    const y = size * along
    const z = size * (0.065 * along + bow * (0.26 - Math.abs(across) * 0.135))
    return [
      ox + x * Math.cos(angle) + y * Math.sin(angle),
      oy + y * Math.cos(angle) - x * Math.sin(angle),
      oz + z,
    ]
  }
  for (const side of [-1, 1]) {
    const blade = new BufferGeometry()
    const vertices: number[] = [],
      indices: number[] = []
    for (let i = 0; i <= 12; i++) {
      vertices.push(...point(i / 12, 0), ...point(i / 12, side))
      const n = i * 2
      if (i < 12)
        indices.push(
          ...(side > 0
            ? [n, n + 1, n + 2, n + 1, n + 3, n + 2]
            : [n, n + 2, n + 1, n + 1, n + 2, n + 3])
        )
    }
    blade.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
    blade.setAttribute('uv', new BufferAttribute(new Float32Array((vertices.length / 3) * 2), 2))
    blade.setIndex(indices)
    blade.computeVertexNormals()
    const palette =
      rose === 'gold'
        ? ['#ef7724', '#ffe287']
        : rose
          ? ['#c63676', '#ff8093']
          : ['#109376', '#48ebac']
    part.add(blade, palette[side > 0 ? 1 : 0], [0, 0, 0], 'enamel')
    if (size > 0.7) {
      for (const f of [0.21, 0.39, 0.57])
        part.pipe(
          [point(f, 0), point(f + 0.18, 0.46 * side), point(f + 0.27, 0.93 * side)],
          0.008,
          '#aff2b2',
          'light'
        )
    }
  }
  part.pipe(
    Array.from({ length: 7 }, (_, i) => point(i / 6, 0)),
    size * 0.012,
    rose ? gold : '#edeb9f'
  )
  if (size > 0.7) part.jewel(point(1, 0), 0.062)
}

function foliage(part: Relief, garden = false) {
  const ground = garden ? -0.77 : -1.32
  const halfHeight = (1.99 + ground) / 2
  part.add(
    new SphereGeometry(1, 30, 12).scale(garden ? 1.19 : 1.05, halfHeight, 0.35),
    '#14505b',
    [0, -1.99 + halfHeight, 0.27],
    'enamel'
  )
  for (let i = 0; i < 15; i++) {
    const a = 3.88 + i * 0.12
    leaf(part, radial(a, 1.9, 0.67), Math.sin(i * 8.1) * 0.83, 0.38 + 0.24 * Math.sin(i * 2.1) ** 2)
  }
}

// The rosette engraved on the gate opens into a heliotrope in the watch.
function observatory(still: Relief, moving: Relief) {
  foliage(still)
  still.ring([0, 0.46, 0.14], 1.26, 0.016, gold)
  still.ring([0, 0.46, 0.14], 1.32, 0.007, '#86f6df', 0, 'light')
  for (let i = 0; i < 24; i++) {
    const a = (i * TAU) / 24
    still.jewel([1.29 * Math.cos(a), 0.46 + 1.29 * Math.sin(a), 0.18], i % 3 ? 0.032 : 0.079)
  }
  still.pipe(
    [
      [0, -1.64, 0.71],
      [-0.124, -0.84, 0.72],
      [0.04, -0.28, 0.69],
      [0, 0.46, 0.72],
    ],
    0.046,
    '#65e2a0',
    'enamel'
  )
  leaf(still, [-0.067, -1.24, 0.74], 1.11, 1.32)
  leaf(still, [-0.123, -0.84, 0.75], -1.12, 1.27)
  leaf(still, [-0.068, -1.25, 0.72], -0.82, 0.91)
  for (let i = 0; i < 8; i++) {
    const a = (i * TAU) / 8
    leaf(moving, [0, 0, 0], a, 1.061, 'gold')
    leaf(moving, [0, 0, 0.12], a + Math.PI / 8, 0.68, 'gold')
  }
  moving.bead([0, 0, 0.245], 0.284, gold)
  moving.ring([0, 0, 0.389], 0.27, 0.027, star, 0, 'light')
  moving.jewel([0, 0, 0.51], 0.224)
  return [0, 0.46, 0.72] satisfies Position
}

function glasshouse(still: Relief, moving: Relief) {
  foliage(still)
  moving.pipe(
    [
      [0, 0, 0],
      [-0.116, 0.86, 0.02],
      [0.088, 1.91, 0.02],
      [0, 2.58, 0],
    ],
    0.047,
    '#74d49c',
    'enamel'
  )
  for (const [x, y, a, size] of [
    [-0.112, 0.61, -1.15, 1.44],
    [-0.09, 0.96, 1.07, 1.52],
    [0.042, 1.67, -0.89, 1.27],
    [0.075, 2.06, 0.77, 1.11],
    [0.02, 2.42, -0.22, 0.93],
  ]) {
    leaf(moving, [x, y, 0.055], a, size)
  }
  still.jewel([0, -1.49, 0.99], 0.176)
  return [0, -1.56, 0.63] satisfies Position
}

function skyGarden(still: Relief, moving: Relief) {
  foliage(still, true)
  for (let i = 0; i < 7; i++) {
    const x = Math.sin(i * 0.54) * 0.12
    const y = -0.71 - 0.112 * i
    still.bar([x, y, 1.04 + i * 0.032], [0.38 + i * 0.032, 0.113, 0.33], midnight)
    still.bar([x, y + 0.052, 1.04 + i * 0.032], [0.4 + i * 0.032, 0.024, 0.36], gold)
  }
  // The tiny observatory carries its telescope and the original lamp.
  still.add(new CylinderGeometry(0.57, 0.66, 0.97, 36), midnight, [0, -0.32, 0.39])
  still.add(
    new SphereGeometry(0.57, 32, 14, 0, TAU, 0, Math.PI / 2),
    '#207480',
    [0, 0.153, 0.39],
    'enamel'
  )
  for (let i = 0; i < 10; i++) {
    const a = (TAU * i) / 10
    still.add(new TorusGeometry(0.58, 0.014, 5, 32, Math.PI / 2).rotateY(a), gold, [0, 0.14, 0.39])
    still.add(new CylinderGeometry(0.032, 0.041, 0.92, 8).rotateX(0.079).rotateY(a), copper, [
      0.61 * Math.sin(a),
      -0.32,
      0.39 + 0.61 * Math.cos(a),
    ])
  }
  for (const [y, r] of [
    [-0.79, 0.68],
    [0.14, 0.61],
    [0.2, 0.59],
  ])
    still.ring([0, y, 0.39], r, 0.042, gold, Math.PI / 2)
  still.bar([0, -0.37, 1.028], [0.28, 0.43, 0.09], star, 0, 'light')
  still.bead([0, -0.17, 1.033], 0.139, star, 'light')
  still.jewel([0, -0.345, 1.088], 0.18, '#ffd469')
  still.add(
    new CylinderGeometry(0.126, 0.082, 0.86, 18).rotateZ(-0.65),
    midnight,
    [0.395, 0.742, 0.53]
  )
  for (const f of [0.65, 0.86, 0.98]) {
    still.add(new CylinderGeometry(0.146, 0.146, 0.042, 16).rotateZ(-0.65), gold, [
      0.14 + 0.52 * f,
      0.4 + 0.683 * f,
      0.53,
    ])
  }
  for (const [i, [x, y]] of [
    [-1.29, -0.37],
    [-1.04, 0.78],
    [1.19, 0.84],
    [1.38, -0.25],
  ].entries()) {
    const side = Math.sign(x)
    moving.pipe(
      [
        [0.72 * side, -1.38, 0.68],
        [x * 0.97, -0.84, 0.78],
        [x, y, 0.9],
      ],
      0.024,
      gold
    )
    for (let petal = 0; petal < 6; petal++)
      leaf(moving, [x, y, 0.94], (petal * TAU) / 6 + i * 0.34, 0.46, true)
    moving.bead([x, y, 0.99], 0.126, gold)
    moving.jewel([x, y, 1.144], 0.168)
  }
  return [0, 0, 0] satisfies Position
}

function stars() {
  const motes = new Relief()
  const next = sequence(214)
  for (let i = 0; i < 69; i++) {
    const at = radial(TAU * next(), 0.71 + next() * 1.97, 1 + next() * 0.68)
    const size = 0.008 + next() ** 4 * 0.056
    motes.add(
      new OctahedronGeometry(size).scale(0.52, 1.48, 0.5),
      i % 2 ? star : '#ffcb79',
      at,
      'light'
    )
    if (size > 0.03) motes.add(new OctahedronGeometry(size).scale(1, 0.37, 0.5), star, at, 'light')
  }
  return motes.cast()
}

function diorama(id: string) {
  const color = dawn[id]
  const still = new Relief()
  const moving = new Relief()
  const model =
    {
      observatory,
      tide: tidalEngine,
      garden: skyGarden,
      orrery: moons,
      kiln: emberBell,
      glasshouse,
    }[id] ?? glasshouse
  const pivot = model(still, moving)
  return {
    sky: nightfall(color),
    glow: halo(),
    base: plinth(color),
    rim: watch(color),
    still: still.cast(),
    moving: moving.cast(),
    stars: stars(),
    pivot,
  }
}

export function ChamberDestination({ room, active }: { room: Chamber; active: boolean }) {
  const scene = useMemo(() => diorama(room.id), [room.id])
  const hinge = useRef<Group>(null)
  const mechanism = useRef<Group>(null)
  const sparks = useRef<Group>(null)
  const elapsed = useRef(active ? 0 : 2)
  useEffect(
    () => () => {
      scene.sky.dispose()
      scene.glow.dispose()
      for (const part of [scene.base, scene.rim, scene.still, scene.moving, scene.stars]) {
        part.brass?.dispose()
        part.enamel?.dispose()
        part.light?.dispose()
      }
    },
    [scene]
  )

  useFrame((_, delta) => {
    const item = mechanism.current
    if (!item || !hinge.current || !sparks.current) return
    if (active) elapsed.current += Math.min(0.064, delta)
    // Let the player pause while the watch opens without leaving it half shut.
    else elapsed.current = Math.max(elapsed.current, 1.75)
    const time = elapsed.current
    const lift = Math.min(1, time / 1.05)
    const unfold = 1 - Math.pow(1 - Math.min(1, Math.max(0, time - 0.4) / 1.22), 3)
    hinge.current.rotation.x = -Math.PI / 2 + (Math.PI / 2 - 0.69) * (1 - (1 - lift) ** 3)
    sparks.current.rotation.z = time * 0.071
    sparks.current.scale.setScalar(0.31 + unfold * 0.69)
    item.scale.setScalar(0.08 + 0.92 * unfold)
    switch (room.id) {
      case 'observatory':
        item.rotation.z = (1 - unfold) * 0.78 + 0.049 * Math.sin(time * 1.1)
        break
      case 'tide':
        item.rotation.z = -0.38 * time
        break
      case 'kiln':
        item.rotation.z = Math.sin(time * 3.18) * (0.086 + 0.32 * Math.exp(-0.67 * time))
        break
      case 'orrery':
        item.rotation.z = 0.154 * time
        break
      case 'glasshouse':
        item.rotation.z = 0.043 * Math.sin(time * 1.28)
        break
      case 'garden':
        item.rotation.z = 0.028 * Math.sin(time * 0.95)
        break
    }
  })

  return (
    <group key={room.id}>
      <Sculpture part={scene.base} glow={scene.glow} />
      <group ref={hinge} position={[0, 0.314, 2.27]} rotation={[-0.69, 0, 0]}>
        <group position={[0, 2.43, 0]}>
          <Sculpture part={scene.rim} glow={scene.glow} />
          <mesh position={[0, 0, 0.021]}>
            <circleGeometry args={[2.15, 96]} />
            <meshBasicMaterial map={scene.sky} toneMapped={false} />
          </mesh>
          <Sculpture part={scene.still} glow={scene.glow} />
          <group ref={mechanism} position={scene.pivot}>
            <Sculpture part={scene.moving} glow={scene.glow} />
          </group>
          <group ref={sparks} visible={active}>
            <Sculpture part={scene.stars} glow={scene.glow} />
          </group>
        </group>
      </group>
    </group>
  )
}
