// A single painted background under the interactive SVG. The astrolabe is 760
// units across. Wide screens reveal more of the sky without changing cell size.
type Brush = CanvasRenderingContext2D

const palettes: Record<string, string[]> = {
  observatory: ['#032638', '#127978', '#80f9d9'],
  glasshouse: ['#072e32', '#23837a', '#89ffd9'],
  tide: ['#081e39', '#14649b', '#70e9ff'],
  kiln: ['#341423', '#a23a27', '#ffae59'],
  orrery: ['#191339', '#593f97', '#e6abff'],
  garden: ['#381d3b', '#a35175', '#ffc1ba'],
}
const tau = Math.PI * 2

export function paintChamber(c: Brush, room: string, layer: 'all' | 'sky' | 'plate' = 'all') {
  const [ink, hue, silk] = palettes[room] ?? palettes.glasshouse
  const { width, height } = c.canvas
  const unit = Math.min(width, height) / 760
  let seed = 97
  const roll = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  function wash(x: number, y: number, r: number, color: string) {
    const glow = c.createRadialGradient(x, y, 0, x, y, r)
    glow.addColorStop(0, color)
    glow.addColorStop(1, color.slice(0, 7) + '00')
    c.fillStyle = glow
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  function ring(x: number, y: number, r: number, color: string | CanvasGradient, weight = 1) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.strokeStyle = color
    c.lineWidth = weight
    c.stroke()
  }
  function dot(x: number, y: number, r: number, color: string | CanvasGradient) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    c.fillStyle = color
    c.fill()
  }
  function star(x: number, y: number, size: number) {
    wash(x, y, 3 * size, '#ffaf479b')
    c.beginPath()
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? size * 0.15 : size
      c.lineTo(x + Math.cos((i * tau) / 8) * r * 0.75, y + Math.sin((i * tau) / 8) * r)
    }
    c.fillStyle = '#fff2bf'
    c.fill()
  }
  function leaf(x: number, y: number, a: number, length: number, spread: number) {
    c.save()
    c.translate(x, y)
    c.rotate(a)
    const grad = c.createLinearGradient(0, 0, 0, -length)
    grad.addColorStop(0, ink)
    grad.addColorStop(0.57, hue)
    grad.addColorStop(1, silk)
    c.beginPath()
    c.moveTo(0, 0)
    c.quadraticCurveTo(-spread, -length * 0.46, 0, -length)
    c.lineTo(spread * 0.52, -length * 0.43)
    c.closePath()
    c.fillStyle = grad
    c.fill()
    c.strokeStyle = silk + '80'
    c.lineWidth = 0.85
    c.stroke()
    c.beginPath()
    c.lineTo(0, 0)
    c.lineTo(0, -length)
    c.lineTo(spread * 0.52, -length * 0.43)
    c.fillStyle = '#02052d62'
    c.fill()
    c.restore()
  }
  function orbit(x: number, y: number, r: number) {
    wash(x, y, r * 2, hue)
    const body = c.createRadialGradient(
      x - r * 0.36,
      y - r * 0.44,
      0,
      x - r * 0.22,
      y - r * 0.23,
      r * 1.4
    )
    body.addColorStop(0, '#fff2d8')
    body.addColorStop(0.27, silk)
    body.addColorStop(0.5, hue)
    body.addColorStop(0.78, '#060d21')
    body.addColorStop(1, ink)
    dot(x, y, r, body)
    ring(x, y, r, silk + '80')
    c.save()
    c.translate(x, y)
    c.rotate(-0.38)
    c.scale(1, 0.25)
    for (const k of [1.33, 1.6, 1.67]) {
      c.beginPath()
      c.arc(0, 0, r * k, -0.25, Math.PI + 0.25)
      c.strokeStyle = '#ffdc94ba'
      c.lineWidth = k === 1.6 ? 4 : 1.5
      c.stroke()
    }
    c.restore()
  }
  function wings(side: number) {
    c.save()
    c.scale(side, 1)
    // Engraved orbit passing behind the tablet.
    const brass = c.createLinearGradient(380, -300, 450, 300)
    ;['#633b23', '#ffdc90', '#854d21', '#fff0a9', '#ad692f'].forEach((color, i) =>
      brass.addColorStop(i / 4, color)
    )
    ring(0, 0, 465, '#01101aAA', 10)
    ring(0, 0, 463, brass, 4)
    ring(0, 0, 472, '#efc36a94', 1.4)
    ring(0, 0, 447, '#efc36a70', 1)
    c.save()
    c.rotate(-Math.PI / 4)
    for (let i = 0; i < 81; i++) {
      c.fillStyle = brass
      c.fillRect(450, 0, i % 5 === 0 ? 10 : 4, 1)
      c.rotate(Math.PI / 160)
    }
    c.restore()
    const x = 465,
      y = side > 0 ? 112 : -112
    if (room === 'observatory') {
      orbit(x, y, 60)
      orbit(x + 76, -y, 22)
    } else if (room === 'orrery') {
      orbit(x, y, 50)
      orbit(x + 34, -y * 1.5, 17)
    } else if (room === 'tide') {
      for (let i = 0; i < 23; i++) {
        c.beginPath()
        c.moveTo(347, y + 70 + i * 4)
        c.bezierCurveTo(440, y + 20 + i * 6, 445, y - 100 + i * 4, 632, y - 70 + i * 3)
        c.lineWidth = i % 6 ? 1 : 2
        c.strokeStyle = silk + (i % 6 ? '4d' : 'a3')
        c.stroke()
      }
      for (let i = 0; i < 15; i++) {
        const x = 413 + roll() * 123
        ring(x, y - 35 + roll() * 60 - 1.3 * (x - 415), roll() * 7 + 1, silk + '99')
      }
      orbit(x, -y, 31)
    } else {
      for (let i = 0; i < 34; i++) {
        const a = ((i % 17) / 16) * 0.76 - 0.38 + (i < 17 ? -0.28 : 0.28)
        const outward = Math.PI / 2 + a * 2.2 + (roll() - 0.5) * 0.8
        const length = (room === 'kiln' ? 130 : 88) * roll() + 25
        leaf(356, Math.sin(a) * 425, outward, length, roll() * 34 + 13)
      }
      if (room === 'garden' || room === 'glasshouse') {
        for (let i = 0; i < 6; i++) {
          const px = x + roll() * 68 - 42,
            py = y + (roll() - 0.5) * 240
          const l = 14 + roll() * 18
          for (let k = 0; k < 6; k++) leaf(px, py, (k * tau) / 6 + i * 0.3, l, l * 0.58)
          star(px, py, 8)
        }
      } else {
        for (let i = 0; i < 48; i++) {
          const px = x + roll() * 122,
            py = (roll() - 0.5) * 530
          wash(px, py, 17, '#ff440a96')
          dot(px, py, roll() * 2 + 1, '#ffca6a')
        }
      }
    }
    dot(463, 0, 17, '#051122')
    ring(463, 0, 17, brass, 3)
    star(463, 0, 12)
    star(490, 0, 4)
    c.restore()
  }
  function plate() {
    const brass = c.createLinearGradient(-356, -312, 352, 326)
    ;[
      '#885128',
      '#ffdb90',
      '#90572b',
      '#fce897',
      '#aa6d39',
      '#663d2b',
      '#ffe5a4',
      '#bc8239',
      '#f4c778',
    ].forEach((color, i) => brass.addColorStop(i / 8, color))
    const face = c.createLinearGradient(-200, -400, 140, 340)
    face.addColorStop(0, ink)
    face.addColorStop(0.65, '#081323')
    face.addColorStop(1, ink)
    const frame = (r: number) => {
      c.beginPath()
      if (c.roundRect) c.roundRect(-r, -r, r * 2, r * 2, r - 293)
      else c.rect(-r, -r, r * 2, r * 2)
    }
    c.translate(0, 7)
    frame(367)
    c.fillStyle = '#27160c'
    c.fill()
    c.lineWidth = 3
    c.strokeStyle = brass
    c.stroke()
    c.translate(0, -10)
    frame(368)
    c.fillStyle = brass
    c.fill()
    frame(363)
    c.fillStyle = '#080f15'
    c.fill()
    frame(357)
    c.fillStyle = face
    c.fill()
    c.lineWidth = 2
    c.strokeStyle = brass
    c.stroke()
    c.save()
    c.clip()
    wash(-90, -170, 389, hue + '69')
    wash(194, 188, 385, hue + '60')
    for (let i = 0; i < 550; i++) {
      wash(
        (roll() - 0.5) * 720,
        (roll() - 0.5) * 720,
        16 + roll() * 74,
        roll() > 0.5 ? hue + '22' : '#04142226'
      )
    }
    for (let i = 0; i < 14000; i++) {
      c.fillStyle = i % 2 ? '#ffffff18' : '#04062644'
      c.fillRect((roll() - 0.5) * 720, (roll() - 0.5) * 720, 1.2, 1.2)
    }
    for (const r of [130, 165, 270, 289, 306, 347, 431, 437]) ring(0, 0, r, '#f2ca7d34')
    if (room === 'observatory') {
      // An engraved celestial atlas stays on the enamel when the camera turns.
      c.save()
      wash(30, 10, 260, '#50eabc24')
      for (let i = 0; i < 12; i++) {
        c.rotate(tau / 12)
        c.strokeStyle = '#fbd9a24d'
        c.beginPath()
        c.moveTo(304, 0)
        c.lineTo(328, 0)
        c.stroke()
        star(317, 0, i % 3 ? 5 : 11)
        if (i % 3 === 0) {
          wash(0, 184, 32, '#ffd67951')
          star(0, 184, 9)
        }
      }
      c.beginPath()
      for (const [x, y] of [
        [50, 50],
        [90, 8],
        [154, 27],
        [192, 96],
        [222, 48],
        [175, -7],
      ]) {
        c.lineTo(x, y)
        c.save()
        c.fillStyle = '#ffefa5'
        c.fillRect(x - 2, y - 2, 4, 4)
        c.restore()
      }
      c.strokeStyle = '#b4ffe09b'
      c.stroke()
      c.restore()
    }
    const petals = room === 'tide' ? 8 : room === 'orrery' ? 9 : 6
    c.save()
    for (let i = 0; i < petals; i++) {
      ring(97, 0, 97, '#fbdba535', 1.4)
      c.rotate(tau / petals)
    }
    c.restore()
    // Compass points and hand-cut vernier marks on the inner bezel.
    c.save()
    c.strokeStyle = '#ffc86991'
    c.lineWidth = 1.2
    c.beginPath()
    for (let k = 0; k < 144; k++) {
      c.moveTo(270, 0)
      c.lineTo(k % 6 ? 274 : 282, 0)
      c.rotate(tau / 144)
    }
    c.stroke()
    c.restore()
    for (let ix = -3; ix <= 3; ix++) {
      for (let iy = -3; iy <= 3; iy++) {
        const x = ix * 100,
          y = iy * 100 + 3
        ring(x, y, 5, '#c0e8e93b')
        dot(x, y, 2, '#f6df9d80')
      }
    }
    for (let i = 0; i < 260; i++) {
      const x = (roll() - 0.5) * 700,
        y = (roll() - 0.5) * 700
      if (i % 17 === 0) star(x, y, 2 + roll() * 4)
      else dot(x, y, roll() * 1.4 + 0.6, '#fbd78e68')
    }
    c.restore()
    for (let i = 0; i < 4; i++) {
      c.save()
      c.translate(-293, -293)
      c.rotate(-Math.PI / 4)
      ring(0, -4, 25, '#fcd67966')
      c.beginPath()
      c.moveTo(0, -58)
      c.quadraticCurveTo(-15, -38, -72, -34)
      c.quadraticCurveTo(0, -61, 72, -34)
      c.quadraticCurveTo(15, -38, 0, -58)
      c.fillStyle = brass
      c.fill()
      star(0, -45, 8)
      c.restore()
      c.fillStyle = brass
      for (let k = -25; k <= 25; k++) c.fillRect(k * 11, -362, k % 5 === 0 ? 2.5 : 1.1, 4)
      c.beginPath()
      c.arc(0, -360, 12, 0, Math.PI)
      c.fill()
      dot(0, -359, 6, ink)
      star(0, -358, 5)
      c.rotate(Math.PI / 2)
    }
  }
  c.save()
  c.fillStyle = '#020b18'
  c.fillRect(0, 0, width, height)
  c.translate(width / 2, height / 2)
  c.scale(unit, unit)
  if (layer === 'plate') {
    plate()
    c.restore()
    return
  }
  const extent = width / unit
  wash(0, 0, 930, '#0b4868')
  for (let i = 0; i < 600; i++) {
    const x = (roll() - 0.5) * extent,
      y = 112 * Math.sin(x * 0.008) + (roll() + roll() - 1) * 190
    wash(x, y, 22 + roll() * 95, roll() > 0.45 ? hue + '23' : '#08091937')
  }
  for (let i = 0; i < 1400; i++) {
    const x = (roll() - 0.5) * extent,
      y = (roll() - 0.5) * 760
    if (i % 25 === 0) star(x, y, roll() * 7 + 3)
    else dot(x, y, roll() * 1.3 + 0.4, i % 2 ? '#ffedb5be' : '#b5e5ffc0')
  }
  for (const r of [535, 548, 634, 790]) ring(0, 0, r, '#e8bb6746')
  if (layer === 'all') {
    wings(-1)
    wings(1)
    plate()
  }
  c.restore()
}
