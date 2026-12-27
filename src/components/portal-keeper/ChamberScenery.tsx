'use client'

import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  Color,
  Euler,
  Matrix4,
  Quaternion,
  Shape as Outline,
  Vector3,
  type Group,
  type InstancedMesh,
} from 'three'
import { halo, sequence } from './observatory-paint'
import type { Chamber } from './chambers'

type Point = [number, number, number]
type Shape =
  | 'box'
  | 'post'
  | 'orb'
  | 'leaf'
  | 'ring'
  | 'arch'
  | 'jewel'
  | 'bloom'
  | 'enamel'
  | 'shade'
  | 'tray'
  | 'pool'
type Part = { matrix: Matrix4; color: Color }
type Motion = 'wheel' | 'orbit' | 'canopy' | 'embers' | 'tide'
type Assembly = { parts: Model; at: Point; motion: Motion }

const brass = '#b47839'
const gilt = '#ffd481'
const iron = '#172535'
const bronze = '#724231'
const half = Math.PI / 2
const circle = 2 * Math.PI
const horizontal: Point = [half, 0, 0]
const up = new Vector3(0, 1, 0)
const themes: Record<string, [string, string]> = {
  observatory: ['#114c50', '#86f9e3'],
  glasshouse: ['#1c5652', '#83ffd9'],
  tide: ['#164766', '#6eeaff'],
  kiln: ['#612835', '#ff773e'],
  orrery: ['#3c2b62', '#d1a3ff'],
  garden: ['#522841', '#ffa7b0'],
}

// Instance each primitive once per moving assembly, even for a whole stand of trees.
class Model {
  batches = new Map<Shape, Part[]>()

  add(
    shape: Shape,
    color: string,
    at: Point,
    scale: Point,
    rotation: Point | Quaternion = [0, 0, 0]
  ) {
    const batch = this.batches.get(shape) ?? []
    const q =
      rotation instanceof Quaternion
        ? rotation
        : new Quaternion().setFromEuler(new Euler(...rotation))
    const matrix = new Matrix4().compose(new Vector3(...at), q, new Vector3(...scale))
    batch.push({ matrix, color: new Color(color) })
    this.batches.set(shape, batch)
  }

  box(color: string, at: Point, w: number, h: number, d: number, rotation?: Point) {
    this.add('box', color, at, [w, h, d], rotation)
  }
  post(color: string, at: Point, r: number, h: number, rotation?: Point) {
    this.add('post', color, at, [r, h, r], rotation)
  }
  ball(color: string, at: Point, r: number) {
    this.add('orb', color, at, [r, r, r])
  }
  ring(color: string, at: Point, r: number, rotation = horizontal) {
    this.add('ring', color, at, [r, r, r], rotation)
  }
  stem(color: string, a: Point, b: Point, r: number, width?: number) {
    const d = new Vector3(...b).sub(new Vector3(...a))
    const center = new Vector3(...a).addScaledVector(d, 0.5)
    const length = d.length()
    const q = new Quaternion().setFromUnitVectors(up, d.normalize())
    this.add(
      width ? 'leaf' : 'post',
      color,
      center.toArray(),
      [width ?? r, width ? length / 2 : length, r],
      q
    )
  }
  light(color: string, at: Point, r: number, glow = r * 7) {
    this.add('jewel', color, at, [r, r, r])
    this.add(
      'bloom',
      color,
      [at[0], at[1] + r * 0.75, at[2] + r * 0.73],
      [glow, glow, 1],
      [-0.85, 0.13, 0]
    )
  }
}

function Auras({ awake, shade }: { awake: boolean; shade: boolean }) {
  const texture = useMemo(() => halo(), [])
  useEffect(() => () => texture.dispose(), [texture])
  if (shade)
    return <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
  return (
    <meshBasicMaterial
      map={texture}
      blending={AdditiveBlending}
      opacity={awake ? 0.97 : 0.56}
      transparent
      depthWrite={false}
      toneMapped={false}
    />
  )
}

function TrayGeometry() {
  const profile = useMemo(() => {
    const path = new Outline()
    for (let i = 0; i < 4; i++) {
      const a = i * half
      path.absarc(i === 1 || i === 2 ? -0.2 : 0.2, i < 2 ? 2.97 : -2.97, 0.59, a, a + half, false)
    }
    path.closePath()
    return path
  }, [])
  return <extrudeGeometry args={[profile, trayOptions]} />
}

const trayOptions = {
  depth: 0.075,
  bevelSize: 0.027,
  bevelThickness: 0.019,
  bevelSegments: 2,
  curveSegments: 6,
}

function Batch({ shape, parts, awake }: { shape: Shape; parts: Part[]; awake: boolean }) {
  const ref = useRef<InstancedMesh>(null)
  useLayoutEffect(() => {
    const mesh = ref.current!
    parts.forEach(({ matrix, color }, i) => {
      mesh.setMatrixAt(i, matrix)
      mesh.setColorAt(i, color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [parts])
  const metal = shape !== 'leaf' && shape !== 'orb' && shape !== 'enamel' && shape !== 'pool'
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, parts.length]}>
      {(shape === 'box' || shape === 'enamel') && <boxGeometry />}
      {(shape === 'tray' || shape === 'pool') && <TrayGeometry />}
      {shape === 'post' && <cylinderGeometry args={[1, 1, 1, 16]} />}
      {shape === 'orb' && <icosahedronGeometry args={[1, 1]} />}
      {shape === 'leaf' && <icosahedronGeometry args={[1, 0]} />}
      {shape === 'ring' && <torusGeometry args={[1, 0.042, 5, 32]} />}
      {shape === 'arch' && <torusGeometry args={[1, 0.037, 5, 18, Math.PI]} />}
      {shape === 'jewel' && <icosahedronGeometry args={[1, 1]} />}
      {(shape === 'bloom' || shape === 'shade') && <planeGeometry />}
      {shape === 'bloom' || shape === 'shade' ? (
        <Auras awake={awake} shade={shape === 'shade'} />
      ) : shape === 'jewel' ? (
        <meshBasicMaterial color={awake ? '#ffffff' : '#e7dede'} toneMapped={false} />
      ) : (
        <meshStandardMaterial
          roughness={metal ? 0.34 : 0.65}
          metalness={metal ? 0.52 : 0.12}
          flatShading={!metal}
        />
      )}
    </instancedMesh>
  )
}

function Parts({ model, awake }: { model: Model; awake: boolean }) {
  return (
    <>
      {Array.from(model.batches, ([shape, parts]) => (
        <Batch key={shape} shape={shape} parts={parts} awake={awake} />
      ))}
    </>
  )
}

function dais(m: Model, x: number, z: number, radius: number, enamel: string) {
  m.add('shade', '#000009', [x, -0.19, z], [radius * 4.7, radius * 4.7, 1], [-half, 0, 0])
  m.post(iron, [x, -0.28, z], radius, 0.4)
  m.post(brass, [x, -0.19, z], radius + 0.01, 0.06)
  m.post(enamel, [x, -0.06, z], radius * 0.94, 0.1)
  m.ring(gilt, [x, 0, z], radius * 0.86)
  m.ring(brass, [x, 0, z], radius * 0.68)
  for (let i = 0; i < 16; i++) {
    const a = (i * circle) / 16
    m.box(
      i % 4 ? brass : gilt,
      [x + 0.778 * radius * Math.sin(a), 0.003, z + 0.778 * radius * Math.cos(a)],
      0.017,
      0.01,
      radius * (i % 4 ? 0.055 : 0.11),
      [0, a, 0]
    )
  }
}

// Five nesting profiles share one bevel and the same edge bands as the puzzle.
function tray(m: Model, x: number, enamel: string) {
  const rear = x === 0
  const facing: Point = [-half, 0, rear ? half : 0]
  const band = (color: string, y: number, inset: number, depth: number) => {
    m.add(
      'tray',
      color,
      [x, y, rear ? -3.92 : 0],
      [(rear ? 0.49 : 1) - inset, (rear ? 1.19 : 1) - inset * 0.23, depth],
      facing
    )
  }
  band('#71361e', -0.48, 0.056, 1.65)
  band('#f4b664', -0.368, 0, 0.71)
  band(iron, -0.322, 0.039, 0.78)
  band(gilt, -0.274, 0.025, 0.47)
  band(enamel, -0.244, 0.084, 0.34)
}

function railing(m: Model, enamel: string, glow: string) {
  tray(m, 0, enamel)
  m.box(brass, [0, -0.19, -4.06], 8.01, 0.12, 0.13)
  m.box(gilt, [0, -0.2, -3.77], 7.89, 0.035, 0.035)
  for (let i = -3; i <= 3; i++) {
    const x = i * 1.14
    m.add('arch', brass, [x, 0.1, -4.06], [0.56, 0.66, 0.56])
    m.add('arch', enamel, [x, 0.1, -4.06], [0.49, 0.57, 0.49])
    for (const side of [-1, 1]) {
      m.post(enamel, [x + side * 0.54, 0.02, -4.06], 0.06, 0.54)
      m.stem(brass, [x, -0.2, -4.06], [x + side * 0.38, 0.54, -4.06], 0.015)
    }
    m.post(brass, [x, 0.24, -4.06], 0.018, 0.94)
    m.ring(gilt, [x, -0.195, -3.89], 0.086)
    m.ball(brass, [x, -0.186, -3.89], 0.052)
    m.light(glow, [x, 0.69, -4.06], 0.05)
  }
  for (const side of [-1, 1]) {
    const x = side * 4.405
    tray(m, x, enamel)
    for (const edge of [3.71, 5.1]) m.box(brass, [edge * side, -0.204, 0], 0.022, 0.024, 5.98)
    for (let i = -16; i <= 16; i++) {
      m.box(
        i % 4 ? brass : gilt,
        [5.06 * side, -0.202, i * 0.184],
        i % 4 ? 0.054 : 0.11,
        0.027,
        0.02
      )
      if (i % 4 === 0) m.ball(gilt, [5.1 * side, -0.18, i * 0.184], 0.032)
    }
    for (const z of [-3.28, 3.21]) {
      const p = 4.15 * side
      m.ring(brass, [4.58 * side, -0.195, z], 0.19)
      m.ring(gilt, [4.58 * side, -0.195, z], 0.133)
      m.ball(enamel, [4.58 * side, -0.185, z], 0.104)
      dais(m, p, z, 0.42, enamel)
      m.post(brass, [p, 0.2, z], 0.055, 0.47)
      m.post(enamel, [p, 0.21, z], 0.105, 0.28)
      m.ring(gilt, [p, 0.34, z], 0.11)
      m.ring(brass, [p, 0.55, z], 0.22, [0, 0.19, 0])
      m.light(glow, [p, 0.55, z], 0.105, 1.05)
      m.ball(gilt, [p, 0.79, z], 0.043)
    }
  }
}

function flower(m: Model, x: number, y: number, z: number, r: number, pink: boolean) {
  for (let j = 0; j < 6; j++) {
    const a = (j * circle) / 6 + 0.3
    m.stem(
      pink ? (j % 2 ? '#e16e8e' : '#ffc7a8') : j % 2 ? '#76db90' : '#ffec9e',
      [x, y, z],
      [x + r * Math.cos(a), y + 0.085, z + r * Math.sin(a)],
      r * 0.18,
      r * 0.3
    )
  }
  m.light('#ffdf7d', [x, y + 0.075, z], r * 0.22, r * 2)
}

// The glasshouse has twin brass cloches, each rib drawn as a separate hoop.
function glasshouse(m: Model, moving: Assembly[], x: number, z: number, rand: () => number) {
  dais(m, x, z, 0.8, '#0c463e')
  for (let i = 0; i < 5; i++) {
    const a = (i * Math.PI) / 5
    m.add('arch', brass, [x, 0.69, z], [0.72, 0.72, 0.72], [0, a, 0])
    for (const s of [-1, 1])
      m.post(brass, [x + 0.72 * s * Math.cos(a), 0.35, z - 0.72 * s * Math.sin(a)], 0.018, 0.7)
  }
  m.ring(gilt, [x, 0.7, z], 0.72)
  m.ring(gilt, [x, 1.31, z], 0.37)
  m.post(brass, [x, 1.44, z], 0.1, 0.17)
  m.light('#a6ffca', [x, 1.56, z], 0.08)
  const plant = new Model()
  moving.push({ parts: plant, at: [x, 0, z], motion: 'canopy' })
  plant.post('#a8bf62', [0, 0.5, 0], 0.024, 1)
  for (let i = 0; i < 19; i++) {
    const y = i * 0.044
    const a = i * 2.4
    const radius = 0.59 - y * 0.41
    const tip: Point = [radius * Math.cos(a), y + 0.25 + rand() * 0.19, radius * Math.sin(a)]
    plant.stem(['#126657', '#43bd82', '#6ec66f'][i % 3], [0, y, 0], tip, 0.084, 0.16)
    plant.stem('#d6d584', [0, y + 0.045, 0], [tip[0], tip[1] + 0.05, tip[2]], 0.012)
  }
  flower(plant, 0, 1.09, 0, 0.23, false)
}

function wheel(m: Model, moving: Assembly[], x: number, z: number) {
  const rotor = new Model()
  moving.push({ parts: rotor, at: [x, 0.56, z], motion: 'wheel' })
  for (const side of [-1, 1]) {
    const d = side * 0.27
    rotor.ring(brass, [0, 0, d], 0.72, [0, 0, 0])
    rotor.ring(gilt, [0, 0, d], 0.59, [0, 0, 0])
    for (let j = 0; j < 12; j++) {
      const a = (j * circle) / 12,
        dx = Math.cos(a),
        dy = Math.sin(a)
      rotor.stem(brass, [0, 0, d], [dx * 0.78, dy * 0.78, d], 0.03)
      rotor.ball(gilt, [dx * 0.68, dy * 0.68, d + 0.025], 0.045)
      if (side === 1)
        rotor.box(j % 2 ? '#29869e' : '#215274', [dx * 0.75, dy * 0.75, 0], 0.18, 0.075, 0.64, [
          0,
          0,
          a + 0.35,
        ])
    }
    for (const s of [-1, 1])
      m.stem(bronze, [x + s * 0.36, -0.32, z + side * 0.4], [x, 0.56, z + side * 0.4], 0.058)
  }
  m.post(brass, [x, 0.56, z], 0.1, 0.97, horizontal)
  m.light('#6eeaff', [x, 0.56, z + 0.49], 0.08)
}

function forge(m: Model, moving: Assembly[], x: number, z: number, h: number, rand: () => number) {
  dais(m, x, z, 0.63, '#642639')
  m.post(iron, [x, h / 2, z], 0.42, h)
  for (let i = 0; i < 10; i++) {
    const a = (i * circle) / 10
    m.box(
      i % 2 ? '#723637' : '#954133',
      [x + 0.42 * Math.sin(a), h * 0.52, z + 0.42 * Math.cos(a)],
      0.215,
      h * 0.85,
      0.072,
      [0, a, 0]
    )
    m.add(
      'jewel',
      '#ff7443',
      [x + 0.43 * Math.sin(a + 0.31), h * 0.52, z + 0.43 * Math.cos(a + 0.31)],
      [0.024, h * 0.36, 0.024]
    )
  }
  for (const y of [0.16, 0.26, 0.77, 0.94]) m.post(brass, [x, h * y, z], 0.49, 0.043)
  m.post(bronze, [x, h, z], 0.47, 0.15)
  m.ring(gilt, [x, h + 0.08, z], 0.44)
  m.post(iron, [x, h + 0.08, z], 0.37, 0.04)
  m.light('#ff592e', [x, h + 0.09, z], 0.315, 1.95)
  m.light('#ffec85', [x, h + 0.29, z], 0.155, 1)
  const fire = new Model()
  moving.push({ parts: fire, at: [x, h + 0.32, z], motion: 'embers' })
  for (let i = 0; i < 14; i++) {
    const a = i * 2.4
    fire.add(
      'jewel',
      i % 3 ? '#ff7648' : '#ffdb75',
      [Math.cos(a) * rand() * 0.28, rand() * 0.58, Math.sin(a) * rand() * 0.29],
      [0.014, 0.035, 0.014]
    )
  }
}

function armillary(m: Model, moving: Assembly[], x: number, z: number) {
  dais(m, x, z, 0.73, '#392555')
  m.post(brass, [x, 0.39, z], 0.08, 0.78)
  m.ring(gilt, [x, 0.78, z], 0.82, [0.32, 0, 0.6])
  m.ring(brass, [x, 0.78, z], 0.78, [0.1, 1.1, 0])
  m.ball('#935cc1', [x, 0.78, z], 0.35)
  m.ring(gilt, [x, 0.78, z], 0.46, [2.12, 0.38, 0])
  m.ring(brass, [x, 0.78, z], 0.53, [2.12, 0.38, 0])
  const moons = new Model()
  moving.push({ parts: moons, at: [x, 0.78, z], motion: 'orbit' })
  for (let i = 0; i < 3; i++) {
    const y = i * 0.36 - 0.34
    const a = (i * circle) / 3,
      r = 0.71 - 0.1 * Math.abs(i - 1)
    moons.ring(brass, [0, y, 0], r)
    moons.light(['#c5b6ff', '#ffd9ad', '#fd9ef5'][i], [Math.cos(a) * r, y, Math.sin(a) * r], 0.106)
  }
}

function cherry(m: Model, moving: Assembly[], x: number, z: number, rand: () => number) {
  dais(m, x, z, 0.76, '#592e50')
  const tree = new Model()
  moving.push({ parts: tree, at: [x, 0, z], motion: 'canopy' })
  tree.stem(bronze, [0, 0, 0], [0.1, 0.48, 0], 0.115)
  tree.stem(bronze, [0.1, 0.48, 0], [-0.14, 1, 0], 0.085)
  for (let i = 0; i < 8; i++) {
    const a = i * 2.4
    const y = i * 0.11 + 0.64
    const r = 0.63 - i * 0.056
    const tx = Math.cos(a) * r,
      tz = Math.sin(a) * r
    tree.stem('#894748', [0.1 - i * 0.033, 0.43 + i * 0.068, 0], [tx, y, tz], 0.047)
    tree.stem(brass, [tx, y, tz], [tx, y + 0.25, tz], 0.023)
    for (let k = 0; k < 7; k++) {
      const b = k * 2.4
      const size = 0.14 + rand() * 0.094
      tree.add(
        'orb',
        ['#8a3259', '#bd5272', '#e47084', '#ffa488'][k % 4],
        [tx + 0.19 * Math.cos(b), y + rand() * 0.23, tz + 0.19 * Math.sin(b)],
        [size, size * 0.78, size]
      )
    }
    flower(tree, tx, y + 0.31, tz, 0.2, true)
  }
}

// The threshold sits just behind the numbered flower. The socket remains the
// physical end of the ray and keeps its projected marker at every camera angle.
function observatoryGate(m: Model, x: number, z: number, lit: boolean) {
  const glow = lit ? '#fff3a3' : '#7be5d4'
  const enamel = lit ? '#237970' : '#092b42'
  const height = 1.17
  const r = 0.71
  m.add('enamel', enamel, [x, height / 2, z], [1.4, height, 0.09])
  // Two steps catch the reflected light at the base of the door.
  m.box(bronze, [x, 0.04, z + 0.08], 1.82, 0.08, 0.3)
  m.box(gilt, [x, 0.084, z + 0.08], 1.82, 0.02, 0.3)
  m.box('#1b5554', [x, 0.13, z + 0.06], 1.62, 0.08, 0.2)
  m.box(gilt, [x, 0.18, z + 0.06], 1.62, 0.018, 0.2)
  for (let i = -2; i <= 2; i++) {
    m.light(glow, [x + i * 0.217, 0.34 + 0.057 * Math.abs(i), z + 0.052], lit ? 0.041 : 0.019)
  }
  m.post(enamel, [x, height, z], 0.701, 0.09, horizontal)
  for (const side of [-1, 1]) {
    const column = x + side * r
    m.post(brass, [column, height / 2, z], 0.084, height)
    m.post(gilt, [column - side * 0.095, height / 2, z + 0.045], 0.021, height)
    for (const y of [0.08, 0.21, height - 0.076, height]) {
      m.post(y === 0.08 ? bronze : gilt, [column, y, z], 0.121, 0.052)
    }
    m.light(glow, [column, height, z + 0.06], 0.054, 0.46)
    for (let j = 0; j < 6; j++) {
      const a = j * 2.39
      const px = x + side * 0.89
      m.stem(
        j % 2 ? '#24ac82' : '#0d695d',
        [px, 0, z],
        [px + 0.36 * Math.sin(a), 0.36 + j * 0.096, z + 0.37 * Math.cos(a)],
        0.063,
        0.11
      )
    }
  }
  for (const radius of [0.604, 0.69, 0.727, 0.76]) {
    m.add('arch', radius < 0.7 ? gilt : brass, [x, height, z + 0.052], [radius, radius, radius])
  }
  for (let i = 1; i < 10; i++) {
    const a = (i * Math.PI) / 10
    m.ball(gilt, [x + r * Math.cos(a), height + r * Math.sin(a), z + 0.09], 0.03)
  }
  for (let i = 0; i < 6; i++) {
    const a = (i * circle) / 6
    if (lit) m.light(glow, [x + 0.474 * Math.cos(a), 1.055 + 0.474 * Math.sin(a), z + 0.092], 0.041)
    m.ring(
      lit ? gilt : brass,
      [x + 0.241 * Math.cos(a), 1.055 + 0.241 * Math.sin(a), z + 0.073],
      0.241,
      [0, 0, 0]
    )
  }
  m.ring(gilt, [x, 1.055, z + 0.064], 0.509, [0, 0, 0])
  m.light(glow, [x, 1.055, z + 0.13], lit ? 0.14 : 0.066, lit ? 1.54 : 0.45)
  m.light(glow, [x, height + 0.74, z + 0.095], 0.083, lit ? 1.08 : 0.7)
}

function buildScenery(id: string) {
  const [enamel, glow] = themes[id]
  const fixed = new Model()
  const moving: Assembly[] = []
  const rand = sequence(349)
  railing(fixed, enamel, glow)
  for (const side of [-1, 1]) {
    const x = side * 4.47,
      z = side * -1.26
    if (id === 'observatory') {
      dais(fixed, x, z, 0.68, enamel)
      fixed.post(brass, [x, 0.51, z], 0.042, 1.02)
      fixed.ring(gilt, [x, 0.97, z], 0.69, [0.31, 0, 0.12])
      fixed.ring(brass, [x, 0.97, z], 0.58, [0.31, 0.21, 0.67])
      fixed.light('#ffdc7c', [x, 0.97, z], 0.205, 2.05)
      const moons = new Model()
      moons.ring(gilt, [0, 0, 0], 0.47, [1.7, 0.26, 0.47])
      moons.ball('#34abaf', [0, 0.07, 0.46], 0.105)
      moving.push({ parts: moons, at: [x, 0.97, z], motion: 'orbit' })
    }
    if (id === 'glasshouse') glasshouse(fixed, moving, x, z, rand)
    if (id === 'garden') cherry(fixed, moving, x, z, rand)
    if (id === 'orrery') armillary(fixed, moving, x, z)
    if (id === 'tide') wheel(fixed, moving, x, z)
    if (id === 'kiln') {
      forge(fixed, moving, x, z, 1.16, rand)
      forge(fixed, moving, x, -z, 0.58, rand)
    }
    if (id === 'glasshouse' || id === 'garden' || id === 'observatory') {
      for (let i = 0; i < 10; i++) {
        const px = x + rand() * 0.45 - 0.23,
          pz = -2.65 + i * 0.58
        if (Math.abs(pz - z) < 0.7) continue
        for (let j = 0; j < 10; j++) {
          const a = j * 2.4
          const h = rand() * 0.62 + 0.25
          fixed.stem(
            ['#136559', '#228474', '#58975c', '#9eb857'][j % 4],
            [px, -0.2, pz],
            [px + 0.52 * Math.cos(a), h - 0.2, pz + 0.48 * Math.sin(a)],
            0.09,
            0.143
          )
        }
        fixed.add('shade', '#000009', [px, -0.19, pz], [1.52, 1.52, 1], [-half, 0, 0])
        const fy = 0.28 + rand() * 0.31
        fixed.stem('#76ad62', [px, -0.16, pz], [px, fy, pz], 0.017)
        flower(fixed, px, fy, pz, 0.13 + 0.14 * rand(), id === 'garden')
      }
    } else if (id === 'tide') {
      fixed.add('tray', brass, [x, -0.23, 0], [0.83, 0.906, 1.45], [-half, 0, 0])
      fixed.add('pool', '#0c587b', [x, -0.118, 0], [0.77, 0.891, 0.36], [-half, 0, 0])
      for (const offset of [-1, 1]) {
        fixed.box(gilt, [x + offset * 0.634, -0.099, 0], 0.028, 0.051, 5.43)
        fixed.add('shade', '#000009', [x, -0.078, z * offset], [2.1, 2.1, 1], [-half, 0, 0])
      }
      const ripples = new Model()
      moving.push({ parts: ripples, at: [x, -0.065, 0], motion: 'tide' })
      for (let i = 0; i < 62; i++) {
        ripples.add(
          'enamel',
          i % 5 ? '#167b9b' : '#9deef4',
          [rand() * 1.02 - 0.51, rand() * 0.018, rand() * 5.7 - 2.85],
          [0.055 + rand() * 0.24, 0.025, 0.026]
        )
      }
      dais(fixed, x, -z, 0.51, enamel)
      fixed.post(enamel, [x, 0.53, -z], 0.25, 1.09)
      for (let j = 0; j < 4; j++) fixed.post(brass, [x, 0.1 + 0.3 * j, -z], 0.29, 0.055)
      fixed.light('#ffefb8', [x, 1.18, -z], 0.2, 1.65)
      fixed.post(brass, [x, 1.49, -z], 0.3, 0.082)
      for (const s of [-1, 1]) fixed.post(brass, [x + s * 0.21, 1.26, -z], 0.032, 0.47)
      fixed.ball(bronze, [x, 1.53, -z], 0.212)
    } else if (id === 'orrery') {
      dais(fixed, x, -z, 0.62, enamel)
      fixed.post(brass, [x, 0.34, -z], 0.045, 0.73)
      fixed.ball('#5072a5', [x, 0.71, -z], 0.39)
      for (const r of [0.5, 0.54, 0.62]) fixed.ring(gilt, [x, 0.71, -z], r, [1.166, -0.39, 0])
      fixed.light(glow, [x, 0.96, -z + 0.3], 0.043, 0.95)
    } else if (id === 'kiln') {
      for (const depth of [-2.78, 2.78]) {
        fixed.box(iron, [x, -0.19, depth], 1.29, 0.47, 0.29)
        fixed.box(brass, [x, 0.04, depth], 1.26, 0.061, 0.22)
      }
      for (let i = 0; i < 4; i++) {
        const p = x + (i - 1.5) * 0.31
        fixed.stem(i % 2 ? brass : bronze, [p, -0.07, -2.78], [p, -0.07, 2.78], 0.115)
        for (const depth of [-2.45, -0.3, 0.3, 2.45])
          fixed.post(gilt, [p, -0.07, depth], 0.133, 0.06, horizontal)
      }
    }
  }
  return { fixed, moving }
}

type SceneryProps = { room: Chamber; awake: boolean; entered: boolean; active: boolean }

export function ChamberScenery({ room, awake, entered, active }: SceneryProps) {
  const model = useMemo(() => buildScenery(room.id), [room.id])
  const moving = useRef<Group>(null)
  const time = useRef(0)
  const lit = awake || entered
  const gate = useMemo(() => {
    if (room.id !== 'observatory' || entered) return null
    const target = room.targets[0]
    const parts = new Model()
    observatoryGate(parts, target.x - 3, target.y - 3 - 0.52, awake)
    // The old lantern's iron handle frames the common projector. Its opening
    // faces the first mirror, leaving the entire flight of the ray visible.
    const x = room.source.x - 3,
      z = room.source.y - 3
    parts.ring(gilt, [x, 0.07, z], 0.475)
    parts.add('arch', gilt, [x, 0.27, z], [0.442, 0.644, 0.47], [0, half, 0])
    for (const sign of [-1, 1]) {
      parts.post(brass, [x, 0.173, z + sign * 0.442], 0.034, 0.22)
    }
    parts.light('#ffce73', [x, 0.92, z], 0.059, 0.7)
    return parts
  }, [room, entered, awake])
  useFrame((_, delta) => {
    if (!active || !moving.current) return
    const step = Math.min(delta, 0.06)
    time.current += step
    model.moving.forEach(({ at, motion }, i) => {
      const part = moving.current!.children[i]
      const t = time.current + i * 2.4
      if (motion === 'orbit') part.rotation.y += step * (lit ? 0.84 : 0.14)
      if (motion === 'wheel' && lit) part.rotation.z -= step * 0.95
      if (motion === 'canopy') part.rotation.z = Math.sin(t) * (lit ? 0.085 : 0.026)
      if (motion === 'embers') {
        part.rotation.y += step * 0.5
        part.scale.y = 0.82 + 0.21 * Math.sin(t * 4) + (lit ? 0.24 : 0)
      }
      if (motion === 'tide') part.position.z = at[2] + Math.sin(t) * 0.09
    })
  })
  return (
    <group>
      <Parts model={model.fixed} awake={lit} />
      {gate && <Parts model={gate} awake={lit} />}
      <group ref={moving}>
        {model.moving.map(({ at, parts }, i) => (
          <group position={at} key={i}>
            <Parts model={parts} awake={lit} />
          </group>
        ))}
      </group>
    </group>
  )
}
