import { capacity, height, type Flight, type Lantern, type Point, type Shade } from './flight'

type Ink = CanvasRenderingContext2D
const tau = 2 * Math.PI
const { sin, cos } = Math
const shapes = new Map<string, Path2D>()

function draw(ctx: Ink, d: string, fill: string | CanvasGradient, stroke = '', width = 1) {
  let path = shapes.get(d)
  if (!path) {
    path = new Path2D(d)
    shapes.set(d, path)
  }
  ctx.fillStyle = fill
  ctx.fill(path)
  if (stroke) {
    ctx.strokeStyle = stroke
    ctx.lineWidth = width
    ctx.stroke(path)
  }
}
function dot(c: Ink, x: number, y: number, r: number, ink: string | CanvasGradient) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fillStyle = ink
  c.fill()
}
function ring(c: Ink, x: number, y: number, r: number, ink: string, width = 1) {
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.strokeStyle = ink
  c.lineWidth = width
  c.stroke()
}
function glow(c: Ink, x: number, y: number, r: number, ink: string, alpha = 0.5) {
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  g.addColorStop(0, ink)
  g.addColorStop(1, ink + '00')
  const a = c.globalAlpha
  c.globalAlpha *= alpha
  dot(c, x, y, r, g)
  c.globalAlpha = a
}
function star(c: Ink, x: number, y: number, r: number, ink: string) {
  c.save()
  c.translate(x, y)
  c.scale(r, r)
  draw(c, 'M0 -1Q.06 -.07 .7 0Q.06 .07 0 1Q-.06 .07 -.7 0Q-.06 -.07 0 -1Z', ink)
  c.restore()
}
function wing(c: Ink, t: number, beat: number) {
  c.save()
  // The hindwing and its streamers trail the forewing hinge.
  c.scale(0.88 + 0.12 * cos(beat - 0.63), 1)
  c.rotate(0.06 * sin(beat - 0.63))
  const lower = c.createLinearGradient(10, 10, 68, 66)
  lower.addColorStop(0, '#ffdf91')
  lower.addColorStop(0.18, '#ffb648')
  lower.addColorStop(0.46, '#f09c27')
  lower.addColorStop(0.51, '#fff1a7')
  lower.addColorStop(0.56, '#45ddb6')
  lower.addColorStop(0.85, '#126676')
  lower.addColorStop(1, '#12384c')
  c.save()
  c.translate(34, 35)
  c.rotate(0.1 * sin(t * 3.6))
  draw(
    c,
    'M-6 1 C12 30 -26 36 -12 71 Q-5 88 -12 102 C5 89 -2 80 -4 68 C-9 45 26 39 25 0 Z',
    lower,
    '#ffe49b',
    1.25
  )
  draw(c, 'M10 3C20 33 -19 40 -8 69', 'transparent', '#fff2aa', 1.3)
  draw(c, 'M-10 93Q-9 84 -12 80 Q-5 84 -10 93', '#ffdf8c')
  c.restore()
  draw(
    c,
    'M4 -2 Q51 -21 80 -3 Q89 9 78 16Q80 29 66 30Q65 46 51 44Q38 63 28 50Q10 46 4 -2Z',
    lower,
    '#ffdf8c',
    1.9
  )
  draw(
    c,
    'M6 1Q32 22 29 48 M6 1Q34 20 50 43M6 1Q41 16 65 30M6 1Q64 13 77 16',
    'transparent',
    '#23384199',
    1.4
  )
  dot(c, 43, 26, 12, '#ffe39c')
  dot(c, 43, 26, 10, '#122c3d')
  dot(c, 45, 24, 7, '#47bcaa')
  star(c, 44, 25, 7, '#fffcc7')
  for (let j = 0; j < 5; j++) dot(c, 27 + j * 4, 45 - j * 0.35, 1.25, '#fff1af')
  c.restore()

  c.save()
  c.scale(0.81 + 0.19 * cos(beat), 1)
  c.rotate(0.08 * sin(beat))
  const silk = c.createLinearGradient(15, 15, 84, -83)
  silk.addColorStop(0, '#ffaa29')
  silk.addColorStop(0.24, '#ffe78f')
  silk.addColorStop(0.46, '#fff4c2')
  silk.addColorStop(0.64, '#ffce61')
  silk.addColorStop(0.67, '#fff8c7')
  silk.addColorStop(0.7, '#64e4c6')
  silk.addColorStop(0.86, '#0d8690')
  silk.addColorStop(1, '#102332')
  draw(
    c,
    'M3 -14C36 -59 112 -51 130 -85C134 -62 123 -43 119 -37Q122 -25 109 -18 Q108 -3 98 -4Q94 11 79 7Q76 17 65 12Q54 20 42 13Q22 14 3 -14Z',
    silk,
    '#ffe09c',
    2
  )
  draw(c, 'M6 -14Q51 -43 97 -49L127 -78Q112 -49 85 -36 Q41 -21 6 -14Z', '#fff8bd66')
  draw(
    c,
    'M4 -12 Q23 -16 44 -26 T114 -62 M44 -26Q82 -21 119 -37 M30 -18Q57 -8 108 -18 M24 -16Q59 -8 98 -4 M21 -15 Q48 -1 79 7 M15 -14 Q42 6 65 12 M11 -13 Q28 6 42 13',
    'transparent',
    '#59462585',
    1.1
  )
  draw(c, 'M5 -15Q28 -41 88 -51Q50 -43 26 -21L17 -12Z', '#955322')
  draw(c, 'M19 -19Q50 -46 98 -53 M95 -53Q116 -60 127 -77', 'transparent', '#fff8ca', 1.6)
  c.translate(70, -21)
  c.rotate(-0.3)
  c.scale(1.26, 1)
  dot(c, 0, 0, 14, '#ffffcd')
  dot(c, 0, 0, 12.3, '#103b4c')
  dot(c, -1, 0.5, 9, '#108c8b')
  dot(c, 1, -2, 7, '#142d42')
  draw(c, 'M-4 -5Q-6 4 4 4Q-5 11 -7 1Q-7 -3 -4 -5', '#ffe58f')
  star(c, 2, -2, 6, '#fffed0')
  for (let j = 0; j < 6; j++) dot(c, 18 + 4 * j, 13 - 5 * j, 1.8 - j * 0.14, '#fffcd7')
  c.restore()
}

export function moth(
  c: Ink,
  x: number,
  y: number,
  size: number,
  t: number,
  angle: number,
  hero = false
) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(size, size)
  glow(c, 0, 0, 163, '#ffb53a', 0.3)
  const beat = t * (hero ? 3.5 : 21)
  for (const side of [1, -1]) {
    c.save()
    c.scale(side, 1)
    wing(c, t, beat)
    draw(c, 'M4 -18Q14 -54 39 -63 Q20 -52 7 -17', '#fff9c9')
    draw(c, 'M16 -42Q23 -66 39 -63Q31 -48 16 -42', '#ffcf75')
    for (let j = 0; j < 6; j++) dot(c, 19 + j * 3, -46 - j * 2.8, 0.7, '#b4722a')
    c.restore()
  }
  draw(c, 'M0 -27C-18 -23 -9 20 0 41C9 20 18 -23 0 -27', '#52250b', '#ffdc77', 2.4)
  for (let i = 0; i < 6; i++) dot(c, 0, 6 * i, 8 - i, i % 2 ? '#ffbf37' : '#fff2a8')
  dot(c, 0, -21, 11, '#e59435')
  dot(c, -6, -22, 3, '#1b2531')
  dot(c, 6, -22, 3, '#1b2531')
  glow(c, 0, -5, 44, '#ffaa22', 0.9)
  star(c, 0, -7, 22, '#ffffcf')
  c.restore()
}

function lantern(c: Ink, l: Lantern, t: number, k: number) {
  const awake = l.light === capacity
  c.save()
  c.translate(l.x, l.y)
  c.scale(k, k)
  c.strokeStyle = '#04131c99'
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(0, -l.y / k)
  c.lineTo(0, -36)
  c.stroke()
  c.strokeStyle = '#e8c37999'
  c.lineWidth = 0.92
  c.stroke()
  for (let i = 46; i < l.y / k; i += 45) dot(c, 0, -i, 1.8, '#e3bc70')
  c.rotate(sin(t * 1.3 + l.x) * 0.03)
  glow(c, 0, 0, awake ? 132 : 62, awake ? '#ffbd43' : '#2eadaf', awake ? 0.67 : 0.3)
  ring(c, 0, -34, 6, '#fdd390', 2)
  draw(c, 'M-26 -18 L0 -33 L26 -18 L21 19 L0 33 L-21 19Z', '#081c27', '#793c13', 5)
  draw(
    c,
    'M-26 -18 L0 -33 L26 -18 L21 19 L0 33 L-21 19Z',
    awake ? '#ffd477' : '#0b3044',
    '#f5cd87',
    2
  )
  draw(c, 'M-13 -17Q-8 14 -11 21L11 21Q8 14 13 -17Z', awake ? '#fff3a3' : '#22657d', '#e1a864')
  draw(
    c,
    'M-28 -18Q-4 -27 0 -36Q4 -27 28 -18L30 -14H-30Z M-21 19H21L0 35Z',
    '#8d5928',
    '#ffde85',
    1.3
  )
  draw(c, 'M-9 -18L0 -32L8 -18Z M-8 21H8L0 33Z', '#ffcf6a')
  dot(c, 0, 35, 3, '#ffe091')
  if (awake) {
    glow(c, 0, 0, 64, '#ffc058', 0.84)
    star(c, 0, 1, 25, '#fffed1')
  } else {
    star(c, 0, 1, 11, '#fff8e1')
    for (let j = 0; j < capacity; j++) {
      dot(c, (j - 2) * 12, 49, 5.7, '#061522')
      dot(c, (j - 2) * 12, 49, 4.6, j < l.light ? '#ffdf72' : '#728591')
      if (j >= l.light) dot(c, (j - 2) * 12, 49, 3, '#142333')
    }
  }
  c.restore()
}

function doubleLight(c: Ink, lamp: Lantern, t: number) {
  c.save()
  c.translate(lamp.x, lamp.y)
  glow(c, 0, 0, 103, '#1debd2', 0.33)
  ring(c, 0, 0, 65, '#71fff0bb', 2)
  c.translate(0, -66)
  c.fillStyle = '#97fff3'
  c.beginPath()
  c.roundRect(-30, -17, 60, 34, 17)
  c.fill()
  c.strokeStyle = '#123f4c'
  c.lineWidth = 2
  c.stroke()
  c.fillStyle = '#072431'
  c.textAlign = 'center'
  c.font = 'bold 25px system-ui'
  c.fillText('2×', 0, 9)
  for (const side of [-1, 1]) star(c, side * 42, 0, 9 + 3 * sin(t * 4), '#a2fff0')
  c.restore()
}

function shade(c: Ink, s: Shade, t: number, scale: number) {
  if (s.age < s.delay) {
    c.save()
    c.beginPath()
    c.moveTo(s.x, s.y)
    c.lineTo(s.x + s.vx * 5, s.y + s.vy * 5)
    c.strokeStyle = '#ff92b9'
    c.lineWidth = 2
    c.setLineDash([8, 10])
    c.lineDashOffset = -t * 44
    c.stroke()
    const f = s.age / s.delay
    star(c, s.x + s.vx * 0.23, s.y + s.vy * 0.23, 10 + f * 14, '#ffb7c5')
    c.restore()
    return
  }
  c.save()
  c.translate(s.x, s.y)
  c.rotate(Math.atan2(s.vy, s.vx))
  c.scale(scale, scale)
  glow(c, 0, 0, 52, '#fa316a', 0.5)
  for (const side of [-1, 1]) {
    c.save()
    c.scale(1, side * (0.83 + 0.17 * sin(t * 15 + s.spin)))
    draw(c, 'M18 0Q12 23 -38 28Q-14 19 -38 13Q-8 10 -42 2Q-7 8 -17 -8Z', '#240f2b', '#fc6891', 1.6)
    draw(c, 'M9 2Q-10 12 -21 13Q-5 12 -24 20Z', '#c03270')
    c.restore()
  }
  dot(c, 5, 0, 16, '#120b23')
  ring(c, 5, 0, 16, '#f45a80', 2)
  draw(c, 'M-2 0Q9 -17 15 0Q9 17 -2 0', '#ff8897')
  dot(c, 7, 0, 3.8, '#3a1529')
  c.restore()
}

function pollen(c: Ink, w: number, t: number) {
  for (let i = 1; i < 97; i++) {
    const x = (w * (i * 0.61803) + sin(t * 0.4 + i) * 9 + w) % w
    const y = height * ((i * 0.317 + t * 0.009 * (1 + (i % 4))) % 1)
    c.globalAlpha = 0.13 + 0.42 * (0.5 + 0.5 * sin(t * 2 + i * 817))
    if (i % 7 === 0) star(c, x, y, 3.6, '#fff3a2')
    else dot(c, x, y, 0.8 + (i % 3) * 0.38, '#ffeb9c')
  }
  c.globalAlpha = 1
}

export function titleScene(c: Ink, w: number, t: number) {
  const small = w < 790
  const x = small ? w * 0.5 : w * 0.715
  const y = height * (small ? 0.223 : 0.455)
  const k = small ? 0.61 : Math.min(1.21, w / 970)
  pollen(c, w, t)
  c.save()
  c.translate(x, y)
  c.scale(k, k)
  glow(c, 0, 0, 256, '#34cac4', 0.19)
  c.save()
  c.rotate(0.03 * t)
  ring(c, 0, 0, 171, '#ffd18480', 0.85)
  ring(c, 0, 0, 177, '#ffd18466', 0.5)
  c.setLineDash([1, 6])
  ring(c, 0, 0, 162, '#ffef9999', 1.5)
  c.setLineDash([])
  for (let i = 0; i < 6; i++) {
    c.rotate(tau / 6)
    ring(c, 0, -84, 84, '#ffe19650', 0.9)
    dot(c, 0, -171, 2.4, '#ffe18d')
    star(c, 0, -171, 9, '#ffe7a3')
  }
  c.restore()
  moth(c, 0, -7 + 8 * sin(1.8 * t), 1.12, t, -0.18 + 0.06 * sin(t * 0.9), true)
  for (let i = 0; i < 44; i++) {
    const a = i * 1.63 + t * (i % 2 === 0 ? 0.18 : -0.19)
    const r = 117 + ((i * 374.36) % 110) + sin(i * 4 + t) * 12
    const size = 2.5 + sin(t * 1.7 + i) * 2
    const dx = r * cos(a),
      dy = r * sin(a) * 0.89
    glow(c, dx, dy, size * 6, '#ffba27', 0.5)
    dot(c, dx, dy, size * 0.58, '#fff9bc')
    if (i % 8 === 0) star(c, dx, dy, 9, '#ffea94')
  }
  c.restore()
}

function drawBurst(c: Ink, b: Flight['bursts'][number], t: number, reduced: boolean) {
  const f = (t - b.time) / 0.8
  c.save()
  c.translate(b.x, b.y)
  const r = b.radius * (1 - (1 - f) ** 4)
  c.globalAlpha = (1 - f) ** 2
  ring(c, 0, 0, reduced ? b.radius : r, b.color, 3)
  if (!reduced) {
    for (let j = 0; j < 18; j++) {
      const a = j * 2.4
      const spread = r * (0.58 + 0.54 * ((j * 0.72) % 1))
      star(c, cos(a) * spread, sin(a) * spread, 3 + (j % 3) * 2.3, b.color)
    }
  }
  if (b.label) {
    c.globalAlpha = 1 - f ** 3
    c.font = 'bold 24px system-ui'
    c.textAlign = 'center'
    c.fillStyle = b.color
    c.lineWidth = 4
    c.strokeStyle = '#071827'
    const y = reduced ? -30 : -36 - f * 34
    c.strokeText(b.label, 0, y)
    c.fillText(b.label, 0, y)
  }
  c.restore()
}

export function playScene(c: Ink, run: Flight, reduced: boolean, destination: Point | null) {
  const { clock: t, hero: p, scale: k } = run
  const ambient = reduced ? 0 : t
  if (!reduced) pollen(c, run.width, t)
  for (const l of run.lanterns) lantern(c, l, ambient, k)
  const bonus = run.bonusLamp
  if (bonus) doubleLight(c, bonus, ambient)
  for (const m of run.motes) {
    c.save()
    c.translate(m.x, m.y)
    c.scale(k, k)
    const size = 1 + 0.1 * sin(ambient * 4 + m.phase)
    glow(c, 0, 0, 31 * size, '#ffbd15', 0.75)
    dot(c, 0, 0, 8 * size, '#ffac20')
    dot(c, 0, 0, 5.5 * size, '#fffcca')
    c.scale(1 + 0.14 * sin(ambient * 21 + m.phase), 1)
    draw(c, 'M2 -5Q10 -20 16 -12 Q17 -5 2 -5M-2 -5 Q-10 -20 -16 -12Q-17 -5 -2 -5', '#fffcd09f')
    c.restore()
  }
  for (const s of run.shadows) shade(c, s, t, k)
  if (destination && Math.hypot(destination.x - p.x, destination.y - p.y) > 40) {
    ring(c, destination.x, destination.y, 10, '#fff5d785', 1.8)
    dot(c, destination.x, destination.y, 2, '#fff5d7')
  }
  const moving = Math.hypot(p.vx, p.vy)
  const angle = moving > 18 ? Math.atan2(p.vy, p.vx) + Math.PI / 2 : 0
  if (!reduced) {
    c.lineCap = 'round'
    for (let i = 1; i < run.trail.length; i++) {
      const a = run.trail[i - 1],
        b = run.trail[i]
      c.beginPath()
      c.moveTo(a.x, a.y)
      c.lineTo(b.x, b.y)
      c.lineWidth = (1 - i / run.trail.length) * 7
      c.strokeStyle = '#52dfd96b'
      c.stroke()
    }
  }
  for (let j = 0; j < run.carrying; j++) {
    const a = (j * tau) / 5 + ambient * 1.6
    const m = moving > 32 && !reduced ? run.trail[7 + j * 4] : null
    const cx = m?.x ?? p.x + cos(a) * 45 * k
    const cy = m?.y ?? p.y + sin(a) * 45 * k
    glow(c, cx, cy, 19, '#ffa416', 0.7)
    dot(c, cx, cy, 5 * k, '#fff68d')
    star(c, cx, cy, 9 * k, '#fffad3')
  }
  for (const b of run.bursts) drawBurst(c, b, t, reduced)
  if (run.protectedUntil > t) {
    ring(c, p.x, p.y, 39 * k, '#b5fff2', 2)
    glow(c, p.x, p.y, 60 * k, '#6cfbf0', 0.44)
  }
  glow(c, p.x, p.y, 52 * k, '#ffeb6d', 0.44)
  moth(c, p.x, p.y, 0.345 * k, ambient, angle)
}
