'use client'

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Group,
  MeshStandardMaterial,
  OctahedronGeometry,
  SphereGeometry,
  TorusGeometry,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Chamber, Trace } from './chambers'
import { halo } from './observatory-paint'

const gold = '#ffce78'
const brass = '#cf8139'
const copper = '#884822'
const enamel = '#11273d'
const tau = Math.PI * 2
const halfPi = Math.PI / 2
const headings = { right: 0, up: halfPi, left: Math.PI, down: -halfPi }

// A single vertex-colored mesh for each rigid assembly, including its tiny fittings.
function assembly() {
  const parts: BufferGeometry[] = []
  function add(piece: BufferGeometry, paint: string) {
    const geometry = piece.index ? piece.toNonIndexed() : piece
    if (!geometry.hasAttribute('color')) {
      const color = new Color(paint)
      const colors = new Float32Array(geometry.getAttribute('position').count * 3)
      for (let i = 0; i < colors.length; i += 3) color.toArray(colors, i)
      geometry.setAttribute('color', new BufferAttribute(colors, 3))
    }
    parts.push(geometry)
  }
  return { add, finish: () => mergeGeometries(parts) }
}

const drum = (r: number, y: number, h: number, bottom = r, sides = 32) =>
  new CylinderGeometry(r, bottom, h, sides).translate(0, y, 0)
const rim = (r: number, y: number, width: number) =>
  new TorusGeometry(r, width, 6, 36).rotateX(halfPi).translate(0, y, 0)

function pedestal(split: boolean) {
  const { add, finish } = assembly()
  add(drum(0.367, 0.046, 0.077, 0.385), copper)
  add(drum(0.348, 0.093, 0.05, 0.368), split ? '#7d3fbe' : enamel)
  add(rim(0.37, 0.075, 0.018), split ? '#cd97ff' : brass)
  add(rim(0.347, 0.119, 0.015), split ? '#f1c8ff' : gold)
  add(rim(0.261, 0.119, 0.009), split ? '#bc7bff' : brass)
  for (let i = 0; i < 24; i++) {
    const tick = i % 3 === 0
    add(
      new BoxGeometry(tick ? 0.029 : 0.016, 0.014, tick ? 0.054 : 0.027)
        .translate(0, 0.12, 0.303)
        .rotateY((i * tau) / 24),
      tick ? '#ffe7ae' : brass
    )
  }
  return finish()
}

function mounting(split: boolean) {
  const { add, finish } = assembly()
  const metal = split ? '#d3aaff' : gold
  add(new BoxGeometry(0.64, 0.055, 0.135).translate(0, 0.218, 0), copper)
  for (const sign of [-1, 1]) {
    const end = sign * 0.32
    add(drum(0.06, 0.305, 0.41, 0.058, 8).translate(end, 0, 0), brass)
    for (const y of [0.177, 0.248, 0.503])
      add(drum(0.075, y, 0.035, 0.075, 10).translate(end, 0, 0), metal)
    add(new SphereGeometry(0.055, 10, 6).translate(end, 0.534, 0), metal)
    add(new BoxGeometry(0.59, 0.021, 0.022).translate(0, 0.519, sign * 0.081), metal)
  }
  return finish()
}

// Polished bevels carry a bright line across the top at every camera angle.
// The splitters have two opposed prisms with a narrow gap along the beam axis.
function optics(split: boolean) {
  const { add, finish } = assembly()
  const edge = split ? '#f3beff' : '#edffff'
  const mid = split ? '#bc6bff' : '#81d8ff'
  const deep = split ? '#7632be' : '#29749d'
  if (split) {
    for (const sign of [-1, 1]) {
      const prism = new CylinderGeometry(0.152, 0.065, 0.254, 4)
        .rotateZ(-sign * halfPi)
        .translate(0.163 * sign, 0.385, 0)
      add(prism, mid)
      add(
        new OctahedronGeometry(0.117).scale(1.24, 0.83, 1).translate(sign * 0.176, 0.474, 0),
        deep
      )
      add(new OctahedronGeometry(0.07).scale(1, 0.5, 0.62).translate(sign * 0.17, 0.55, 0), edge)
    }
  } else {
    const face = new BoxGeometry(0.564, 0.28, 0.147)
    const vertices = face.getAttribute('position')
    const colors = new Float32Array(vertices.count * 3)
    for (let i = 0; i < vertices.count; i++)
      new Color(vertices.getY(i) > 0 ? mid : deep).toArray(colors, i * 3)
    face.setAttribute('color', new BufferAttribute(colors, 3))
    add(face.translate(0, 0.38, 0), deep)
    add(new BoxGeometry(0.57, 0.035, 0.16).translate(0, 0.52, 0), mid)
    add(new BoxGeometry(0.54, 0.012, 0.024).translate(0, 0.539, -0.059), edge)
    for (const x of [-0.142, -0.056, 0.19]) {
      add(
        new BoxGeometry(x === -0.142 ? 0.072 : 0.022, 0.011, 0.18)
          .rotateY(-0.47)
          .translate(x, 0.54, 0),
        edge
      )
    }
  }
  return finish()
}

function aperture() {
  const { add, finish } = assembly()
  for (let i = 0; i < 4; i++) {
    for (const sign of [-1, 1]) {
      add(
        new BoxGeometry(0.12, 0.018, 0.032)
          .rotateY(sign * 0.785)
          .translate(0.037 * sign, 0.128, 0.189)
          .rotateY(i * halfPi + 0.785),
        '#ffda94'
      )
    }
  }
  return finish()
}

function projector() {
  const { add, finish } = assembly()
  add(drum(0.135, 0.218, 0.22, 0.192, 12), brass)
  add(
    new CylinderGeometry(0.169, 0.16, 0.43, 24).rotateZ(-halfPi).translate(-0.09, 0.38, 0),
    copper
  )
  for (let i = 0; i < 4; i++) {
    add(
      new CylinderGeometry(0.184, 0.184, 0.035, 24)
        .rotateZ(-halfPi)
        .translate(-0.286 + 0.079 * i, 0.38, 0),
      i === 0 ? gold : brass
    )
  }
  add(
    new CylinderGeometry(0.235, 0.155, 0.186, 24).rotateZ(-halfPi).translate(0.116, 0.38, 0),
    brass
  )
  add(new TorusGeometry(0.227, 0.026, 8, 28).rotateY(halfPi).translate(0.21, 0.38, 0), gold)
  add(new SphereGeometry(0.116, 16, 8).scale(0.54, 1, 1).translate(-0.31, 0.38, 0), gold)
  return finish()
}

function calyx() {
  const { add, finish } = assembly()
  add(drum(0.219, 0.215, 0.2, 0.153, 16), copper)
  add(rim(0.219, 0.312, 0.027), gold)
  add(drum(0.2, 0.316, 0.014), enamel)
  add(rim(0.152, 0.324, 0.01), brass)
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6
    add(
      new OctahedronGeometry(0.145)
        .scale(0.81, 0.51, 1.24)
        .rotateX(-0.44)
        .translate(0, 0.261, 0.26)
        .rotateY(a),
      gold
    )
    add(
      new OctahedronGeometry(0.125)
        .scale(0.75, 0.43, 1.1)
        .rotateX(-0.44)
        .translate(0, 0.289, 0.26)
        .rotateY(a),
      '#25516b'
    )
  }
  return finish()
}

function workshop() {
  return {
    light: halo(),
    metal: new MeshStandardMaterial({ vertexColors: true, metalness: 0.55, roughness: 0.33 }),
    base: pedestal(false),
    violet: pedestal(true),
    mount: mounting(false),
    fork: mounting(true),
    glass: optics(false),
    prism: optics(true),
    open: aperture(),
    lamp: projector(),
    flower: calyx(),
  }
}
type Kit = ReturnType<typeof workshop>

function Foot({ kit, split = false }: { kit: Kit; split?: boolean }) {
  return (
    <>
      <mesh position={[0.04, 0.009, -0.042]} rotation={[-halfPi, 0, 0]}>
        <planeGeometry args={[1.54, 1.54]} />
        <meshBasicMaterial map={kit.light} color="#000309" transparent depthWrite={false} />
      </mesh>
      <mesh geometry={split ? kit.violet : kit.base} material={kit.metal} />
    </>
  )
}

function Glow({ kit, size, x = 0 }: { kit: Kit; size: number; x?: number }) {
  return (
    <sprite position={[x, 0.38, 0]} scale={size} renderOrder={5}>
      <spriteMaterial
        map={kit.light}
        color="#ffad2c"
        opacity={size < 1 ? 0.5 : 0.9}
        transparent
        depthTest={false}
        depthWrite={false}
        blending={AdditiveBlending}
        toneMapped={false}
      />
    </sprite>
  )
}

function Lens({
  kit,
  split,
  turn,
  active,
  lit,
  selected,
}: {
  kit: Kit
  split: boolean
  turn: number
  active: boolean
  lit: boolean
  selected: boolean
}) {
  const rotor = useRef<Group>(null)
  const angle = turn === 1 ? -Math.PI / 4 : Math.PI / 4
  const height = turn === 2 ? 0.001 : 1
  const pose = useRef({ angle, height })
  useFrame((_, delta) => {
    const group = rotor.current
    if (!group) return
    const p = pose.current
    const weight = active ? 1 - Math.exp(-delta * 26) : 1
    p.angle += (angle - p.angle) * weight
    p.height += (height - p.height) * weight
    group.rotation.y = p.angle
    group.scale.y = p.height
    group.position.y = 0.115 * (1 - p.height)
    group.visible = p.height > 0.012
  })
  return (
    <>
      <Foot kit={kit} split={split} />
      {selected && (
        <mesh position={[0, 0.038, 0]} rotation={[-halfPi, 0, 0]}>
          <ringGeometry args={[0.413, 0.444, 48]} />
          <meshBasicMaterial color="#fff7c9" toneMapped={false} />
        </mesh>
      )}
      {turn === 2 && (
        <mesh geometry={kit.open}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      )}
      <group ref={rotor}>
        <mesh geometry={split ? kit.fork : kit.mount} material={kit.metal} />
        <mesh geometry={split ? kit.prism : kit.glass}>
          <meshBasicMaterial vertexColors toneMapped={false} />
        </mesh>
      </group>
      {lit && <Glow kit={kit} size={0.89} />}
    </>
  )
}

function Receiver({ kit, lit, active }: { kit: Kit; lit: boolean; active: boolean }) {
  const petals = useRef<Group>(null)
  const extension = useRef(lit ? 1 : 0)
  useFrame((_, delta) => {
    if (!petals.current) return
    extension.current +=
      ((lit ? 1 : 0) - extension.current) * (active ? 1 - Math.exp(-delta * 10) : 1)
    const k = extension.current
    petals.current.rotation.y = (k * tau) / 6
    petals.current.scale.set(1 + 0.11 * k, 1 + 0.17 * k, 1 + 0.11 * k)
  })
  return (
    <>
      <Foot kit={kit} />
      <group ref={petals}>
        <mesh geometry={kit.flower} material={kit.metal} />
        {lit && (
          <mesh position={[0, 0.348, 0]} scale={[1, 0.53, 1]}>
            <sphereGeometry args={[0.197, 24, 12]} />
            <meshBasicMaterial color="#fff6bc" toneMapped={false} />
          </mesh>
        )}
      </group>
      {lit && <Glow kit={kit} size={1.8} />}
    </>
  )
}

export function ChamberInstruments({
  room,
  turns,
  trace,
  selected,
  active,
}: {
  room: Chamber
  turns: number[]
  trace: Trace
  selected: number | null
  active: boolean
}) {
  const kit = useMemo(() => workshop(), [])
  useEffect(() => () => Object.values(kit).forEach((item) => item.dispose()), [kit])
  const { source } = room
  return (
    <group>
      <group
        position={[source.x - 3, 0, source.y - 3]}
        rotation={[0, headings[source.direction], 0]}
      >
        <Foot kit={kit} />
        <mesh geometry={kit.lamp} material={kit.metal} />
        <mesh position={[0.224, 0.38, 0]} scale={[0.48, 1, 1]}>
          <sphereGeometry args={[0.221, 24, 12]} />
          <meshBasicMaterial color="#fff9c5" toneMapped={false} />
        </mesh>
        <Glow kit={kit} size={1.82} x={0.32} />
      </group>
      {room.targets.map(({ x, y }, i) => (
        <group key={i} position={[x - 3, 0, y - 3]}>
          <Receiver kit={kit} lit={trace.lit.includes(i)} active={active} />
        </group>
      ))}
      {room.instruments.map(({ id, x, y, kind }, i) => (
        <group key={id} position={[x - 3, 0, y - 3]}>
          <Lens
            kit={kit}
            turn={turns[i]}
            split={kind === 'splitter'}
            active={active}
            selected={selected === i}
            lit={trace.segments.some(({ to }) => x === to.x && y === to.y)}
          />
        </group>
      ))}
    </group>
  )
}
