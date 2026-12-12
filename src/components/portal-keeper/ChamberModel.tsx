'use client'

import { useEffect, useLayoutEffect, useRef, type RefObject } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { MathUtils, OrthographicCamera, Vector3 } from 'three'
import { ChamberDials, type BoardProps } from './ChamberBoard'
import { ChamberInstruments } from './ChamberInstruments'
import { ChamberScenery } from './ChamberScenery'
import { ChamberDestination } from './ChamberDestination'
import { ChamberSky, ChamberTable, Rays } from './ChamberTable'
import { useWebGL } from './SceneBoundary'
import type { Chamber } from './chambers'

type Props = BoardProps & { angle: number; onFailure: () => void }
type RigProps = {
  stage: RefObject<HTMLDivElement | null>
  room: Chamber
  active: boolean
  entered: boolean
  angle: number
  onFailure: () => void
}

const views = [0.17, -0.34, 0]

// One orthographic projection owns the scene and its native controls. The
// steeper, closer phone view keeps adjacent mirrors independently tappable.
function frameTable(
  camera: OrthographicCamera,
  stage: HTMLDivElement,
  room: Chamber,
  width: number,
  height: number,
  yaw: number,
  entered: boolean,
  reveal: number
) {
  const compact = MathUtils.smoothstep(670 - width, 0, 310)
  const wide = MathUtils.smoothstep(width / height, 1, 1.3)
  const bearing = yaw * (1 - 0.62 * compact)
  const pitch = MathUtils.degToRad(46 - reveal * 3 + compact * 12 - 5 * Math.abs(yaw))
  const span = 5.86 * (Math.cos(bearing) + Math.abs(Math.sin(bearing))) + 1.48
  const unit = Math.min(
    width / (span + 0.45 - 0.21 * compact + wide * 3.05 + reveal * compact),
    height / (span * Math.sin(pitch) + 2.23 - compact * 1.03 + reveal * 0.24)
  )
  const aim = 0.285 - 0.23 * compact + reveal * 0.28
  camera.position.setFromSphericalCoords(17, Math.PI / 2 - pitch, bearing)
  camera.position.y += aim
  camera.lookAt(0, aim, 0)
  camera.zoom = unit
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  const controls = stage.querySelector<HTMLElement>('.chamber-labels')
  if (!controls) return
  const p = new Vector3()
  const elements = controls.children
  if (!entered) {
    controls.style.setProperty('--pitch-x', unit + 'px')
    controls.style.setProperty('--pitch-y', unit * Math.sin(pitch) + 'px')
    const points = [...room.instruments, ...room.targets]
    points.forEach(({ x, y }, i) => {
      const el = elements[i] as HTMLElement
      if (!el) return
      p.set(x - 3, i < room.instruments.length ? 0.24 : 0.38, y - 3).project(camera)
      el.style.left = (1 + p.x) * 50 + '%'
      el.style.top = (1 - p.y) * 50 + '%'
    })
  }
  stage.dataset.ready = 'true'
}

function CameraRig({ stage, room, active, entered, angle, onFailure }: RigProps) {
  const { camera, gl, size, invalidate } = useThree()
  const current = useRef(views[angle])
  const reveal = useRef(Number(entered))
  const goal = useRef(views[angle])
  const dirty = useRef(true)
  const dragging = useRef(false)
  useLayoutEffect(() => {
    goal.current = views[angle]
    dirty.current = true
    invalidate()
  }, [angle, invalidate])
  useLayoutEffect(() => {
    dirty.current = true
    invalidate()
  }, [size.width, size.height, entered, active, invalidate])
  useEffect(() => {
    const board = stage.current!
    const canvas = gl.domElement
    let start: number | undefined
    let yaw = 0
    function down(e: PointerEvent) {
      if (!e.isPrimary || e.button !== 0 || (e.target as Element).closest('button')) return
      start = e.clientX
      yaw = current.current
      board.setPointerCapture(e.pointerId)
    }
    function move(e: PointerEvent) {
      if (start === undefined || !e.isPrimary) return
      const dx = e.clientX - start
      if (!dragging.current && Math.abs(dx) < 4) return
      dragging.current = true
      goal.current = MathUtils.clamp(yaw - (dx * 1.5) / board.clientWidth, -0.56, 0.56)
      invalidate()
    }
    function end(e: PointerEvent) {
      if (!e.isPrimary) return
      start = undefined
      dragging.current = false
    }
    board.addEventListener('pointerdown', down)
    board.addEventListener('pointermove', move)
    board.addEventListener('lostpointercapture', end)
    canvas.addEventListener('webglcontextlost', onFailure)
    return () => {
      board.removeEventListener('pointerdown', down)
      board.removeEventListener('pointermove', move)
      board.removeEventListener('lostpointercapture', end)
      canvas.removeEventListener('webglcontextlost', onFailure)
    }
  }, [stage, gl, onFailure, invalidate])

  useFrame((_, dt) => {
    if (active) invalidate()
    if (!dirty.current && goal.current === current.current && reveal.current === Number(entered))
      return
    reveal.current =
      !active || Math.abs(reveal.current - Number(entered)) < 0.001
        ? Number(entered)
        : MathUtils.damp(reveal.current, Number(entered), 7, Math.min(dt, 0.05))
    current.current =
      !active || dragging.current || Math.abs(goal.current - current.current) < 0.001
        ? goal.current
        : MathUtils.damp(current.current, goal.current, 11, Math.min(dt, 0.05))
    dirty.current = false
    if (stage.current && camera instanceof OrthographicCamera) {
      frameTable(
        camera,
        stage.current,
        room,
        size.width,
        size.height,
        current.current,
        entered,
        reveal.current
      )
    }
  }, -1)
  return null
}

export default function ChamberModel(props: Props) {
  const { room, turns, selected, trace, entered, paused, reducedMotion, angle, onFailure } = props
  const active = !paused && !reducedMotion
  const stage = useRef<HTMLDivElement>(null)
  const { supported, canvasRef, canvasKey } = useWebGL(onFailure)
  return (
    <div className="keeper-chamber-art">
      <div ref={stage} className="keeper-chamber-board chamber-model" data-open={entered}>
        <div className="keeper-loading">Opening the room…</div>
        {supported && (
          <Canvas
            key={canvasKey}
            ref={canvasRef}
            orthographic
            camera={{ near: 0.1, far: 60, zoom: 50, position: [2, 12, 11] }}
            dpr={[1, 1.65]}
            frameloop="demand"
            gl={{ antialias: true, alpha: false, powerPreference: 'low-power' }}
            style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}
            aria-hidden="true"
          >
            <CameraRig {...{ stage, room, angle, entered, active, onFailure }} />
            <hemisphereLight args={['#fff2e1', '#6491b9', 1.28]} />
            <directionalLight position={[-4, 9, 4]} color="#ffdfaa" intensity={2.35} />
            <directionalLight
              position={[3, 4, -6]}
              color="#abe4ff"
              intensity={trace.solved ? 3.15 : 2.1}
            />
            <ChamberSky room={room} />
            <ChamberScenery room={room} awake={trace.solved} entered={entered} active={active} />
            <ChamberTable room={room} entered={entered} selected={selected} />
            {entered ? (
              <ChamberDestination room={room} active={active} />
            ) : (
              <>
                <ChamberInstruments {...{ room, turns, trace, selected, active }} />
                <Rays trace={trace} active={active} />
              </>
            )}
          </Canvas>
        )}
        <div className="chamber-labels">
          <ChamberDials {...props} model />
          {!entered &&
            room.targets.map((_, i) => (
              <span
                key={i}
                aria-hidden="true"
                className="chamber-target"
                data-lit={trace.lit.includes(i)}
              >
                {i + 1}
              </span>
            ))}
        </div>
      </div>
    </div>
  )
}
