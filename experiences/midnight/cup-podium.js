// The trophy, the road and the print share a single local illustration.
// No screenshot of a lobby, invitation, garage or address bar is involved.
window.CupPodium = (() => {
  let active
  const ink = '#0b1026',
    paper = '#fff4df',
    gold = '#ffcf70'
  const pad = (n) => String(n).padStart(2, '0')
  const clock = (t) => {
    const value = Math.floor(t * 100)
    return Number.isFinite(t)
      ? Math.floor(value / 6000) + ':' + pad(Math.floor(value / 100) % 60) + '.' + pad(value % 100)
      : 'DNF'
  }
  const award = (place) => Invitational.points[place - 1] || 0
  const road = (leg) => Club.tracks[leg.track].name
  const name = (d) => d.label || d.name
  const tint = (d) => (/^#[a-f\d]{6}$/i.test(d.paint) ? d.paint : gold)
  function printArt(canvas, paint) {
    const c = canvas.getContext('2d')
    const { sin, PI } = Math
    let seed = 19
    const rnd = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
    const grad = (x, y, w, h, ...colors) => {
      const fill = c.createLinearGradient(x, y, w, h)
      colors.forEach((color, i) => fill.addColorStop(i / (colors.length - 1), color))
      return fill
    }
    function rect(x, y, w, h, color) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    function circle(x, y, r, color, stroke = 0) {
      c.beginPath()
      c.arc(x, y, r, 0, 2 * PI)
      if (stroke) {
        c.lineWidth = stroke
        c.strokeStyle = color
        c.stroke()
      } else {
        c.fillStyle = color
        c.fill()
      }
    }
    function path(d, color, stroke = 0) {
      const p = new Path2D(d)
      if (stroke) {
        c.lineWidth = stroke
        c.strokeStyle = color
        c.stroke(p)
      } else {
        c.fillStyle = color
        c.fill(p)
      }
    }
    function halo(x, y, r, color) {
      const g = c.createRadialGradient(x, y, 0, x, y, r)
      g.addColorStop(0, color)
      g.addColorStop(1, color.slice(0, 7) + '00')
      circle(x, y, r, g)
    }
    function star(x, y, r, color) {
      c.save()
      c.translate(x, y)
      c.scale(r, r)
      path('M0 -1 L.12 -.12 1 0 .12 .12 0 1 -.12 .12 -1 0 -.12 -.12Z', color)
      c.restore()
    }
    function mirror(draw) {
      for (const sign of [1, -1]) {
        c.save()
        c.scale(sign, 1)
        draw()
        c.restore()
      }
    }
    // Centre the same trophy in a tall side panel and a wide phone banner.
    c.translate(canvas.width / 2, 0)
    rect(
      -1000,
      0,
      2000,
      650,
      grad(0, 0, 0, 600, '#111534', '#493465', '#91466f', '#ff7766', '#ffd272')
    )
    for (let i = 0; i < 350; i++)
      circle(rnd() * 1800 - 900, rnd() * 440, 0.4 + 1.5 * rnd(), '#ffeeca99')
    halo(0, 485, 435, '#ffb744')
    circle(0, 485, 216, '#fff7bd')
    for (const radius of [238, 252, 272]) circle(0, 485, radius, '#ffdf9660', 1.5)
    for (let i = 0; i < 36; i++) {
      const x = (rnd() > 0.5 ? 1 : -1) * (100 + rnd() * 560)
      const y = 223 + rnd() * 272
      const w = 95 + rnd() * 395
      rect(
        x - w / 2,
        y,
        w,
        1 + 6 * rnd(),
        grad(x - w / 2, 0, x + w / 2, 0, '#ff955900', '#ffc58698', '#ff965c00')
      )
    }
    // Layers of rock, then a ribbon of water under the beacon at Sunbreak.
    for (let i = 0; i < 3; i++) {
      let d = 'M-920 603'
      for (let x = -920; x <= 920; x += 7) {
        const y =
          502 +
          40 * i +
          sin(x / 65 + i * 19) * 31 +
          sin(x / 14) * 5 +
          rnd() * 6 -
          Math.min(200, Math.abs(x) * 0.34)
        d += 'L' + x + ' ' + y
      }
      path(d + 'L920 630H-920Z', ['#a8445c', '#703459', '#392555'][i])
    }
    rect(-920, 548, 1840, 221, grad(0, 548, 0, 743, '#d95b67', '#4a2d61', '#161734'))
    for (let i = 0; i < 1540; i++) {
      const x = rnd() * 1000 - 500,
        y = 548 + 176 * rnd()
      rect(
        x,
        y,
        4 + rnd() * 37,
        1 + rnd() * 2,
        Math.abs(x) < rnd() * (y - 380) ? '#ffcf8980' : '#15162e6f'
      )
    }
    path('M-920 405 L-490 432 -253 546 -102 616 -920 724Z', '#231a3d')
    path('M920 363L470 419 349 504 218 531 157 574 69 594 920 632Z', '#191735')
    path('M234 537L244 410H274L283 528Z', '#ffca91')
    path('M255 410H274L283 528L255 532Z', '#823e5b')
    for (const y of [439, 491]) rect(240, y, 39, 16, '#311e40')
    rect(242, 379, 34, 36, '#482643')
    rect(247, 382, 23, 24, '#fff7c6')
    rect(234, 411, 50, 6, ink)
    path('M234 379 L260 352 283 379Z', ink)
    path('M259 356V336', ink, 4)
    path('M256 391L-430 467V515Z', '#fff5c32a')
    halo(254, 391, 58, '#ffbb2a')
    star(254, 391, 38, paper)
    for (let i = 0; i < 30; i++) {
      const x = -530 + rnd() * 314,
        y = 530 + rnd() * 76,
        h = 48 + rnd() * 114
      path('M' + x + ' ' + (y - h) + 'l' + h * 0.18 + ' ' + h + 'h' + -h * 0.36 + 'Z', '#16172f')
    }
    // Five stars and a die-cast cup, machined flutes along the stem.
    c.save()
    c.translate(0, 20)
    const brass = grad(
      -143,
      0,
      143,
      0,
      '#943d24',
      '#ffa636',
      '#fff9be',
      '#f39a29',
      '#813318',
      '#fff1a7',
      '#bf6020'
    )
    const stem = grad(-42, 0, 42, 0, '#75351e', '#fff3a7', '#d78122', '#662416', '#ffb648')
    const face = grad(0, 196, 0, 384, '#3e2331', '#24142d', '#101533')
    for (let n = -2; n <= 2; n++) {
      c.save()
      c.translate(n * 63, 74 + n * n * 9)
      c.rotate(n * 0.13)
      c.scale(n === 0 ? 1.24 : 1, n === 0 ? 1.24 : 1)
      path('M0 -20L5 -7 20 -6 9 4 12 18 0 11 -12 18 -9 4 -20 -6 -5 -7Z', '#ffda80')
      c.restore()
    }
    mirror(() => {
      const ear = 'M115 180H194Q229 180 206 236Q184 287 115 307L88 319'
      path(ear, '#823420', 27)
      path(ear, '#e68a25', 20)
      path(ear, '#ffde77', 12)
      path(ear, '#fff3bf', 4)
      path('M215 215Q204 244 187 254L168 248 186 219Z', '#ffbc48')
      path('M197 265Q177 292 142 300L135 282 168 264Z', '#96431c')
    })
    path('M-166 146H166L135 270Q121 331 46 376L33 431H-33L-46 376Q-121 331 -135 270Z', brass)
    path('M-133 178H133L109 271Q91 321 0 354Q-90 321 -109 271Z', face)
    path('M-113 191H113L94 262Q82 304 0 335Q-82 304 -94 262Z', gold, 2)
    path('M-123 207L34 183 9 206 -94 253Z', '#ffedce19')
    c.save()
    c.translate(-40, 228)
    for (const x of [0, 29, 58]) path('M' + x + ' 55l27 -55h21l-27 55Z', gold)
    c.restore()
    rect(-178, 141, 356, 23, brass)
    rect(-178, 141, 356, 4, '#fff4a1')
    rect(-166, 165, 332, 7, '#863916')
    path('M-33 383H33L21 415 34 447H-34L-21 415Z', stem)
    for (const y of [376, 387, 439]) rect(-42, y, 84, 8, stem)
    path('M-40 448H40L86 474H-86Z', brass)
    rect(-98, 474, 196, 15, brass)
    path('M-121 487H121L135 543H-135Z', face)
    rect(-139, 541, 278, 11, brass)
    rect(-89, 495, 178, 36, brass)
    c.font = '900 19px Arial'
    c.letterSpacing = '3px'
    c.textAlign = 'center'
    c.fillStyle = '#321631'
    c.fillText('M  /  C', 0, 520)
    halo(-121, 142, 65, '#ffec7aaf')
    star(-121, 142, 47, '#fffce5')
    star(118, 303, 28, paper)
    star(57, 476, 21, paper)
    c.restore()
    // The final road and the winner's paint. No private plate or driver file.
    path(
      'M-950 632L-306 632 28 584 950 701V1000H-950Z',
      grad(0, 590, 0, 1000, '#3e2450', '#1b1939', '#090d22')
    )
    for (const n of [-1, 1]) {
      for (let i = 0; i < 5; i++) {
        const w = (48 + 27 * i) * n
        path(
          'M' + w + ' 605L' + (740 * n + i * n * 148) + ' 882',
          i === 2 ? '#ff6661' : '#ffc075',
          i === 2 ? 6 : 2
        )
      }
    }
    for (let i = 0; i < 700; i++) {
      const y = 669 + rnd() * 330
      rect(rnd() * 1500 - 750, y, 2 + rnd() * 85, rnd() * 3, '#ffb48213')
    }
    c.save()
    c.translate(-18, 32)
    c.beginPath()
    c.ellipse(0, 803, 336, 48, -0.026, 0, 2 * PI)
    c.fillStyle = '#090818'
    c.fill()
    for (const x of [10, 207]) halo(x, 822, 125, '#f51d596e')
    function wheel(x, y, r) {
      c.save()
      c.translate(x, y)
      c.scale(0.72, 1)
      circle(0, 0, r, '#090a18')
      circle(0, 0, r * 0.76, '#877299', 6)
      circle(0, 0, r * 0.63, '#30264a', 6)
      for (let i = 0; i < 8; i++) {
        c.rotate(PI / 4)
        path('M0 0L-4 ' + -r * 0.67 + ' 5 ' + -r * 0.63 + 'Z', '#ffc489')
      }
      circle(0, 0, r * 0.2, '#331934')
      c.restore()
    }
    const body =
      'M-285 758L-270 709 -190 685 -116 628Q-98 614 -50 613L96 605Q119 604 132 616L209 659 309 671 302 765 278 786 29 817 -240 806 -282 792Z'
    path(body, paint)
    path('M-285 758L-240 730 27 685 42 815 -240 806 -282 792Z', '#15153599')
    path('M-183 694L-108 631 -59 630 -31 688Z', '#101329')
    path('M-40 629L102 617 190 662 11 679Z', '#201734')
    path('M-20 633L81 621 150 656 19 668Z', grad(0, 630, 0, 671, '#ffb77f', '#924061', '#332043'))
    path('M-173 682L-101 633 -70 635 -131 673Z', '#ffbd923b')
    path('M-270 709L-8 679 18 691 -268 718Z', '#fff1ce82')
    path('M-100 624L-47 615 107 607 124 616 -33 626Z', '#ffebbdcc')
    path('M-176 677L-201 676 -208 691 -170 698Z', paint)
    path('M11 696L305 676 302 765 280 786 31 817Z', '#11102c84')
    path('M6 708L311 687 302 737 25 762Z', '#100e21')
    path('M22 771L291 751 280 786 38 815Z', '#0c0c1b')
    path('M-280 778L37 793 32 812 -269 799Z', '#0c0f23')
    path('M45 639L57 687H73L61 636ZM230 630L242 672H259L248 630Z', '#160e2b')
    path('M-10 643L273 622 304 633 4 658Z', '#1b1431')
    path('M-10 644L276 623', paint, 6)
    for (const x of [26, 190]) {
      const y = x === 26 ? 727 : 714
      path('M' + x + ' ' + y + ' l98 -8', '#ef2241', 21)
      path('M' + x + ' ' + y + ' l98 -8', '#fff4c7', 6)
      halo(x + 50, y - 3, 73, '#ff3146a3')
    }
    path('M128 742L196 737 196 768 128 774Z', '#ffe0a5')
    c.font = '900 16px Arial'
    c.textAlign = 'center'
    c.fillStyle = ink
    c.fillText('M/C', 164, 762)
    wheel(-227, 770, 42)
    wheel(-32, 776, 62)
    path('M-164 775L-92 785', paint, 5)
    path('M-156 775L-108 752 -132 753Z', '#ffebbc')
    for (const x of [75, 242]) {
      circle(x, x === 75 ? 786 : 772, 10, '#eaaa82')
      circle(x, x === 75 ? 786 : 772, 7, ink)
    }
    c.restore()
    rect(-950, 802, 1900, 198, grad(0, 802, 0, 1000, '#0b102600', '#0b1026'))
    for (let i = 0; i < 45; i++) {
      star((rnd() - 0.5) * 1320, rnd() * 315, 2 + 8 * rnd(), '#ffdf9dd9')
    }
  }
  function printCard({ cup, drivers, seat }, rows) {
    const driver = drivers[seat]
    const row = rows.find((r) => r.seat === seat)
    const card = document.createElement('canvas')
    card.width = 1780
    card.height = 1000
    const c = card.getContext('2d')
    c.fillStyle = ink
    c.fillRect(0, 0, card.width, card.height)
    const art = document.createElement('canvas')
    art.width = 754
    art.height = 1000
    printArt(art, tint(driver))
    c.drawImage(art, 0, 0)
    function bar(x, y, w, h, color) {
      c.fillStyle = color
      c.fillRect(x, y, w, h)
    }
    function word(text, x, y, size, color, width = 835, right = false, heavy = false) {
      c.textAlign = right ? 'right' : 'left'
      c.font = (heavy ? 'italic 900 ' : '700 ') + size + 'px "Arial Black", Arial, sans-serif'
      c.fillStyle = color
      if (heavy) {
        c.strokeStyle = color
        c.lineWidth = size * 0.038
        c.strokeText(text, x, y, width)
      }
      c.fillText(text, x, y, width)
    }
    bar(754, 0, 3, 1000, gold)
    bar(757, 0, 1023, 12, tint(driver))
    const x = 835,
      end = 1698
    const tie = rows.filter((r) => r.rank === 1).length > 1
    word('MIDNIGHT MOTOR CLUB    /    THE INVITATIONAL', x, 96, 28, gold)
    word(name(driver).toUpperCase(), x, 211, 87, paper, 862, false, true)
    const rank =
      row.rank === 1 && row.points
        ? tie
          ? 'SHARED TITLE'
          : 'CHAMPION'
        : row.points
          ? 'P' + row.rank
          : 'NO FINISH'
    word(
      rank +
        '   /   ' +
        row.points +
        ' PTS   /   ' +
        row.wins +
        (row.wins === 1 ? ' WIN' : ' WINS'),
      x,
      277,
      33,
      paper
    )
    const cells = (labels, y, size, color) => {
      word(labels[0], x, y, size, color, 353)
      word(labels[1], x + 466, y, size, color, 112, true)
      word(labels[2], x + 714, y, size, color, 213, true)
      word(labels[3], end, y, size, color, 124, true)
    }
    cells(['CIRCUIT', 'PLACE', 'TIME', 'PTS'], 383, 25, '#afbadd')
    cup.history.forEach((leg, i) => {
      const place = leg.places[seat]
      const y = 468 + i * 89
      bar(x, y - 55, end - x, 2, '#383957')
      cells(
        [road(leg), place ? pad(place) : '—', clock(leg.times[seat]), String(award(place))],
        y,
        36,
        place === 1 ? gold : paper
      )
    })
    bar(x, 860, end - x, 2, '#383957')
    word('TREEHOUSE ARCADE', x, 931, 28, paper)
    word('BUILDWITHTREEZ.COM', end, 931, 25, gold, 420, true)
    return card
  }

  function close() {
    if (!active) return
    const box = active
    active = null
    if (box.open) box.close()
    box.remove()
  }
  function open({ cup, drivers, seat }) {
    if (!cup?.complete || !drivers[seat] || active) return
    const rows = Invitational.standings(cup)
    const top = rows[0]
    const tied = rows.filter((row) => row.rank === 1).length > 1
    const winner = drivers[top.seat]
    const box = document.createElement('dialog')
    box.id = 'cupPodium'
    box.setAttribute('aria-labelledby', 'podiumTitle')
    box.innerHTML = `
      <div class="podiumWrap">
        <div class="podiumPoster" aria-hidden="true">
          <canvas width="1800" height="1000"></canvas>
          <div class="podiumGlimmer"></div>
          <b>Sunbreak &nbsp; / &nbsp; 05</b>
        </div>
        <div class="podiumSheet">
          <div class="podiumSeries"><i></i> The Invitational</div>
          <h2 id="podiumTitle"></h2>
          <div class="podiumAward"></div>
          <div class="podiumLegs" role="group" aria-label="Race results"></div>
          <div class="podiumBoard">
            <table>
              <thead><tr><th scope="col">Pos</th><th scope="col" aria-live="polite"></th><th scope="col"></th><th scope="col">Pts</th></tr></thead>
              <tbody></tbody>
            </table>
          </div>
          <div class="podiumActions">
            <button type="button" id="cupSave">Save my card ↓</button>
            <button type="button" id="cupDone" autofocus>Back to room</button>
          </div>
          <div class="podiumNote" role="status">Your nickname and five results appear on your PNG.</div>
        </div>
      </div>`
    const find = (selector) => box.querySelector(selector)
    const title = find('h2')
    title.textContent = !top.points ? 'No finish' : tied ? 'Shared title' : name(winner)
    title.classList.toggle('longTitle', title.textContent.length > 11)
    const summary = !top.points
      ? 'Five rounds complete'
      : tied
        ? 'Champions tied on ' + top.points + ' pts'
        : (top.seat === seat ? 'You won the cup' : 'Cup champion') + '  ·  ' + top.points + ' pts'
    // Point ties compare finish counts. Explain which finish settled it.
    const runner = rows[1]
    const counts = (s, position) => cup.history.filter((leg) => leg.places[s] === position).length
    const verdict =
      !tied &&
      runner?.points === top.points &&
      ['wins', 'seconds', 'thirds', 'fourths'].find(
        (_, i) => counts(top.seat, i + 1) > counts(runner.seat, i + 1)
      )
    find('.podiumAward').textContent = summary + (verdict ? ' · More ' + verdict : '')
    printArt(find('canvas'), tint(tied ? drivers[seat] : winner))
    const legs = find('.podiumLegs')
    const tabs = [null, ...cup.history].map((leg, i) => {
      const tab = document.createElement('button')
      tab.type = 'button'
      tab.textContent = leg ? pad(i) : 'Final'
      tab.title = leg ? road(leg) : 'Final standings'
      tab.setAttribute('aria-label', leg ? 'Race ' + i + ' · ' + tab.title : tab.title)
      tab.onclick = () => show(leg, i)
      legs.append(tab)
      return tab
    })
    function show(leg, index) {
      tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)))
      const headings = find('thead tr').cells
      headings[1].textContent = leg ? road(leg) : 'Standings'
      headings[2].textContent = leg ? 'Time' : 'Wins'
      const list = find('tbody')
      list.replaceChildren()
      const order = leg
        ? [...rows].sort((a, b) => (leg.places[a.seat] || 9) - (leg.places[b.seat] || 9))
        : rows
      for (const { rank, points, wins, seat: i } of order) {
        const place = leg ? leg.places[i] : points ? rank : 0
        const driver = drivers[i]
        const row = list.insertRow()
        if (place === 1) row.className = 'podiumLead'
        row.style.setProperty('--paint', tint(driver))
        row.insertCell().textContent = place ? pad(place) : '—'
        const label = row.insertCell()
        label.textContent = name(driver)
        if (i === seat) {
          const you = document.createElement('small')
          you.textContent = 'You'
          label.append(' ', you)
        }
        row.insertCell().textContent = leg ? clock(leg.times[i]) : String(wins)
        row.insertCell().textContent = String(leg ? award(place) : points)
      }
    }
    show(null, 0)
    find('#cupDone').onclick = close
    find('#cupSave').onclick = () => {
      MidnightTicket.save({ id: 'invitational', frame: printCard({ cup, drivers, seat }, rows) })
    }
    box.onclose = () => {
      if (active === box) close()
    }
    box.onkeydown = (event) => event.stopPropagation()
    ;(document.getElementById('stage') || document.body).append(box)
    active = box
    box.showModal()
  }
  return { open, close }
})()
