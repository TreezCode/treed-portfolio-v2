import type { Keepsakes } from './keepsakes'
const { PI, sin, cos } = Math
const pools = [
  [347, 640],
  [840, 609],
  [1318, 552],
]
const lamps = [
  [56, 360],
  [100, 344],
  [1618, 450],
  [353, 65],
  [419, 88],
  [549, 74],
  [632, 60],
  [1118, 96],
  [1180, 102],
  [1238, 87],
  [1315, 47],
  [1423, 64],
]

export function illuminate(
  canvas: HTMLCanvasElement,
  hover: { current: number | null },
  shelf: Keepsakes,
  still: boolean
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const c = ctx
  let frame = 0,
    last = 0,
    gone = false
  let whale: Window['drawWhale']
  const size = 1672,
    height = 941
  const lamp = document.createElement('canvas')
  lamp.width = lamp.height = 128
  const brush = lamp.getContext('2d')!
  const glow = brush.createRadialGradient(64, 64, 0, 64, 64, 64)
  glow.addColorStop(0, '#ffef93')
  glow.addColorStop(0.2, '#ffa72fba')
  glow.addColorStop(0.56, '#ff782535')
  glow.addColorStop(1, '#ff650000')
  brush.fillStyle = glow
  brush.fillRect(0, 0, 128, 128)
  function light(x: number, y: number, r: number, amount: number) {
    c.globalAlpha = amount
    c.drawImage(lamp, x - r, y - r, 2 * r, 2 * r)
  }
  function star(x: number, y: number, r: number, amount: number, color = '#fff0ae') {
    c.globalAlpha = amount
    c.fillStyle = color
    c.beginPath()
    c.moveTo(x, y - r)
    c.quadraticCurveTo(x + 0.07 * r, y - 0.06 * r, x + r * 0.76, y)
    c.quadraticCurveTo(x + 0.07 * r, y + 0.06 * r, x, y + r)
    c.quadraticCurveTo(x - 0.07 * r, y + 0.06 * r, x - r * 0.76, y)
    c.quadraticCurveTo(x - 0.07 * r, y - 0.06 * r, x, y - r)
    c.fill()
  }
  const strength = [0, 0, 0]
  function paint(time: number) {
    c.clearRect(0, 0, size, height)
    c.globalCompositeOperation = 'screen'
    for (const [k, [x, y]] of lamps.entries())
      light(x, y, k < 3 ? 120 : 54, 0.36 + 0.08 * cos(time * 2 + k) + 0.066 * sin(time * 8 + x))
    for (let i = 0; i < 37; i++) {
      const angle = i * 2.4,
        ring = 1 - (i % 12) / 12
      star(
        870 + cos(angle) * 196 * ring,
        148 + sin(angle) * 94 * ring,
        2 + (i % 5),
        0.5 + 0.47 * sin(time * 1.6 + angle),
        '#b4d8ff'
      )
    }
    const sweep = still ? 0 : (time + 5) % 14
    if (sweep > 0 && sweep < 1.7) {
      for (let i = 0; i < 55; i++) {
        const f = sweep / 1.7 - i * 0.0026
        if (f < 0) break
        star(
          1018 - f * 350,
          65 + f * 124,
          1.8 + (i === 0 ? 6 : 0),
          sin(f * PI) * (1 - i / 55),
          '#fff8d9'
        )
      }
    }
    if (whale) {
      c.save()
      c.globalCompositeOperation = 'source-over'
      c.globalAlpha = 1
      c.beginPath()
      c.ellipse(818, 326, 336, 291, 0, 0, 2 * PI)
      c.clip()
      const t = still ? 0 : time
      const x = 1290 - ((t * 48 + 404) % 960)
      c.translate(x, 230 + sin(t * 0.7) * 28)
      c.rotate(0.065 * cos(t * 0.7))
      c.scale(0.405, 0.405)
      whale(c, t, 3, still)
      c.restore()
    }
    light(841, 622, 232, 0.12 + 0.05 * sin(time * 2))
    for (let i = 0; i < (shelf.lights ? 64 : 18); i++) {
      const t = time * (0.36 + (i % 7) * 0.041) + i * 20.17
      const jar = i < 12
      const x = jar ? 835 + cos(t * 1.8) * 98 : 835 + sin(t) * (0.45 + (i % 9) * 0.07) * 748
      const y = jar ? 638 + sin(t * 2.5) * 102 : 464 + sin(t * 2 + i) * 285 + cos(t * 2.2) * 49
      const r = 1.2 + (1 + sin(t * 6)) * (jar ? 1.8 : 1.4)
      light(x, y, r * 6, 0.65)
      star(x, y, r * 1.45, 0.94)
    }
    if (!shelf.vista) star(1273, 556, 28 + 9 * sin(time * 2.6), 0.9)
    if (!still) {
      for (let i = 0; i < 3; i++) {
        const v = strength[i] + ((i === hover.current ? 1 : 0) - strength[i]) * 0.18
        strength[i] = v
        if (v < 0.01) continue
        const [x, y] = pools[i]
        light(x, y, 288, v * 0.33)
        for (let j = 0; j < 23; j++) {
          const a = time * 0.91 + j * 2.4
          const u = x + cos(a) * ((i === 0 ? 240 : 157) + 11 * sin(j * 1.3)),
            b = y + sin(a) * (0.93 + cos(j) * 0.08) * (i === 2 ? 214 : 171)
          light(u, b, 21, 0.715 * v)
          star(u, b, 6.5 + 3 * cos(time * 4 + j), v)
        }
      }
    }
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
  }
  // Keep simulations out of the room. Only the whale's drawing code is needed after sunrise.
  if (shelf.morrow) {
    void import('../../../experiences/rooftail/whale.js')
      .then(() => {
        if (gone) return
        whale = window.drawWhale
        if (still) paint(0)
      })
      .catch(() => {})
  }
  let elapsed = 0
  function tick(now: number) {
    if (now - last >= 1000 / 32) {
      elapsed += Math.min(0.06, (now - last) / 1000)
      paint(elapsed)
      last = now
    }
    frame = requestAnimationFrame(tick)
  }
  function start() {
    cancelAnimationFrame(frame)
    if (!document.hidden && !still) frame = requestAnimationFrame(tick)
  }
  paint(0)
  start()
  document.addEventListener('visibilitychange', start)
  return () => {
    gone = true
    cancelAnimationFrame(frame)
    document.removeEventListener('visibilitychange', start)
  }
}
