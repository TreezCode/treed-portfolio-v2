import type { NightCourse } from './night'

export type Point = { x: number; y: number }
type Moving = Point & { vx: number; vy: number }
export type Shade = Moving & { age: number; dive: boolean; delay: number; spin: number }
export type Lantern = Point & { light: number }
type Mote = Point & { home: Point; phase: number; expires?: number }
type Burst = Point & { time: number; color: string; radius: number; label: string }

export const height = 640
export const capacity = 5
export const pulseDelay = 4
export const flights = [
  {
    name: 'Lantern Wood',
    art: 'wood',
    target: 18,
    tip: 'Gather gold fireflies. Carry five to each lantern.',
    lanterns: [
      [0.15, 0.33],
      [0.81, 0.25],
      [0.6, 0.8],
    ],
  },
  {
    name: 'The Cloud Sea',
    art: 'tide',
    target: 24,
    tip: 'Watch for pink lines. Diving shadows follow those paths.',
    lanterns: [
      [0.14, 0.72],
      [0.34, 0.2],
      [0.74, 0.25],
      [0.85, 0.75],
    ],
  },
  {
    name: 'The Sunspire',
    art: 'dawn',
    target: 30,
    tip: 'The shadows hunt in pairs. Save a pulse for the crossing.',
    lanterns: [
      [0.17, 0.25],
      [0.73, 0.17],
      [0.85, 0.62],
      [0.42, 0.81],
      [0.17, 0.56],
    ],
  },
  {
    name: 'Endless Night',
    art: 'tide',
    target: 0,
    tip: 'Light four lanterns to regain one heart. The shadows pick up speed.',
    lanterns: [
      [0.21, 0.32],
      [0.82, 0.21],
      [0.7, 0.76],
      [0.27, 0.79],
    ],
  },
]
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
export const artUrl = (id: number) => '/portfolio/wickwing/scenery-' + flights[id].art + '.webp'

// A scene is independent of the DOM, display refresh rate, and input device.
export class Flight {
  // Optional presentation events. Positions use the same scale on every screen.
  onCue?: (event: string, position: number) => void
  id: number
  calm: boolean
  width: number
  clock = 0
  hp = 3
  carrying = 0
  points = 0
  round = 1
  protectedUntil = 0
  chargedAt = 0
  hero: Moving
  lanterns: Lantern[]
  motes: Mote[] = []
  shadows: Shade[] = []
  trail: (Point & { time: number })[] = []
  bursts: Burst[] = []
  phase: 'flying' | 'complete' | 'lost' = 'flying'
  private seed: number
  private nextShadow: number
  private nextMote = 0
  private wave = 0
  readonly night?: NightCourse
  readonly route: Point[] = []
  private nextGroup = 0

  constructor(id: number, width: number, calm = false, night?: NightCourse) {
    this.night = night
    this.id = night ? 3 : id
    this.calm = night ? false : calm
    this.width = night?.width ?? width
    this.seed = 391 * (id + 1)
    this.hero = { x: this.width * 0.47, y: height * 0.52, vx: 0, vy: 0 }
    if (night) {
      this.seed = night.seed
      this.lanterns = night.lamps.map((l) => ({ ...l, light: 0 }))
      this.route.push({ x: this.hero.x, y: this.hero.y })
      this.nextShadow = 3.8
      this.scheduledMotes()
      return
    }
    this.lanterns = flights[id].lanterns.map(([x, y]) => ({
      x: width * x,
      y: height * y,
      light: 0,
    }))
    this.nextShadow = [6, 3, 2, 2][id]
    // An opening arc leads the first flight toward its first lantern.
    for (let i = 0; i < 5; i++) {
      const x = (0.39 - 0.044 * i) * width
      const y = (0.46 - 0.02 * i) * height - 54 * Math.sin(i * 0.75)
      this.mote(x, y)
    }
    this.scatter()
    this.scatter()
  }
  get lit() {
    return this.lanterns.filter((l) => l.light === capacity).length
  }
  get endless() {
    return flights[this.id].target === 0
  }
  get total() {
    return this.lit + (this.round - 1) * this.lanterns.length
  }
  get stars() {
    if (this.night) return 0
    return this.phase === 'complete'
      ? 1 + Number(this.hp === 3) + Number(this.clock <= flights[this.id].target)
      : 0
  }
  get cooldown() {
    return Math.max(0, this.chargedAt - this.clock)
  }
  get scale() {
    return clamp(this.width / 840, 0.76, 1)
  }
  private random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  resize(width: number) {
    if (this.night) return
    const ratio = width / this.width
    for (const item of [
      this.hero,
      ...this.lanterns,
      ...this.motes,
      ...this.trail,
      ...this.shadows,
      ...this.bursts,
    ])
      item.x *= ratio
    for (const mote of this.motes) mote.home.x *= ratio
    for (const shade of this.shadows) if (shade.dive) shade.vx *= ratio
    this.width = width
  }
  private mote(x: number, y: number) {
    this.motes.push({ x, y, home: { x, y }, phase: this.random() * Math.PI * 2 })
  }
  // A full lantern hands its multiplier to the next unlit one.
  get bonusLamp() {
    if (!this.night) return null
    const lamps = this.lanterns
    const start = this.night.bonus + Math.floor(this.clock / 10)
    for (let i = 0; i < lamps.length; i++) {
      const lamp = lamps[(start + i) % lamps.length]
      if (lamp.light < capacity) return lamp
    }
    return null
  }
  private scheduledMotes() {
    if (!this.night) return
    const groups = this.night.groups
    while (this.nextGroup < groups.length && groups[this.nextGroup].time <= this.clock) {
      const group = groups[this.nextGroup++]
      for (const p of group.positions) {
        this.mote(p.x, p.y)
        this.motes[this.motes.length - 1].expires = group.time + 7
      }
    }
  }
  private scatter() {
    let x = 0,
      y = 0
    for (let tries = 0; tries < 20; tries++) {
      x = (this.random() * 0.72 + 0.14) * this.width
      y = (this.random() * 0.68 + 0.16) * height
      const p = { x, y }
      if (
        distance(p, this.hero) > 125 &&
        this.lanterns.every((l) => distance(p, l) > 96) &&
        this.motes.every((m) => distance(p, m) > 95)
      )
        break
    }
    const angle = this.random() * Math.PI * 2
    for (let i = -1; i <= 1; i++) {
      this.mote(x + Math.cos(angle + i * 0.5) * 36 * i, y + Math.sin(angle + i * 0.5) * 36 * i)
    }
  }
  private burst(at: Point, radius: number, color: string, label = '') {
    this.bursts.push({ x: at.x, y: at.y, time: this.clock, radius, color, label })
  }
  private repel(at: Point, radius: number) {
    this.shadows = this.shadows.filter((shadow) => {
      if (distance(shadow, at) > radius) return true
      this.burst(shadow, 60, '#f8a3d5')
      return false
    })
  }
  pulse() {
    if (this.phase !== 'flying' || this.cooldown > 0) return false
    this.chargedAt = this.clock + pulseDelay
    this.protectedUntil = Math.max(this.protectedUntil, this.clock + 0.68)
    const radius = 208 * this.scale
    this.onCue?.('pulse', this.hero.x / this.width)
    this.burst(this.hero, radius, '#87fff4')
    this.repel(this.hero, radius)
    for (const mote of this.motes) {
      if (distance(this.hero, mote) < radius) this.collect(mote)
    }
    this.motes = this.motes.filter((m) => m.phase >= 0)
    return true
  }
  private collect(mote: Mote) {
    if (this.carrying >= capacity) return
    this.burst(mote, 35, '#ffda63')
    mote.phase = -1
    this.carrying++
    this.onCue?.('mote' + this.carrying, mote.x / this.width)
    if (!this.night) this.points += 10
  }
  private spawn(dive: boolean) {
    const x = this.hero.x < this.width / 2 ? this.width + 25 : -25
    const y = (this.random() * 0.84 + 0.08) * height
    const speed = (dive ? 450 + 60 * this.id : 0) * this.scale
    const angle = Math.atan2(this.hero.y - y, this.hero.x - x)
    if (dive) this.onCue?.('dive', x < 0 ? 0 : 1)
    this.shadows.push({
      x,
      y,
      age: 0,
      delay: dive ? 1.42 : 0,
      spin: this.random() * 6,
      dive,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
    })
  }
  private hazards(dt: number) {
    const slow = this.calm ? 0.58 : 1
    const pressure = this.night ? Math.floor(this.clock / 15) : Math.min(9, this.round - 1)
    if (this.clock >= this.nextShadow) {
      this.wave++
      const dive = this.id > 0 && (this.wave % 3 === 2 || (this.id >= 2 && this.wave % 3 === 0))
      if (this.night || this.shadows.filter((s) => !s.dive).length < this.id + 2 || dive)
        this.spawn(dive)
      if (this.id >= 2 && this.wave % 3 === 0) this.spawn(true)
      this.nextShadow = this.night
        ? this.clock + 3.65 - pressure * 0.43
        : this.clock + ([4.9, 3.25, 2.45, 2.35][this.id] - 0.1 * this.lit - pressure * 0.123) / slow
    }
    this.shadows = this.shadows.filter((s) => {
      s.age += dt * slow
      if (s.age < s.delay) return true
      const d = distance(this.hero, s)
      if (!s.dive) {
        const speed = (89 + this.id * 29 + this.lit * 5 + pressure * 10) * this.scale
        const a =
          Math.atan2(this.hero.y - s.y, this.hero.x - s.x) + 0.29 * Math.sin(3 * s.age + s.spin)
        const ease = Math.min(1, dt * slow * 3)
        s.vx += (Math.cos(a) * speed - s.vx) * ease
        s.vy += (Math.sin(a) * speed - s.vy) * ease
      }
      s.x += s.vx * dt * slow
      s.y += s.vy * dt * slow
      if (d < 32 * this.scale && this.protectedUntil <= this.clock) {
        if (!this.night) this.hp--
        const dropped = Math.min(this.carrying, 2)
        this.carrying = Math.max(0, this.carrying - 2)
        this.protectedUntil = this.clock + 2
        this.onCue?.('hit', this.hero.x / this.width)
        this.burst(this.hero, 90, '#ff8aab', this.night ? (dropped ? '−' + dropped : '') : '−1')
        if (this.hp === 0) this.phase = 'lost'
        return false
      }
      return s.dive
        ? s.x > -60 && s.x < this.width + 60 && s.y > -60 && s.y < height + 60
        : s.age < 19
    })
  }
  step(dt: number, target: Point | null, axis: Point) {
    if (this.phase !== 'flying') return
    if (this.night) dt = Math.min(dt, this.night.duration - this.clock)
    this.clock += dt
    const p = this.hero
    const speed = 365 * this.scale
    const mag = Math.hypot(axis.x, axis.y)
    const move = mag ? { x: (axis.x / mag) * speed, y: (axis.y / mag) * speed } : { x: 0, y: 0 }
    if (!mag && target) {
      const weight = Math.min(13, speed / Math.max(1, distance(p, target)))
      move.x = (target.x - p.x) * weight
      move.y = (target.y - p.y) * weight
    }
    const response = 1 - Math.exp(-16 * dt)
    p.vx += (move.x - p.vx) * response
    p.vy += (move.y - p.vy) * response
    p.x = clamp(p.x + p.vx * dt, 23, this.width - 23)
    p.y = clamp(p.y + p.vy * dt, 28, height - 29)
    while (this.trail.length && this.clock - this.trail[this.trail.length - 1].time > 0.74)
      this.trail.pop()
    if (!this.trail.length || distance(this.trail[0], p) > 6) {
      this.trail.unshift({ x: p.x, y: p.y, time: this.clock })
      this.trail.length = Math.min(this.trail.length, 45)
    }
    this.bursts = this.bursts.filter((b) => this.clock - b.time < 0.8)
    if (this.night) {
      this.scheduledMotes()
      if (this.clock >= this.route.length / 8) this.route.push({ x: p.x, y: p.y })
      if (this.clock >= this.night.duration - 1e-8) {
        this.clock = this.night.duration
        this.phase = 'complete'
        this.route.push({ x: p.x, y: p.y })
      }
    } else if (this.motes.length <= 9 && this.nextMote < this.clock) {
      this.scatter()
      this.nextMote = this.clock + 1.1
    }
    this.motes = this.motes.filter((m) => {
      if (m.expires !== undefined && this.clock >= m.expires) return false
      m.x = m.home.x + Math.sin(this.clock * 1.3 + m.phase) * 11
      m.y = m.home.y + Math.cos(this.clock * 1.6 + m.phase) * 14
      if (distance(m, p) < 38 * this.scale) this.collect(m)
      return m.phase >= 0
    })
    for (const lamp of this.lanterns) {
      if (!this.carrying || lamp.light === capacity || distance(lamp, p) > 56 * this.scale) continue
      const n = Math.min(this.carrying, capacity - lamp.light)
      const bonus = this.bonusLamp === lamp
      const delivery = n * (this.night ? (bonus ? 100 : 50) : 40)
      this.carrying -= n
      lamp.light += n
      this.points += delivery
      if (lamp.light === capacity) {
        this.onCue?.(bonus ? 'double' : 'lit', lamp.x / this.width)
        this.points += 200
        this.burst(lamp, 174 * this.scale, '#ffdf85', this.night ? '+' + (delivery + 200) : '+200')
        this.repel(lamp, 174 * this.scale)
        if (this.lit === this.lanterns.length) {
          if (this.endless) {
            this.round++
            this.hp = Math.min(3, this.hp + 1)
            this.shadows = []
            this.burst({ x: this.width / 2, y: height / 2 }, 120, '#fff9a1', 'Wave ' + this.round)
            for (const item of this.lanterns) {
              item.light = 0
              if (this.night) continue
              item.x = this.width - item.x
              item.y = height - item.y
            }
            return
          }
          this.phase = 'complete'
          this.points +=
            this.hp * 100 + Math.max(0, Math.ceil((flights[this.id].target - this.clock) * 10))
          return
        }
      } else {
        this.onCue?.(bonus ? 'bonus' : 'bank', lamp.x / this.width)
        this.burst(lamp, 60, '#ffecb3', '+' + delivery)
      }
    }
    this.hazards(dt)
  }
}
