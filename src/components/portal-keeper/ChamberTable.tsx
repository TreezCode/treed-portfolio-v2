import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  EquirectangularReflectionMapping,
  ShaderMaterial,
  Shape,
  SRGBColorSpace,
} from 'three'
import { paintChamber } from './chamber-paint'
import { beltPath, pos } from './chamber-layout'
import type { Chamber, Trace } from './chambers'

function surface(width: number, height: number) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d')!
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { c, texture }
}

// A small wrap of softboxes for the brass, glass and polished edges. It never
// appears in the sky. The renderer convolves this once for the PBR materials.
function studio() {
  const { c, texture } = surface(256, 128)
  const gradient = c.createLinearGradient(0, 0, 0, 128)
  gradient.addColorStop(0, '#adbede')
  gradient.addColorStop(0.43, '#445977')
  gradient.addColorStop(0.55, '#312842')
  gradient.addColorStop(1, '#917059')
  c.fillStyle = gradient
  c.fillRect(0, 0, 256, 128)
  for (const x of [12, 78, 125, 190, 220]) {
    c.fillStyle = x % 3 ? '#fff3c9' : '#bce7ff'
    c.fillRect(x, 28, x === 78 ? 35 : 14, 42)
  }
  texture.mapping = EquirectangularReflectionMapping
  return texture
}

export function ChamberSky({ room }: { room: Chamber }) {
  const size = useThree((state) => state.size)
  const environment = useMemo(() => studio(), [])
  const sky = useMemo(() => {
    const { c, texture } = surface(1728, 960)
    paintChamber(c, room.id, 'sky')
    return texture
  }, [room])
  useEffect(
    () => () => {
      environment.dispose()
      sky.dispose()
    },
    [environment, sky]
  )
  const ratio = size.width / size.height / 1.8
  return (
    <>
      <primitive object={environment} attach="environment" />
      <primitive
        object={sky}
        attach="background"
        repeat={[Math.min(1, ratio), Math.min(1, 1 / ratio)]}
        offset={[(1 - Math.min(1, ratio)) / 2, (1 - Math.min(1, 1 / ratio)) / 2]}
      />
    </>
  )
}

function outline(radius: number) {
  const shape = new Shape()
  const span = 2.93
  const r = radius - span
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    shape.absarc(
      i === 1 || i === 2 ? -span : span,
      i > 1 ? -span : span,
      r,
      a,
      a + Math.PI / 2,
      false
    )
  }
  shape.closePath()
  return shape
}

function Slab({
  radius,
  y,
  depth,
  color,
  bevel,
}: {
  radius: number
  y: number
  depth: number
  color: string
  bevel: number
}) {
  const shape = useMemo(() => outline(radius), [radius])
  const options = useMemo(
    () => ({ depth, bevelSegments: 3, bevelSize: bevel, bevelThickness: bevel, curveSegments: 9 }),
    [depth, bevel]
  )
  return (
    <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <extrudeGeometry args={[shape, options]} />
      <meshStandardMaterial color={color} metalness={0.68} roughness={0.31} />
    </mesh>
  )
}

function enamel(room: Chamber, entered: boolean) {
  const { c, texture } = surface(1216, 1216)
  paintChamber(c, room.id, 'plate')
  c.scale(1.6, 1.6)
  // Contact shadows under all fixtures stay put when the player turns a dial.
  for (const point of entered
    ? [{ x: 3, y: 3 }]
    : [...room.instruments, ...room.targets, room.source]) {
    c.save()
    c.translate(pos(point.x), pos(point.y))
    if (entered) c.scale(4.5, 4.5)
    c.scale(1.1, 1)
    const shade = c.createRadialGradient(0, 0, 12, 6, -3, 56)
    shade.addColorStop(0, '#010516fa')
    shade.addColorStop(0.5, '#01020ecc')
    shade.addColorStop(1, '#02041700')
    c.fillStyle = shade
    c.fillRect(-64, -64, 128, 128)
    c.restore()
  }
  texture.repeat.set(1 / 7.6, 1 / 7.6)
  texture.offset.set(0.5, 0.5)
  texture.anisotropy = 4
  return texture
}

function drive(room: Chamber, selected: number | null) {
  const { c, texture } = surface(1140, 1140)
  c.scale(1.5, 1.5)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  room.instruments.forEach((from, i) => {
    for (const id of from.links) {
      const to = room.instruments.find((p) => p.id === id)!
      const { d, x, y, angle } = beltPath(room.id, from, to)
      const path = new Path2D(d)
      const ink = selected === i ? '#d8ffff' : '#69edfb'
      c.save()
      c.strokeStyle = '#04182cec'
      c.lineWidth = 8
      c.stroke(path)
      c.setLineDash([7, 7])
      c.lineWidth = selected === i ? 5.5 : 3.8
      c.strokeStyle = ink
      c.stroke(path)
      c.setLineDash([])
      c.translate(x, y)
      c.rotate((angle * Math.PI) / 180)
      const arrow = new Path2D('M-14 -14 14 0 -14 14 -8 0Z')
      c.strokeStyle = '#031428'
      c.lineWidth = 6
      c.stroke(arrow)
      c.fillStyle = ink
      c.fill(arrow)
      c.restore()
    }
  })
  return texture
}

function Linkage({ room, selected }: { room: Chamber; selected: number | null }) {
  const links = useMemo(() => drive(room, selected), [room, selected])
  useEffect(() => () => links.dispose(), [links])
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.009, 0]}>
      <planeGeometry args={[7.6, 7.6]} />
      <meshBasicMaterial map={links} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}

export function ChamberTable({
  room,
  entered,
  selected,
}: {
  room: Chamber
  entered: boolean
  selected: number | null
}) {
  const top = useMemo(() => outline(3.62), [])
  const texture = useMemo(() => enamel(room, entered), [room, entered])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <>
      <Slab radius={3.48} y={-0.46} depth={0.13} bevel={0.055} color="#6d381f" />
      <Slab radius={3.595} y={-0.35} depth={0.04} bevel={0.033} color="#f4b664" />
      <Slab radius={3.545} y={-0.27} depth={0.14} bevel={0.034} color="#193041" />
      <Slab radius={3.57} y={-0.204} depth={0.015} bevel={0.013} color="#d28a46" />
      <Slab radius={3.635} y={-0.094} depth={0.054} bevel={0.033} color="#ffcc79" />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <shapeGeometry args={[top, 12]} />
        <meshStandardMaterial map={texture} metalness={0.14} roughness={0.68} />
      </mesh>
      {!entered && room.instruments.some((p) => p.links.length > 0) && (
        <Linkage room={room} selected={selected} />
      )}
    </>
  )
}

// Every branch is part of one draw. One strip carries the ray, another casts
// its light onto the enamel below. Both follow the simulation's exact stops.
function strands(segments: Trace['segments']) {
  const geometry = new BufferGeometry()
  const vertices: number[] = [],
    coords: number[] = [],
    triangles: number[] = []
  for (const { from, to } of segments) {
    const dx = to.x - from.x,
      dz = to.y - from.y
    const length = Math.hypot(dx, dz)
    for (const spill of [0, 1]) {
      const i = vertices.length / 3
      const width = spill ? 0.51 : 0.24
      for (const p of [from, to]) {
        for (const side of [-1, 1]) {
          vertices.push(
            p.x - 3 + (side * width * dz) / length,
            spill ? 0.015 : 0.38,
            p.y - 3 - (side * width * dx) / length
          )
          coords.push(side, p === from ? 0 : length, spill)
        }
      }
      triangles.push(i, i + 1, i + 2, i + 2, i + 1, i + 3)
    }
  }
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
  geometry.setAttribute('lineUV', new BufferAttribute(new Float32Array(coords), 3))
  geometry.setIndex(triangles)
  return geometry
}

const vertexShader = `
  attribute vec3 lineUV;
  varying vec3 beam;
  void main(){
    beam=lineUV;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }
`
const fragmentShader = `
  varying vec3 beam;
  uniform float phase;
  void main(){
    float d=abs(beam.x);
    float core=1.-smoothstep(.055,.125,d);
    float spark=abs(fract(beam.y*.72-phase)-.5);
    float pulse=exp(-160.*spark*spark);
    float gold=exp(-5.*d);
    vec3 light=vec3(1.,.52,.075)*gold*(.89+.58*pulse);
    light+=vec3(1.,.85,.59)*core+vec3(1.,.81,.45)*pulse*exp(-18.*d*d);
    if(beam.z>.5) light=vec3(.28,.115,.021)*gold;
    gl_FragColor=vec4(light,1.);
  }
`
export function Rays({ trace, active }: { trace: Trace; active: boolean }) {
  const geometry = useMemo(() => strands(trace.segments), [trace.segments])
  useEffect(() => () => geometry.dispose(), [geometry])
  const shader = useRef<ShaderMaterial>(null)
  const uniforms = useMemo(() => ({ phase: { value: 0 } }), [])
  useFrame((_, dt) => {
    if (active && shader.current) shader.current.uniforms.phase.value += Math.min(0.055, dt) * 0.88
  })
  return (
    <mesh geometry={geometry} renderOrder={3}>
      <shaderMaterial
        ref={shader}
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        side={DoubleSide}
        transparent
        blending={AdditiveBlending}
        depthWrite={false}
        forceSinglePass
      />
    </mesh>
  )
}
