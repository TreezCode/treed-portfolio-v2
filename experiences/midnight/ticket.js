// The Sable Pass print works offline, even when the WebGL drawing buffer is gone.
;(function () {
  'use strict'

  // Match the race clock's truncation at the hundredth.
  function clock(t) {
    return (
      Math.floor(t / 60) +
      ':' +
      String(Math.floor(t) % 60).padStart(2, '0') +
      '.' +
      String(Math.floor((t * 100) % 100)).padStart(2, '0')
    )
  }

  function draw({
    player,
    rival,
    best,
    won,
    record,
    trackName = 'Sable Pass',
    carName = '',
    solo = false,
    rivalName = 'Astra',
    place = null,
    meridian = null,
    cover = false,
    identity = null,
  }) {
    const paper = document.createElement('canvas')
    paper.width = 1200
    paper.height = 630
    const c = paper.getContext('2d')
    const docks = trackName === 'Neon Harbor'
    const port = cover || docks || player.lane === 1
    const cream = '#fff5dc',
      orange = '#ff653d',
      lime = '#deff62'
    const light = port ? '#4ef0ff' : '#ff9868'

    // A fixed seed keeps the player's print the same on repeat saves.
    let seed = port ? 28221 : 702
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    function rect(color, x, y, w, h) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    function paint(color, path, weight = 0) {
      const p = new Path2D(path)
      if (weight) {
        c.lineWidth = weight
        c.strokeStyle = color
        c.stroke(p)
      } else {
        c.fillStyle = color
        c.fill(p)
      }
    }
    function gradient(x1, y1, x2, y2, ...colors) {
      const g = c.createLinearGradient(x1, y1, x2, y2)
      colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
      return g
    }
    function glow(x, y, radius, color, aspect = 1) {
      c.save()
      c.translate(x, y)
      c.scale(1, aspect)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, radius)
      g.addColorStop(0, color)
      g.addColorStop(1, color.slice(0, 7) + '00')
      rect(g, -radius, -radius, 2 * radius, 2 * radius)
      c.restore()
    }
    function type(str, x, y, size, color, width, heavy = false, space = 0) {
      c.save()
      c.translate(x, y)
      c.font = '900 ' + size + 'px "Arial Black",Arial,sans-serif'
      c.letterSpacing = space + 'px'
      const scale = width / c.measureText(str).width
      c.transform(heavy ? scale : Math.min(1, scale), 0, heavy ? -0.22 : 0, 1, 0, 0)
      if (heavy) {
        c.lineJoin = 'round'
        c.lineWidth = size * 0.018
        c.strokeStyle = color
        c.strokeText(str, 0, 0)
      }
      c.fillStyle = color
      c.fillText(str, 0, 0)
      c.restore()
    }

    // Twilight. The sun dissolves into thickening stripes above the harbor.
    rect(
      gradient(
        0,
        0,
        0,
        303,
        '#080b24',
        port ? '#1c416a' : '#48265e',
        port ? '#466ca4' : '#bd4e7b',
        '#ff9764'
      ),
      0,
      0,
      1200,
      630
    )
    for (let i = 0; i < 280; i++) {
      const x = random() * 1200,
        y = random() * 190,
        r = random() ** 4
      rect('#fff5ddad', x, y, r + 0.6, r + 0.6)
      if (r > 0.97) glow(x, y, 6, '#d9ecff8c')
    }
    const sun = port ? 850 : 890
    glow(sun, 185, 314, '#ff5d47d6')
    glow(sun, 184, 166, '#ff833ccf')
    c.save()
    c.beginPath()
    c.arc(sun, 178, 120, 0, Math.PI * 2)
    c.clip()
    const disk = gradient(0, 58, 0, 272, '#fffacc', '#ffb749', '#ff4342')
    rect(disk, sun - 125, 52, 250, 106)
    for (let i = 0; i < 9; i++) rect(disk, sun - 125, 160 + i * 16, 250, 13 - i)
    c.restore()
    for (let i = 0; i < 35; i++)
      rect(
        '#faa5b622',
        560 + random() * 630,
        108 + random() * 145,
        20 + random() * 141,
        random() * 2.1
      )

    function range(color, points) {
      c.fillStyle = color
      c.beginPath()
      c.moveTo(0, 304)
      for (let i = 1; i < points.length; i++) {
        const [x, y] = points[i - 1],
          [u, v] = points[i]
        for (let j = x; j < u; j += 3)
          c.lineTo(j, y + ((v - y) * (j - x)) / (u - x) + random() * 6 + Math.sin(j / 7) * 4)
      }
      c.lineTo(1200, 304)
      c.fill()
    }
    range('#7f386a', [
      [0, 77],
      [410, 150],
      [527, 114],
      [652, 196],
      [708, 155],
      [782, 211],
      [814, 197],
      [873, 250],
      [981, 176],
      [1002, 189],
      [1117, 93],
      [1200, 140],
    ])
    range(port ? '#29265a' : '#44224f', [
      [0, 50],
      [481, 162],
      [540, 112],
      [593, 131],
      [646, 198],
      [689, 189],
      [842, 280],
      [963, 234],
      [995, 243],
      [1147, 144],
      [1200, 194],
    ])
    range('#181739', [
      [0, 50],
      [391, 173],
      [511, 110],
      [666, 246],
      [737, 221],
      [798, 278],
      [947, 291],
      [973, 267],
      [1041, 252],
      [1129, 171],
      [1200, 132],
    ])

    rect(gradient(0, 293, 0, 396, '#ac4f84', '#4b2c60', '#151737'), 0, 293, 1200, 160)
    glow(sun, 308, 110, '#ff663f', 0.44)
    for (let i = 0; i < 550; i++) {
      const y = random() * 67,
        x = sun + (random() - 0.5) * (120 + y * 3.1)
      rect(i % 2 ? '#ffd78196' : '#fa59789c', x, 294 + y, random() * 23, 0.3 + random())
    }

    // Harbor towers and lights broken up in the water.
    for (let i = 0; i < 92; i++) {
      const x = 580 + random() * 620,
        h = Math.min(1, Math.abs(x - sun) / 147) * (5 + random() ** 2 * (port ? 94 : 62))
      if (h < 5) continue
      const w = 5 + random() * 13,
        y = 294 - h
      rect(i % 3 === 0 ? '#34244e' : '#171936', x, y, w, h)
      if (h > 42) {
        rect('#252243', x + w * 0.5, y - 12, 1, 13)
        rect('#ff6764', x + w * 0.5 - 1, y - 12, 3, 2)
        glow(x + w * 0.5, y - 11, 8, '#ff324480')
      }
      for (let row = 4; row < h; row += 5)
        for (let k = 2; k < w - 2; k += 4) {
          if (random() > 0.65) rect(k % 5 ? light : cream, x + k, y + row, 1.7, 2)
        }
      for (let j = 0; j < 12; j++)
        rect(light + '44', x + random() * 8, 295 + random() * h * 0.55, random() * 8, 1)
    }
    if (port) {
      // The cranes on the service road.
      for (const x of [1038, 1124]) {
        c.save()
        c.translate(x, 289)
        if (x === 1124) c.scale(1.37, 1.37)
        paint(
          '#0e112d',
          'M-15 0 L-4 -76 H5 L18 0 H9 L0 -50 L-7 0Z M-74 -72 L19 -83 L22 -75 L-74 -69Z'
        )
        paint('#0e112d', 'M-68 -72 L0 -105 L21 -79 M0 -105V-72 M-56 -73V-44', 2)
        rect('#ff8367', -73, -74, 3, 3)
        rect('#ff8367', -2, -106, 3, 3)
        c.restore()
      }
    }

    // Distant bends on the mountainside, with the final sweep into the foreground.
    paint('#0c102b', 'M0 179L575 188L674 260L738 286L809 310L679 350L1200 347V630H0Z')
    const hairpin = 'M543 209 Q541 223 639 241 T611 267 C508 280 653 277 737 296 S652 308 662 326'
    paint('#ef526c', hairpin, 3)
    paint('#ffddb4', hairpin, 1)
    glow(720, 301, 76, '#ff505040', 0.36)
    if (!port) {
      for (let j = 0; j < 40; j++) {
        const x = 1010 + random() * 211,
          y = 343,
          h = (x - 990) * random() * 0.94 + 27
        c.save()
        c.translate(x, y)
        c.scale(h / 100, h / 100)
        paint(
          '#10132f',
          'M0 -100 L-12 -56 L-6 -59 L-17 -29 L-10 -33 L-22 0 H22 L10 -33 L17 -29 L6 -59 L12 -56Z'
        )
        c.restore()
      }
    }
    paint('#0e1128', 'M1200 306 L1082 331 L720 358 L1200 428Z')
    paint(
      gradient(0, 322, 0, 618, '#4d4471', '#202045', '#0b0e23'),
      'M657 322 C646 338 958 326 1200 396 L1200 630H0V470 C644 410 384 346 657 322Z'
    )
    paint('#a7c6ef', 'M662 325 C665 342 1021 337 1200 413 L1200 416 C1018 340 666 342 662 325')
    paint('#c39394', 'M659 322 Q535 330 522 403 L503 413 Q539 327 659 322')
    paint('#d2caef', 'M652 326 Q572 342 823 387 L779 387 Q576 344 652 326')
    paint('#d2caef', 'M891 401L978 422L905 424L841 401Z M1123 457L1200 479V506L1020 456Z')
    for (let i = 0; i < 520; i++) {
      const x = 500 + random() * 730,
        y = 363 + random() * 239
      rect('#c3b6df1a', x, y, 6 + random() * (y - 350) * 0.34, 0.4 + random() * 1.4)
    }
    // Guardrail, with marker lights following the outside of the bend.
    for (let i = 0; i < 16; i++) {
      const t = (i / 15) ** 1.6
      const x = 692 + 622 * t - 114 * t * t,
        y = 331 - 42 * t + 76 * t * t
      rect('#0e1331', x, y - 6 * t, 1 + t * 8, 5 + t * 33)
      rect(light, x, y - 6 * t, 1 + t * 7, 1 + t * 5)
      glow(x, y - 6 * t, 3 + t * 24, light + '90')
    }
    paint('#555585', 'M692 331 Q1003 310 1200 365V375 Q1002 316 692 332')
    paint(light, 'M692 331 Q1003 310 1200 365', 1.5)

    coupe()
    function coupe() {
      // The orange fastback, seen from the last bend.
      c.save()
      c.translate(597, 334)
      c.rotate(-0.07)
      glow(303, 188, 304, '#000012', 0.2)
      paint('#0b0c19', 'M44 108L315 227L537 199L292 138Z')
      for (const x of [352, 486]) {
        glow(x, 233, 107, '#ff2249a6', 0.38)
        for (let j = 0; j < 55; j++) {
          const d = random() * 98
          rect('#ff37495b', x - 41 + random() * 56 + d * 0.65, 213 + d, random() * 53, random() * 3)
        }
      }
      const body = gradient(189, 49, 189, 195, '#ffb057', '#ff602c', '#cc2031', '#501938')
      paint(body, 'M40 117L47 91L124 79L205 37L360 44L427 102L528 125L536 190L272 209L43 144Z')
      paint('#ffbe68', 'M44 94 L126 78 L201 37 L357 43 L347 48 L205 44 L135 80Z')
      paint('#151731', 'M136 82L206 45L263 60L231 112Z')
      paint('#385079', 'M142 81L206 47L255 60Z')
      paint('#e64931', 'M181 97 L203 43L209 45L195 100Z')
      paint('#642540', 'M232 113L264 59L286 111Z')
      paint('#16132a', 'M271 61L354 49L424 101L312 111Z')
      for (let i = 0; i < 5; i++)
        paint(
          i === 0 ? '#fca077' : '#486588',
          'M' + (270 + i * 9) + ' ' + (61 + i * 10) + 'l' + (86 + i * 6) + ' -12',
          3
        )
      paint('#ff8c47', 'M211 43L354 45L267 60Z M231 112L425 101L529 126L309 137Z')
      paint('#982236', 'M227 114L309 136L533 124L528 130L311 145Z')
      paint('#f43622', 'M40 115L297 159L294 198L43 141Z')
      paint('#321636', 'M39 138L298 194L303 211L41 146Z')
      paint('#ff9763', 'M43 95 L226 111L306 139L233 115Z')
      paint('#131633', 'M133 91L126 78L104 76L101 85Z')
      paint('#13132b', 'M161 102L186 107L184 112L160 107Z')
      paint(
        '#111124',
        'M309 143L533 132L538 185L306 201Z M320 140V104H333V138Z M499 135V97H511V135Z'
      )
      paint('#1d1933', 'M285 101L527 92L526 107L293 119Z')
      paint('#ff8052', 'M285 101L527 92L523 99L287 109Z')
      paint('#080a1a', 'M299 184L538 172L541 196L298 211Z')
      paint('#803447', 'M302 184L535 171', 2)
      for (const [x, y, r] of [
        [83, 129, 31],
        [246, 170, 46],
      ]) {
        c.save()
        c.translate(x, y)
        c.transform(0.71, 0.15, 0, 1, 0, 0)
        for (const [k, col] of [
          [1.07, '#632033'],
          [1, '#100e22'],
          [0.78, '#cb6b46'],
          [0.717, '#2e1a33'],
        ]) {
          c.fillStyle = col
          c.beginPath()
          c.arc(0, 0, r * k, 0, Math.PI * 2)
          c.fill()
        }
        for (let i = 0; i < 5; i++) {
          rect('#ff9d5e', -r * 0.07, -r * 0.73, r * 0.15, r * 0.8)
          c.rotate(Math.PI * 0.4)
        }
        c.restore()
      }
      c.translate(320, 149)
      c.rotate(-0.05)
      for (const x of [0, 124]) {
        glow(x + 40, 6, 108, '#ff164895', 0.42)
        rect('#ff1440', x, 0, 79, 13)
        rect('#fff5c7', x, 2, 79, 4)
        rect('#ff274a', x, 19, 79, 3)
        rect('#ff4773', x * 1.3, 46, 32, 3)
      }
      rect('#ffd099', 74, 29, 53, 17)
      type('TR33Z', 77, 42, 13, '#22172d', 47, false, 1)
      type('M / C', 88, 14, 8, cream, 26, true)
      c.restore()
    }

    rect(
      gradient(0, 0, 628, 0, '#090b1dfd', '#0c0e23f5', '#0b0d21ed', '#0e0d23bb', '#0c0c2000'),
      0,
      0,
      640,
      630
    )
    rect(gradient(0, 488, 0, 630, '#080b1d00', '#07081ab3'), 0, 480, 1200, 150)
    // Fine ink texture under the lettering.
    const layer = c.getImageData(0, 0, 1200, 630)
    const px = layer.data
    for (let i = 0; i < px.length; i += 4) {
      const delta = random() * 12 - 6
      px[i] += delta
      px[i + 1] += delta
      px[i + 2] += delta
    }
    c.putImageData(layer, 0, 0)

    for (let i = 0; i < 3; i++) {
      paint(orange, 'M' + (53 + 12 * i) + ' 67l12 -22h9l-12 22Z')
    }
    type('TREEHOUSE ARCADE', 111, 63, 17, cream, 238, false, 2.9)
    if (identity)
      type(
        '#' + identity.number + '   ' + identity.name,
        388,
        63,
        21,
        identity.color,
        350,
        false,
        1.2
      )
    if (cover) {
      type('MIDNIGHT', 42, 282, 134, cream, 608, true, -6.5)
      type('MOTOR CLUB', 44, 379, 97, orange, 576, true, -4.5)
      type('SABLE PASS    /    4.2 KM', 54, 446, 22, light, 414, false, 2.3)
      type('RACE TO THE HARBOR', 54, 573, 24, lime, 445, true, 0.5)
      return paper
    }
    type('MIDNIGHT', 46, 177, 105, cream, 474, true, -5.5)
    type('MOTOR CLUB', 48, 245, 77, orange, 448, true, -3)
    type(
      trackName.toUpperCase() +
        '   /   ' +
        (trackName === 'Glass District'
          ? player.lane
            ? 'ARCADE'
            : 'SKYWAY'
          : docks
            ? player.lane
              ? 'YARD'
              : 'QUAY'
            : port
              ? 'SERVICE ROAD'
              : 'RIDGE ROAD'),
      55,
      291,
      20,
      light,
      415,
      false,
      2.3
    )
    type(clock(player.time), 46, 429, 128, cream, 467, true, -5.5)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 4; j++) {
        if ((i + j) % 2 === 0) rect(lime, 55 + i * 6 - j, 457 + j * 6, 6.2, 6)
      }
    type(
      solo
        ? 'FINISH'
        : place != null
          ? Lumen.places[place].toUpperCase()
          : won
            ? 'FIRST PLACE'
            : 'SECOND PLACE',
      102,
      478,
      22,
      lime,
      194,
      false,
      1.2
    )
    if (record) type('/   PERSONAL BEST', 308, 478, 19, lime, 224, false, 1.4)
    rect('#ffeee865', 54, 521, 438, 1)
    type('BEST DRIFT', 54, 557, 15, '#bfbddc', 165, false, 1.8)
    type(Math.round(player.best) + ' m', 53, 595, 31, cream, 153)
    // During a record run the player's time is already printed in full above.
    // Astra's time is only final if the rival actually crossed the line.
    let label = 'PERSONAL BEST',
      value = clock(best)
    if (meridian != null) {
      label = meridian >= 0 ? 'BEAT LUMEN 03' : 'BEHIND LUMEN 03'
      value = Math.abs(meridian).toFixed(2) + ' s'
    } else if (solo && carName) {
      label = 'CAR'
      value = carName
    } else if (record && rival?.done) {
      label = rivalName.toUpperCase() + "'S TIME"
      value = clock(rival.time)
    } else if (record && won && rival?.s < player.s) {
      label = 'LEAD ON ' + rivalName.toUpperCase()
      value = Math.ceil(player.s - rival.s) + ' m'
    }
    type(label, 268, 557, 15, '#bfbddc', 205, false, 1.8)
    type(value, 267, 595, 31, cream, 205)
    return paper
  }

  function save(run) {
    const frame = run.frame
    const canvas = frame || draw(run)
    const link = document.createElement('a')
    const ios =
      /iPhone|iPad|iPod/.test(navigator.userAgent) ||
      (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const url = canvas.toDataURL('image/png')
    if ('download' in link && !ios) {
      link.href = url
      link.download = frame
        ? 'midnight-' + run.id + '.png'
        : (run.trackName || 'Sable Pass').toLowerCase().replaceAll(' ', '-') +
          '-' +
          (run.trackName === 'Glass District'
            ? run.player.lane
              ? 'arcade'
              : 'skyway'
            : run.trackName === 'Neon Harbor'
              ? run.player.lane
                ? 'yard'
                : 'quay'
              : run.player.lane
                ? 'service'
                : 'ridge') +
          '-' +
          clock(run.player.time).replace(/[:.]/g, '-') +
          '.png'
      document.body.append(link)
      link.click()
      link.remove()
      return
    }
    const box = document.createElement('dialog')
    const photo = new Image()
    const close = document.createElement('button')
    const license = run.id?.startsWith('license')
    box.setAttribute('aria-label', license ? 'Driver’s license' : frame ? 'Car photo' : 'Race card')
    box.style.cssText =
      'text-align:center;background:#080914;color:#fff8eb;border:0;padding:16px;touch-action:auto'
    photo.src = url
    photo.alt = license
      ? 'Midnight Motor Club driver’s license'
      : frame
        ? run.id + ' in Midnight Motor Club'
        : (run.trackName || 'Sable Pass') + ' race card, ' + clock(run.player.time)
    photo.style.cssText =
      'display:block;max-width:82vw;max-height:62dvh;margin:0 auto 12px;-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto'
    close.textContent = 'Done'
    close.style.cssText = 'margin-left:16px;padding:10px;color:#deff62'
    close.onclick = () => box.close()
    box.onclose = () => box.remove()
    // The game suppresses context menus for steering. Keep image saving
    // available here, and keep garage/retry shortcuts outside this dialog.
    photo.oncontextmenu = (event) => event.stopPropagation()
    box.onkeydown = (event) => event.stopPropagation()
    box.append(photo, ios ? 'Hold the image to save it.' : 'Save the image from its menu.', close)
    ;(document.getElementById('stage') || document.body).append(box)
    box.showModal()
  }

  window.MidnightTicket = { draw, save }
})()
