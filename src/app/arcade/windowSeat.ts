// All coordinates are in the original painting. The two windows share the
// same design, but the smaller lineup has a slightly larger frame and cat.
function glass(four: boolean) {
  const path = new Path2D()
  const h = four ? 138 : 141
  const r = four ? 143 : 144
  const outer = four ? 201 : 204
  path.ellipse(0, 0, 138, h - 2, 0, 0, Math.PI * 2)
  for (let i = 0; i < 8; i++) {
    // Leave the brass between the panes, including the round finials.
    const a = (i * Math.PI) / 4
    const b = a + Math.PI / 4
    path.moveTo(Math.cos(a + 0.06) * r, Math.sin(a + 0.06) * r)
    path.arc(0, 0, r + 2, a + 0.06, b - 0.06)
    path.arc(0, 0, outer, b - 0.037, a + 0.037, true)
    path.closePath()
  }
  return path
}

function rise(t: number) {
  const x = Math.min(1, Math.max(0, t))
  return x * x * (3 - 2 * x)
}

export function windowSeat(c: CanvasRenderingContext2D, four: boolean) {
  const panes = glass(four)
  const center = four ? 834 : 1033
  // Ivy from the left-hand arch trails in front of the glass.
  const opening = new Path2D('M-208 120V-31L-175 -125L-145 -170V-217H219V120Z')
  const shadow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
  shadow.addColorStop(0, '#0812329a')
  shadow.addColorStop(1, '#090e2800')
  const fur = c.createLinearGradient(-4, -16, 3, 10)
  fur.addColorStop(0, '#ffb942')
  fur.addColorStop(0.38, '#e9700c')
  fur.addColorStop(0.76, '#ffa837')
  fur.addColorStop(1, '#8c300a')
  const bib = c.createRadialGradient(-5, 8, 2, 0, -2, 18)
  bib.addColorStop(0, '#fff0cd')
  bib.addColorStop(0.44, '#febc68')
  bib.addColorStop(0.78, '#d15810')
  bib.addColorStop(1, '#8c2f0c')
  const chest = new Path2D('M-16 -8Q-20 1 -14 8L-2 10Q14 6 18 2L15 -9Z')
  const ruff = new Path2D('M-13 -4L-6 4L-4 2L-2 8L3 3L4 4L10 -3Z')
  const head = new Path2D(
    'M-18 -2Q-17 -6 -15 -9L-15 -20Q-12 -19 -7 -15Q0 -17 7 -15Q12 -19 15 -20L15 -9Q19 -5 18 0Q15 9 0 11Q-16 8 -18 -2Z'
  )
  const stripes = new Path2D('M-5 -15L-1 -7L-1 -16H2L1 -9L5 -15M10 1L18 -3L17 0ZM11 4L17 1L16 4Z')
  const ear = new Path2D('M8 -13L14 -18L13 -10Z')
  const cheek = new Path2D('M0 -4Q1 5 6 5L14 4Q11 10 0 12Z')
  const nose = new Path2D('M-2 3Q0 2 2 3L0 5Q0 7 3 7Q1 8 0 6L0 5Z')
  const whiskers = new Path2D('M6 6Q14 4 19 5M6 7Q11 6 17 8')
  function cat(lift: number, eyes: number, gaze: number) {
    if (lift <= 0) return
    c.save()
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = rise(lift * 4)
    c.translate(four ? 869 : 1072, four ? 523 : 526)
    if (!four) c.scale(1.055, 1.055)
    c.fillStyle = bib
    c.fill(chest)
    c.fillStyle = '#ffe6b3a1'
    c.fill(ruff)
    c.translate(2 * gaze * lift, -10 * lift)
    c.rotate(0.064 - lift * (0.08 + 0.12 * gaze))
    c.lineJoin = 'round'
    c.lineWidth = 1.25
    c.fillStyle = fur
    c.fill(head)
    c.strokeStyle = '#ffe599'
    c.stroke(head)
    for (const side of [-1, 1]) {
      c.save()
      c.scale(side, 1)
      c.fillStyle = '#8b2810'
      c.fill(ear)
      c.fillStyle = '#b13c096c'
      c.fill(stripes)
      c.translate(side * gaze * 1.8, -1.7 * lift)
      c.fillStyle = '#fff4cd'
      c.fill(cheek)
      c.fillStyle = '#632115'
      c.fill(nose)
      c.strokeStyle = '#fffde1c9'
      c.lineWidth = 0.65
      c.stroke(whiskers)
      c.translate(7, 0)
      c.scale(0.96, 0.15 + 0.75 * eyes)
      c.beginPath()
      c.arc(0, 0, 3.85, 0, 2 * Math.PI)
      c.fillStyle = '#49230c'
      c.fill()
      c.beginPath()
      c.arc(0, 0, 3, 0, 2 * Math.PI)
      c.fillStyle = '#d7ef91'
      c.fill()
      c.translate(side * gaze, -1)
      c.beginPath()
      c.ellipse(0, 0, 2.1, 2.75, 0, 0, 2 * Math.PI)
      c.fillStyle = '#171124'
      c.fill()
      c.beginPath()
      c.arc(-side * 0.85, -1, 0.93, 0, 2 * Math.PI)
      c.fillStyle = '#fff'
      c.fill()
      c.restore()
    }
    c.restore()
  }

  function crossing(
    whale: NonNullable<Window['drawWhale']>,
    elapsed: number,
    reduced: boolean,
    pet: number
  ) {
    const t = reduced ? 5 : elapsed % 17
    if (t > 10) return
    const x = 350 - 70 * t - 38 * Math.sin((t * Math.PI) / 5)
    const y = -50 - 36 * Math.sin(t * 0.57) - 8 * Math.cos(t * 1.14)
    // The cat pricks up its ears just before the nose emerges, follows
    // Morrow's gaze, blinks, then curls back up on the original cushion.
    const lift = rise((t - 0.1) / 0.68) * rise((9.15 - t) / 1.05)
    const blink = 1 - rise(1 - Math.abs(t - 3.4) / 0.19)
    cat(
      Math.max(lift, pet),
      rise((lift - 0.15) * 1.3) * blink * (1 - pet),
      Math.tanh((x - 68) / 144)
    )
    c.save()
    c.globalCompositeOperation = 'source-over'
    c.translate(center, 313)
    c.save()
    // The moon is above the window seat. As Morrow crosses it, the patch
    // of shadow travels over the cushions, the cat and the floorboards.
    c.globalAlpha = rise((t - 0.6) / 1.6) * rise((6.15 - t) / 1.9)
    c.translate((x - 97) * 1.55, 239)
    c.rotate(-0.31)
    c.scale(230, 310)
    c.fillStyle = shadow
    c.fillRect(-1, -1, 2, 2)
    c.restore()
    c.clip(panes)
    c.clip(opening)
    c.translate(x, y)
    c.rotate(0.071 * Math.cos(t * 0.57))
    c.scale(0.412, 0.412)
    whale(c, t, 3, reduced)
    c.restore()
  }
  return (
    whale: Window['drawWhale'],
    elapsed: number,
    reduced: boolean,
    petTime: number,
    star: number,
    guide: number
  ) => {
    if (!reduced && guide >= 0 && guide < 2.8) {
      const lift = rise(guide * 3.9) * rise((2.8 - guide) * 2)
      const blink = 1 - rise(1 - Math.abs(guide - 0.52) / 0.13)
      cat(lift, lift * blink, -Math.min(1, guide * 1.6))
      return
    }
    const purr = rise(petTime * 3) * rise((2.15 - petTime) * 1.8)
    if (whale && (reduced || elapsed % 17 <= 10)) {
      crossing(whale, elapsed, reduced, purr)
      return
    }
    // Between visits, a little glance follows the streak in the sky.
    const lift = reduced ? 0 : rise(star * 2.9) * rise((2.55 - star) * 1.6)
    cat(Math.max(lift, purr), rise(lift) * (1 - purr), Math.cos(Math.min(1, star) * Math.PI) * lift)
  }
}
