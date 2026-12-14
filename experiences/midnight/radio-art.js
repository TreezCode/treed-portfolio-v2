// Print one cover on demand. The needles above it read the real music bus.
window.RadioArt = function (canvas, id) {
  const c = canvas.getContext('2d'),
    W = 900,
    H = 720,
    dark = '#090e21'
  let seed = 7349
  const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function ramp(y, end, ...colors) {
    const g = c.createLinearGradient(0, y, 0, end)
    colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v))
    return g
  }
  function rect(x, y, w, h, color) {
    c.fillStyle = color
    c.fillRect(x, y, w, h)
  }
  function dot(x, y, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.arc(x, y, r, 0, 2 * Math.PI)
    c.fill()
  }
  function bloom(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, color.slice(0, 7) + '00')
    dot(x, y, r, g)
  }
  function line(x, y, xx, yy, color, width = 2) {
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(xx, yy)
    c.strokeStyle = color
    c.lineWidth = width
    c.stroke()
  }
  function path(coords, color, width = 0) {
    const p = new Path2D(coords)
    if (width) {
      c.lineWidth = width
      c.strokeStyle = color
      c.stroke(p)
    } else {
      c.fillStyle = color
      c.fill(p)
    }
  }
  function ridge(base, amplitude, color, phase) {
    let d = 'M-10 740'
    for (let x = -10; x < 925; x += 8) {
      const z = x + phase
      const v =
        0.58 * Math.sin(0.008 * z) +
        0.22 * Math.cos(0.026 * z) +
        0.09 * Math.cos(0.078 * z) +
        rnd() * 0.09
      d += ' L' + x + ' ' + (base + v * amplitude)
    }
    path(d + ' L930 740Z', color)
  }
  function water(h, light, x) {
    rect(0, h, W, H - h, ramp(h, H, '#193955', '#15324a', dark))
    for (let i = 0; i < 2600; i++) {
      const dy = rnd() * (H - h),
        a = rnd() * W
      rect(
        a,
        h + dy,
        rnd() * (12 + dy / 6),
        1 + rnd() * 3,
        Math.abs(a - x) < rnd() * (42 + dy * 0.6) ? light : rnd() > 0.45 ? '#b9eaff22' : '#04152855'
      )
    }
  }
  function city(h, large, light, bg) {
    for (let x = -5; x < 920; ) {
      const w = 14 + Math.floor(rnd() * 49),
        y = h - (0.17 + rnd() ** 2) * large
      rect(x, y, w, h - y, bg)
      rect(x, y, w, 3, light)
      if (rnd() > 0.65) {
        rect(x + 4, y - 24, 3, 25, bg)
        dot(x + 5, y - 26, 2, '#ff5867')
      }
      for (let yy = y + 9; yy < h; yy += 9)
        for (let i = 4; i < w - 4; i += 8)
          if (rnd() > 0.7) rect(x + i, yy, 4, 3, rnd() > 0.3 ? light : '#fff6bf90')
      x += w + 2
    }
  }
  function pines(edge, y, height, color) {
    for (let i = 0; i < 32; i++) {
      const x = rnd() * W
      const end = y + 60 * rnd()
      const h = height * (0.22 + rnd() * 0.8) * (0.16 + Math.abs(x - edge) / 355)
      rect(x - h * 0.012, end - h, 0.024 * h, h + 4, color)
      for (let j = 0; j < 8; j++) {
        const a = end - h + j * h * 0.097,
          b = h * (0.04 + 0.019 * j)
        path('M' + x + ' ' + a + 'l' + b + ' ' + h * 0.26 + 'l-' + b + ' -8l-' + b + ' 8Z', color)
      }
    }
  }
  const glass = id === 'glass',
    tide = id === 'tide',
    loft = id === 'loft',
    dawn = id === 'dawn',
    silent = id === 'off'
  const sky = glass
    ? ['#142258', '#5c56c6', '#f957af']
    : tide
      ? ['#052337', '#118689', '#a9ffcd']
      : dawn
        ? ['#392972', '#fc6e77', '#ffd388']
        : loft
          ? ['#291952', '#ab69ba', '#ff9472']
          : silent
            ? ['#172034', '#525e78', '#c6e3f1']
            : ['#36102b', '#ea4c3b', '#ffb243']
  rect(0, 0, W, H, ramp(-30, 420, ...sky))
  for (let i = 0; i < 320; i++) dot(rnd() * W, rnd() * 295, 0.25 + 1.5 * rnd() ** 3, '#fff8daac')
  const sunX = glass ? 510 : dawn ? 317 : loft ? 580 : 492,
    sunY = dawn ? 313 : loft ? 200 : 259
  bloom(sunX, sunY, 293, tide ? '#cdffc997' : '#fca64c77')
  dot(
    sunX,
    sunY,
    glass ? 78 : loft ? 61 : dawn ? 109 : 124,
    ramp(145, 380, '#fffde1', tide ? '#b9fff3' : '#ffdb75')
  )
  for (let i = 0; i < 44; i++) {
    const y = 101 + 250 * rnd()
    rect(rnd() * 960 - 80, y, rnd() * 252, 1 + 5 * rnd(), i % 3 ? '#ffd3bb33' : sky[1] + '77')
  }
  if (glass) {
    city(450, 235, '#aefbff9c', '#322c76')
    city(500, 272, '#80b8e1a0', '#181e4e')
    for (const [x, y, w] of [
      [0, 65, 93],
      [80, 198, 84],
      [188, 97, 66],
      [270, 202, 70],
      [674, 115, 86],
      [792, 36, 78],
      [858, 180, 83],
    ]) {
      rect(x, y, w, 500, '#15193e')
      for (let k = 1; k < w; k += 12) rect(x + k, y, 3, 480, rnd() > 0.6 ? '#7ceafa' : '#4451b1')
      for (let k = y + 14; k < 517; k += 16) rect(x, k, w, 5, '#121439')
      rect(x, y, w, 6, '#ffeea2')
    }
    // Elevated train, banked above the expressway.
    c.save()
    c.transform(1, -0.105, 0, 1, 0, 66)
    rect(-10, 371, 940, 25, dark)
    rect(0, 377, W, 3, '#ff608c')
    for (let x = -98; x < 718; x += 207) {
      rect(x, 300, 202, 70, '#93c8f4')
      rect(x, 316, 202, 31, '#222855')
      for (let j = 9; j < 194; j += 30) rect(x + j, 320, 23, 21, '#fff2b6')
      rect(x, 351, 202, 7, '#ef3669')
    }
    path('M719 300Q770 308 788 358L782 370H718Z', '#80a9de')
    path('M725 316H758L780 346H723Z', dark)
    bloom(784, 352, 61, '#fff394')
    dot(784, 352, 7, 'white')
    c.restore()
    path('M0 570L601 413Q303 447 900 476V720H0Z', dark)
    for (let j = 0; j < 9; j++)
      path(
        'M-30 ' + (506 + 26 * j) + 'Q130 ' + (447 + j * 6) + ' 527 425',
        j % 3 ? '#ff5889' : '#a0fbff',
        3 + j
      )
    path('M944 536Q220 451 589 421', '#affbff', 8)
  } else if (tide || dawn) {
    ridge(355, 66, dawn ? '#cb536e' : '#126678', 83)
    ridge(415, 70, dawn ? '#642864' : '#114761', 456)
    water(393, dawn ? '#ffcd83bb' : '#8df7e1aa', sunX)
    if (tide) {
      city(396, 108, '#88eaf786', '#103347')
      for (const x of [202, 687]) {
        rect(x, 143, 18, 284, dark)
        rect(x + 16, 145, 3, 250, '#ff9759')
        dot(x + 9, 137, 4, '#ff7243')
      }
      for (let i = 0; i <= 90; i++) {
        const x = i * 10,
          u = (x - 211) / 485
        const y =
          x < 211
            ? 147 + (211 - x) * 0.75
            : x > 696
              ? 147 + (x - 696) * 0.75
              : 147 + 516 * u * (1 - u)
        rect(x, y, 1.5, 334 - y, '#12263c')
        dot(x, y, 2.6, '#ffe5a0')
      }
      rect(0, 331, W, 19, dark)
      rect(0, 334, W, 4, '#ffad61')
      path('M330 487H619L569 536H389Z', dark)
      rect(377, 459, 143, 28, dark)
      rect(456, 429, 54, 30, dark)
      rect(478, 401, 4, 32, dark)
      rect(459, 435, 46, 5, '#ffe99f')
    } else {
      path('M415 589L562 419 661 379 747 389 805 333 910 309V730H405Z', '#1e1b3a')
      path('M637 397L654 226H684L700 397Z', '#ffdeab')
      path('M637 397L654 226H663L659 397Z', '#fe8c62')
      path('M681 226L685 226L700 397H674Z', '#9e3d62')
      for (const y of [249, 328])
        rect(646 - (y - 249) * 0.08, y, 46 + (y - 249) * 0.14, 25, '#ac364d')
      rect(642, 222, 55, 9, dark)
      rect(649, 186, 41, 35, dark)
      rect(655, 193, 29, 24, '#ffe786')
      path('M641 187L669 159 699 187Z', dark)
      path('M660 195L5 83V140L660 217Z', '#fff7b77f')
      bloom(666, 206, 90, '#ffeda2')
      for (let i = 0; i < 6; i++) {
        const x = 90 + rnd() * 418,
          y = 135 + rnd() * 100
        path('M' + x + ' ' + y + 'q9 -2 14 5q5 -10 15 -10', dark, 3)
      }
    }
  } else if (loft) {
    city(443, 210, '#ffe3a29e', '#442858')
    city(512, 211, '#ffb25caa', '#24183b')
    for (let i = 0; i < 250; i++) {
      const x = 900 * rnd(),
        y = rnd() * 480
      line(x, y, x - 5, y + 19 * rnd(), '#ffe6ff4f')
    }
    for (const x of [44, 338, 694, 851]) rect(x, 0, 18, 491, dark)
    rect(0, 128, W, 13, dark)
    rect(0, 462, W, 287, dark)
    rect(0, 461, W, 100, ramp(460, 557, '#cf7345', '#31192c'))
    rect(125, 325, 14, 155, dark)
    path('M50 333L92 204H171L231 333Z', '#ffac4a')
    bloom(137, 332, 203, '#ff9e34e8')
    rect(79, 473, 110, 9, dark)
    rect(485, 393, 88, 91, '#371e32')
    c.strokeStyle = '#311728'
    c.lineWidth = 16
    c.beginPath()
    c.arc(575, 431, 23, 0, 6.29)
    c.stroke()
    path('M501 380Q469 344 505 311T499 248', '#ffd4b75a', 7)
    c.save()
    c.translate(361, 427)
    c.rotate(-0.18)
    rect(-69, -158, 152, 182, '#201832')
    dot(7, -71, 59, '#fc6e54')
    dot(7, -71, 46, dark)
    dot(7, -71, 13, '#ffac62')
    c.restore()
  } else {
    for (let j = 0; j < 9; j++) rect(330, 276 + j * 12, 310, j + 1, sky[1])
    ridge(329, 122, silent ? '#475065' : '#bc4342', -25)
    ridge(381, 130, silent ? '#2b3651' : '#762443', -60)
    pines(485, 442, 141, '#451d39')
    ridge(444, 62, '#221532', 347)
    pines(485, 490, 225, '#0d1326')
    path('M0 720Q10 507 462 469Q620 444 455 424Q792 462 616 504Q321 588 900 690V720Z', '#101127')
    for (let i = 0; i < 5; i++)
      path(
        'M' + (-260 + i * 84) + ' 719Q-8 534 ' + (421 + i * 30) + ' 480Q715 451 464 427',
        i === 2 ? '#fff4ab' : '#ff5832',
        2 + 2 * i
      )
    path('M930 661Q211 565 616 500Q770 449 466 426', '#ffa85b', 8)
    path('M930 630Q301 559 620 504Q810 457 466 426', '#fffad8', 5)
  }
  // Small-scale grain ties the layers together like a printed sleeve.
  const print = c.getImageData(0, 0, W, H)
  for (let j = 0; j < print.data.length; j += 4) {
    const v = (rnd() - 0.5) * 17
    for (let k = 0; k < 3; k++) print.data[j + k] += v
  }
  c.putImageData(print, 0, 0)
}
