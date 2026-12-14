// Table coordinates are in inches of the key model. Keep print and timber in
// a single draw. The split ring casts the silhouette of its actual geometry.
window.PitBench = function ({ driver, slot, level, photo, accent }) {
  const T = THREE,
    { PI, sin, cos } = Math
  const scene = new T.Scene()
  const lens = new T.PerspectiveCamera(28, 1, 0.1, 80)
  const bay = level + 1,
    cup = Club.cups[level]
  const key = SocietyKey({ model: cup.name, paint: accent, bay })
  const id = Club.driverName(driver, slot)
  const number = driver.identity?.number || '0' + (slot + 1)
  let seed = 1744 + level
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const table = INK.surface(2304, 1536, (c, w, h) => {
    const box = (x, y, a, b, fill) => {
      c.fillStyle = fill
      c.fillRect(x, y, a, b)
    }
    const text = (s, x, y, font, color, max = 500) => {
      c.font = font
      c.fillStyle = color
      c.fillText(s, x, y, max)
    }
    const path = (points, ink, line = 1) => {
      c.strokeStyle = ink
      c.lineWidth = line
      c.beginPath()
      for (const [x, y] of points) c.lineTo(x, y)
      c.stroke()
    }
    const rotate = (x, y, a, paint) => {
      c.save()
      c.translate(x, y)
      c.rotate(a)
      paint()
      c.restore()
    }
    const shade = (blur, x = 6, y = 13) => {
      c.shadowColor = '#0b0506d9'
      c.shadowBlur = blur
      c.shadowOffsetX = x
      c.shadowOffsetY = y
    }
    // A worn bench, planed along the length and scarred across the grain.
    box(0, 0, w, h, '#361c1c')
    for (let y = -81; y < h; y += 222) {
      box(
        0,
        y,
        w,
        220,
        INK.grad(c, y, y + 220, ['#613322', '#a55c30', '#734024', '#894528', '#562d20'])
      )
      box(0, y, w, 4, '#f9b46c91')
      box(0, y + 215, w, 6, '#1e0e0d')
      for (let j = 0; j < 430; j++) {
        const x = random() * w,
          t = y + random() * 219
        const sway = 9 * sin(t * 0.064) + 1,
          length = random() * 600 + 8
        c.strokeStyle = random() > 0.48 ? '#ffb66427' : '#190f1270'
        c.lineWidth = 0.45 + random() ** 3 * 3
        c.beginPath()
        c.moveTo(x - 110, t)
        c.bezierCurveTo(x, t + sway, x + length * 0.9, t - sway, x + length, t + random() * 3)
        c.stroke()
      }
    }
    for (let i = 0; i < 1600; i++) {
      const x = random() * w,
        y = random() * h,
        r = random() ** 3 * 87
      path(
        [
          [x, y],
          [x + r, y + r * (random() - 0.5) * 2],
        ],
        i % 3 ? '#ffda9a32' : '#1f0a1270',
        random() * 1.9
      )
    }
    for (const [x, y, r] of [
      [716, 552, 148],
      [1390, 1334, 137],
    ]) {
      for (let i = 0; i < 180; i++) {
        c.strokeStyle = '#23131c21'
        c.lineWidth = 1 + random() * 3
        const a = random() * 6
        c.beginPath()
        c.arc(x, y, r + random() * 12, a, a + random() * 0.95)
        c.stroke()
      }
    }
    // Ribbed tool liner, forged combination spanner and assorted sockets.
    rotate(1516, 220, 0.31, () => {
      c.save()
      shade(22)
      box(0, -410, 680, 1210, '#161a21')
      c.restore()
      for (let i = 12; i < 680; i += 9) box(i, -410, 3, 1198, '#424655')
      const steel = INK.grad(c, -46, 50, [
        '#17172a',
        '#dde5ed',
        '#75819d',
        '#484e62',
        '#becbde',
        '#fffef2',
        '#5f718b',
        '#161525',
      ])
      rotate(196, 505, -1.69, () => {
        const wrench = new Path2D(
          'M-45 -73 Q-124 -30 -57 53 Q-21 83 27 51 Q52 34 92 32 L460 29 Q525 26 540 46 A66 66 0 1 0 540 -46 Q517 -22 460 -29 L92 -32 Q65 -31 42 -57 Q9 -91 -19 -82 L21 -10 L-25 18 L-59 -40 Z'
        )
        wrench.moveTo(627, 0)
        for (let j = 0; j <= 24; j++) {
          const a = (j * PI) / 12,
            r = j % 2 ? 32 : 39
          wrench.lineTo(588 + r * cos(a), r * sin(a))
        }
        c.save()
        shade(12, -9, 6)
        c.fillStyle = steel
        c.fill(wrench, 'evenodd')
        c.restore()
        c.strokeStyle = '#fff6e0b5'
        c.lineWidth = 2.3
        c.stroke(wrench)
        box(120, -15, 325, 30, '#383a48be')
        text('M / C    14    FORGED', 150, 7, 'bold 20px monospace', '#dbe1f3')
        text('14', 50, 10, 'bold 29px Arial', '#26283b')
      })
    })
    function socket(x, y, r) {
      c.save()
      shade(12)
      INK.disk(c, x + 4, y + 7, r, '#141220')
      c.restore()
      INK.disk(
        c,
        x,
        y,
        r,
        INK.grad(c, y - r, y + r, ['#fff2ce', '#546484', '#1e1c25', '#b1c3dc', '#fff8cf'])
      )
      INK.disk(c, x, y, r * 0.86, '#32313e')
      c.beginPath()
      for (let j = 0; j < 6; j++)
        c.lineTo(x + cos((j * PI) / 3) * r * 0.72, y + sin((j * PI) / 3) * r * 0.72)
      c.fillStyle = '#111019'
      c.fill()
      c.strokeStyle = '#ccd6df'
      c.lineWidth = 2
      c.stroke()
    }
    socket(1495, 539, 44)
    socket(1585, 505, 32)
    socket(1394, 1159, 32)
    rotate(1354, 1090, -0.26, () => {
      c.save()
      shade(12)
      box(0, -13, 564, 26, INK.grad(c, -13, 13, ['#a13421', '#ff9145', '#d7492a', '#901b21']))
      c.restore()
      path(
        [
          [0, -13],
          [0, 13],
          [-48, 0],
          [0, -13],
        ],
        '#deb075',
        2
      )
      c.fillStyle = '#f0c592'
      c.fill()
      box(-48, -2, 10, 5, '#282238')
      text('MOTOR CLUB     •     No. 2', 46, 5, 'bold 13px monospace', '#ffd697')
    })
    // Last photograph before the move. This is the player's 3D car
    // in the old bay, including the real paint, plate and number.
    rotate(770, 439, -0.24, () => {
      c.scale(0.82, 0.82)
      c.save()
      shade(24)
      box(-268, -195, 536, 416, '#171217')
      c.restore()
      box(-268, -195, 536, 416, INK.grad(c, -192, 220, ['#ccc4bb', '#fcf1df', '#cbc3b8']))
      c.drawImage(photo, -251, -175, 502, 317)
      box(-251, -175, 502, 317, '#cd6c370e')
      text(
        Club.getCar(driver.selected).name + '    /    BAY 0' + level,
        -233,
        189,
        'italic bold 29px Georgia',
        '#262330'
      )
      rotate(0, -191, 0.03, () => box(-99, -30, 198, 60, '#dfb974ae'))
    })
    // Perforated shop docket with a carbon copy left under it.
    rotate(1180, 777, 0.154, () => {
      c.save()
      shade(26)
      box(-290, -268, 612, 556, '#a95226')
      c.restore()
      rotate(9, -8, -0.04, () => box(-298, -274, 613, 553, '#c57b43'))
      rotate(0, 0, 0.035, () => {
        c.save()
        shade(7, 2, 4)
        box(-302, -280, 604, 560, '#ead5aa')
        c.restore()
        const blue = '#2a3544',
          red = '#b4452a'
        box(-289, -267, 578, 534, INK.grad(c, -267, 267, ['#f7e5ba', '#efd9ac', '#e3c090']))
        for (let i = 0; i < 12; i++) INK.disk(c, -283, i * 45 - 248, 6, '#58301b')
        for (let i = 0; i < 3; i++) rotate(-246 + i * 16, -249, 0.43, () => box(0, 0, 11, 27, red))
        text('MIDNIGHT MOTOR CLUB', -191, -228, 'italic 900 25px Arial', blue, 304)
        text('PROPERTY', 142, -229, 'bold 19px monospace', red)
        box(-260, -212, 524, 4, blue)
        for (const y of [-118, 111, 186]) box(-260, y, 524, 1.5, '#9e8565')
        text('ISSUED TO', -252, -181, 'bold 16px monospace', red)
        text(id, -252, -138, '900 30px Arial', blue, 129)
        text('DRIVER', 156, -180, 'bold 16px monospace', red)
        text('#' + number, 157, -137, 'italic 900 38px Arial', blue, 108)
        text('GARAGE', 128, -72, 'bold 19px monospace', red)
        text('0' + bay, 95, 36, 'italic 1000 107px Arial', blue, 166)
        text(cup.bay.toUpperCase(), 121, 78, 'bold 18px Arial', blue, 138)
        text('AUTHORIZED BY', 98, 137, 'bold 14px monospace', red)
        rotate(128, 183, -0.13, () => {
          text(Club.rivals[level - 1].name, -10, -4, 'italic bold 47px Georgia', blue, 136)
          path(
            [
              [-39, 4],
              [122, -4],
              [35, 9],
            ],
            blue,
            1.6
          )
        })
        for (let i = 0; i < 88; i++) box(-248 + i * 3, 217, random() > 0.52 ? 1 : 2, 29, blue)
        text('KEY   /   0' + bay, 112, 240, 'bold 18px monospace', blue)
        for (let i = 0; i < 7500; i++)
          box(
            random() * 587 - 290,
            random() * 540 - 270,
            1.7,
            0.9,
            random() > 0.5 ? '#5c29242a' : '#fffaec78'
          )
      })
    })
    // Amber task lamp crossed with cold spill from the service road.
    const pool = c.createRadialGradient(1102, 648, 90, 1132, 698, 853)
    for (const [p, col] of [
      [0, '#ffdfa008'],
      [0.39, '#50201630'],
      [0.66, '#1211239e'],
      [1, '#090b19f8'],
    ])
      pool.addColorStop(p, col)
    box(0, 0, w, h, pool)
    c.globalCompositeOperation = 'screen'
    const rim = c.createLinearGradient(1350, 620, 1860, 330)
    rim.addColorStop(0, '#17296100')
    rim.addColorStop(0.63, '#2762ac70')
    rim.addColorStop(1, '#0e24512b')
    box(0, 0, w, h, rim)
  })
  const board = new T.Mesh(new T.PlaneGeometry(18, 12), new T.MeshBasicMaterial({ map: table }))
  const shade = INK.surface(512, 768, (c, w, h) => {
    const { index, attributes } = key.children[0].geometry
    const pos = attributes.position
    const shape = new Path2D()
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i),
        b = index.getX(i + 1),
        d = index.getX(i + 2)
      // Skip backs so opposed faces can't cancel in the winding fill.
      if (
        (pos.getX(b) - pos.getX(a)) * (pos.getY(d) - pos.getY(a)) <=
        (pos.getY(b) - pos.getY(a)) * (pos.getX(d) - pos.getX(a))
      )
        continue
      for (let j = 0; j < 3; j++) {
        const n = index.getX(i + j)
        const x = w / 2 + pos.getX(n) * 170,
          y = h / 2 - pos.getY(n) * 170
        if (!j) shape.moveTo(x, y)
        else shape.lineTo(x, y)
      }
      shape.closePath()
    }
    c.fillStyle = '#190c10'
    c.filter = 'blur(7px)'
    c.fill(shape)
  })
  const shadow = new T.Mesh(
    new T.PlaneGeometry(512 / 170, 768 / 170),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
  )
  scene.background = new T.Color('#090b19')
  scene.add(board, shadow, key)
  return {
    draw(renderer, w, h, time, raise, calm) {
      const tall = w / h < 1.05
      const intro = calm ? 0 : Math.exp(-2.8 * time)
      const height =
        (tall ? Math.max(10.25, (5.85 * h) / w) : Math.max(7.4, (8.85 * h) / w)) *
        (1 + 0.14 * intro)
      lens.aspect = w / h
      lens.position.set(-0.2 + intro * 0.65, -1.08 - intro * 1.7, height * 2)
      lens.lookAt(0, 0, 0)
      lens.setViewOffset(w, h, (tall ? 0.013 : -0.185) * w, (tall ? 0.15 : 0.006) * h, w, h)
      lens.updateProjectionMatrix()
      key.rotation.set(
        0.025 + raise * 0.29,
        (calm ? 0 : 0.043 * sin(time * 1.4)) - 0.71 * raise,
        -0.35 + 0.47 * raise
      )
      key.position.set(-0.25 - 0.31 * raise, -0.13 + raise * 1.47, 0.24 + raise * 4.8)
      shadow.rotation.z = key.rotation.z
      shadow.position.set(-0.184 + 0.16 * raise, -0.201 - 0.23 * raise, 0.012)
      shadow.material.opacity = 0.81 * (1 - raise)
      renderer.render(scene, lens)
    },
    dispose() {
      key.userData.dispose()
      for (const part of [board, shadow]) {
        part.geometry.dispose()
        part.material.map.dispose()
        part.material.dispose()
      }
    },
  }
}
