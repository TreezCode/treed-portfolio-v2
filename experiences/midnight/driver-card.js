// The editor, garage and downloaded collectible share the same marks and print.
window.DriverCard = (() => {
  const { PI, sin, cos } = Math
  const ink = '#090e20',
    paper = '#fff6e6',
    dim = '#bfcbe2'
  const metals = ['#bec9df', '#98e5d3', '#88dffe', '#c5b4ff', '#ffac75', '#ffd287']
  const badges = [
    'M-49 32L-9 -39L9 -7L21 -24L49 32H22L6 4L-3 16L-10 3L-28 32Z M-16 32L-6 16L4 32Z',
    'M-49 -27H49L32 -9H-33Z M-27 -2H24L8 15H-12Z M-7 22H1L-10 36L-22 22Z',
    'M9 -44H42L6 -5H34L-30 46L-11 9H-40Z',
    'M0 -43Q6 -6 38 0Q6 6 0 43Q-6 6 -38 0Q-6 -6 0 -43Z',
  ]
  function shape(c, path, color, weight = 0) {
    const p = new Path2D(path)
    if (weight) {
      c.strokeStyle = color
      c.lineWidth = weight
      c.stroke(p)
    } else {
      c.fillStyle = color
      c.fill(p)
    }
  }
  function emblem(c, index, x, y, size, color) {
    c.save()
    c.translate(x, y)
    c.scale(size / 100, size / 100)
    shape(c, badges[index] || badges[0], color)
    if (index === 3)
      shape(c, 'M-25 4C-45 13 -55 30 -34 26C-14 23 41 -9 45 -21C49 -33 27 -24 17 -19', color, 5)
    c.restore()
  }
  function fade(c, x, y, x2, y2, ...colors) {
    const g = c.createLinearGradient(x, y, x2, y2)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  function fill(c, color, x, y, w, h) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function glow(c, x, y, r, color) {
    const light = c.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(1, color.slice(0, 7) + '00')
    fill(c, light, x - r, y - r, r * 2, r * 2)
  }
  // A fixed print before a driver owns a car. Leave its identity a surprise.
  function night(c) {
    fill(
      c,
      fade(c, 0, 120, 0, 700, '#0a143f', '#4f4c8b', '#fc7466', '#ffd17e'),
      500,
      120,
      1100,
      600
    )
    let seed = 9371
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    for (let i = 1; i < 210; i++) {
      const x = 635 + rand() * 971,
        y = 133 + rand() * 285
      const r = i % 15 ? 0.9 : 2.5
      fill(c, '#fffbd898', x, y, r * 2, r * 2)
      if (r > 1) glow(c, x, y, 13, '#fff7deaa')
    }
    glow(c, 1240, 385, 288, '#ffb35caa')
    c.beginPath()
    c.arc(1240, 385, 126, 0, 2 * PI)
    c.fillStyle = fade(c, 0, 262, 0, 484, '#fffde0', '#ffcd86', '#ff8461')
    c.fill()
    const layers = ['#6e4572', '#4c3764', '#2a2752', '#151835']
    layers.forEach((tint, i) => {
      c.beginPath()
      c.moveTo(500, 710)
      for (let x = 500; x <= 1600; x += 4) {
        const y =
          436 +
          i * 41 +
          46 * sin(x / 102 + i) +
          26 * sin(x / 36 + i * 3) +
          13 * cos(x / 14) +
          5 * cos(x * 2)
        c.lineTo(x, y)
      }
      c.lineTo(1600, 710)
      c.closePath()
      c.fillStyle = tint
      c.fill()
    })
    for (let i = 0; i < 75; i++) {
      const x = 601 + i * 14,
        h = 11 + ((i * 71.3) % 44)
      fill(c, '#13152e', x, 565 - h, 14, h + 18)
      if (i % 3) fill(c, '#ffdb97', x + 4, 576 - h, 5, 3)
    }
    fill(c, '#0b1027', 540, 578, 1060, 132)
    shape(c, 'M1050 580C1265 583 832 594 1290 717H580Q700 631 943 606T1045 580Z', '#4b374d')
    shape(
      c,
      'M1050 580Q1114 585 969 611Q856 631 908 703L925 703Q857 631 1001 609Q1113 585 1050 580Z',
      '#ffd491'
    )
    for (let i = 0; i < 13; i++) {
      const x = 1520 - i * 26,
        y = 442 + sin(i * 1.92) * 8
      c.save()
      c.translate(x, y + 122)
      c.scale(1, 1.65 + 0.54 * sin(i))
      shape(
        c,
        'M-3 0L-3 -7H-23L-9 -33H-17L-6 -54H-11L0 -94L11 -54H6L17 -33H9L23 -7H3V0Z',
        '#10132c'
      )
      c.restore()
    }
  }
  // Cup silhouettes remain hollow until a driver wins that division.
  function trophy(c, x, y, won, gold) {
    const tint = won ? gold : '#68738d'
    c.save()
    c.translate(x, y)
    c.lineJoin = 'round'
    shape(c, 'M-20 -22H-36Q-35 2 -14 2M20 -22H36Q35 2 14 2', tint, 5)
    const bowl = 'M-21 -29H21V-14Q21 7 4 10V21H14L20 29H-20L-14 21H-4V10Q-21 7 -21 -14Z'
    shape(c, bowl, tint, won ? 0 : 4)
    if (won) shape(c, 'M-6 -12L0 -19L6 -12L0 -5Z', ink)
    c.restore()
  }
  // One die per cup. The first four admit a driver to the next division.
  // The fifth certifies the championship before the separate First Keys race.
  const dies = [
    'M-19 8L-9 -8H0L-10 8ZM-5 8L5 -8H14L4 8ZM9 8L19 -8H28L18 8Z',
    'M-26 8L-11 -8L-3 1L8 -11L26 8H16L8 0L0 8H-6L-11 2L-17 8Z',
    'M-28 -8H28L21 -2H-21ZM-16 1H16L10 6H-10ZM-6 9H6L0 14Z',
    'M-3 -12C-12 3 2 11 13 4A15 15 0 1 1 -3 -12ZM9 -12L12 -5L19 -3L12 -1L9 5L7 -1L1 -3L7 -5Z',
    'M-21 -8L-10 -2L0 -13L10 -2L21 -8L16 5H-16ZM-16 8H16V12H-16Z',
  ]
  const impressions = new Map()
  function makeStamp(level) {
    const canvas = document.createElement('canvas')
    canvas.width = 900
    canvas.height = 360
    const c = canvas.getContext('2d')
    c.scale(3, 3)
    c.translate(150, 60)
    const tint = metals[level]
    const label = level === 5 ? 'CHAMPION' : window.Club.cups[level].name.toUpperCase()
    const outline = 'M-34 -42L-23 -56H23L34 -42H130L145 -27V32L130 47H-130L-145 32V-27L-130 -42Z'
    c.lineJoin = 'round'
    shape(c, outline, tint + '13')
    shape(c, outline, tint, 5)
    shape(c, 'M-132 31L-125 38H125L132 31M-123 -32H-38M38 -32H123', tint, 2)
    c.save()
    c.translate(level === 1 ? -4.5 : 0, level === 4 ? -37 : -35)
    if (level === 4) c.scale(0.87, 0.87)
    shape(c, dies[level - 1], tint)
    c.restore()
    c.font = '900 56px "Arial Black",Arial,sans-serif'
    c.textAlign = 'center'
    c.save()
    c.translate(-4, 25)
    const text = c.measureText(label)
    const height = text.actualBoundingBoxAscent || 40
    c.transform(Math.min(1, 240 / text.width), 0, -0.19, Math.min(1, 40 / height), 0, 0)
    c.fillStyle = tint
    c.fillText(label, 0, 0)
    c.restore()
    // A deterministic dry-ink texture stays in register between the handoff
    // and the exported print. Wear only the ink, never the surface below it.
    c.globalCompositeOperation = 'destination-out'
    let seed = level * 431
    const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 860; i++) {
      c.globalAlpha = 0.2 + rand() * 0.75
      c.fillRect(rand() * 300 - 150, rand() * 120 - 60, 0.5 + 2 * rand(), 0.5 + rand())
    }
    return canvas
  }
  function stamp(c, level, x, y, width) {
    if (!Number.isInteger(level) || level < 1 || level > dies.length) return
    if (!impressions.has(level)) impressions.set(level, makeStamp(level))
    c.drawImage(impressions.get(level), x - width / 2, y - width / 5, width, (2 * width) / 5)
  }
  function seal(c, id, metal, color, member) {
    c.save()
    c.translate(245, 331)
    c.scale(0.925, 0.925)
    const foil = fade(
      c,
      -139,
      -115,
      155,
      118,
      metal,
      '#9df9f2',
      '#ddd3ff',
      paper,
      metal,
      '#ff9ec1',
      '#9ca7ff',
      paper,
      metal
    )
    const ring = (r, tint, stroke = 0) => {
      c.beginPath()
      c.arc(0, 0, r, 0, PI * 2)
      if (stroke) {
        c.strokeStyle = tint
        c.lineWidth = stroke
        c.stroke()
      } else {
        c.fillStyle = tint
        c.fill()
      }
    }
    ring(177, ink)
    ring(174, foil, 5)
    ring(162, metal, 2)
    // Engraved radial lines and a single, continuous interwoven rosette.
    for (let i = 0; i < 120; i++) {
      c.save()
      c.rotate((PI * i) / 60)
      fill(c, i % 5 === 0 ? paper : metal, -1.25, -155, 2.5, i % 5 === 0 ? 18 : 8)
      c.restore()
    }
    ring(130, foil)
    c.beginPath()
    for (let i = 0; i <= 1440; i++) {
      const t = (i * PI) / 720
      c.lineTo(106 * cos(9 * t) + 22 * cos(41 * t), 106 * sin(9 * t) + 22 * sin(41 * t))
    }
    c.lineWidth = 1.6
    c.strokeStyle = '#111328a3'
    c.stroke()
    ring(83, ink)
    emblem(c, id.emblem || 0, 0, 0, 133, member ? foil : color)
    c.restore()
  }
  function ledger(c, type, p, slot, metal, color, gold) {
    const club = window.Club,
      id = p.identity || {}
    const dimmer = '#8994ae'
    const count = Math.floor(p.round / 3)
    shape(c, 'M0 135H583L449 701H0Z', '#0b112577')
    seal(c, id, metal, color, p.medal)
    shape(c, 'M577 135H583L449 701H443Z', metal)
    shape(c, 'M589 135H592L458 701H455Z', color)
    const number = id.number || String(slot + 1).padStart(2, '0')
    const handle = club.driverName(p, slot)
    type('#' + number, 231, 570, 77, color, 175, true, -3, 'center')
    type(handle, 231, 654, handle.length > 11 ? 56 : 68, paper, 376, true, -1, 'center')
    const star = 'M0 -24L7 -8L24 -7L11 5L15 22L0 13L-15 22L-11 5L-24 -7L-7 -8Z'
    type('DIVISION', 631, 205, 34, dim, 227, false, 2)
    type('SPONSOR', 953, 205, 34, dim, 211, false, 2)
    type('MARKS', 1265, 205, 34, dim, 150, false, 2)
    type('PRO', 1450, 205, 34, dim, 91, false, 2)
    club.cups.forEach((cup, d) => {
      const y = 270 + d * 94
      const s = club.standings(p, d)
      const earned = d < count
      fill(c, '#ffffff28', 608, y - 47, 932, 2)
      c.save()
      c.translate(638, y)
      c.scale(0.72, 0.72)
      trophy(c, 0, 0, earned, gold)
      c.restore()
      type(
        cup.name.toUpperCase(),
        694,
        y + 16,
        42,
        earned ? paper : d === count ? color : dimmer,
        190,
        true,
        -1
      )
      type(cup.sponsor, 956, y + 15, 40, s.signed ? paper : dimmer, 250)
      if (s.signed) {
        c.save()
        c.translate(930, y)
        shape(c, 'M-14 0L-5 10L13 -12', color, 7)
        c.restore()
      }
      s.legs.forEach((leg, i) => {
        const x = 1265 + i * 42
        shape(
          c,
          'M' + x + ' ' + (y + 14) + 'l12 -28h25l-12 28Z',
          leg.mark ? color : '#617089',
          leg.mark ? 0 : 3
        )
      })
      const pro = s.legs.filter((_, i) => p.seals.includes(3 * d + i)).length
      type(String(pro), 1447, y + 17, 47, pro ? '#ffe1a0' : dimmer, 51, true, -1)
      c.save()
      c.translate(1518, y)
      shape(c, star, pro ? gold : '#68738d', pro ? 0 : 3)
      c.restore()
    })
    const h = p.homecoming
    const clock = (t) => (t ? window.Society.clock(t) : '—')
    const history = (label, value, x, width) => {
      type(label, x, 747, 32, dim, width, false, 3)
      type(value, x, 807, 56, value === '—' ? dimmer : paper, width, true, -1)
    }
    history('FIRST CAR', club.getCar(p.starter)?.name.toUpperCase() || '—', 61, 394)
    history('FIRST RUN', clock(h?.first?.time), 520, 312)
    history('FIRST KEYS', clock(h?.finish), 893, 306)
    if (p.seals.includes(15)) {
      c.save()
      c.translate(1179, 735)
      c.scale(0.78, 0.78)
      shape(c, star, gold)
      c.restore()
    }
    history('PRO STARS', p.seals.length + ' / 16', 1276, 251)
    for (const x of [485, 853, 1234]) fill(c, '#ffffff30', x, 727, 2, 82)
    fill(c, '#ffffff30', 48, 827, 1504, 2)
    for (let i = 0; i < dies.length; i++) {
      c.save()
      c.translate(184 + i * 308, 890)
      if (i < count) {
        c.rotate([-0.048, 0.034, -0.026, 0.041, -0.052][i])
        stamp(c, i + 1, 0, 0, 265)
      } else {
        shape(c, 'M-107 -23V-36H-89M89 -36H107V-23M-107 23V36H-89M89 36H107V23', '#495471', 3)
        type('0' + (i + 1), 0, 15, 41, '#68738d', 95, true, 1, 'center')
      }
      c.restore()
    }
  }
  function print({ profile: p, slot = 0, photo }, back) {
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = 960
    const c = canvas.getContext('2d')
    const club = window.Club
    const id = p.identity || {},
      color = id.color || club.inks[slot]
    const name = club.driverName(p, slot)
    const car = club.getCar(club.driverCar(p))
    const rank = club.driverTitle(p).toUpperCase()
    const titles = Math.floor(p.round / 3)
    const metal = metals[p.medal ? 5 : Math.min(4, titles)]
    const foil = fade(c, 0, 0, 1600, 560, metal, paper, metal, ink, metal, paper, metal)
    const gold = fade(c, 0, -32, 0, 32, '#ffbb52', '#ffefd2', '#eda151')
    function type(str, x, y, size, tint, width, display = false, spacing = 0, align = 'left') {
      c.save()
      c.translate(x, y)
      c.font = display
        ? '900 ' + size + 'px "Arial Black",Arial,sans-serif'
        : 'bold ' + size + 'px Arial,sans-serif'
      if ('letterSpacing' in c) c.letterSpacing = spacing + 'px'
      c.textAlign = align
      const factor = Math.min(1, width / Math.max(1, c.measureText(str).width))
      c.transform(factor, 0, display ? -0.192 : 0, 1, 0, 0)
      c.fillStyle = tint
      c.fillText(str, 0, 0)
      c.restore()
    }

    fill(c, ink, 0, 0, 1600, 960)
    fill(c, fade(c, 0, 0, 1600, 960, '#181d36', ink, '#121930', ink), 0, 0, 1600, 960)
    glow(c, 234, 488, 740, color + '34')
    // Motif cut into the casing behind the racing number.
    c.save()
    if (back) c.clip(new Path2D('M0 135H583L449 701H0Z'))
    for (let i = 0; i < 68; i++) {
      const y = 149 + i * 8.3
      shape(
        c,
        'M0 ' + y + 'L260 ' + (y + 64 * sin(0.047 * i)) + 'L681 ' + (y - 128 * sin(0.031 * i)),
        color + '19',
        1.2
      )
    }
    c.restore()
    if (back) ledger(c, type, p, slot, metal, color, gold)
    else {
      const seam = 'M726 135H1600V701H577Z'
      c.save()
      c.clip(new Path2D(seam))
      if (photo && car) c.drawImage(photo, 573, 130, 1036, 583)
      else night(c)
      fill(c, fade(c, 0, 515, 0, 701, '#080c1c00', '#080c1c50', '#080c1cf0'), 500, 515, 1100, 186)
      fill(c, fade(c, 604, 300, 814, 350, '#090c22e8', '#090c2200'), 500, 135, 1100, 582)
      c.restore()
      shape(c, 'M717 135H735L586 701H568Z', color)
      shape(c, 'M699 135H704L555 701H550Z', metal)
      // Racing shield, personal mark and competition number.
      const shield = 'M76 229L160 205L244 229V304Q239 359 160 395Q81 359 76 304Z'
      shape(c, shield, ink)
      shape(c, shield, metal, 6)
      shape(c, 'M90 240L160 220L230 240V304Q224 350 160 379Q96 350 90 304Z', color, 3)
      emblem(c, id.emblem || 0, 160, 293, 111, color)
      if (p.medal) {
        for (const dir of [-1, 1]) {
          c.save()
          c.translate(160, 399)
          c.scale(dir, 1)
          shape(c, 'M3 7 Q107 -25 109 -149', metal, 3)
          for (let i = 0; i < 8; i++) {
            c.save()
            const a = i * 0.166 + 0.22
            c.translate(109 * sin(a), -145 + 148 * cos(a))
            c.rotate(-a)
            shape(c, 'M0 0Q5 19 30 11Q24 2 0 0Z', metal)
            c.restore()
          }
          c.restore()
        }
      }
      type(id.number || String(slot + 1).padStart(2, '0'), 292, 388, 237, color, 297, true, -12)
      // Fit long handles by reducing both dimensions. Keep the whole name
      // within the same band, including tall diacritics in the fallback font.
      c.font = '900 130px "Arial Black",Arial,sans-serif'
      const measure = c.measureText(name)
      const cap = measure.actualBoundingBoxAscent || 94
      const drop = measure.actualBoundingBoxDescent || 0
      const fit = Math.min(
        1,
        141 / (cap + drop),
        Math.max(0.54, Math.sqrt(526 / Math.max(1, measure.width)))
      )
      type(name, 57, 492 + fit * (cap - drop) * 0.5, 130 * fit, paper, 502, true, -3 * fit)
      type(rank, 64, 639, 52, metal, 455, true, -1)
      type(
        car ? car.name.toUpperCase() : 'FIRST NIGHT',
        1530,
        650,
        52,
        paper,
        714,
        true,
        0.8,
        'right'
      )

      // The strike pattern on the lower edge records the five championships.
      const stat = (label, value, x, width) => {
        type(label, x, 784, 36, dim, width, false, 3)
        type(String(value), x, 873, 81, paper, width, true, -2)
      }
      stat('RACES', p.races, 62, 224)
      stat('WINS', p.wins, 350, 217)
      stat('SPONSORS', p.contracts.length + ' / 5', 631, 282)
      for (const x of [315, 594, 961]) fill(c, '#ffffff30', x, 761, 2, 119)
      type('CUPS', 1000, 784, 36, dim, 245, false, 3)
      type(titles + ' / 5', 1534, 784, 36, metal, 195, false, 1, 'right')
      for (let i = 0; i < 5; i++) trophy(c, 1040 + i * 113, 846, i < titles, gold)
      fill(c, '#11182d', 0, 919, 1600, 41)
      for (let i = 0; i < 5; i++) {
        const x = 320 * i
        shape(c, 'M' + x + ' 919h310l-15 41h-310Z', i < titles ? metal : color + '44')
      }
    }
    // Club wordmark. Foil finish brightens as each class is cleared.
    fill(c, '#070b1acc', 0, 0, 1600, 135)
    fill(c, foil, 0, 132, 1600, 3)
    fill(c, foil, 0, 701, 1600, 3)
    for (let i = 0; i < 3; i++) {
      const x = 62 + i * 33
      shape(c, 'M' + x + ' 91l23 -45h24l-23 45Z', color)
    }
    type('MIDNIGHT MOTOR CLUB', 197, 90, 52, paper, 832, true, -1.8)
    type(back ? 'CAREER RECORD' : 'RACING LICENSE', 1538, 86, 37, dim, 465, false, 5, 'right')
    fill(c, color, 0, 952, 1600, 8)
    if (p.medal) fill(c, foil, 0, 0, 1600, 8)
    return canvas
  }
  return {
    draw: (options) => print(options, false),
    reverse: (options) => print(options, true),
    emblem,
    stamp,
  }
})()
