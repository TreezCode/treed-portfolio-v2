;(function () {
  'use strict'
  const T = THREE,
    { PI, sin, cos, abs, pow } = Math
  let seed = 16019
  function dice() {
    seed = (seed * 1664525 + 1013904223) >>> 0
    return seed / 4294967296
  }
  function surface(w, h, paint) {
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    paint(canvas.getContext('2d'), w, h)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.anisotropy = 4
    return map
  }
  const grad = (c, a, b, colors) => {
    const p = c.createLinearGradient(0, a, 0, b)
    colors.forEach((v, i) => p.addColorStop(i / (colors.length - 1), v))
    return p
  }
  function disk(c, x, y, r, fill) {
    c.beginPath()
    c.arc(x, y, r, 0, PI * 2)
    c.fillStyle = fill
    c.fill()
  }
  function halo(c, x, y, r, col) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, col)
    g.addColorStop(1, col.slice(0, 7) + '00')
    disk(c, x, y, r, g)
  }
  // A single panoramic canvas is re-painted when leaving the garage for a different
  // district. Keep its texture identity so the previous course can be retired safely.
  const themes = [
    {
      fog: '#604878',
      air: ['#03061c', '#0a1230', '#18234a', '#573667', '#d66b83', '#381f57'],
      ridge: ['#784475', '#543664', '#302657', '#1a2149'],
      disc: ['#fff4ca', '#ffb99c', '#ff7c76'],
      bloom: '#ff757a',
      haze: '#9b72b4',
    },
    {
      fog: '#285262',
      air: ['#030b1f', '#07182d', '#103655', '#26657b', '#9acbc0', '#162e47'],
      ridge: ['#44758a', '#28556b', '#173a50', '#0b2136'],
      disc: ['#fffdea', '#dcf2ff', '#9ccef4'],
      bloom: '#8ee9ff',
      haze: '#78bec8',
    },
    {
      fog: '#532969',
      air: ['#080b29', '#130830', '#261548', '#78286e', '#ff4483', '#331054'],
      ridge: ['#7a3461', '#5d315a', '#2c204a', '#181935'],
      disc: ['#ffe9d2', '#ff8ac5', '#ff75a2'],
      bloom: '#fa2974',
      haze: '#ff5499',
    },
    {
      fog: '#503e83',
      air: ['#060827', '#100d38', '#20256b', '#754fa9', '#ffada1', '#472660'],
      ridge: ['#66518f', '#473c7b', '#302862', '#18193a'],
      disc: ['#fffdea', '#ffe5d8', '#ffac92'],
      bloom: '#ff9781',
      haze: '#bba6ea',
    },
    {
      fog: '#bb787b',
      air: ['#1c2053', '#38478c', '#7f64a8', '#fa847e', '#ffce8c', '#945375'],
      ridge: ['#d27e77', '#a75c74', '#733e63', '#402a50'],
      disc: ['#fffbe0', '#fffbc1', '#ffd165'],
      bloom: '#ffb250',
      haze: '#ffd19c',
    },
  ]
  const sky = surface(4096, 1366, () => {})
  let active = -1
  function selectTrack(index = 0) {
    const track = Number.isInteger(index) && themes[index] ? index : 0
    if (active !== track) {
      seed = 16019 + track * 677
      active = track
      // Sunbreak renders its own sky and water. Keep this atlas for the other roads.
      if (track !== 4) {
        const c = sky.image.getContext('2d')
        c.save()
        c.scale(sky.image.width / 6144, sky.image.height / 2048)
        paintSky(c, 6144, 2048, track)
        c.restore()
        sky.needsUpdate = true
      }
      window.INK.fog = themes[track].fog
      // Lazy variant of the road atlas. Keep the original texture alive
      // while moving back and forth between the mountain and the workshop.
      if (track === 1 && !window.INK.forestRoad) window.INK.forestRoad = tar(false, true)
      if (track === 3 && !window.INK.glassRoad) window.INK.glassRoad = tar(false, false, true)
      window.INK.road =
        track === 1 ? window.INK.forestRoad : track === 3 ? window.INK.glassRoad : road
    }
    // Always generate a course with its original prop layout.
    seed = 5721 + track * 157
  }
  function paintSky(c, w, h, track) {
    const pal = themes[track]
    c.fillStyle = grad(c, 335, 1260, pal.air)
    c.fillRect(0, 0, w, h)
    for (let j = 0; j < 2600; j++) {
      const x = dice() * w,
        y = dice() * 940
      disk(c, x, y, dice() * 1.72, '#daedff' + (24 + Math.floor(dice() * 130)).toString(16))
      if (j % 51 === 0) halo(c, x, y, 10, '#8acfff7e')
    }
    if (track === 1) {
      // Northern lights above the pine pass.
      c.save()
      c.globalCompositeOperation = 'lighter'
      for (let k = 0; k < 2; k++)
        for (let i = 0; i < w; i += 2) {
          const u = (i / w) * PI * 2
          const y = 821 + 62 * k + sin(u * 4) * 45 + sin(u * 12 + k * 0.6) * 30 + sin(u * 20) * 8
          const height = 180 + 65 * sin(u * 9 + k) + dice() * 55
          c.fillStyle = grad(c, y - height, y, [
            '#02071900',
            k ? '#3955bb12' : '#27afac19',
            k ? '#4e8ed831' : '#38df9673',
            k ? '#72ccce20' : '#53f39d38',
            '#276b6800',
          ])
          c.fillRect(i, y - height, 2, height)
        }
      c.restore()
    }
    const moon = track === 1 || track === 3
    // Line up the Harbor sunset with the surveyed bearing at Aurora Pier.
    const x = [1510, 2550, 846, 1760, 1560][track],
      y = [894, 871, 925, 897, 937][track],
      r = [69, 44, 84, 76, 72][track]
    c.save()
    c.translate(x, y)
    c.scale(1.54, 1)
    c.translate(-x, -y)
    halo(c, x, y, r * 6, pal.bloom + '94')
    halo(c, x, y, r * 2, pal.bloom + 'ab')
    disk(c, x, y, r, grad(c, y - r, y + r, pal.disc))
    c.beginPath()
    c.arc(x, y, r, 0, 2 * PI)
    c.clip()
    if (moon) {
      for (let i = 0; i < 29; i++)
        disk(
          c,
          x + (dice() - 0.5) * r * 2,
          y + (dice() - 0.5) * r * 2,
          r * dice() * 0.28,
          '#667fa01b'
        )
    } else {
      for (let i = 0; i < 7; i++) {
        c.fillStyle = track === 2 ? '#93215e' : '#753961'
        c.fillRect(x - r, y + r * 0.2 + i * r * 0.116, r * 2, 1 + i * 0.89)
      }
    }
    c.restore()
    for (let i = 0; i < 112; i++) {
      c.save()
      c.translate(dice() * w, 720 + dice() * 285)
      c.scale(8, 0.55)
      halo(c, 0, 0, 22 + dice() * 40, pal.haze + '26')
      c.restore()
    }
    for (let layer = 0; layer < 4; layer++) {
      c.beginPath()
      c.moveTo(0, h)
      let jitter = 0
      for (let i = 0; i <= w; i += 3) {
        jitter = 0.95 * jitter + 10 * (dice() - 0.5)
        const phase = (i / w) * 2 * PI
        const v =
          1000 +
          34 * layer +
          (sin(phase * 8 + layer) * 54 +
            cos(phase * 27 + 4 * layer) * 19 +
            cos(phase * 12) * 28 +
            jitter) *
            (track === 1 ? 1.4 : 0.84)
        c.lineTo(i, v)
        if (track === 1 && layer > 1) {
          c.lineTo(i + 2, v - dice() * 25)
          c.lineTo(i + 3, v)
        }
      }
      c.lineTo(w, h)
      c.fillStyle = pal.ridge[layer]
      c.fill()
      if (track === 1) continue
      for (let i = 0; i < 2350; i++) {
        const a = dice() * w,
          b = 1075 + layer * 44 + dice() * 99
        c.fillStyle = dice() < 0.5 ? '#ff9974' : '#ebe0f8'
        c.fillRect(a, b, 2, dice() * 2.2)
      }
    }
    if (track === 1) return
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < w; ) {
        const width = 10 + dice() * (26 + row * 13),
          height = 35 + pow(dice(), 3) * [183, 0, 224, 307, 128][track]
        const y = 1180 + row * 52 - height
        c.fillStyle = ['#332d54', '#202348', '#111836'][row]
        c.fillRect(i, y, width, 730)
        if (dice() < 0.39) {
          c.fillRect(i + width * 0.42, y - 30, 2, 44)
          disk(c, i + width * 0.42, y - 30, 2, '#ff566f')
          c.fillRect(i + width * 0.25, y - 7, width * 0.5, 9)
        }
        for (let b = y + 5; b < 1310; b += 7) {
          for (let a = i + 3; a < i + width - 3; a += 6) {
            if (dice() > 0.45) continue
            c.fillStyle = ['#7383ba', '#f0ae97', '#fb5a79', '#a6ade8', '#579cce'][
              Math.floor(dice() * 5)
            ]
            c.fillRect(a, b, 3, 3)
          }
        }
        if (track === 3 || dice() < 0.25) {
          c.fillStyle = dice() < 0.45 ? '#ff5587' : '#7deaf3'
          c.fillRect(i + 1, y, width - 2, 3)
          if (track === 3) c.fillRect(i + 2, y, 2, height)
          halo(c, i + width * 0.5, y, 38, '#ff5f8c55')
        }
        i += width + 2 * dice()
      }
    }
  }
  const glow = surface(96, 96, (c) => {
    const g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
    ;[
      [0, '#fff'],
      [0.08, '#ffffffe6'],
      [0.25, '#ffffff78'],
      [0.5, '#ffffff28'],
      [1, '#ffffff00'],
    ].forEach(([k, v]) => g.addColorStop(k, v))
    disk(c, 48, 48, 48, g)
  })
  const tyre = surface(256, 512, (c, w, h) => {
    c.fillStyle = '#0b0913'
    c.fillRect(0, 0, w, h)
    for (let x = 0; x < w; x += 16) {
      c.fillStyle = '#292938'
      c.fillRect(x, 0, 9, h)
      c.fillStyle = '#474458'
      c.fillRect(x + 9, 0, 1, h)
    }
  })
  function tar(tunnel = false, forest = false, glass = false) {
    return surface(768, 1536, (c, w, h) => {
      const px = c.createImageData(w, h),
        col = px.data
      for (let y = 0; y < h; y++) {
        const v = (y / h) * PI * 2
        const row = sin(913 * v) * 0.0026 + sin(v * 145) * 0.0013 + dice() * 0.004
        for (let x = 0; x < w; x++) {
          const u = x / w - 0.5
          const q = abs(
            u +
              row +
              0.008 * sin(x * 0.1 + v * 43) * cos(x * 0.02 - v * 116) +
              0.012 * (dice() - 0.5)
          )
          const noise = pow(dice(), 2) * 0.35
          const p = pow(0.5 + 0.5 * sin(4 * v + u * 21), 3)
          let glint =
            pow(Math.max(0, 1 - abs(q - 0.295) * 5.2), 3) *
            (0.19 + 0.81 * p) *
            (0.4 + 0.65 * dice())
          const sheen = (0.5 + 0.5 * cos(q * 18 + v * 2)) * 0.16 + noise * 0.64
          const lane = dice() * (q > 0.368 ? 0.4 : 0.1)
          const base =
            0.46 + sheen + lane - ((q > 0.091 && q < 0.136) || (q > 0.225 && q < 0.271) ? 0.095 : 0)
          const g = tunnel ? 1.3 : 0.95
          const rgb = glass
            ? u < 0
              ? [35, 210, 255]
              : [255, 155, 71]
            : forest
              ? u < 0
                ? [233, 145, 53]
                : [64, 184, 166]
              : u < 0
                ? tunnel
                  ? [240, 35, 162]
                  : [240, 74, 85]
                : [19, 154, 241]
          const offset = (y * w + x) * 4
          for (let a = 0; a < 3; a++)
            col[offset + a] =
              (forest ? [42, 58, 70] : glass ? [39, 42, 74] : [42, 46, 75])[a] * base +
              rgb[a] * glint * g
          col[offset + 3] = 255
        }
      }
      c.putImageData(px, 0, 0)
      if (forest) {
        // Tar seams and wet pine needles accumulate outside the wheel paths.
        c.fillStyle = '#101d2480'
        for (let x = 0; x < 6; x++) {
          let at = dice() * w
          for (let y = 0; y < h; y += 2) {
            at += (dice() - 0.5) * 3
            c.fillRect(at, y, 1 + dice(), 2)
          }
        }
        for (let i = 0; i < 1120; i++) {
          const x = (dice() < 0.5 ? 0 : w) + (dice() - 0.5) * w * 0.24,
            y = dice() * h
          c.strokeStyle = dice() > 0.5 ? '#d5925270' : '#bdd38847'
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + 12 * dice() - 6, y + 4 * dice() + 1)
          c.stroke()
        }
      }
      // Broken speculars and worn aggregate in the wheel tracks.
      for (let i = 0; i < 13500; i++) {
        const x = dice() * w,
          y = dice() * h
        c.fillStyle = dice() > 0.45 ? '#a2abf126' : '#090d1934'
        c.fillRect(x, y, dice() * 6 + 0.5, dice() * 4 + 0.34)
      }
    })
  }
  const road = tar(),
    tunnel = tar(true)
  const shadow = surface(256, 256, (c) => {
    c.save()
    c.translate(128, 128)
    c.scale(1, 0.95)
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 128)
    ;[
      [0, '#010109'],
      [0.64, '#020416dd'],
      [0.84, '#0201126b'],
      [1, '#00000000'],
    ].forEach(([k, v]) => g.addColorStop(k, v))
    disk(c, 0, 0, 128, g)
    c.restore()
  })
  const shine = surface(160, 512, (c, w, h) => {
    for (let i = 0; i < 512; i++) {
      c.globalAlpha = pow(1 - i / h, 1.55) * (0.43 + dice() * 0.56)
      let l = dice() * 16 + 68
      const g = c.createLinearGradient(l - 60, 0, l + 60, 0)
      g.addColorStop(0, '#fff0')
      g.addColorStop(0.5, '#fff')
      g.addColorStop(1, '#fff0')
      c.fillStyle = g
      c.fillRect(0, i, w, 1)
    }
  })
  function sign(word, col = '#7dfff2', bg = '#121631', wide = 1024) {
    return surface(wide, 160, (c, w, h) => {
      c.fillStyle = bg
      c.fillRect(0, 0, w, h)
      c.fillStyle = col
      c.fillRect(0, 0, w, 6)
      c.fillRect(0, h - 6, w, 6)
      c.font = 'italic 1000 96px Arial, sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.shadowColor = col
      c.shadowBlur = 13
      c.fillText(word, w / 2, h * 0.53, w - 34)
    })
  }
  window.INK = {
    selectTrack,
    surface,
    grad,
    halo,
    disk,
    sky,
    glow,
    tyre,
    road,
    tunnel,
    shadow,
    shine,
    dice,
    sign,
  }
  selectTrack(Pass.track)
})()
