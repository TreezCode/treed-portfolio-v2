// The distant sky only repaints on resize. The engraving shares the gallery's
// projection clock so grabbing the globe also catches every moving light.
const tau = 2 * Math.PI
const gold = '#ffcf80'

function star(ctx, x, y, radius, color) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius * 3)
  halo.addColorStop(0, color + 'd9')
  halo.addColorStop(0.2, color + '40')
  halo.addColorStop(1, color + '00')
  ctx.fillStyle = halo
  ctx.fillRect(x - radius * 3, y - radius * 3, radius * 6, radius * 6)
  ctx.fillStyle = '#fff8de'
  ctx.beginPath()
  ctx.moveTo(x, y - radius * 1.38)
  ctx.lineTo(x + radius * 0.2, y - radius * 0.18)
  ctx.lineTo(x + radius, y)
  ctx.lineTo(x + radius * 0.2, y + radius * 0.18)
  ctx.lineTo(x, y + radius * 1.38)
  ctx.lineTo(x - radius * 0.2, y + radius * 0.18)
  ctx.lineTo(x - radius, y)
  ctx.lineTo(x - radius * 0.2, y - radius * 0.18)
  ctx.fill()
}

export function paintSky(canvas, width, height, ratio) {
  if (!canvas) return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  canvas.width = Math.round(width * ratio)
  canvas.height = Math.round(height * ratio)
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  let state = 0x163a89
  const random = () => (state = Math.imul(48271, state) >>> 0) / 4294967296

  // Brushed clouds of distant dust. A pair of thinner, brighter filaments
  // runs along the same diagonal as the atlas' main orbital plane.
  ctx.globalCompositeOperation = 'lighter'
  const glow = document.createElement('canvas')
  glow.width = glow.height = 80
  const brush = glow.getContext('2d')
  if (brush) {
    const g = brush.createRadialGradient(40, 40, 0, 40, 40, 40)
    g.addColorStop(0, '#3c9ad3')
    g.addColorStop(0.35, '#2b72b480')
    g.addColorStop(1, '#143da000')
    brush.fillStyle = g
    brush.fillRect(0, 0, 80, 80)
    for (let i = 0; i < 440; i++) {
      const p = random()
      const x = p * width
      const y =
        height *
        (0.92 -
          0.84 * p +
          0.065 * Math.sin(10 * p) +
          0.04 * Math.sin(38 * p) +
          (random() - random()) * (i % 2 ? 0.37 : 0.12))
      const r = Math.min(width, height) * (0.01 + 0.17 * random() ** 2)
      ctx.globalAlpha = 0.024 + random() * 0.045
      ctx.drawImage(glow, x - r * 1.5, y - r, r * 3, r * 2)
    }
  }
  const count = Math.min(2200, Math.ceil((width * height) / 520))
  for (let i = 0; i < count; i++) {
    const x = random() * width
    const y = random() * height
    const color = i % 4 ? '#d1e6ee' : gold
    ctx.globalAlpha = 0.15 + 0.7 * random()
    if (i % 107 === 0) star(ctx, x, y, 1.8 + random() * 3, color)
    else {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(x, y, 0.3 + Math.pow(random(), 4) * 0.98, 0, tau)
      ctx.fill()
    }
  }
}

// Three tiny charts lie beyond the globe. Each point has its own depth,
// so the outline tips slightly as the camera turns.
const charts = [
  [
    [0.034, 0.53],
    [0.085, 0.49],
    [0.138, 0.57],
    [0.192, 0.49],
    [0.174, 0.37],
    [0.133, 0.34],
    [0.085, 0.49],
  ],
  [
    [0.795, 0.295],
    [0.83, 0.21],
    [0.892, 0.265],
    [0.945, 0.176],
    [0.969, 0.239],
  ],
  [
    [0.819, 0.704],
    [0.853, 0.81],
    [0.902, 0.756],
    [0.877, 0.65],
    [0.819, 0.704],
  ],
]
const phoneCharts = [
  [
    [0.06, 0.16],
    [0.16, 0.12],
    [0.23, 0.17],
    [0.33, 0.106],
    [0.42, 0.143],
  ],
  [
    [0.57, 0.859],
    [0.69, 0.89],
    [0.81, 0.829],
    [0.91, 0.87],
  ],
]

export function drawOrrery(ctx, width, height, radius, yaw, pitch, strength) {
  const compact = width < 700
  const t = yaw * 1.5
  ctx.save()
  ctx.globalAlpha = strength
  if (compact ? height > 3.4 * radius : width > 2.9 * radius) {
    ctx.lineWidth = 0.75
    ctx.strokeStyle = '#76acc288'
    const outlines = compact ? phoneCharts : charts
    for (const [c, points] of outlines.entries()) {
      ctx.beginPath()
      for (const [u, v] of points) {
        const x = u * width + 9 * Math.sin(t + 10 * u)
        const y = v * height + 7 * Math.sin(2 * pitch + v)
        ctx.lineTo(x, y)
      }
      ctx.stroke()
      for (const [i, [u, v]] of points.entries()) {
        ctx.globalAlpha = strength * (0.82 + 0.17 * Math.cos(t * 9 + i))
        star(
          ctx,
          u * width + 9 * Math.sin(t + 10 * u),
          v * height + 7 * Math.sin(2 * pitch + v),
          i === c + 2 ? 6 : 2.6,
          i === c + 2 ? gold : '#a6e4ff'
        )
      }
    }
  }

  ctx.translate(width / 2, height / 2)
  ctx.globalAlpha = strength
  ctx.strokeStyle = '#ffda9659'
  ctx.lineWidth = 0.9
  ctx.beginPath()
  ctx.arc(0, 0, radius * 1.054, 0, tau)
  ctx.stroke()
  ctx.strokeStyle = '#ffcf8057'
  ctx.beginPath()
  for (let i = 0; i < 120; i++) {
    const angle = (i * tau) / 120
    const x = Math.cos(angle),
      y = Math.sin(angle)
    const r = radius * 1.07
    const end = r + (i % 10 === 0 ? 10 : i % 5 === 0 ? 5 : 2)
    ctx.moveTo(x * r, y * r)
    ctx.lineTo(x * end, y * end)
  }
  ctx.stroke()

  // The ellipses sweep beyond the meridians and turn with the photographs.
  const length = Math.min(width * 0.466, radius * 2.3)
  for (const [index, tilt] of [-0.34, 0.2].entries()) {
    ctx.save()
    ctx.rotate(tilt + 0.1 * Math.sin(pitch) + 0.04 * Math.sin(yaw))
    const a = index ? length * 0.82 : length
    const b = radius * (index ? 0.82 : 0.54)
    ctx.strokeStyle = index ? '#97d3e46b' : '#ffce7c9c'
    ctx.lineWidth = index ? 0.72 : 0.92
    ctx.beginPath()
    ctx.ellipse(0, 0, a, b, 0, 0, tau)
    ctx.stroke()
    if (!index) {
      ctx.strokeStyle = '#ffce7c49'
      ctx.beginPath()
      ctx.ellipse(0, 0, a + 4, b + 4, 0, 0, tau)
      ctx.stroke()
    }
    for (let j = 0; j < 10; j++) {
      const phase = ((j + 0.73) * tau) / 10 + yaw * (index ? -0.92 : 0.88)
      const color = index ? '#bde9ff' : gold
      const x = a * Math.cos(phase),
        y = b * Math.sin(phase)
      if (j % 5 === 0) star(ctx, x, y, index ? 4 : 6, color)
      else {
        ctx.fillStyle = color
        ctx.beginPath()
        ctx.arc(x, y, j % 4 === 0 ? 2.4 : 1.3, 0, tau)
        ctx.fill()
      }
    }
    ctx.restore()
  }
  ctx.restore()
}
