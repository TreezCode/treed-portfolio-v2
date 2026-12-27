// Foreground scenery for the climb. Draw these two transparent planes once,
// then let the compositor carry them past the virtual camera at different depths.
export function overhang() {
  const canvas = document.createElement('canvas')
  canvas.width = 1040
  canvas.height = 710
  const c = canvas.getContext('2d')
  if (!c) return canvas
  const leaf = new Path2D(
    'M0 0Q9 -14 4 -36L11 -29L20 -74L26 -60L39 -86L41 -53L56 -58Q47 -27 18 -14L9 -11Z'
  )
  let seed = 124
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function spray(x: number, y: number, angle: number, n: number, size: number) {
    c!.save()
    c!.translate(x, y)
    c!.rotate(angle)
    c!.scale(size, size)
    for (let i = 0; i < n; i++) {
      c!.save()
      c!.rotate(i * 2.38 + random() * 0.6)
      const zoom = 0.5 + 0.85 * random()
      c!.scale(zoom, zoom)
      const fill = c!.createLinearGradient(0, 0, 42, -80)
      fill.addColorStop(0, '#031416')
      fill.addColorStop(0.68, random() > 0.54 ? '#0e392b' : '#112a23')
      fill.addColorStop(1, random() > 0.72 ? '#e2a944' : '#40977b')
      c!.fillStyle = fill
      c!.fill(leaf)
      c!.strokeStyle = '#abdb9970'
      c!.lineWidth = 1.1
      c!.stroke(new Path2D('M0 0Q33 -39 38 -79M24 -35L16 -58M29 -42L43 -49'))
      c!.restore()
    }
    c!.restore()
  }
  const tree = new Path2D(
    'M0 0H671Q520 95 407 163Q635 165 807 64L1015 24Q835 74 794 112C654 196 475 177 347 221C227 298 142 488 0 579Z'
  )
  c.fillStyle = '#15231f'
  c.fill(tree)
  c.lineWidth = 5
  c.strokeStyle = '#a57233'
  c.stroke(tree)
  c.save()
  c.clip(tree)
  for (let i = 0; i < 29; i++) {
    c.strokeStyle = ['#0d1115', '#321d19', '#644023', '#11201b'][i % 4]
    c.lineWidth = 4 + random() * 22
    c.beginPath()
    c.moveTo(-60, 600 - i * 15)
    c.bezierCurveTo(260, 436 - i * 17, 79, 231 - i * 9, 775, -39 - i * 13)
    c.stroke()
  }
  c.restore()
  for (let i = 0; i < 28; i++) {
    const x = random() * 918
    spray(x, Math.max(86, 380 - 0.44 * x) + random() * 85 - 45, random() * 5, 9, 1.6 - x * 0.001)
  }
  for (let i = 0; i < 9; i++) spray(75 + i * 14, 612 - 24 * i, 1, 8, 1.05)
  return canvas
}

export function railLight() {
  const canvas = document.createElement('canvas')
  canvas.width = 480
  canvas.height = 2400
  const c = canvas.getContext('2d')
  if (!c) return canvas
  const metal = c.createLinearGradient(105, 0, 375, 0)
  ;[
    '#25151a',
    '#723416',
    '#ffce71',
    '#ab5621',
    '#56291f',
    '#190e14',
    '#af6026',
    '#f4b955',
    '#663019',
  ].forEach((v, i) => metal.addColorStop(i / 8, v))
  const path = (d: string, fill: string | CanvasGradient, line = 5) => {
    const form = new Path2D(d)
    c.fillStyle = fill
    c.fill(form)
    c.lineWidth = line
    c.strokeStyle = '#2c1512'
    c.stroke(form)
  }
  const wood = c.createLinearGradient(165, 0, 324, 0)
  wood.addColorStop(0, '#291415')
  wood.addColorStop(0.36, '#925122')
  wood.addColorStop(0.52, '#774519')
  wood.addColorStop(1, '#231519')
  path('M116 2400L180 490L305 490L390 2400Z', wood)
  for (let i = 0; i < 14; i++) {
    c.strokeStyle = i % 3 === 0 ? '#ffcd6655' : '#2f120d99'
    c.lineWidth = 1 + (i % 4)
    c.beginPath()
    c.moveTo(183 + i * 9, 540)
    c.quadraticCurveTo(200 + i * 7, 808 + i * 2, 145 + i * 16, 2400)
    c.stroke()
  }
  for (let i = 0; i < 6; i++) {
    c.save()
    c.translate(0, i * 22)
    path('M168 628Q202 644 321 603L321 627Q221 668 168 651Z', metal, 3)
    c.restore()
  }
  path('M212 67C213 18 269 21 268 67L264 124H216Z', metal)
  path('M111 207Q207 150 196 116L282 116Q271 150 369 207Z', metal)
  for (const y of [112, 202, 460, 510]) {
    c.save()
    c.translate(240, y)
    if (y === 112) c.scale(0.38, 0.65)
    if (y > 300) c.scale(0.76, 1)
    path('M-148 0Q0 -32 148 0L149 24Q0 -1 -149 24Z', metal)
    c.restore()
  }
  const flame = c.createRadialGradient(240, 362, 13, 242, 340, 159)
  flame.addColorStop(0, '#ffffe5')
  flame.addColorStop(0.36, '#fff9ac')
  flame.addColorStop(0.65, '#ffbd3f')
  flame.addColorStop(1, '#af3615')
  path('M107 226Q240 195 373 226L334 462Q240 441 146 462Z', flame, 9)
  for (const sign of [-1, 1]) {
    c.save()
    c.translate(240, 0)
    c.scale(sign, 1)
    path('M51 214L67 215L48 454L37 454Z', metal, 2)
    path('M57 224L124 307L116 321L56 241Z', metal, 1.5)
    path('M47 438L103 374L98 394L46 454Z', metal, 2)
    c.restore()
  }
  path('M132 477Q200 464 348 477L311 511H167Z', metal)
  return canvas
}
