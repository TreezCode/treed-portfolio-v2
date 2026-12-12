import { CanvasTexture, SRGBColorSpace } from 'three'
import { POSITIONS } from './puzzle'

const turn = Math.PI * 2
type Brush = CanvasRenderingContext2D

export function sequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function paint(w: number, h: number, draw: (context: Brush) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d')!)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return texture
}

function wash(c: Brush, x: number, y: number, r: number, color: string) {
  const gradient = c.createRadialGradient(x, y, 0, x, y, r)
  gradient.addColorStop(0, color)
  gradient.addColorStop(1, color.slice(0, 7) + '00')
  c.fillStyle = gradient
  c.fillRect(x - r, y - r, 2 * r, 2 * r)
}

function circle(c: Brush, x: number, y: number, r: number, color: string) {
  c.strokeStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, turn)
  c.stroke()
}

function star(c: Brush, x: number, y: number, size: number) {
  wash(c, x, y, size * 2, '#ffad421f')
  c.fillStyle = '#ffe3ad'
  c.beginPath()
  for (let k = 0; k < 8; k++) {
    const a = (k * turn) / 8,
      r = k % 2 ? size * 0.18 : size
    c.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r)
  }
  c.closePath()
  c.fill()
}

// An ink sky in the same coordinate system as the scene background. Only the
// central slice is visible on phones. The stars stay crisp at any aspect ratio.
export function nightSky() {
  return paint(2048, 864, (c) => {
    const next = sequence(7)
    c.fillStyle = '#030d19'
    c.fillRect(0, 0, 2048, 864)
    wash(c, 1024, 424, 750, '#145169')
    for (let i = 0; i < 1050; i++) {
      const x = next() * 2048
      const y = 440 + 114 * Math.sin(x * 0.006) + (next() + next() + next() - 1.5) * 126
      const r = 12 + next() * 106
      wash(c, x, y, r, next() > 0.47 ? '#208bb911' : '#03132925')
    }
    wash(c, 1024, 620, 360, '#01101bc9')
    const gold = '#edba673a'
    for (const r of [503, 512, 625]) {
      circle(c, 1024, 450, r, gold)
      for (let i = 0; i < 8; i++) {
        const a = (i * turn) / 8 + 0.21
        star(c, 1024 + r * Math.cos(a), 450 + r * Math.sin(a), i % 3 ? 5 : 9)
      }
    }
    for (let i = 0; i < 2330; i++) {
      const x = next() * 2048,
        y = next() * 864,
        r = next() ** 5 * 1.75 + 0.65
      c.fillStyle = ['#fff6d7ad', '#ffd9979a', '#93ceff7a', '#b4dbffff'][i % 4]
      c.fillRect(x, y, r, r)
      if (i % 70 === 0) star(c, x, y, 3 + next() * 6)
      else if (i % 10 === 0) wash(c, x, y, 7, '#8fd7ff4e')
    }
  })
}

export function halo() {
  return paint(96, 96, (c) => {
    for (const r of [48, 31, 17, 8]) wash(c, 48, 48, r, '#ffffff56')
  })
}

export function glass() {
  return paint(256, 160, (c) => {
    const sky = c.createLinearGradient(2, 0, 250, 145)
    ;['#33586b', '#548698', '#bedbde', '#75a8b7', '#50869e', '#234965'].forEach((color, i) =>
      sky.addColorStop(i * 0.2, color)
    )
    c.fillStyle = sky
    c.fillRect(0, 0, 256, 160)
    c.transform(1, 0, -0.66, 1, 0, 0)
    c.fillStyle = '#e0faff4e'
    c.fillRect(78, 0, 35, 160)
    c.fillRect(129, 0, 7, 160)
    c.fillRect(259, 0, 20, 160)
  })
}

// Darken contact points under the fixed machinery, then engrave an astrolabe
// and sixfold maker's mark into the green enamel. Draw once, off the frame loop.
export function enamel() {
  return paint(1024, 1024, (c) => {
    const next = sequence(81)
    c.fillStyle = '#174941'
    c.fillRect(0, 0, 1024, 1024)
    wash(c, 325, 250, 550, '#459d70bc')
    wash(c, 810, 732, 380, '#2f7961a1')
    for (let i = 0; i < 750; i++)
      wash(
        c,
        next() * 1024,
        next() * 1024,
        6 + next() * 76,
        next() > 0.5 ? '#92cb9420' : '#0721282a'
      )
    const gold = '#e2bb7385'
    c.translate(512, 512)
    for (const r of [290, 420, 442, 475, 488, 505]) circle(c, 0, 0, r, gold)
    c.scale(1, 1 / 0.78)
    c.lineWidth = 1.5
    for (let i = 0; i < 6; i++) {
      circle(c, 69, 0, 69, gold)
      c.rotate(turn / 6)
    }
    circle(c, 0, 0, 143, gold)
    circle(c, 0, 0, 154, gold)
    for (let i = 0; i < 36; i++) {
      if (i % 3 === 0) star(c, 162, 0, 10)
      else circle(c, 162, 0, 1.5, gold)
      c.rotate(turn / 36)
    }
    for (const [x, z] of Object.values(POSITIONS)) {
      circle(c, x * 96.6, z * 96.6, 71, '#ebbd7d98')
      wash(c, x * 96.6, z * 96.6, 110, '#031113e0')
    }
    wash(c, 206, -256, 190, '#071522bc')
    c.resetTransform()
    for (let i = 0; i < 18500; i++) {
      c.fillStyle = i % 2 ? '#020e1744' : '#addfc042'
      c.fillRect(next() * 1024, next() * 1024, 1.5, 1)
    }
  })
}

export function door() {
  return paint(352, 576, (c) => {
    const next = sequence(5)
    c.fillStyle = '#020912'
    c.fillRect(0, 0, 352, 576)
    wash(c, 172, 236, 249, '#146d89')
    wash(c, 175, 274, 150, '#031828')
    for (let i = 0; i < 280; i++) {
      c.fillStyle = '#fcdaa889'
      c.fillRect(next() * 352, next() * 576, 2, 2)
    }
    c.translate(176, 248)
    c.lineWidth = 2
    for (let i = 0; i < 6; i++) {
      circle(c, 54, 0, 54, '#ffc86a')
      c.rotate(turn / 6)
    }
    circle(c, 0, 0, 112, '#efb75b')
    circle(c, 0, 0, 131, '#fbd5848a')
    star(c, 0, 0, 17)
    star(c, 0, -131, 14)
    for (let i = 0; i < 3; i++) star(c, 0, 131 + i * 31, 15 - i * 3)
  })
}
