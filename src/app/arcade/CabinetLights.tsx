'use client'

import { useEffect, useRef } from 'react'
import type { Keepsakes } from './keepsakes'
import { windowSeat } from './windowSeat'

import type { Arrival } from '@/lib/treehouseVisit'

type Props = {
  trip: Arrival
  arrived: boolean
  active: number | null
  still: boolean
  clubhouse: boolean
  cat: boolean
  shelf: Keepsakes
}

const { PI, sin, cos } = Math

// Both paintings are 1672 × 941. Each screen has its own local origin at
// the sun, the forest clearing, the portal or the car's rear axle.
const four = {
  window: 835,
  lamps: [450, 1226],
  machines: [
    { x: 168, y: 395, crown: [212, 264], button: [260, 541], floor: 224 },
    { x: 488, y: 431, crown: [505, 267], button: [557, 536], floor: 471 },
    { x: 1216, y: 425, crown: [1178, 189], button: [1197, 539], floor: 1144 },
    { x: 1498, y: 464, crown: [1433, 556], button: [1536, 560], floor: 1430 },
  ],
}
const three = {
  window: 1034,
  lamps: [483, 1438],
  machines: [
    { x: 222, y: 380, crown: [270, 235], button: [333, 531], floor: 235 },
    { x: 638, y: 416, crown: [657, 241], button: [707, 531], floor: 662 },
    { x: 1473, y: 414, crown: [1421, 173], button: [1457, 536], floor: 1428 },
  ],
}

function mount(canvas: HTMLCanvasElement, clubhouse: boolean, c: CanvasRenderingContext2D) {
  const room = clubhouse ? four : three
  const strength = room.machines.map(() => 0)
  const spark = new Path2D('M0 -1 Q.06 -.08 .85 0 Q.06 .08 0 1 Q-.06 .08 -.85 0 Q-.06 -.08 0 -1')
  const heart = new Path2D('M0 9 C-25 -7 -6 -15 0 -6 C6 -15 25 -7 0 9')
  const fold = new Path2D('M-11 -7 L0 1 11 -7 M-11 7 L-2 0 M11 7 L2 0')
  const wing = new Path2D('M0 1Q6 -9 16 -7Q14 -1 8 1Q14 2 8 7Q4 9 0 1Z')
  const seat = windowSeat(c, clubhouse)
  function bloom(color: string) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, color)
    g.addColorStop(0.28, color + '86')
    g.addColorStop(1, color + '00')
    return g
  }
  const gold = bloom('#ffae3d')
  const blue = bloom('#6bcfff')
  const violet = bloom('#dd75ff')
  const red = bloom('#ff3822')
  const colors = [gold, bloom('#b7f052'), violet, blue]
  const citron = bloom('#ffcf21')

  function glow(
    fill: CanvasGradient,
    x: number,
    y: number,
    radius: number,
    alpha: number,
    height = radius
  ) {
    c.save()
    c.globalAlpha = alpha
    c.translate(x, y)
    c.scale(radius, height)
    c.fillStyle = fill
    c.fillRect(-1, -1, 2, 2)
    c.restore()
  }

  function glint(x: number, y: number, radius: number, alpha: number) {
    c.save()
    c.globalAlpha = alpha
    c.translate(x, y)
    c.scale(radius, radius)
    c.fillStyle = '#fff7cf'
    c.fill(spark)
    c.restore()
  }

  let time = 0
  let petAt = -Infinity
  let focusAt = 0
  let active: number | null = null
  let still = true
  let lights = false
  let morrow = false
  let whale: Window['drawWhale']
  let arrival = 0
  let gone = false
  let trip: Arrival | undefined
  let openedAt = Infinity
  let introduction = false
  const guideTime = () =>
    Number.isFinite(petAt) ? time - petAt - 0.37 : introduction ? time - openedAt - 1.65 : -10

  function windowLight() {
    const x = room.window
    for (const [i, lamp] of room.lamps.entries()) {
      const flicker = sin(2.1 * time + i) + sin(7 * time + i * 3)
      glow(gold, lamp, clubhouse ? 116 : 105, 154, 0.24 + 0.035 * flicker)
    }
    glow(blue, x + 53, 227, 64, 0.18 + 0.05 * sin(time))
    for (let i = 0; i < 17; i++) {
      const a = (i * 2.4) % PI
      const light = (1 + sin(time * 1.6 + i * 3.8)) / 2
      glint(x + cos(a) * 132, 225 - sin(a) * (72 + (i % 4) * 10), 1 + 3.5 * light, light * 0.74)
    }
    // The shooting star stays in the open sky between the brass mullions.
    const flight = whale && morrow ? ((time - arrival + 5) % 17) / 1.1 : ((time + 10) % 12) / 1.1
    if (flight < 1.35) {
      for (let i = 0; i < 28; i++) {
        const f = flight - i * 0.012
        if (f < 0 || f > 1) continue
        const sx = x + 73 - f * 165
        const sy = 205 + f * 40
        const alpha = sin(f * PI) * (1 - i / 28)
        glint(sx, sy, i === 0 ? 10 : 3, alpha)
        if (!i) glow(blue, sx, sy, 19, alpha)
      }
    }
    // Lamps along the river wake up one by one, reflected below the bridge.
    for (let i = 0; i < 6; i++) {
      const light = (1 + sin(time * 0.87 + i * 2.47)) / 2
      const lx = x + 38 + i * 10
      const ly = 357 - i * 4 + 5 * sin(i * 1.6)
      glow(gold, lx, ly, 13, 0.1 + 0.37 * light)
      glint(lx, ly, 3.1, light * 0.9)
      glow(blue, x + 10 - 5 * i + sin(time + i) * 3, 414 + i * 5, 11, 0.42 * light, 1.8)
    }
    seat(
      morrow ? whale : undefined,
      time - arrival,
      reduced.matches,
      time - petAt,
      flight,
      guideTime()
    )
  }

  function fireflies() {
    // A few keep close to the forest, others drift along the arches and
    // down to the books. Each firefly's wings beat faster than its glow.
    const forest = room.machines[1]
    for (let i = 0; i < 27; i++) {
      const a = i * 2.4 + time * (0.23 + 0.054 * (i % 5))
      const radius = 0.6 + (i % 6) * 0.08
      const f = 0.5 + 0.5 * sin(time * (1.7 + (i % 3) * 0.23) + 1.9 * i)
      const x =
        i < 8
          ? forest.x + 163 * radius * sin(a)
          : i < 17
            ? room.window + cos(a) * 230
            : 836 + 750 * cos(a)
      const y = (i < 8 ? 318 : i < 17 ? 525 : 151) + sin(a * 2) * 89 + cos(i * 2 + time) * 26
      const size = radius * (1.9 + 2.55 * f)
      glow(citron, x, y, 6.5 * size, 0.32 + f * 0.53)
      c.save()
      c.translate(x, y)
      c.rotate(0.52 * cos(a))
      c.globalAlpha = 0.52 + 0.45 * f
      c.fillStyle = '#fff99e'
      c.beginPath()
      c.arc(0, 0, size * 0.74, 0, 2 * PI)
      c.fill()
      if (i % 3 === 0) {
        const w = 0.22 + 0.12 * sin(time * 19 + i)
        c.translate(0, -size * 0.6)
        c.scale(w, 0.42)
        c.globalAlpha = 0.55
        c.fill(wing)
        c.scale(-1, 1)
        c.fill(wing)
      }
      c.restore()
    }
  }

  function rooftop(power: number) {
    glow(gold, 0, 0, 50, 0.24 + sin(time) * 0.07 + power * 0.23)
    glow(gold, -27, 85, 26, 0.25 + sin(time * 3) * 0.1)
    // Send a wax-sealed letter over the rooftops, banking into the dive.
    const selected = active === 0
    const flight = selected ? ((time - focusAt + 0.47) % 3.6) / 2.45 : ((time + 1) % 9) / 3
    const f = still && selected ? 0.6 : flight
    if (f >= 1) return
    const x = -53 + f * 154
    const y = 12 - 43 * sin(PI * f) + 6 * sin(PI * 2 * f)
    const alpha = Math.min(1, sin(PI * f) * 2) * (0.67 + power * 0.33)
    if (power > 0.01) {
      for (let i = 1; i < 13; i++) {
        const u = f - i * 0.017
        if (u < 0) break
        const py = 12 - 43 * sin(PI * u) + 6 * sin(PI * 2 * u)
        glint(
          -53 + u * 154,
          py + sin(3.8 * i + time * 6) * i * 0.5,
          5.5 - i * 0.3,
          alpha * power * (1 - i / 13)
        )
      }
    }
    glow(gold, x, y, 26, alpha * 0.75)
    c.save()
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = alpha
    c.translate(x, y)
    c.rotate(-0.48 * cos(PI * f) + 0.1 * sin(f * PI * 4))
    c.scale(1 + power * 0.39, 1 + power * 0.39)
    c.fillStyle = '#fff2be'
    c.strokeStyle = '#7e3a27'
    c.lineWidth = 1.5
    c.fillRect(-11, -7, 22, 14)
    c.strokeRect(-11, -7, 22, 14)
    c.stroke(fold)
    c.fillStyle = '#c32e18'
    c.beginPath()
    c.arc(0, 0, 2.8, 0, 2 * PI)
    c.fill()
    c.restore()
  }

  function clearing(power: number) {
    for (let i = 0; i < 14; i++) {
      const phase = i * 2.4 + time * (0.46 + (i % 4) * 0.07)
      const x = sin(phase) * (38 + i * 3.4)
      const y = cos(phase * 2) * 40 + sin(time * 1.4 + i) * 19 - 7
      const pulse = (1 + sin(time * 3.5 + 5 * i)) / 2
      glow(gold, x, y, 7 + pulse * 7, 0.23 + pulse * 0.45 + power * 0.3)
      glint(x, y, 2 + pulse * 2.8 + power * 2.8, 0.45 + pulse * 0.53)
    }
    if (power <= 0.01) return
    // The moth swoops over the brook, banking into each turn.
    const a = time * 1.23
    c.save()
    c.translate(sin(a) * 61, sin(a * 2) * 26 - 10)
    c.rotate(0.42 * cos(a))
    glow(gold, 0, 0, 37, 0.66 * power)
    c.globalAlpha = power
    c.fillStyle = '#ffbd45'
    c.strokeStyle = '#ffffcb'
    c.lineWidth = 1.5
    c.scale(1.02 + sin(time * 14) * 0.46, 1.3)
    for (let i = 0; i < 2; i++) {
      c.fill(wing)
      c.stroke(wing)
      c.scale(-1, 1)
    }
    c.restore()
  }

  function portal(power: number) {
    glow(violet, 0, 0, 58 + 10 * sin(2 * time), 0.24 + power * 0.28)
    for (let i = 0; i < 3; i++) {
      const angle = time * (1.4 + i * 0.34) + i * 2.1
      const radius = 12 + i * 8
      c.beginPath()
      c.ellipse(0, -3, radius, radius * 1.3, 0, angle - 1.5, angle)
      c.strokeStyle = '#ffaaff88'
      c.lineWidth = 1.5
      c.stroke()
      const x = radius * cos(angle)
      const y = radius * 1.3 * sin(angle) - 3
      glow(violet, x, y, 11, 0.89)
      glint(x, y, 4 + power * 5, 0.9)
    }
    if (power <= 0.01) return
    // Rays bounce between the mirrors before being drawn into the portal.
    const mirrors = [
      [-110, 51],
      [-56, -40],
      [45, 17],
      [12, -52],
      [-31, -27],
      [0, 0],
    ]
    c.save()
    c.beginPath()
    for (const [x, y] of mirrors) {
      c.lineTo(x, y)
      glint(x, y, 6.5, power * 0.82)
    }
    c.globalAlpha = power * 0.85
    c.strokeStyle = '#ffa2ffa6'
    c.lineWidth = 1.5
    c.stroke()
    c.strokeStyle = '#ffe0ff'
    c.setLineDash([35, 135])
    c.lineDashOffset = -time * 176
    c.stroke()
    c.restore()
  }

  function motor(power: number) {
    const brake = Math.pow((1 + sin(time * 2.3)) / 2, 5)
    for (const x of [-27, 22]) {
      glow(red, x, 0, 25, 0.21 + brake * 0.5 + power * 0.28, 12)
      glow(red, x - 2, 36, 10, 0.1 + brake * 0.37 + power * 0.2, 18)
    }
    const flash = Math.pow((1 + sin(time * 1.4)) / 2, 8)
    for (const [x, y] of [
      [-116, -189],
      [66, -202],
    ]) {
      glow(gold, x, y, 66, 0.07 + flash * 0.14 + power * 0.46)
      glint(x, y, 30, flash * 0.4 + power * 0.53)
    }
    if (power <= 0.01) return
    c.save()
    // Reflections on the wet road stretch as they pass the car.
    c.lineCap = 'round'
    for (let i = 0; i < 10; i++) {
      const f = (i * 0.41 + time * 1.32) % 1
      const side = i % 2 === 0 ? 1 : -1
      const x = side === 1 ? 53 + f * 39 : -18 - f * 97
      const y = -29 + f * f * 72
      c.globalAlpha = sin(PI * f) * power * 0.63
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + side * (6 + f * 11), y + f * f * 8)
      c.strokeStyle = side === 1 ? '#ffd084' : '#76cbff'
      c.lineWidth = 1 + f
      c.stroke()
    }
    c.restore()
  }

  // A little guide visits the cat's nose, then flies to the moth. No
  // forced pan. The reflection runs ahead of it across the polished floor.
  function guide() {
    if (still) return 0
    const t = guideTime()
    if (t < -1.6 || t >= 3.6) return 0
    const home = room.machines[1]
    const nose = room.window + (clubhouse ? 33 : 38)
    const fly = (u: number) => {
      const a = Math.max(0, -u / 1.6)
      const b = Math.min(1, Math.max(0, (u - 0.29) / 1.63))
      const f = b * b * (3 - 2 * b)
      const x = nose + 82 * a + 68 * sin(a * 5.6) + (home.x - nose) * f
      const y =
        522 - 205 * a + 19 * sin(a * 7.8) - 103 * sin(PI * f) + (home.y - 522) * f + sin(13 * u) * 4
      return { x, y }
    }
    const { x, y } = fly(t)
    const fade = Math.min(1, (t + 1.6) * 3, Math.max(0, (2.3 - t) * 3))
    const awake = Math.max(0, Math.min(1, (t - 1.25) * 2, (3.6 - t) * 1.24))
    glow(citron, x, y, 44, fade * 0.72)
    glow(citron, x, 756 + 35 * sin(t * 3), 96, fade * 0.38, 32)
    for (let i = 1; i <= 15; i++) {
      const p = fly(t - i * 0.022)
      glint(p.x, p.y + sin(time * 6 + i) * i * 0.42, 3 - i * 0.16, fade * (1 - i / 16) * 0.8)
    }
    glint(x, y, 9 + 2 * sin(time * 7), fade)
    c.save()
    c.globalAlpha = fade * 0.85
    c.translate(x, y)
    c.scale(0.53 + 0.21 * sin(time * 24), 0.72)
    c.fillStyle = '#fff88e'
    c.fill(wing)
    c.scale(-1, 1)
    c.fill(wing)
    c.restore()
    return awake
  }

  function welcomeBack() {
    if (still || !trip) return
    const t = time - openedAt
    if (t < 0 || t > 3) return
    if (trip.headlights && clubhouse) {
      const power = Math.exp(-(((t - 0.52) / 0.115) ** 2)) + Math.exp(-(((t - 1.05) / 0.115) ** 2))
      for (const [x, y] of [
        [1382, 275],
        [1564, 262],
      ]) {
        glow(blue, x, y, 157, power * 0.87)
        glow(gold, x, y, 68, power)
        glint(x, y, 48, power)
        glow(blue, x, 764, 83, power * 0.54, 39)
      }
    }
    if (!trip.earned) return
    const index = trip.game
    const machine = room.machines[index]
    const destX = [machine.crown[0], machine.crown[0], clubhouse ? 1179 : 1422, 1502][index]
    const destY = [machine.crown[1], 146, clubhouse ? 245 : 226, 589][index]
    const power = Math.max(0, 1 - Math.abs(t - 1.03) / 1.03)
    glow(colors[index], destX, destY, 181, power * 0.96)
    glow(colors[index], machine.floor, 767, 172, power * 0.52, 70)
    for (let i = 0; i < 24; i++) {
      const u = (t - i * 0.017) / 0.81
      if (u < 0 || u > 1) continue
      const orbit = sin(PI * u)
      const x = machine.x + (destX - machine.x) * u + 43 * orbit * sin(u * 6 + i * 0.085)
      const y = machine.y + (destY - machine.y) * u - 26 * orbit
      glow(colors[index], x, y, 26, orbit * 0.59)
      glint(x, y, 12 - i * 0.4, orbit)
    }
    for (let i = 0; i < 20; i++) {
      const u = (t - 0.66 - i * 0.02) / 1.38
      if (u < 0 || u > 1) continue
      const angle = i * 2.4
      const radius = Math.sqrt(u) * (56 + (i % 5) * 22)
      glint(
        destX + cos(angle) * radius,
        destY + sin(angle) * radius + 50 * u * u,
        3 + (i % 3) * 2,
        sin(PI * u)
      )
    }
  }

  const games = [rooftop, clearing, portal, motor]
  function pet() {
    if (!Number.isFinite(petAt)) return
    const x = room.window + (clubhouse ? 33 : 38)
    glow(gold, x - 22, 520, 78, 0.26, 45)
    for (let i = 0; i < 3; i++) {
      const f = still ? 0.3 + i * 0.18 : (time - petAt - i * 0.29) / 1.56
      if (f < 0 || f > 1) continue
      const opacity = Math.min(1, 3 * sin(PI * f))
      const hx = x + sin(f * 7 + i * 2.1) * 17
      const hy = 495 - f * 93
      glow(gold, hx, hy, 38, opacity * 0.73)
      c.save()
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = opacity
      c.translate(hx, hy)
      c.rotate(sin(f * 5 + i) * 0.18)
      c.fillStyle = '#ff7771'
      c.strokeStyle = '#fff2bf'
      c.lineWidth = 2
      c.fill(heart)
      c.stroke(heart)
      c.restore()
    }
  }

  function paint(delta: number) {
    time += delta
    c.setTransform(canvas.width / 1672, 0, 0, canvas.height / 941, 0, 0)
    c.clearRect(0, 0, 1672, 941)
    c.globalCompositeOperation = 'lighter'
    windowLight()
    const awake = guide()
    room.machines.forEach(({ x, y, crown, button, floor }, i) => {
      const target = active === i ? 1 : i === 1 ? awake : 0
      const power = (strength[i] += (target - strength[i]) * (still ? 1 : 1 - Math.exp(-delta * 9)))
      const color = colors[i]
      const flicker = 0.07 + 0.045 * sin(time * 1.52 + 3.7 * i)
      glow(color, crown[0], crown[1], 118, flicker + power * 0.43, 77)
      glow(color, button[0], button[1], 53, flicker + power * 0.55, 21)
      glow(color, floor, 815, 134, flicker + power * 0.26, 71)
      c.save()
      c.translate(x, y)
      if (power > 0.01) glow(color, 0, 0, 159, power * 0.14, 126)
      games[i](power)
      c.restore()
    })
    if (lights) fireflies()
    pet()
    welcomeBack()
  }

  let visible = false
  let frame = 0
  let last = 0
  function tick(now: number) {
    const delta = now - last
    if (delta >= 1000 / 30 - 0.5) {
      paint(Math.min(delta, 70) / 1000)
      last = now
    }
    frame = requestAnimationFrame(tick)
  }
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  let paused = false
  function refresh() {
    cancelAnimationFrame(frame)
    if (!visible || document.hidden) return
    still = paused || reduced.matches
    paint(0)
    if (!still) {
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  const view = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    refresh()
  })
  const size = new ResizeObserver(([entry]) => {
    const width = Math.min(1672, Math.round(entry.contentRect.width * devicePixelRatio))
    if (width <= 0 || width === canvas.width) return
    canvas.width = width
    canvas.height = Math.round((width * 941) / 1672)
    refresh()
  })
  view.observe(canvas)
  size.observe(canvas)
  reduced.addEventListener('change', refresh)
  document.addEventListener('visibilitychange', refresh)
  return {
    update(next: Props) {
      if (next.arrived && trip !== next.trip) {
        trip = next.trip
        openedAt = time
        introduction = trip.game < 0 && !next.still && !reduced.matches
      }
      if (
        active === next.active &&
        paused === next.still &&
        Number.isFinite(petAt) === next.cat &&
        morrow === next.shelf.morrow &&
        lights === next.shelf.lights
      )
        return
      lights = next.shelf.lights
      if (!morrow && next.shelf.morrow) {
        arrival = time
        // Load the game's actual illustration only after the Last Belfry.
        // Keep the animation clock still until his arrival is visible.
        if (!whale)
          void import('../../../experiences/rooftail/whale.js')
            .then(() => {
              if (gone) return
              whale = window.drawWhale
              arrival = time
              refresh()
            })
            .catch(() => {})
      }
      morrow = next.shelf.morrow
      if (active !== next.active) focusAt = time
      if (next.active !== null || next.cat || next.still) introduction = false
      active = next.active
      paused = next.still
      if (!next.cat) petAt = -Infinity
      else if (!Number.isFinite(petAt)) petAt = time
      refresh()
    },
    destroy() {
      gone = true
      cancelAnimationFrame(frame)
      view.disconnect()
      size.disconnect()
      reduced.removeEventListener('change', refresh)
      document.removeEventListener('visibilitychange', refresh)
    },
  }
}

export default function CabinetLights(props: Props) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const lights = useRef<ReturnType<typeof mount> | null>(null)
  useEffect(() => {
    const element = canvas.current
    const ctx = element?.getContext('2d')
    if (
      !element ||
      !ctx ||
      !window.Path2D ||
      !window.IntersectionObserver ||
      !window.ResizeObserver
    )
      return
    const scene = mount(element, props.clubhouse, ctx)
    lights.current = scene
    return () => {
      scene.destroy()
      lights.current = null
    }
  }, [props.clubhouse])

  useEffect(() => {
    lights.current?.update(props)
  }, [props])
  return (
    <canvas
      ref={canvas}
      width={1672}
      height={941}
      aria-hidden="true"
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  )
}
