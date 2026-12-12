'use client'

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useWebGL } from './SceneBoundary'
import { Canvas, type ThreeEvent, useFrame, useThree } from '@react-three/fiber'
import { PerspectiveCamera, RenderTexture } from '@react-three/drei'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  InstancedMesh,
  MeshBasicMaterial,
  Object3D,
  OrthographicCamera,
  Path,
  Quaternion,
  Shape,
  ShapeGeometry,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three'
import { type Mechanism, type PuzzleState, traceLight } from './puzzle'
import { door, enamel, glass, halo, nightSky, sequence } from './observatory-paint'

export type ObservatoryCanvasProps = {
  state: PuzzleState
  selected: Mechanism
  onSelect: (mechanism: Mechanism) => void
  active: boolean
  reducedMotion: boolean
  onFailure: () => void
}

type Point3 = [number, number, number]
const BRASS = '#eca359'
const GOLD = '#ffcf80'
const LIGHT = '#fff3bf'
const BEAM_HEIGHT = 1.12
const Y_AXIS = new Vector3(0, 1, 0)
const MotionContext = createContext(false)

// One paint pass per WebGL session. The doorway uses a different crop of
// the same sky texture source while both cameras are rendering.
function paintRoom() {
  const sky = nightSky()
  return { sky, windowSky: sky.clone(), glass: glass(), seal: door(), dial: enamel(), glow: halo() }
}
const PaintContext = createContext<ReturnType<typeof paintRoom> | null>(null)
function usePaint() {
  const paint = useContext(PaintContext)
  if (!paint) throw new Error('The observatory needs a painted scene.')
  return paint
}

function PaintedRoom(props: ObservatoryCanvasProps) {
  const paint = useMemo(() => paintRoom(), [])
  useEffect(() => () => Object.values(paint).forEach((texture) => texture.dispose()), [paint])
  return (
    <PaintContext value={paint}>
      <World {...props} />
    </PaintContext>
  )
}

function Glow({
  position,
  size,
  color = '#ffa539',
  strength = 0.95,
}: {
  position: Point3
  size: number
  color?: string
  strength?: number
}) {
  const texture = usePaint().glow
  return (
    <sprite position={position} scale={size} renderOrder={9}>
      <spriteMaterial
        map={texture}
        color={color}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        opacity={strength}
        toneMapped={false}
      />
    </sprite>
  )
}

function Sky({ embedded = false }: { embedded?: boolean }) {
  const paint = usePaint()
  const texture = embedded ? paint.windowSky : paint.sky
  const { width, height } = useThree((state) => state.size)
  useLayoutEffect(() => {
    const ratio = (embedded ? 1.74 / 2.83 : width / height) / (2048 / 864)
    texture.repeat.set(Math.min(1, ratio), Math.min(1, 1 / ratio))
    texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2)
  }, [texture, width, height, embedded])
  return <primitive object={texture} attach="background" />
}

function refreshShadows(renderer: WebGLRenderer) {
  renderer.shadowMap.needsUpdate = true
}

function DialTicks({
  radius,
  count,
  length,
  y,
}: {
  radius: number
  count: number
  length: number
  y: number
}) {
  const geometry = useMemo(() => {
    const result = new BufferGeometry()
    const vertices: number[] = []
    const colors: number[] = []
    const major = new Color('#ffcc75')
    const minor = new Color('#c79e64')
    for (let index = 0; index < count; index++) {
      const angle = (index * Math.PI * 2) / count
      const tick = index % 4 === 0 ? length : length * 0.45
      const color = index % 4 === 0 ? major : minor
      vertices.push(
        Math.cos(angle) * (radius - tick),
        y,
        Math.sin(angle) * (radius - tick),
        Math.cos(angle) * radius,
        y,
        Math.sin(angle) * radius
      )
      colors.push(color.r, color.g, color.b, color.r, color.g, color.b)
    }
    result.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3))
    result.setAttribute('color', new BufferAttribute(new Float32Array(colors), 3))
    return result
  }, [radius, count, length, y])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <lineSegments geometry={geometry}>
      <lineBasicMaterial vertexColors />
    </lineSegments>
  )
}

function frameCamera(camera: OrthographicCamera, width: number, height: number, entered: boolean) {
  if (entered) camera.position.set(7, 5.7, 9)
  else camera.position.set(8.5, 11, 14)
  camera.lookAt(0, entered ? 0.9 : 0.6, 0)
  camera.zoom = entered ? Math.min(width / 8.4, height / 7.2) : Math.min(width / 12, height / 9.5)
  camera.updateProjectionMatrix()
}

/** The same segment endpoints used by the puzzle model become physical beams. */
function Rod({
  from,
  to,
  radius = 0.025,
  color = BRASS,
  luminous = false,
}: {
  from: Point3
  to: Point3
  radius?: number
  color?: string
  luminous?: boolean
}) {
  const aura = useRef<MeshBasicMaterial>(null)
  const moving = useContext(MotionContext)
  const phase = useRef(0)
  useFrame((_, delta) => {
    if (!moving || !aura.current) return
    phase.current += Math.min(delta, 0.05)
    aura.current.opacity = 0.15 + Math.sin(phase.current * 1.67) * 0.035
  })
  const pose = useMemo(() => {
    const a = new Vector3(...from)
    const b = new Vector3(...to)
    return {
      position: a.clone().add(b).multiplyScalar(0.5),
      quaternion: new Quaternion().setFromUnitVectors(Y_AXIS, b.clone().sub(a).normalize()),
      length: a.distanceTo(b),
    }
  }, [from, to])
  return (
    <group position={pose.position} quaternion={pose.quaternion}>
      <mesh>
        <cylinderGeometry args={[radius, radius, pose.length, 8]} />
        {luminous ? (
          <meshBasicMaterial color={color} toneMapped={false} />
        ) : (
          <meshStandardMaterial color={color} metalness={0.44} roughness={0.33} />
        )}
      </mesh>
      {luminous && (
        <mesh>
          <cylinderGeometry args={[radius * 5, radius * 5, pose.length, 8]} />
          <meshBasicMaterial
            ref={aura}
            color="#ffab40"
            transparent
            opacity={0.16}
            toneMapped={false}
            blending={AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  )
}

function Ring({
  radius,
  thickness = 0.015,
  color = BRASS,
  position = [0, 0.01, 0],
  arc = Math.PI * 2,
  rotation = [-Math.PI / 2, 0, 0],
  luminous = false,
}: {
  radius: number
  thickness?: number
  color?: string
  position?: Point3
  arc?: number
  rotation?: Point3
  luminous?: boolean
}) {
  return (
    <mesh position={position} rotation={rotation}>
      <torusGeometry args={[radius, thickness, 6, 80, arc]} />
      {luminous ? (
        <meshBasicMaterial color={color} toneMapped={false} />
      ) : (
        <meshStandardMaterial color={color} roughness={0.33} metalness={0.43} />
      )}
    </mesh>
  )
}

function Pedestal({ selected = false }: { selected?: boolean }) {
  return (
    <>
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.6, 0.66, 0.24, 32]} />
        <meshStandardMaterial color="#193b40" roughness={0.4} metalness={0.32} />
      </mesh>
      <Ring
        radius={0.59}
        position={[0, 0.25, 0]}
        color={selected ? GOLD : BRASS}
        thickness={selected ? 0.035 : 0.018}
        luminous={selected}
      />
      <Ring radius={0.65} position={[0, 0.035, 0]} thickness={0.03} />
      <Ring radius={0.45} position={[0, 0.255, 0]} thickness={0.012} color={GOLD} />
      <Ring radius={0.16} position={[0, 0.265, 0]} thickness={0.06} color={GOLD} />
      <DialTicks radius={0.55} count={16} length={0.065} y={0.26} />
      <mesh position={[0, 0.48, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.1, 0.5, 12]} />
        <meshStandardMaterial color={BRASS} roughness={0.35} metalness={0.5} />
      </mesh>
    </>
  )
}

/** Small camera-facing instrument labels use a local canvas, never a font request. */
function InstrumentMarker({ label, selected }: { label: 'A' | 'B'; selected: boolean }) {
  const narrow = useThree((state) => state.size.width < 600)
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const context = canvas.getContext('2d')!
    context.fillStyle = selected ? GOLD : '#041219'
    context.beginPath()
    context.arc(64, 64, 56, 0, Math.PI * 2)
    context.fill()
    context.strokeStyle = GOLD
    context.lineWidth = 4
    context.stroke()
    context.fillStyle = selected ? '#041219' : '#faf4e5'
    context.font = '600 68px Arial, sans-serif'
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(label, 64, 68)
    const result = new CanvasTexture(canvas)
    result.colorSpace = SRGBColorSpace
    return result
  }, [label, selected])
  useEffect(() => () => texture.dispose(), [texture])
  return (
    <sprite position={[0, 1.98, 0]} scale={narrow ? 0.8 : 0.57} renderOrder={15}>
      <spriteMaterial
        map={texture}
        transparent
        depthTest={false}
        depthWrite={false}
        toneMapped={false}
      />
    </sprite>
  )
}

function Mirror({
  name,
  position,
  step,
  selected,
  onSelect,
}: {
  name: 'mirrorA' | 'mirrorB'
  position: Point3
  step: number
  selected: boolean
  onSelect: ObservatoryCanvasProps['onSelect']
}) {
  const reflection = usePaint().glass
  const choose = (event: ThreeEvent<MouseEvent>) => {
    event.stopPropagation()
    onSelect(name)
  }
  return (
    <group position={position} onClick={choose}>
      <Pedestal selected={selected} />
      <InstrumentMarker label={name === 'mirrorA' ? 'A' : 'B'} selected={selected} />
      <group position={[0, BEAM_HEIGHT, 0]} rotation={[0, -(step * Math.PI) / 8, 0]}>
        <mesh castShadow>
          <boxGeometry args={[1.34, 0.88, 0.1]} />
          <meshStandardMaterial color={BRASS} metalness={0.41} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0, 0.057]}>
          <planeGeometry args={[1.19, 0.73]} />
          <meshBasicMaterial map={reflection} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, -0.057]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[1.19, 0.73]} />
          <meshBasicMaterial map={reflection} toneMapped={false} />
        </mesh>
        <Rod from={[-0.72, -0.54, 0]} to={[-0.72, 0.53, 0]} radius={0.025} />
        <Rod from={[0.72, -0.54, 0]} to={[0.72, 0.53, 0]} radius={0.025} />
        <mesh position={[0.76, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.12, 0.12, 0.12, 16]} />
          <meshStandardMaterial color={GOLD} metalness={0.42} roughness={0.3} />
        </mesh>
      </group>
      <mesh position={[0, 0.98, 0]}>
        <sphereGeometry args={[0.9, 12, 8]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* One / two brass studs match the DOM's first / second mirror. */}
      {Array.from({ length: name === 'mirrorA' ? 1 : 2 }, (_, index) => (
        <mesh key={index} position={[(index - (name === 'mirrorB' ? 0.5 : 0)) * 0.15, 0.29, 0.37]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color={LIGHT} />
        </mesh>
      ))}
    </group>
  )
}

function Source() {
  return (
    <group position={[-3.9, 0, 2]}>
      <mesh position={[0, 0.18, 0]} castShadow>
        <cylinderGeometry args={[0.47, 0.55, 0.36, 8]} />
        <meshStandardMaterial color="#17313b" roughness={0.38} metalness={0.35} />
      </mesh>
      <Ring radius={0.47} position={[0, 0.36, 0]} thickness={0.035} />
      <Ring radius={0.54} position={[0, 0.05, 0]} thickness={0.035} />
      <Rod from={[0, 0.3, 0]} to={[0, BEAM_HEIGHT, 0]} radius={0.08} />
      <group position={[0, BEAM_HEIGHT, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.31, 0.22, 0.57, 16, 1, true]} />
          <meshStandardMaterial color={BRASS} roughness={0.3} metalness={0.47} side={DoubleSide} />
        </mesh>
        <Ring radius={0.31} position={[0, 0.28, 0]} thickness={0.042} color={GOLD} />
        <Ring radius={0.23} position={[0, -0.29, 0]} thickness={0.03} color={GOLD} />
        <Ring radius={0.27} position={[0, 0, 0]} thickness={0.018} color="#5e2e1a" />
        <mesh position={[0, 0.29, 0]}>
          <cylinderGeometry args={[0.26, 0.26, 0.02, 24]} />
          <meshBasicMaterial color={LIGHT} toneMapped={false} />
        </mesh>
      </group>
      <Glow position={[0.39, BEAM_HEIGHT + 0.14, 0.07]} size={2.1} />
      <pointLight
        position={[0.55, BEAM_HEIGHT, 0.2]}
        color="#ffa44e"
        intensity={7}
        distance={3.6}
        decay={2}
      />
    </group>
  )
}

function Lens({
  state,
  selected,
  onSelect,
}: Pick<ObservatoryCanvasProps, 'state' | 'onSelect'> & { selected: boolean }) {
  return (
    <group
      position={[0.4, 0, -1.1]}
      onClick={(event) => {
        event.stopPropagation()
        onSelect('lens')
      }}
    >
      <Pedestal selected={selected} />
      <group
        position={state.lensPlaced ? [0, BEAM_HEIGHT, 0] : [0.6, 0.65, 0.65]}
        rotation={[0, Math.PI / 2, state.lensPlaced ? 0 : -0.35]}
      >
        <Ring radius={0.47} thickness={0.045} position={[0, 0, 0]} rotation={[0, 0, 0]} />
        <mesh>
          <circleGeometry args={[0.43, 48]} />
          <meshStandardMaterial
            color="#59d4ff"
            transparent
            opacity={0.44}
            metalness={0.16}
            roughness={0.15}
            side={DoubleSide}
          />
        </mesh>
        <group rotation={[0, 0, -(state.lensStep * Math.PI) / 2]}>
          <Ring
            radius={0.28}
            thickness={0.016}
            position={[0, 0, 0.015]}
            rotation={[0, 0, 0]}
            arc={Math.PI * 1.65}
            color={LIGHT}
            luminous
          />
          <mesh position={[0, 0.34, 0.025]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.09, 0.09, 0.03]} />
            <meshBasicMaterial color={LIGHT} />
          </mesh>
          <Rod
            from={[0, -0.12, 0.02]}
            to={[0.18, 0.02, 0.02]}
            radius={0.012}
            color={LIGHT}
            luminous
          />
          <Rod
            from={[0.18, 0.02, 0.02]}
            to={[0, 0.15, 0.02]}
            radius={0.012}
            color={LIGHT}
            luminous
          />
        </group>
      </group>
      {!state.lensPlaced && (
        <Ring
          radius={0.45}
          position={[0, BEAM_HEIGHT, 0]}
          rotation={[0, Math.PI / 2, 0]}
          thickness={0.022}
          color="#6fabb2"
        />
      )}
    </group>
  )
}

function Receiver({ lit, solved }: { lit: boolean; solved: boolean }) {
  return (
    <group position={[2.1, 0, -1.1]}>
      <mesh position={[0, 0.35, 0]} castShadow>
        <cylinderGeometry args={[0.33, 0.48, 0.7, 6]} />
        <meshStandardMaterial color="#224447" roughness={0.45} />
      </mesh>
      <group position={[0, BEAM_HEIGHT, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.5, 0.5, 0.15, 32]} />
          <meshStandardMaterial color={BRASS} roughness={0.35} metalness={0.45} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.43, 0.43, 0.16, 32]} />
          <meshStandardMaterial color="#113337" roughness={0.45} metalness={0.45} />
        </mesh>
        <group position={[0, 0, 0.09]} rotation={[0, 0, (-3 * Math.PI) / 2]}>
          <Ring
            radius={0.3}
            thickness={0.024}
            rotation={[0, 0, 0]}
            position={[0, 0, 0]}
            arc={Math.PI * 1.65}
            color={solved ? LIGHT : lit ? GOLD : '#9abaaf'}
            luminous
          />
          <mesh position={[0, 0.37, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.1, 0.1, 0.025]} />
            <meshBasicMaterial color={solved ? LIGHT : GOLD} />
          </mesh>
          <Rod
            from={[0, -0.12, 0]}
            to={[0.18, 0.02, 0]}
            radius={0.014}
            color={solved ? LIGHT : GOLD}
            luminous
          />
          <Rod
            from={[0.18, 0.02, 0]}
            to={[0, 0.15, 0]}
            radius={0.014}
            color={solved ? LIGHT : GOLD}
            luminous
          />
        </group>
      </group>
    </group>
  )
}

function Flower({
  position,
  scale = 1,
  open,
  phase = 0,
}: {
  position: Point3
  scale?: number
  open: boolean
  phase?: number
}) {
  const bloom = useRef<Group>(null)
  const moving = useContext(MotionContext)
  const [initialScale] = useState(open ? 1 : 0.35)
  useLayoutEffect(() => {
    if (!moving && bloom.current)
      bloom.current.scale.set(open ? 1 : 0.35, open ? 0.72 : 1.15, open ? 1 : 0.35)
  }, [open, moving])
  useFrame((_, delta) => {
    if (!bloom.current || !moving) return
    const target = open ? 1 : 0.35
    const value = bloom.current.scale.x + (target - bloom.current.scale.x) * Math.min(delta * 4, 1)
    const height =
      bloom.current.scale.y +
      ((open ? 0.72 : 1.15) - bloom.current.scale.y) * Math.min(delta * 4, 1)
    bloom.current.scale.set(value, height, value)
  })
  return (
    <group position={position} scale={scale} rotation={[0, phase, 0]}>
      <mesh position={[0, 0.13, 0]}>
        <cylinderGeometry args={[0.24, 0.17, 0.26, 8]} />
        <meshStandardMaterial color="#39796a" roughness={0.8} />
      </mesh>
      <Ring radius={0.24} position={[0, 0.25, 0]} thickness={0.02} />
      <Rod from={[0, 0.1, 0]} to={[0, 0.9, 0]} radius={0.025} color="#709172" />
      <group position={[0, 0.85, 0]} ref={bloom} scale={initialScale}>
        {Array.from({ length: scale > 1.5 ? 12 : 6 }, (_, index) => {
          const angle = ((index % 6) * Math.PI) / 3 + (index >= 6 ? Math.PI / 6 : 0)
          return (
            <group key={index} rotation={[0, angle, 0]} scale={index >= 6 ? [0.65, 1.4, 0.72] : 1}>
              <mesh position={[0.21, 0.15, 0]} rotation={[0, 0, -0.65]} scale={[0.18, 0.43, 0.11]}>
                <octahedronGeometry args={[1, 0]} />
                <meshStandardMaterial
                  color={open ? '#ffca78' : '#1fb291'}
                  emissive={open ? '#f88e22' : '#126e76'}
                  emissiveIntensity={open ? 0.28 : 0.16}
                  roughness={0.45}
                  metalness={0.18}
                />
              </mesh>
            </group>
          )
        })}
        <mesh position={[0, 0.09, 0]}>
          <icosahedronGeometry args={[0.12, 0]} />
          <meshBasicMaterial color={open ? LIGHT : '#a6e6bf'} />
        </mesh>
        {open && <Glow position={[0, 0.48, 0.12]} size={1.65} color="#ffb139" />}
      </group>
      <mesh position={[-0.19, 0.55, 0]} rotation={[0.2, 0, 0.95]} scale={[0.13, 0.34, 0.075]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#39ad86" roughness={0.7} />
      </mesh>
      <mesh position={[0.11, 0.48, 0]} rotation={[0, 0, -0.7]} scale={[0.11, 0.3, 0.045]}>
        <octahedronGeometry args={[1, 0]} />
        <meshStandardMaterial color="#709172" roughness={0.7} />
      </mesh>
    </group>
  )
}

// A single instanced mesh for each planting bed. The live flower hinges
// above it can still unfold and settle independently of the leaves.
function Planting({ island = false }: { island?: boolean }) {
  const bed = useRef<InstancedMesh>(null)
  const count = island ? 400 : 380
  useLayoutEffect(() => {
    const mesh = bed.current!
    const next = sequence(19)
    const pose = new Object3D()
    const colors = ['#12765b', '#3b9965', '#2d8469', '#55ad69', '#68d7a2', '#247b6c', '#77b678']
    const centers = [
      [-3.51, -1.49, 0.85],
      [3.72, 0.23, 0.91],
      [2.95, 2.1, 0.7],
      [-0.78, 3.16, 0.52],
      [-2.72, -2.44, 0.56],
      [0.01, -3.09, 0.55],
      [3.55, -2.01, 0.54],
    ]
    for (let i = 0; i < count; i++) {
      const az = i * 2.4
      const [x, z, r] = centers[i % centers.length]
      const extent = island ? 1.5 + next() * 0.25 : r * Math.sqrt(next())
      const height = (0.09 + next() ** 3 * 0.35) * (island ? 0.61 : 1 - extent * 0.62)
      const width = 0.035 + 0.46 * height * next()
      const base = i % 6 === 0
      pose.rotation.set((next() - 0.5) * 1.8, az, (next() - 0.5) * 1.6)
      pose.position.set(
        (island ? 0 : x) + extent * Math.cos(az),
        base ? -0.048 : height * 0.54,
        (island ? 0 : z) + extent * Math.sin(az)
      )
      pose.scale.set(width, base ? width : height, width * 0.7)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      const color = i % 23 === 0 ? '#ffc354' : colors[Math.floor(next() * colors.length)]
      mesh.setColorAt(i, new Color(color))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [island, count])
  return (
    <instancedMesh ref={bed} args={[undefined, undefined, count]} castShadow receiveShadow>
      <octahedronGeometry />
      <meshStandardMaterial flatShading roughness={0.81} />
    </instancedMesh>
  )
}

function Crags() {
  const group = useRef<InstancedMesh>(null)
  const count = 100
  useLayoutEffect(() => {
    const mesh = group.current!
    const next = sequence(55)
    const pose = new Object3D()
    for (let i = 0; i < count; i++) {
      const distance = 1.72 * Math.sqrt(next())
      const depth = (2 - distance * 0.74) * (0.51 + next() * 0.62)
      pose.position.set(
        Math.cos(i * 2.4) * distance,
        -0.044 - depth * 0.53,
        Math.sin(i * 2.4) * distance
      )
      pose.scale.set(0.12 + next() * 0.24, depth, 0.15 + next() * 0.19)
      pose.rotation.set(next() * 0.2, i, next() * 0.22)
      pose.updateMatrix()
      mesh.setMatrixAt(i, pose.matrix)
      mesh.setColorAt(i, new Color(['#123143', '#2b5554', '#274a53', '#3a665c', '#122435'][i % 5]))
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [])
  return (
    <instancedMesh ref={group} args={[undefined, undefined, count]}>
      <cylinderGeometry args={[1, 0.21, 1, 5]} />
      <meshStandardMaterial flatShading />
    </instancedMesh>
  )
}

// Fireflies form a loose orbit above the newly awakened plants.
function Motes({ moving }: { moving: boolean }) {
  const drift = useRef<Group>(null)
  const geometry = useMemo(() => {
    const g = new BufferGeometry()
    const random = sequence(16)
    const coords = []
    for (let i = 0; i < 72; i++) {
      const angle = i * 2.399
      const r = 1.4 + random() * 2.55
      coords.push(Math.cos(angle) * r, 0.27 + random() ** 2 * 2.85, Math.sin(angle) * r)
    }
    g.setAttribute('position', new BufferAttribute(new Float32Array(coords), 3))
    return g
  }, [])
  useEffect(() => () => geometry.dispose(), [geometry])
  const light = usePaint().glow
  useFrame((_, delta) => {
    if (moving && drift.current) drift.current.rotation.y += Math.min(delta, 0.05) * 0.069
  })
  return (
    <group ref={drift}>
      <points geometry={geometry}>
        <pointsMaterial
          size={13}
          sizeAttenuation={false}
          map={light}
          color="#ffbf6c"
          transparent
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </points>
    </group>
  )
}

function Garden({
  active,
  reducedMotion,
  arrival = false,
}: {
  active: boolean
  reducedMotion: boolean
  arrival?: boolean
}) {
  const lawn = usePaint().dial
  const islands = useRef<Group>(null)
  const phase = useRef(0)
  useFrame((_, delta) => {
    if (active && !reducedMotion) phase.current += Math.min(delta, 0.05)
    if (islands.current) islands.current.position.y = Math.sin(phase.current * 0.45) * 0.08
  })
  return (
    <>
      <Sky embedded={!arrival} />
      <hemisphereLight args={['#d0f5ff', '#26435c', 1.32]} />
      <directionalLight position={[2, 5, 4]} intensity={2.6} color="#ffcb96" />
      <directionalLight position={[-1, 2, -5]} intensity={3.5} color="#75c5ff" />
      <pointLight position={[0, 1.78, 0.1]} color="#ffac52" intensity={4.8} distance={4.5} />
      <Motes moving={active && !reducedMotion} />
      <Glow position={[-3.1, 2.45, -0.84]} size={4} color="#ffb442" />
      <mesh position={[-3.1, 2.45, -0.84]}>
        <sphereGeometry args={[0.48, 40, 24]} />
        <meshBasicMaterial color="#ffdf98" toneMapped={false} />
      </mesh>
      <Ring
        radius={0.69}
        thickness={0.008}
        position={[-3.1, 2.45, -0.84]}
        rotation={[0.3, 0.5, 0.2]}
        color="#ffd578"
        luminous
      />
      <group ref={islands}>
        <mesh position={[0, -0.45, 0]} rotation={[0, 0, Math.PI]}>
          <coneGeometry args={[1.9, 1.4, 7]} />
          <meshStandardMaterial color="#385c52" flatShading roughness={0.8} />
        </mesh>
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[1.9, 1.85, 0.15, 7]} />
          <meshStandardMaterial color="#306853" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.328, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[1.6, 64]} />
          <meshStandardMaterial map={lawn} roughness={0.75} />
        </mesh>
        <Ring radius={0.95} position={[0, 0.34, 0]} thickness={0.012} color={GOLD} />
        <Ring radius={1.45} position={[0, 0.34, 0]} thickness={0.025} color={GOLD} />
        <group position={[0, 0.32, 0]}>
          <Crags />
          <Planting island />
          <Flower position={[0, 0, 0]} scale={1.9} open phase={0.2} />
          <Flower position={[-1.1, 0, 0.35]} scale={0.6} open />
          <Flower position={[0.7, 0, 0.9]} scale={0.75} open phase={1.3} />
          <Flower position={[0.85, 0, -0.8]} scale={0.5} open />
        </group>
        {[-1, 1].map((side) => (
          <group key={side} position={[side * 3.28, side === -1 ? -0.63 : 0.65, -1.04]} scale={0.5}>
            <mesh rotation={[0, 0, Math.PI]}>
              <coneGeometry args={[1.25, 1.2, 5]} />
              <meshStandardMaterial color="#466558" flatShading />
            </mesh>
            <mesh position={[0, 0.6, 0]}>
              <cylinderGeometry args={[1.25, 1.25, 0.14, 5]} />
              <meshStandardMaterial color="#4a8b75" />
            </mesh>
            <group position={[0, 0.65, 0]} scale={0.65}>
              <Crags />
              <Planting island />
            </group>
            <Flower position={[0, 0.65, 0]} open scale={1.4} />
          </group>
        ))}
        {Array.from({ length: 5 }, (_, i) => (
          <mesh
            key={i}
            position={[1.8 + i * 0.29, 0.2 + i * 0.08, -0.15 - i * 0.15]}
            rotation={[0, i * 0.2, 0]}
          >
            <cylinderGeometry args={[0.24, 0.2, 0.14, 6]} />
            <meshStandardMaterial color="#d8995a" roughness={0.7} />
          </mesh>
        ))}
      </group>
      {arrival && (
        <Keeper
          active={active}
          reducedMotion={reducedMotion}
          awakened
          position={[2.18, 2.65, 0.22]}
        />
      )}
    </>
  )
}

function portalShape(inset = 0) {
  const shape = new Shape()
  const radius = 0.93 - inset
  shape.moveTo(-radius, 0.18 + inset)
  shape.lineTo(radius, 0.18 + inset)
  shape.lineTo(radius, 2.2)
  shape.absarc(0, 2.2, radius, 0, Math.PI, false)
  shape.lineTo(-radius, 0.18 + inset)
  return shape
}

function Portal({
  solved,
  active,
  reducedMotion,
}: {
  solved: boolean
  active: boolean
  reducedMotion: boolean
}) {
  const seal = usePaint().seal
  const frame = useMemo(() => {
    const shape = portalShape(-0.12)
    const inner = portalShape(0.04)
    shape.holes.push(new Path(inner.getPoints(32)))
    return shape
  }, [])
  const surface = useMemo(() => {
    const result = new ShapeGeometry(portalShape(0.06), 40)
    const positions = result.getAttribute('position')
    const uv = result.getAttribute('uv')
    for (let index = 0; index < uv.count; index++) {
      uv.setXY(index, (positions.getX(index) + 0.87) / 1.74, (positions.getY(index) - 0.24) / 2.83)
    }
    uv.needsUpdate = true
    return result
  }, [])
  useEffect(() => () => surface.dispose(), [surface])
  return (
    <group position={[2.1, 0, -2.65]} rotation={[0, -0.12, 0]}>
      <mesh position={[0, 0.09, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.7, 0.18, 1.08]} />
        <meshStandardMaterial color="#445749" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.05, 0.7]} receiveShadow>
        <boxGeometry args={[2.1, 0.1, 0.45]} />
        <meshStandardMaterial color="#3e4d40" roughness={0.75} />
      </mesh>
      <mesh castShadow position={[0, 0, -0.07]}>
        <extrudeGeometry
          args={[
            frame,
            {
              depth: 0.16,
              bevelEnabled: true,
              bevelThickness: 0.035,
              bevelSize: 0.035,
              bevelSegments: 2,
              curveSegments: 32,
            },
          ]}
        />
        <meshStandardMaterial color={solved ? GOLD : BRASS} roughness={0.36} metalness={0.39} />
      </mesh>
      <mesh geometry={surface} position={[0, 0, -0.035]}>
        {solved ? (
          <meshBasicMaterial key="window" toneMapped={false}>
            <RenderTexture
              attach="map"
              width={320}
              height={512}
              samples={0}
              frames={active && !reducedMotion ? Infinity : 1}
              compute={() => false}
            >
              <PerspectiveCamera
                makeDefault
                manual
                aspect={1.74 / 2.83}
                fov={49}
                position={[5, 3.4, 8]}
                onUpdate={(camera) => camera.lookAt(0, 1.2, 0)}
              />
              <Garden active={active} reducedMotion={reducedMotion} />
            </RenderTexture>
          </meshBasicMaterial>
        ) : (
          <meshBasicMaterial key="seal" map={seal} toneMapped={false} />
        )}
      </mesh>
      <Ring
        radius={1.15}
        position={[0, 2.2, 0]}
        rotation={[0, 0, 0]}
        arc={Math.PI}
        thickness={0.023}
        color={GOLD}
      />
      <mesh position={[0, 3.35, 0]} scale={[0.13, 0.23, 0.1]}>
        <octahedronGeometry />
        <meshBasicMaterial color={GOLD} />
      </mesh>
      <Glow position={[0, 3.35, 0.04]} size={1.1} />
      {[-1, 1].map((side) => (
        <group key={side} position={[side * 1.17, 0, 0]}>
          <mesh position={[0, 1, 0]} castShadow>
            <cylinderGeometry args={[0.085, 0.11, 2, 8]} />
            <meshStandardMaterial color={BRASS} metalness={0.44} roughness={0.4} />
          </mesh>
          <mesh position={[0, 2.06, 0]}>
            <octahedronGeometry args={[0.14, 0]} />
            <meshBasicMaterial color={LIGHT} />
          </mesh>
          <Glow position={[0, 2.06, 0.09]} size={1.05} />
          <Ring radius={0.14} position={[0, 0.34, 0]} thickness={0.05} />
          <Ring radius={0.1} position={[0, 1.92, 0]} thickness={0.035} color={GOLD} />
        </group>
      ))}
      <pointLight
        position={[-0.4, 1.6, 0.85]}
        color={solved ? '#8afdc7' : '#ff9e41'}
        intensity={solved ? 7 : 3.8}
        distance={4}
        decay={2}
      />
    </group>
  )
}

function Keeper({
  active,
  reducedMotion,
  awakened,
  position = [0.72, 3.23, 0.55],
}: {
  active: boolean
  reducedMotion: boolean
  awakened: boolean
  position?: Point3
}) {
  const body = useRef<Group>(null)
  const wingLeft = useRef<Group>(null)
  const wingRight = useRef<Group>(null)
  const phase = useRef(0)
  useFrame((_, delta) => {
    if (active && !reducedMotion) phase.current += Math.min(delta, 0.05)
    if (body.current) {
      body.current.position.y = position[1] + Math.sin(phase.current * 1.1) * 0.11
      body.current.rotation.y = 0.62 + Math.sin(phase.current * 0.6) * 0.31
    }
    const flap = 0.33 + Math.sin(phase.current * 7) * 0.51
    if (wingLeft.current) wingLeft.current.rotation.y = flap
    if (wingRight.current) wingRight.current.rotation.y = -flap
  })
  return (
    <group
      ref={body}
      position={position}
      rotation={[-0.21, 0.62, 0]}
      scale={awakened ? 1.18 : 1.04}
    >
      <Glow position={[0, 0, 0.16]} strength={0.49} size={1.36} color="#ffbc56" />
      <mesh scale={[0.06, 0.17, 0.06]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshBasicMaterial color="#f19230" toneMapped={false} />
      </mesh>
      {[-1, 1].map((side) => (
        <group key={side} ref={side === -1 ? wingLeft : wingRight} position={[side * 0.025, 0, 0]}>
          <mesh
            position={[side * 0.17, 0.13, 0]}
            rotation={[0, 0, -side * 0.91]}
            scale={[0.1, 0.264, 0.03]}
          >
            <octahedronGeometry />
            <meshStandardMaterial
              color="#fff2bb"
              emissive="#ffcd57"
              emissiveIntensity={0.36}
              roughness={0.5}
            />
          </mesh>
          <mesh
            position={[side * 0.14, -0.075, 0]}
            rotation={[0, 0, side * 1.08]}
            scale={[0.075, 0.16, 0.038]}
          >
            <octahedronGeometry />
            <meshStandardMaterial color="#ffab51" emissive="#fea71f" emissiveIntensity={0.29} />
          </mesh>
        </group>
      ))}
      <Rod from={[-0.025, 0.1, 0]} to={[-0.09, 0.25, 0]} radius={0.006} color={LIGHT} luminous />
      <Rod from={[0.025, 0.1, 0]} to={[0.09, 0.25, 0]} radius={0.006} color={LIGHT} luminous />
    </group>
  )
}

function ObservatoryFloor({ solved }: { solved: boolean }) {
  const dial = usePaint().dial
  return (
    <group>
      <mesh position={[0, -0.34, 0]} scale={[1, 1, 0.78]} receiveShadow castShadow>
        <cylinderGeometry args={[5.3, 5.02, 0.66, 80]} />
        <meshStandardMaterial color="#13313a" roughness={0.75} metalness={0.18} />
      </mesh>
      <mesh
        position={[0, -0.005, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        scale={[1, 0.78, 1]}
        receiveShadow
      >
        <circleGeometry args={[5.3, 96]} />
        <meshStandardMaterial
          map={dial}
          color={solved ? '#fff8e3' : '#ecffff'}
          roughness={0.62}
          metalness={0.12}
        />
      </mesh>
      <group scale={[1, 1, 0.78]}>
        <Ring radius={5.27} position={[0, -0.096, 0]} thickness={0.077} />
        <Ring radius={5.1} position={[0, -0.57, 0]} thickness={0.058} />
        <Ring radius={5.19} position={[0, -0.4, 0]} thickness={0.012} color={GOLD} luminous />
        <Ring radius={5.25} position={[0, 0, 0]} thickness={0.027} color={BRASS} />
        <Ring radius={5.06} position={[0, 0.005, 0]} thickness={0.008} color="#809079" />
        <Ring radius={4.85} position={[0, 0.005, 0]} thickness={0.009} color="#60755f" />
        <DialTicks radius={5.2} count={48} length={0.16} y={0.005} />
      </group>

      {/* A fragment of the observatory dome gives the miniature a silhouette. */}
      <group position={[-1.7, 0.03, -2.8]}>
        <mesh position={[0, 2.25, 0]} scale={[0.11, 0.2, 0.11]}>
          <octahedronGeometry />
          <meshBasicMaterial color={GOLD} />
        </mesh>
        <Glow position={[0, 2.25, 0]} size={0.93} />
        <Ring
          radius={2.25}
          thickness={0.032}
          position={[0, 0, 0]}
          rotation={[0, 0, 0]}
          arc={Math.PI}
          color="#fabc67"
        />
        <Ring
          radius={2.35}
          thickness={0.008}
          position={[0, 0, 0]}
          rotation={[0, 0, 0]}
          arc={Math.PI}
          color="#b17b43"
        />
        <Rod from={[-2.25, 0, 0]} to={[-2.25, 1.4, 0]} radius={0.045} color="#fabc67" />
        <mesh position={[-2.25, 1.57, 0]}>
          <sphereGeometry args={[0.13, 16, 10]} />
          <meshBasicMaterial color={GOLD} />
        </mesh>
        <Glow position={[-2.25, 1.57, 0]} size={1.5} />
        <Ring radius={0.3} position={[-2.25, 1.57, 0]} rotation={[0.3, 0.5, 0]} thickness={0.014} />
      </group>
      <Planting />
      <Flower position={[-3.5, 0, -1.5]} scale={1.3} open={solved} phase={0.4} />
      <Flower position={[3.55, 0, 0.3]} scale={1.15} open={solved} phase={1.4} />
      <Flower position={[2.9, 0, 2.2]} scale={0.75} open={solved} />
      <Flower position={[-0.9, 0, 3.1]} scale={0.62} open={solved} phase={0.7} />
    </group>
  )
}

function World(props: ObservatoryCanvasProps) {
  const { state, selected, onSelect, active, reducedMotion, onFailure } = props
  const { camera, gl, size, invalidate } = useThree()
  const light = useMemo(() => traceLight(state), [state])
  const moving = active && !reducedMotion

  useLayoutEffect(() => {
    if (camera instanceof OrthographicCamera) {
      frameCamera(camera, size.width, size.height, state.entered)
      invalidate()
    }
  }, [camera, size.width, size.height, state.entered, invalidate])

  useEffect(() => {
    const canvas = gl.domElement
    const lost = (event: Event) => {
      event.preventDefault()
      onFailure()
    }
    canvas.addEventListener('webglcontextlost', lost)
    canvas.setAttribute('aria-hidden', 'true')
    canvas.style.setProperty('touch-action', 'pan-y')
    return () => canvas.removeEventListener('webglcontextlost', lost)
  }, [gl, onFailure])

  useEffect(() => {
    refreshShadows(gl)
    invalidate()
  }, [state, selected, moving, gl, invalidate])

  useFrame(() => {
    if (moving) invalidate()
  })

  if (state.entered)
    return (
      <MotionContext value={moving}>
        <Garden active={active} reducedMotion={reducedMotion} arrival />
      </MotionContext>
    )

  return (
    <MotionContext value={moving}>
      <Sky />
      <hemisphereLight args={['#ccf8ff', '#4791b1', 1.28]} />
      <directionalLight
        position={[-5, 7, 4]}
        intensity={3.55}
        color="#ffe3ba"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={6}
        shadow-camera-bottom={-6}
        shadow-normalBias={0.022}
        shadow-radius={2}
      />
      <directionalLight
        position={[4, 3, -5]}
        intensity={light.solved ? 3.55 : 2.65}
        color="#87d4ff"
      />
      <ObservatoryFloor solved={light.solved} />
      <Source />
      <Mirror
        name="mirrorA"
        position={[-1.7, 0, 2]}
        step={state.mirrorA}
        selected={selected === 'mirrorA'}
        onSelect={onSelect}
      />
      <Mirror
        name="mirrorB"
        position={[-1.7, 0, -1.1]}
        step={state.mirrorB}
        selected={selected === 'mirrorB'}
        onSelect={onSelect}
      />
      <Lens state={state} selected={selected === 'lens'} onSelect={onSelect} />
      <Receiver lit={light.receiverLit} solved={light.solved} />
      <Portal solved={light.solved} active={active} reducedMotion={reducedMotion} />
      <Keeper active={active} reducedMotion={reducedMotion} awakened={light.solved} />
      {light.solved && <Motes moving={moving} />}
      <group>
        {light.segments.map((segment, index) => (
          <Rod
            key={index}
            from={[segment.from[0], BEAM_HEIGHT, segment.from[1]]}
            to={[segment.to[0], BEAM_HEIGHT, segment.to[1]]}
            radius={0.022}
            color={LIGHT}
            luminous
          />
        ))}
      </group>
      {light.receiverLit && (
        <pointLight
          position={[2.1, 1.5, -1.1]}
          color={light.solved ? '#d5eaa4' : '#dfb67f'}
          intensity={2.5}
          distance={3.2}
          decay={2}
        />
      )}
    </MotionContext>
  )
}

/** DOM controls own keyboard interaction and the diagram fallback. */
export default function ObservatoryCanvas(props: ObservatoryCanvasProps) {
  const { supported, canvasRef, canvasKey } = useWebGL(props.onFailure)
  if (!supported) return null
  return (
    <Canvas
      key={canvasKey}
      ref={canvasRef}
      orthographic
      camera={{ position: [8.5, 11, 14], near: 0.1, far: 70, zoom: 50 }}
      dpr={[1, 1.5]}
      shadows="percentage"
      frameloop="demand"
      gl={{
        antialias: true,
        alpha: false,
        powerPreference: 'low-power',
        preserveDrawingBuffer: false,
      }}
      onCreated={({ gl }) => {
        gl.shadowMap.autoUpdate = false
        gl.shadowMap.needsUpdate = true
      }}
      style={{ position: 'absolute', inset: 0, touchAction: 'pan-y' }}
      aria-hidden="true"
    >
      <PaintedRoom {...props} />
    </Canvas>
  )
}
