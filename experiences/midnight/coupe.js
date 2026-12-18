// Small-scale coachbuilding. Each model has its own shell, cabin profile, lighting,
// wheels and aero. Coordinates are in metres, with the front facing -Z.
window.buildCoupe = function buildCoupe(scene, kind, T = THREE, textures = INK) {
  const { PI, cos, sin, abs, max, min } = Math
  const driver = kind === 'you' || kind === 'parked',
    ghost = kind === 'ghost'
  const group = new T.Group()
  scene.add(group)
  // Stations describe the sill-to-shoulder loft. Roof stations are [z,width,height].
  // Keep model widths conservative so the tyre contact patch stays inside the game envelope.
  const cars = {
    velt: {
      project: true,
      base: '#1859d8',
      nose: -2.235,
      tail: 2.235,
      w: 0.927,
      axles: [-1.29, 1.322],
      r: 0.329,
      peaks: [0.75, 0.828, 0.88, 0.913, 0.925, 0.956, 0.951, 0.927],
      roof: [
        [-0.989, 0.777, 0.901],
        [-0.35, 0.668, 1.342],
        [0.765, 0.664, 1.35],
        [1.538, 0.777, 0.961],
      ],
      rim: '#e0e6ec',
      spokes: 6,
      outlets: [-0.698, -0.551],
      bore: [0.057, 0.054],
    },
    strata: {
      project: true,
      base: '#2d78ee',
      nose: -2.29,
      tail: 2.27,
      w: 0.968,
      axles: [-1.37, 1.32],
      r: 0.342,
      peaks: [0.69, 0.831, 0.861, 0.889, 0.909, 0.93, 0.945, 0.92],
      roof: [
        [-1.025, 0.797, 0.896],
        [-0.32, 0.685, 1.322],
        [0.646, 0.697, 1.316],
        [1.52, 0.833, 0.945],
      ],
      rim: '#dfebfa',
      spokes: 6,
      outlets: [-0.711],
      bore: [0.097, 0.094],
    },
    caldera: {
      project: true,
      base: '#ff8425',
      nose: -2.25,
      tail: 2.17,
      w: 0.982,
      axles: [-1.28, 1.27],
      r: 0.351,
      peaks: [0.548, 0.762, 0.826, 0.832, 0.847, 0.925, 0.937, 0.795],
      roof: [
        [-1.18, 0.78, 0.831],
        [-0.31, 0.659, 1.243],
        [0.534, 0.648, 1.25],
        [1.65, 0.787, 0.953],
      ],
      rim: '#eff3fe',
      spokes: 5,
      outlets: [0.685],
      bore: [0.113, 0.103],
    },
    pax: {
      project: true,
      base: '#bfcde2',
      nose: -2.187,
      tail: 2.19,
      w: 0.914,
      axles: [-1.31, 1.31],
      r: 0.326,
      peaks: [0.74, 0.85, 0.891, 0.935, 0.969, 0.989, 0.99, 0.963],
      roof: [
        [-1.005, 0.784, 0.935],
        [-0.327, 0.669, 1.408],
        [0.859, 0.668, 1.409],
        [1.393, 0.801, 1.003],
      ],
      rim: '#d19c42',
      spokes: 10,
      outlets: [-0.674],
      bore: [0.091, 0.086],
    },
    kite: {
      project: true,
      base: '#ea3142',
      nose: -2.26,
      tail: 2.26,
      w: 0.963,
      axles: [-1.38, 1.21],
      r: 0.342,
      peaks: [0.479, 0.711, 0.795, 0.807, 0.807, 0.862, 0.891, 0.877],
      roof: [
        [-1.372, 0.754, 0.78],
        [-0.385, 0.66, 1.167],
        [0.46, 0.645, 1.168],
        [1.594, 0.773, 0.869],
      ],
      rim: '#d5e5fc',
      spokes: 7,
      outlets: [-0.729, 0.729],
      bore: [0.092, 0.063],
    },
    tr33z: {
      base: '#ff4e20',
      nose: -2.24,
      tail: 2.17,
      w: 1.014,
      axles: [-1.31, 1.32],
      r: 0.36,
      peaks: [0.52, 0.69, 0.84, 0.76, 0.8, 0.894, 0.9, 0.84],
      roof: [
        [-1, 0.82, 0.755],
        [-0.255, 0.704, 1.206],
        [0.595, 0.707, 1.237],
        [1.5, 0.81, 0.865],
      ],
      rim: '#ebb877',
      spokes: 5,
      outlets: [0.737],
      bore: [0.108, 0.091],
    },
    kestrel: {
      base: '#80d948',
      nose: -1.94,
      tail: 1.86,
      w: 0.927,
      axles: [-1.2, 1.19],
      r: 0.331,
      peaks: [0.65, 0.71, 0.809, 0.82, 0.854, 0.878, 0.894, 0.86],
      roof: [
        [-0.93, 0.8, 0.8],
        [-0.31, 0.717, 1.424],
        [1.11, 0.713, 1.471],
        [1.706, 0.754, 0.862],
      ],
      rim: '#e1e5e4',
      spokes: 8,
      outlets: [-0.765, -0.619],
      bore: [0.066, 0.062],
    },
    hammer: {
      base: '#b93137',
      nose: -2.39,
      tail: 2.32,
      w: 1.032,
      axles: [-1.495, 1.425],
      r: 0.384,
      peaks: [0.752, 0.825, 0.909, 0.839, 0.849, 0.935, 0.95, 0.939],
      roof: [
        [-0.979, 0.88, 0.82],
        [-0.198, 0.738, 1.326],
        [0.803, 0.747, 1.36],
        [1.691, 0.783, 0.902],
      ],
      rim: '#d7e0e0',
      spokes: 5,
      outlets: [-0.741, 0.741],
      bore: [0.128, 0.076],
    },
    comet: {
      base: '#4896ff',
      nose: -2.109,
      tail: 2.084,
      w: 0.993,
      axles: [-1.337, 1.31],
      r: 0.355,
      peaks: [0.68, 0.744, 0.872, 0.826, 0.85, 0.89, 0.93, 0.864],
      roof: [
        [-1.15, 0.83, 0.839],
        [-0.419, 0.712, 1.337],
        [0.556, 0.714, 1.372],
        [1.326, 0.818, 0.863],
      ],
      rim: '#dfb158',
      spokes: 10,
      outlets: [-0.71],
      bore: [0.093, 0.093],
    },
    rookery: {
      base: '#ed872e',
      nose: -2.29,
      tail: 2.1,
      w: 0.978,
      axles: [-1.4, 1.34],
      r: 0.35,
      peaks: [0.681, 0.729, 0.818, 0.8, 0.818, 0.9, 0.865, 0.858],
      roof: [
        [-0.76, 0.815, 0.809],
        [-0.062, 0.634, 1.225],
        [0.648, 0.636, 1.254],
        [1.827, 0.76, 0.86],
      ],
      rim: '#deb372',
      spokes: 12,
      outlets: [-0.72, -0.55],
      bore: [0.081, 0.076],
    },
    tern: {
      base: '#23e8c2',
      nose: -1.818,
      tail: 1.707,
      w: 0.955,
      axles: [-1.133, 1.111],
      r: 0.334,
      peaks: [0.76, 0.799, 0.854, 0.879, 0.904, 0.943, 0.902, 0.911],
      roof: [
        [-1.046, 0.82, 0.848],
        [-0.422, 0.734, 1.393],
        [1.195, 0.739, 1.412],
        [1.562, 0.812, 0.893],
      ],
      rim: '#ffedcd',
      spokes: 6,
      outlets: [-0.727],
      bore: [0.089, 0.082],
    },
    relay: {
      base: '#9577ff',
      nose: -2.519,
      tail: 2.41,
      w: 1.039,
      axles: [-1.533, 1.51],
      r: 0.37,
      peaks: [0.631, 0.731, 0.858, 0.782, 0.806, 0.901, 0.881, 0.824],
      roof: [
        [-0.907, 0.876, 0.759],
        [-0.061, 0.703, 1.163],
        [0.719, 0.675, 1.208],
        [1.864, 0.735, 0.875],
      ],
      rim: '#b9ceeb',
      spokes: 15,
      outlets: [-0.767, 0.767],
      bore: [0.126, 0.071],
    },
    meridian: {
      base: '#fff2cf',
      nose: -2.237,
      tail: 2.184,
      w: 1.066,
      axles: [-1.379, 1.344],
      r: 0.358,
      peaks: [0.329, 0.511, 0.82, 0.644, 0.683, 0.83, 0.854, 0.791],
      roof: [
        [-1.449, 0.731, 0.756],
        [-0.582, 0.522, 1.083],
        [-0.118, 0.526, 1.09],
        [0.565, 0.584, 0.685],
      ],
      rim: '#f5a346',
      spokes: 5,
      outlets: [-0.318, 0.318],
      bore: [0.085, 0.085],
    },
    vesper: {
      base: '#8151ff',
      nose: -2.36,
      tail: 2.21,
      w: 1.038,
      axles: [-1.41, 1.33],
      r: 0.363,
      peaks: [0.377, 0.562, 0.815, 0.692, 0.75, 0.852, 0.875, 0.769],
      roof: [
        [-1.276, 0.832, 0.765],
        [-0.357, 0.679, 1.136],
        [0.334, 0.656, 1.176],
        [1.396, 0.748, 0.847],
      ],
      rim: '#d3d1db',
      spokes: 6,
      outlets: [-0.819, -0.661, 0.661, 0.819],
      bore: [0.072, 0.067],
    },
    specter: {
      base: '#cbdeed',
      nose: -2.31,
      tail: 2.28,
      w: 1.035,
      axles: [-1.481, 1.405],
      r: 0.378,
      peaks: [0.54, 0.687, 0.865, 0.79, 0.816, 0.88, 0.87, 0.84],
      roof: [
        [-1.305, 0.83, 0.799],
        [-0.49, 0.712, 1.193],
        [0.405, 0.72, 1.278],
        [1.798, 0.804, 0.856],
      ],
      rim: '#a8ebff',
      spokes: 7,
    },
    solstice: {
      base: '#ffad24',
      nose: -2.37,
      tail: 2.36,
      w: 1.074,
      axles: [-1.479, 1.421],
      r: 0.371,
      peaks: [0.391, 0.566, 0.869, 0.686, 0.773, 0.888, 0.929, 0.834],
      roof: [
        [-1.422, 0.774, 0.81],
        [-0.492, 0.59, 1.116],
        [0.14, 0.612, 1.17],
        [1.316, 0.616, 0.85],
      ],
      rim: '#f9da92',
      spokes: 9,
      outlets: [-0.462, 0.462],
      bore: [0.108, 0.094],
    },
  }
  const { surface, glow, shine, shadow } = textures
  const accents = ['#fff1d2', '#0f1120', '#ffb51b', '#30eeff', '#ff212e']
  const rims = [null, '#dcfaff', '#f8ad31', '#141522', '#dc6330']
  const lamps = [null, '#00edff', '#ff9c12', '#ac40ff', '#ff1638', '#94ff12']
  const limits = { finish: 2, livery: 7, wheels: 3, rim: 4, aero: 2, glow: 5, accent: 4 }
  const modelColor = (id, color) =>
    ghost ? '#76f9ff' : !driver ? '#198bff' : color || cars[id].base
  let model
  function configure(id = 'tr33z', paintHex, opponent, customPlate, style) {
    if (!Object.hasOwn(cars, id)) id = 'tr33z'
    const color = opponent?.paint || modelColor(id, paintHex)
    const plate =
      driver || customPlate
        ? customPlate || id.slice(0, 7).toUpperCase()
        : opponent?.name?.toUpperCase() || 'ASTRA'
    const options = {}
    for (const key in limits) {
      const n = style?.[key]
      options[key] = !ghost && Number.isInteger(n) && n >= 0 && n <= limits[key] ? n : 0
    }
    // Color changes are live edits, including finish, wheel metal, vinyl and LEDs.
    options.number =
      (options.livery === 3 || options.livery >= 6) && /^[0-9]{2}$/.test(style?.number)
        ? style.number
        : '33'
    const stage = style?.projectStage
    options.projectStage = id === 'rookery' && driver && [0, 1, 2].includes(stage) ? stage : 3
    options.stage = cars[id].project && [1, 2, 3].includes(style?.stage) ? style.stage : 0
    const layout = [
      id,
      options.stage,
      options.projectStage,
      options.livery,
      options.wheels,
      options.aero,
      +!!options.glow,
      options.number,
    ].join('/')
    if (model?.layout !== layout || model.plate !== plate) {
      model?.release()
      model = assemble(id, color, plate, options, layout)
      model.pose({ s: 0 }, 0, false)
    }
    model.recolor(color, options)
  }
  function assemble(id, primary, plate, style, layout) {
    const car = cars[id],
      {
        nose: F,
        tail: R,
        axles: [front, rear],
        w: W,
        peaks: P,
        r: radius,
        roof,
      } = car
    const velt = id === 'velt',
      strata = id === 'strata',
      caldera = id === 'caldera',
      pax = id === 'pax',
      kite = id === 'kite',
      sedan = velt || pax,
      build = style.stage,
      tern = id === 'tern',
      relay = id === 'relay',
      meridian = id === 'meridian',
      hatch = id === 'kestrel' || tern,
      rook = id === 'rookery',
      muscle = id === 'hammer',
      rally = id === 'comet',
      electric = id === 'specter',
      wedge = id === 'vesper',
      hyper = id === 'solstice',
      retro = id === 'tr33z'
    const stage = style.projectStage
    const root = new T.Group(),
      body = new T.Group(),
      wheels = [],
      owned = new Set(),
      materials = new Set()
    const lights = [],
      puddles = [],
      outlets = []
    let plume
    root.add(body)
    group.add(root)
    function ownMaterial(m) {
      materials.add(m)
      return m
    }
    const simple = (color, opts) =>
      ownMaterial(new T.MeshBasicMaterial({ color, side: T.DoubleSide, ...opts }))
    const enamel = (color, shine = 34, specular = '#b4acc5') =>
      ownMaterial(
        new T.MeshPhongMaterial({
          color,
          shininess: shine,
          specular,
          side: T.DoubleSide,
          flatShading: true,
        })
      )
    const paint = enamel(primary, 81, '#f8cfb6'),
      glass = enamel('#101b31', 78, '#cfd3ed'),
      satin = enamel('#20202c', 17, '#676981'),
      bright = enamel('#aeacbc', 46, '#ffead4'),
      carbon = simple('#080913'),
      accent = simple(electric ? '#8df5ff' : driver ? '#ffab48' : '#4fdffa'),
      red = simple('#ff142e'),
      hot = simple('#ffebe2'),
      light = simple('#f2fdff'),
      trim = simple('#5b5f77')
    const vinyl = simple(accents[style.accent])
    const pigment = { value: vinyl.color },
      coat = { value: style.finish }
    const hoodCenter = muscle || rally ? front - 0.025 : (F + roof[0][0]) / 2
    const panels = {
      value: new T.Vector4(
        W,
        hoodCenter,
        (roof[1][0] + roof[2][0]) / 2,
        (roof[2][0] - roof[1][0]) / 2
      ),
    }
    // Project in shell space before lighting. Graphics cross stamped panels,
    // fold over the shoulder, and end naturally at ducts, scoops and panel gaps.
    // No offset decals or extra draws. Printed marks use one map per shell.
    const prize = style.livery >= 6
    const roundel =
      (style.livery === 3 || prize) &&
      surface(256, 256, (c) => {
        if (prize) {
          // A single print is read from both doors and the bonnet. Keep a
          // transparent gutter around it for the anisotropic mip levels.
          const night = '#090e23'
          const mark = (color, path) => {
            c.fillStyle = color
            c.fill(new Path2D(path))
          }
          const foil = c.createLinearGradient(60, 0, 164, 238)
          for (const [t, color] of [
            [0, '#cc772c'],
            [0.3, '#fff6bb'],
            [0.51, '#edaa4c'],
            [0.76, '#ffe9aa'],
            [1, '#c17c30'],
          ])
            foil.addColorStop(t, color)
          const circuit = style.livery === 6
          if (circuit) {
            mark('#72fff8', 'M55 41H246L202 215H10Z')
            mark(night, 'M61 49H236L194 207H20Z')
            mark('#ba55ff', 'M10 215L113 198H197L234 69L202 215Z')
            mark('#fff8ee', 'M67 56H159L64 67Z')
          } else {
            for (const [size, color] of [
              [122, night],
              [116, foil],
              [109, '#0b0a15'],
            ]) {
              c.beginPath()
              c.arc(128, 128, size, 0, PI * 2)
              c.fillStyle = color
              c.fill()
            }
            for (const side of [-1, 1]) {
              c.save()
              c.translate(128, 128)
              c.scale(side, 1)
              // The leaves follow the rim, leaving an oval for the digits.
              for (let i = 0; i < 10; i++) {
                c.save()
                c.rotate(1.33 - i * 0.27)
                mark(foil, 'M86 14Q104 5 101 -17Q83 -7 86 14Z')
                if (i < 4 || i > 6) mark(foil, 'M84 14Q84 0 74 -9Q68 5 84 14Z')
                c.restore()
              }
              c.restore()
            }
            mark(foil, 'M128 35L135 51L154 52L139 65L144 83L128 73L112 83L117 65L102 52L121 51Z')
            mark(foil, 'M96 181L128 176L160 181L128 187Z')
          }
          c.fillStyle = circuit ? '#f3ffff' : foil
          c.textAlign = 'center'
          c.font = circuit ? 'italic 1000 144px Arial' : '1000 109px Arial'
          c.fillText(style.number, circuit ? 123 : 128, circuit ? 181 : 166, circuit ? 153 : 135)
          return
        }
        c.fillStyle = '#070b15'
        c.fillRect(0, 0, 256, 256)
        for (const [r, color] of [
          [122, '#fff'],
          [115, '#000'],
          [110, '#fff'],
        ]) {
          c.beginPath()
          c.arc(128, 128, r, 0, 2 * PI)
          c.fillStyle = color
          c.fill()
        }
        c.fillStyle = '#000'
        c.textAlign = 'center'
        c.font = 'italic 1000 149px Arial, sans-serif'
        c.fillText(style.number, 123, 181, 185)
      })
    if (roundel) owned.add(roundel)
    // Side glass and shut lines sit over the printed body. Project the bird
    // straight onto both doors, including the creases of the rear shoulders.
    const factory = (tern || relay || meridian) && !ghost && !style.livery
    const project = (rook && !ghost && !style.livery && stage !== 2) || factory
    const panelsMap =
      project &&
      surface(1024, tern ? 512 : 256, (ctx) => {
        if (factory) {
          const navy = '#0a1126',
            shell = '#fff3da',
            signal = '#ff5018',
            gold = '#ffac26'
          function decal(color, path) {
            ctx.fillStyle = color
            ctx.fill(new Path2D(path))
          }
          if (tern) {
            // Breakwater. The swept white fork becomes the tail of a diving
            // seabird. The door wears the number from the auction manifest.
            decal(navy, 'M0 197H200L569 112L754 121L908 68H1024V156L642 178L458 218H0Z')
            decal(shell, 'M0 178L479 149L659 103L776 74L693 115L626 142L490 171H0Z')
            decal(signal, 'M0 181L501 176L626 148L807 91L732 135L583 180L504 203H0Z')
            decal(navy, 'M350 90H599L532 206H283Z')
            decal(shell, 'M361 90H588L525 199H299Z')
            ctx.fillStyle = navy
            for (let i = 0; i < 5; i++) ctx.fillRect(577 + i * 8, 182, 3 + (i % 2) * 2, 12)
            // Both liveries sweep back, but the numerals read left to right
            // on either door. Pack the two sides into a single texture.
            ctx.drawImage(ctx.canvas, 0, 0, 1024, 256, 0, 256, 1024, 256)
            for (const side of [1, -1]) {
              ctx.save()
              ctx.translate(445, side > 0 ? 181 : 437)
              ctx.transform(1.37 * side, 0, side > 0 ? 0 : -1.05, 1, 0, 0)
              ctx.font = 'italic 1000 112px Arial, sans-serif'
              ctx.textAlign = 'center'
              ctx.fillText('23', 0, 0)
              ctx.restore()
            }
          } else if (relay) {
            // Express. Two light trails fall together behind the front wheel.
            decal(navy, 'M0 115H296L396 170H1024V216H0Z')
            decal('#f4f8ff', 'M0 98H304L404 151H1024V165H396L296 112H0Z')
            decal('#f4f8ff', 'M0 132H294L389 181H1024V188H385L290 139H0Z')
            for (const d of [0, 24, 48, 72]) {
              ctx.save()
              ctx.translate(d, 0)
              decal(shell, 'M545 142L594 95H607L558 142Z')
              ctx.restore()
            }
          } else {
            // Sunrise. A rising sun and split scarlet wake on a pearl shell.
            decal(navy, 'M0 159H365L764 107L1024 103V219H0Z')
            decal('#df1719', 'M0 172H357L740 114L462 181L0 193Z')
            decal(gold, 'M0 201L402 190L544 170L406 206H0Z')
            ctx.fillStyle = '#e32328'
            ctx.beginPath()
            ctx.arc(447, 134, 41, Math.PI, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = gold
            ctx.fillRect(393, 135, 108, 6)
          }
          return
        }
        if (stage < 2) {
          // The donor panels have different histories. Keep the oxide pattern
          // deterministic so the same chips survive every camera cut.
          let seed = 1981
          const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
          ctx.fillStyle = stage ? '#878b94' : '#475363'
          ctx.fillRect(0, 0, 328, 256)
          if (stage) {
            ctx.fillRect(713, 0, 311, 256)
            return
          }
          ctx.fillStyle = '#792f22'
          ctx.fillRect(328, 0, 370, 256)
          for (let i = 0; i < 330; i++) {
            const x = rand() * 1024,
              y = rand() > 0.6 ? rand() * 250 : 192 + rand() * 36
            for (let j = 0; j < 26; j++) {
              ctx.fillStyle = ['#89432b', '#36191a', '#5f3326', '#a46b40', '#b38255'][j % 5]
              const d = 1 + 4 * rand()
              ctx.fillRect(x + rand() * 31, y + rand() * 12, d, d * rand())
            }
          }
          return
        }
        // The upper wing tips clear the brightwork along the base of the windows.
        const navy = '#181825',
          shell = '#ffe8b9',
          poppy = '#b32621'
        const shape = (color, path) => {
          ctx.fillStyle = color
          ctx.fill(new Path2D(path))
        }
        shape(navy, 'M 0 160 H 527 L 772 69 H 1024 V 102 H 786 L 551 204 H 0 Z')
        shape(poppy, 'M 0 183 H 548 L 774 93 H 1024 V 103 H 784 L 552 198 H 0 Z')
        shape(shell, 'M 0 150 H 524 L 763 59 H 1024 V 65 H 774 L 524 156 H 0 Z')
        shape(
          shell,
          'M 344 158 L 378 142 L 429 143 L 576 85 L 543 106 L 608 84 L 540 136 L 601 106 L 524 161 L 658 145 L 536 182 L 601 183 L 504 207 L 389 163 Z'
        )
        shape(
          navy,
          'M 355 156 L 394 140 L 428 149 L 550 98 L 513 122 L 576 101 L 504 153 L 570 126 L 488 174 L 603 156 L 494 190 L 562 188 L 497 201 L 389 158 Z'
        )
        shape(poppy, 'M 426 155 L 507 123 L 464 153 L 522 126 L 452 173 Z')
        shape(shell, 'M 385 148 L 414 149 L 393 154 Z')
        // Hand-lettered Pip monogram beneath the front edge of the feather.
        ctx.strokeStyle = shell
        ctx.lineWidth = 4
        ctx.lineCap = 'round'
        ctx.stroke(
          new Path2D(
            'M364 187 Q384 160 375 172 L359 198 M364 182 C392 159 404 179 369 184 M389 183 Q379 203 400 183 L389 203 M400 185 C427 161 410 201 400 192 L435 183 M393 175 h1'
          )
        )
      })
    if (panelsMap) owned.add(panelsMap)
    const graphics = factory
      ? `
      if (side>.85 && q.y<.84 && q.z>${F + 0.003} && q.z<${R - 0.003}) {
        vec2 uv = vec2((q.z+${-F})/${R - F},q.y/1.12);
        ${tern ? 'uv.y = .5*(uv.y + step(q.x, 0.));' : ''}
        vec4 stamp = texture2D(coachwork,uv);
        diffuseColor.rgb = mix(diffuseColor.rgb,stamp.rgb,stamp.a);
        printedArea = stamp.a;
      } else if (q.y>.33 && side<.8) {
        ${
          tern
            ? `
          float block = stripe(q.x,-.343,.144) + stripe(q.x,-.54,.024);
          ink = block;
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(1.,.085,.013),stripe(q.x,-.343,.088));
          ink *= (1.-stripe(q.x,-.343,.088));
        `
            : relay
              ? `
          ink = stripe(abs(q.x),.14,.107)+stripe(abs(q.x),.286,.014);
        `
              : `
          float width = .055+.032*abs(q.z);
          float red = stripe(q.x,0.,width);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.78,.009,.018),red);
          printedArea = red;
          ink = stripe(abs(q.x),width+.036,.015);
        `
        }
      }
    `
      : project
        ? `
      if(side>.85 && q.y<.85 && q.z> -2.288 && q.z<2.097) {
        vec2 uv = vec2((q.z+2.29)/4.39,q.y/1.12);
        // Keep Pip's signature legible on both sides.
        if(q.x>0. && uv.x>.341 && uv.x<.427 && uv.y<.341) uv.x=.768-uv.x;
        vec4 stamp = texture2D(coachwork,clamp(uv,0.001,0.999));
        diffuseColor.rgb = mix(diffuseColor.rgb,stamp.rgb,stamp.a);
        printedArea = stamp.a;
      }
    `
        : [
            '',
            `
        float dx = abs(q.x);
        float band = stripe(dx,.185,.131) + stripe(dx,.355,.012);
        float waist = stripe(q.y,.327,.037) + stripe(q.y,.393,.008);
        ink = max(band,waist*step(.87,side));
      `,
            `
        // Broad diagonal blocks sweep up the rear haunch. Keep the offset
        // roof sash on one side so the pattern is legible in chase view.
        float slash = q.z - q.y * 1.42;
        float sweep = stripe(slash,-.385,.225)+stripe(slash,-.033,.068)
                    + stripe(slash,.163,.038);
        float flank = step(.72,side);
        float sash = stripe(q.x,-.233,.158)+stripe(q.x,-.45,.025);
        float sill = stripe(q.y,.278,.046);
        ink = mix(sash,max(sweep,sill),flank);
        ink = max(ink,flank*step(.64,q.z)*step(.49,q.y)*stripe(q.y-.145*q.z,.459,.037));
      `,
            `
        bool door = side>.84;
        vec2 printed = door ? vec2(-sign(q.x)*(q.z+.251), q.y-.49)/.404 :
          (q.y>1.02 ? vec2(q.x,panels.z-q.z)/.606 : vec2(-q.x,q.z-panels.y)/.486);
        float radius = length(printed);
        float coverage = stripe(radius,0.,.495);
        vec3 type = dot(pigment,vec3(.299,.587,.114))<.275 ? vec3(1.,.92,.8) : vec3(.009,.012,.024);
        vec3 bib = mix(type,pigment,texture2D(raceNumber,printed+.5).r);
        diffuseColor.rgb = mix(diffuseColor.rgb,bib,coverage);
        printedArea = coverage;
        float shoulder = stripe(abs(q.x),.43,.025)+stripe(abs(q.x),.482,.009);
        float rail = stripe(q.y,.48,.033)+stripe(q.y,.548,.008);
        ink = mix(shoulder,rail,step(.85,side)) * (1.-stripe(radius,0.,.53));
      `,
            `
        // Contour. The mountain lines flow over the shoulder onto the tail.
        float bank = .22*sin(2.8*q.z+1.1*q.x)+.11*cos(4.8*q.z-1.65*q.x);
        float rise = mix(abs(q.x)-.30, q.y-.51, smoothstep(.67,.92,side));
        float fold = rise + bank;
        ink = max(stripe(fold,.0,.046),stripe(fold,.116,.016));
        ink = max(ink,max(stripe(fold,-.09,.014),stripe(fold,-.17,.011)));
        float arc = length(vec2((q.z+.12)*.68,q.y-.41));
        float crest = stripe(arc,.245,.017)+stripe(arc,.315,.019);
        ink = mix(ink,crest,step(.91,side)*step(arc,.38));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.006,.025,.048),.88*stripe(fold,.00,.26));
      `,
            `
        // Pulse. Two lightning strokes fold over the roof and flare behind the axle.
        float plane = mix(q.x,q.y-.53,smoothstep(.67,.91,side));
        float jolt = mix(.0,.38, smoothstep(-.16,-.105,q.z));
        float bolt = plane + .39*q.z - jolt + .07;
        float bars = max(stripe(bolt,.0,.119),stripe(bolt,-.184,.022));
        float echo = stripe(bolt,.278,.01)+stripe(bolt,.331,.01);
        ink = max(bars,echo);
        float vent = stripe(q.z+plane*.4,1.26,.047)+stripe(q.z+plane*.4,1.43,.047)
                   +stripe(q.z+plane*.4,1.6,.047);
        ink = max(ink,vent*step(.85,side)*stripe(q.y,.59,.236));
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.038,.007,.062),.95*stripe(bolt,.05,.35));
      `,
            `
        // Spectrum. Fold the bands up over the rear arch and fracture
        // them into angled bars. The roof has its own off-axis ribbon.
        float along = (q.z-bibFit.x)/(bibFit.y-bibFit.x);
        float rail = .284 + .106*along
          + clamp((along-.19)*.96,.0,.14)
          + clamp((along-.555)*1.62,.0,.29);
        float fold = mix(q.x-.19*q.z-.02,q.y-rail,step(.84,side));
        float band = stripe(fold,.0,.223);
        float phase = clamp(along*1.73+fold*.75-.34,0.,1.);
        vec3 blue = mix(vec3(.003,.97,.77),vec3(.012,.179,1.),smoothstep(.0,.61,phase));
        blue = mix(blue,vec3(.546,.023,1.),smoothstep(.44,1.,phase));
        float cut = q.z-.93*fold;
        float facet = stripe(cut,.59,.069)+stripe(cut,.83,.049)+stripe(cut,1.035,.029);
        float facets = max(facet,step(1.16,cut));
        float core = stripe(fold,.043,.112);
        float edge = stripe(fold,-.131,.033);
        float edgeLight = stripe(fold,.165,.015);
        vec3 prism = mix(blue,blue.brg,.26*facets);
        prism *= 1.-.77*facet;
        vec3 paintFilm = mix(vec3(.006,.008,.037),prism,core);
        paintFilm = mix(paintFilm,blue,edge);
        paintFilm = mix(paintFilm,vec3(.23,1.,.94),edgeLight);
        paintFilm = mix(paintFilm,vec3(.64,1.,1.),stripe(fold,.121,.012)*(1.-facets));
        diffuseColor.rgb = mix(diffuseColor.rgb*.58,paintFilm,band);
        printedArea = band;
        ink = stripe(fold,-.186,.011)*stripe(cut,.72,.39);
        float echo = stripe(fold,.297,.027) + stripe(fold,.375,.01);
        float roofMask = 1.-smoothstep(.60,.82,side);
        diffuseColor.rgb = mix(diffuseColor.rgb,prism,echo*roofMask);
      `,
            `
        // Laureate. Black lacquer and twin champagne pinstripes. The
        // lower rail sweeps into the vents just ahead of the rear wheel.
        float along = (q.z-bibFit.x)/(bibFit.y-bibFit.x);
        float sweep = smoothstep(.49,.81,along);
        float edge = mix(abs(q.x)-(.346+.086*sweep),q.y-.655-.207*sweep,step(.84,side));
        float dark = 1.-smoothstep(.065,.077,edge);
        float line = stripe(edge,.0,.031)+stripe(edge,.061,.008);
        float inset = stripe(edge,-.068,.009);
        vec3 brass = mix(vec3(.67,.263,.045),vec3(1.,.824,.401),.52+.47*cos(3.2*q.z+9.*edge));
        vec3 lacquer = vec3(.008,.007,.013);
        diffuseColor.rgb = mix(diffuseColor.rgb*.51,lacquer,dark);
        diffuseColor.rgb = mix(diffuseColor.rgb,brass,clamp(line+inset,0.,1.));
        printedArea = max(dark,line+inset);
        ink = stripe(edge,-.357,.012);
      `,
          ][style.livery]
    // Fit the badge between the door sill and glass on each shell. Mirror
    // the projection on the far door so numbers always read left to right.
    const insignia = prize
      ? `
      bool door = side>.84;
      vec2 bib = door ? vec2(-sign(q.x)*(q.z+bibFit.z),q.y-.225-.5*bibFit.w)/bibFit.w :
        (q.y>1.02 ? vec2(q.x,panels.z-q.z)/min(.65,panels.w*1.86) :
                     vec2(-q.x,q.z-panels.y)/.567);
      vec4 crest = texture2D(raceNumber,clamp(bib+.5,.005,.995));
      float cover = crest.a * step(max(abs(bib.x),abs(bib.y)),.5);
      diffuseColor.rgb = mix(diffuseColor.rgb,crest.rgb,cover);
      printedArea = max(printedArea,cover);
    `
      : ''
    const wrap = `
      vec3 q = shellPos;
      float side = abs(q.x)/panels.x;
      float ink = 0.;
      ${graphics}
      diffuseColor.rgb = mix(diffuseColor.rgb,pigment,clamp(ink,0.,1.));
      printedArea = clamp(printedArea+ink,0.,1.);
      ${insignia}
    `
    // Analytic environment reflection. The road horizon and soft boxes move with
    // view direction, and cyan/magenta tunnel lights move in world-distance units.
    const roadLight = { value: new T.Vector3() }
    const coastLight = { value: 0 }
    if (!ghost)
      for (const material of [paint, glass]) {
        const glazing = material === glass
        const wrapped =
          (style.livery || project) && (!glazing || electric || wedge || hyper || meridian)
        material.customProgramCacheKey = () =>
          (glazing ? 'mc-glass' : 'mc-paint') + (wrapped ? (project ? id : style.livery) : 0)
        material.onBeforeCompile = (shader) => {
          shader.uniforms.street = roadLight
          shader.uniforms.daybreak = coastLight
          shader.uniforms.coat = coat
          if (wrapped) {
            shader.uniforms.pigment = pigment
            shader.uniforms.panels = panels
            if (roundel) shader.uniforms.raceNumber = { value: roundel }
            if (prize) {
              const intake = wedge || electric || hyper || meridian
              shader.uniforms.bibFit = {
                value: new T.Vector4(
                  F,
                  R,
                  intake ? 0.415 : 0.205,
                  min(0.57, P[3] - (intake ? 0.28 : 0.227))
                ),
              }
            }
            if (project) shader.uniforms.coachwork = { value: panelsMap }
            // Panoramic roofs get the vinyl too, but never the windscreen.
            shader.fragmentShader =
              `
              uniform vec3 pigment;
              uniform vec4 panels;
              ${prize ? 'uniform vec4 bibFit;' : ''}
              ${roundel ? 'uniform sampler2D raceNumber;' : ''}
              ${project ? 'uniform sampler2D coachwork;' : ''}
              float stripe(float p,float center,float halfWidth) {
                float aa=max(.001, fwidth(p)*.55);
                return 1.-smoothstep(halfWidth-aa,halfWidth+aa,abs(p-center));
              }
            ` +
              shader.fragmentShader.replace(
                '#include <color_fragment>',
                `
              #include <color_fragment>
              float printedArea = 0.;
              ${glazing ? 'if (shellPos.y>1.06 && abs(shellPos.x)<.578 && abs(shellPos.z-panels.z)<panels.w)' : ''} {
                ${wrap}
              }
            `
              )
          }
          shader.vertexShader =
            'varying vec3 shellPos;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\nshellPos = position;'
            )
          shader.fragmentShader =
            'varying vec3 shellPos; uniform vec3 street; uniform float coat; uniform float daybreak;\n' +
            shader.fragmentShader.replace(
              '#include <envmap_fragment>',
              `
          vec3 eye = normalize(vViewPosition);
          vec3 ray = inverseTransformDirection(reflect(-eye, normal), viewMatrix);
          float horizon = ray.y + shellPos.y * 0.12;
          float fresnel = 0.12 + pow(1.0-clamp(dot(normal,eye),0.,1.), 3.);
          vec3 tint = mix(vec3(.10,.21,.48),vec3(.82,.39,.25),smoothstep(-1.,1.,ray.x));
          vec3 env = tint*(.26*exp(-7.*abs(horizon-.19))+.33*exp(-36.*abs(horizon-.065)));
          float ribbon = .41 + .14*sin(ray.x*3.+ray.z*4.) + shellPos.z*.065;
          float valley = smoothstep(ribbon-.03,ribbon+.01,horizon);
          float rim = exp(-26.*abs(horizon-ribbon));
          vec3 awning = tint * (.12 * valley + .29 * rim);
          float st = street.x - shellPos.z + ray.z*3.8;
          float lamps = exp(-1.24*abs(mod(st+16.,32.)-16.));
          env += (1.-street.y) * (lamps*.32+street.z*.12) * vec3(1.,.76,.62)*smoothstep(-.5,.3,horizon);
          vec3 neon = mix(vec3(1.,.024,.30),vec3(.018,.65,1.),smoothstep(-.44,.44,ray.x+.42*shellPos.x));
          float arches = exp(-.98*abs(mod(st+6.,12.)-6.));
          env += (1.-street.y)*awning;
          env += street.y * neon * (.23+.66*arches+.25*exp(-18.*abs(horizon-.27)));
          if(daybreak>0.){
            float sunlight=smoothstep(1290.,1370.,street.x);
            float hot=pow(max(0.,dot(ray,vec3(-.66,.13,-.74))),18.);
            vec3 dawn=mix(vec3(.12,.275,.46),vec3(.99,.43,.17),exp(-5.*abs(horizon-.14)));
            env=mix(env,mix(vec3(.04,.04,.09),dawn,.2+.65*sunlight),.68*sunlight);
            env+=sunlight*vec3(1.,.65,.23)*(hot*1.65+.38*rim);
            env+=street.y*(vec3(.06,.18,.26)*arches+vec3(.38,.17,.03)*lamps);
          }
          ${
            glazing
              ? wrapped
                ? 'outgoingLight = outgoingLight*(.33+.57*printedArea) + env*(.48 + fresnel)*(1.-.5*printedArea);'
                : 'outgoingLight = outgoingLight*.33 + env*(.48 + fresnel);'
              : `
            outgoingLight *= (.46 + .45*smoothstep(.22,.82,shellPos.y) + .12*valley);
            if (coat < .5) {
              outgoingLight += env*(.19 + fresnel*.59);
            } else if (coat < 1.5) {
              outgoingLight = outgoingLight*.80 + tint*(.021+.053*fresnel) + env*.085;
            } else {
              float face = clamp(dot(normal,eye),0.,1.);
              vec3 pearl = mix(vec3(.14,.87,1.),vec3(.92,.25,.81),smoothstep(.13,.68,face));
              pearl = mix(pearl,vec3(1.,.84,.58),smoothstep(.6,1.,face));
              float flake = ${wrapped ? '1.-.91*printedArea' : '1.'};
              outgoingLight = mix(outgoingLight,pearl,(.053+.32*fresnel)*flake);
              outgoingLight += env*(.29+.93*fresnel) + pearl*(rim*.24+lamps*.093)*flake;
            }
            ${
              prize
                ? `
            // Reflective ink keeps the number legible in shadow and
            // catches the same lamps as the surrounding clear coat.
            vec3 foil = diffuseColor.rgb * (.79 + .42*rim + .19*lamps);
            outgoingLight = mix(outgoingLight,foil,printedArea*(.23+.14*street.y));
            `
                : ''
            }
          `
          }
        `
            )
        }
      }
    // Batch static panels into one draw per finish. Wheel hubs rotate separately.
    const batches = new Map()
    function tri(mat, a, b, c) {
      let data = batches.get(mat)
      if (!data) {
        data = []
        batches.set(mat, data)
      }
      data.push(...a, ...b, ...c)
    }
    function sheet(mat, a, b, c, d) {
      tri(mat, a, b, c)
      tri(mat, a, c, d)
    }
    function strip(mat, a, b, w, h) {
      const v0 = [a[0] - w, a[1] - h, a[2]],
        v1 = [a[0] + w, a[1] + h, a[2]],
        v2 = [b[0] + w, b[1] + h, b[2]],
        v3 = [b[0] - w, b[1] - h, b[2]]
      sheet(mat, v0, v1, v2, v3)
    }
    function box(mat, x, y, z, w, h, d) {
      const a = x - w * 0.5,
        b = x + w * 0.5,
        c = y - h * 0.5,
        e = y + h * 0.5,
        f = z - d * 0.5,
        g = z + d * 0.5
      const A = [a, c, f],
        B = [b, c, f],
        C = [b, e, f],
        D = [a, e, f],
        E = [a, c, g],
        I = [b, c, g],
        J = [b, e, g],
        K = [a, e, g]
      sheet(mat, A, D, C, B)
      sheet(mat, E, I, J, K)
      sheet(mat, A, E, K, D)
      sheet(mat, B, C, J, I)
      sheet(mat, C, D, K, J)
      sheet(mat, A, B, I, E)
    }
    function rod(mat, a, b, size) {
      const s = new T.Vector3(...a),
        dir = new T.Vector3(...b).sub(s).normalize()
      const ortho = new T.Vector3()
        .crossVectors(dir, Math.abs(dir.x) < 0.98 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0))
        .normalize()
        .multiplyScalar(size / 2)
      const alt = new T.Vector3().crossVectors(dir, ortho)
      function ends(q) {
        return [
          [-1, -1],
          [-1, 1],
          [1, 1],
          [1, -1],
        ].map(([u, v]) =>
          new T.Vector3(...q).addScaledVector(ortho, u).addScaledVector(alt, v).toArray()
        )
      }
      const one = ends(a),
        two = ends(b)
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4
        sheet(mat, one[i], one[j], two[j], two[i])
      }
      sheet(mat, ...one)
      sheet(mat, ...two)
    }
    function add(geo, mat, x = 0, y = 0, z = 0, owner = body) {
      const m = new T.Mesh(geo, mat)
      m.position.set(x, y, z)
      owner.add(m)
      return m
    }
    function flare(x, y, z, color, w, h, opacity) {
      if (ghost) return
      const m = new T.Sprite(
        ownMaterial(
          new T.SpriteMaterial({
            map: glow,
            color,
            opacity,
            transparent: true,
            depthWrite: false,
            blending: T.AdditiveBlending,
          })
        )
      )
      m.position.set(x, y, z)
      m.scale.set(w, h, 1)
      body.add(m)
      return m
    }
    function film(map, x, y, z, w, len, color, opacity, additive = true) {
      const mat = simple(color, {
        map,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: additive ? T.AdditiveBlending : T.NormalBlending,
      })
      const m = add(new T.PlaneGeometry(w, len), mat, x, y, z, root)
      m.rotation.x = -PI / 2
      return m
    }
    function badge(text, x, y, z, w, h, bg, ink) {
      if (ghost) return
      const map = surface(256, 80, (c) => {
        c.fillStyle = bg
        c.fillRect(0, 0, 256, 80)
        c.fillStyle = ink
        c.font = 'italic bold 58px Arial'
        c.textAlign = 'center'
        c.fillText(text, 128, 60, 223)
      })
      owned.add(map)
      add(new T.PlaneGeometry(w, h), simple('#fff', { map }), x, y, z)
    }
    // Cut real openings around both axles. The deep inner tubs keep daylight from
    // showing through the arches when the suspension rolls over the tyres.
    const stations = [F, front - 0.47, front, front + 0.55, rear - 0.66, rear, rear + 0.43, R]
    const widths = [
      hyper || meridian
        ? 0.875
        : muscle
          ? 0.947
          : velt
            ? 0.941
            : rook || tern || relay || pax || strata
              ? 0.906
              : 0.821,
      0.967,
      1,
      0.956,
      0.967,
      1.029,
      1.004,
      0.947,
    ]
    const radiusArch = radius + 0.062,
      ride = hatch || rally || pax ? 0.183 : 0.138
    const zs = stations.slice()
    for (const axle of car.axles) {
      for (let i = 0; i <= 16; i++) zs.push(axle + radiusArch * cos((i * PI) / 16))
      zs.push(axle - radiusArch - 0.02, axle + radiusArch + 0.02)
    }
    zs.sort((a, b) => a - b)
    function profile(z) {
      let i = 1
      while (i < stations.length - 1 && stations[i] < z) i++
      const f = (z - stations[i - 1]) / (stations[i] - stations[i - 1])
      const at = (v) => v[i - 1] + (v[i] - v[i - 1]) * f
      const dx = min(abs(z - front), abs(z - rear))
      const arch =
        dx <= radiusArch + 0.00001 ? radius + Math.sqrt(max(0, radiusArch ** 2 - dx * dx)) : ride
      const top = at(P),
        edge = max(top - 0.079, arch + 0.04),
        wide = at(widths) * W
      return { top, edge, arch, wide }
    }
    for (const k of [-1, 1]) {
      function station(z) {
        const { top, edge, arch, wide } = profile(z),
          q = wide * k
        const cut = arch > ride
        const brow = (velt || strata) && z === F
        const lip = brow ? F - 0.056 : z
        return [
          [0, top, lip],
          [q * 0.61, top - 0.006, lip],
          [q * 0.78, brow ? top - 0.011 : edge + 0.045, lip],
          [q * 0.939, brow ? top - 0.017 : edge + 0.024, lip],
          [q, edge - 0.01, brow ? F - 0.029 : z],
          [q * 0.997, Math.max(arch + 0.018, edge - 0.153), z],
          [q * (cut ? 1.002 : 0.96), arch + 0.009, z],
          [q * (cut ? 0.96 : 0.89), arch - 0.021, z],
          [q * 0.686, arch - 0.021, z],
          [q * 0.686, ride, z],
          [0, ride, z],
        ]
      }
      let last
      for (const z of zs) {
        if (last && Math.abs(z - last[0][2]) < 0.00001) continue
        const row = station(z)
        for (let i = 0; i < row.length - 1; i++) {
          if (last)
            sheet(
              i < 6 ? paint : i === 6 ? satin : carbon,
              row[i],
              last[i],
              last[i + 1],
              row[i + 1]
            )
          if (z === F || z === R)
            sheet(
              i < 6 ? paint : carbon,
              row[i],
              row[i + 1],
              [0, row[i + 1][1], z],
              [0, row[i][1], z]
            )
        }
        last = row
      }
      const rocker = front + 0.45,
        span = rear - 0.45 - rocker
      box(satin, k * W * 0.936, ride + 0.039, rocker + span * 0.5, W * 0.12, 0.117, span)
      box(
        electric ? accent : paint,
        k * W * 0.992,
        ride + 0.042,
        rocker + span * 0.5,
        0.029,
        0.036,
        span
      )
      // Rocker trim and a swept side repeater over each front wheel.
      const markerZ = front - 0.53,
        flankX = profile(markerZ).wide * k
      box(accent, flankX, profile(markerZ).edge - 0.11, markerZ, 0.025, 0.023, 0.138)
      const markerR = rear + 0.485
      box(
        red,
        k * profile(markerR).wide,
        profile(markerR).edge - 0.065,
        markerR,
        0.02,
        0.018,
        0.122
      )
      if (rook) {
        // Rolled flares follow the cutouts, with lips and exposed fasteners.
        for (const axle of car.axles) {
          const point = (theta, offset, h) => {
            const z = axle + (radiusArch + offset) * cos(theta)
            return [k * (profile(z).wide + h), radius + (radiusArch + offset) * sin(theta), z]
          }
          for (let j = 0; j < 16; j++) {
            const a = (j * PI) / 16,
              b = ((j + 1) * PI) / 16
            const lip = (angle) => point(angle, 0, 0.067)
            const flange = (angle) => point(angle, 0.055, 0.012)
            sheet(satin, point(a, 0, -0.021), lip(a), lip(b), point(b, 0, -0.021))
            sheet(stage >= 2 ? paint : satin, lip(a), flange(a), flange(b), lip(b))
            rod(carbon, flange(a), flange(b), 0.017)
            if (j % 2) box(bright, ...point(a, 0.027, 0.042), 0.014, 0.016, 0.016)
          }
        }
        box(bright, k * 0.981, 0.219, -0.019, 0.018, 0.018, 1.835)
        // Wing mirrors are tucked onto the front fenders, clear of the long doors.
        const x = k * 0.932,
          y = 0.991,
          z = front + 0.051
        rod(bright, [k * 0.862, 0.743, z], [x, y, z], 0.037)
        box(satin, x, y, z, 0.193, 0.102, 0.131)
        box(satin, x, y, z - 0.073, 0.151, 0.082, 0.028)
        box(bright, x, y - 0.014, z - 0.087, 0.142, 0.009, 0.005)
        box(bright, x, y, z + 0.068, 0.187, 0.104, 0.016)
        box(glass, x, y, z + 0.078, 0.155, 0.078, 0.013)
      }
      if (tern) {
        // Bolt-on rally tubs, splash guards and a seam along the top of
        // each extension. Straight sections run all the way down to the sill.
        for (const axle of car.axles) {
          const arch = (t, r, depth) => {
            const a = PI * min(1, max(0, t / 12))
            const z = axle + cos(a) * (radiusArch + r)
            return [
              k * (profile(z).wide + depth),
              t < 0 || t > 12 ? ride : radius + sin(a) * (radiusArch + r),
              z,
            ]
          }
          for (let i = -1; i < 13; i++) {
            const lip = (t) => arch(t, -0.002, 0.073)
            const collar = (t) => arch(t, 0.057, 0.013)
            sheet(satin, arch(i, 0, -0.019), lip(i), lip(i + 1), arch(i + 1, 0, -0.019))
            sheet(carbon, lip(i), collar(i), collar(i + 1), lip(i + 1))
            rod(satin, collar(i), collar(i + 1), 0.016)
            if (i > 0 && i % 2) box(bright, ...arch(i, 0.028, 0.045), 0.012, 0.013, 0.013)
          }
          box(carbon, k * (W - 0.018), 0.202, axle + 0.416, 0.222, 0.272, 0.023)
          box(accent, k * (W - 0.018), 0.091, axle + 0.43, 0.205, 0.024, 0.006)
        }
        box(carbon, k * W * 0.975, 0.742, 0.312, 0.05, 0.045, 0.175)
        box(accent, k * W * 1.004, 0.751, 0.312, 0.012, 0.013, 0.14)
        rod(carbon, [k * 0.745, 1.391, 0.37], [k * 0.845, 0.859, 0.411], 0.067)
        rod(satin, [k * 0.74, 1.385, 0.46], [k * 0.841, 0.859, 0.482], 0.016)
      } else if (rally || hatch || muscle) {
        for (const axle of car.axles) {
          const flange = (j) => {
            const theta = (j * PI) / 15
            const z = axle + radiusArch * cos(theta)
            return [k * (profile(z).wide + 0.003), radius + radiusArch * sin(theta) + 0.017, z]
          }
          for (let j = 0; j < 15; j++)
            rod(rally ? carbon : satin, flange(j), flange(j + 1), rally ? 0.041 : 0.02)
        }
      }
      if (rally && !style.livery) {
        for (let i = 0; i < 3; i++) {
          const z = 0.11 + i * 0.183
          sheet(
            i === 2 ? accent : light,
            [k * W * 0.977, 0.312, z],
            [k * W * 0.977, 0.312, z + 0.114],
            [k * W * 0.979, 0.598, z - 0.095],
            [k * W * 0.979, 0.598, z - 0.208]
          )
        }
      } else if (electric) {
        rod(accent, [k * W * 0.961, 0.745, -0.778], [k * W * 0.977, 0.773, 0.711], 0.016)
        box(trim, k * W * 0.974, 0.662, 0.419, 0.024, 0.028, 0.171)
      } else if (retro || hyper) {
        for (let i = 0; i < 4; i++) {
          const z = front + 0.532 + i * 0.088
          rod(satin, [k * W * 0.96, 0.394, z], [k * W * 0.964, 0.643, z + 0.063], 0.026)
        }
      }
      // Brake cooling cuts, door reveal and handle.
      const flank = [k * W * 0.973, 0.576, rear - 0.68]
      if (sedan || strata) {
        // Creases follow the actual shell, including the outward turn at the rear arch.
        const side = (z, y, inset = 0) => {
          const { wide, edge, arch } = profile(z)
          const t = min(1, max(0, (edge - 0.153 - y) / max(0.02, edge - 0.162 - arch)))
          return [k * (wide * (0.999 - 0.037 * t) + inset), y, z]
        }
        const shoulder = (z) => profile(z).edge - 0.019
        const seam = (top, foot) => {
          const belt = side(top, shoulder(top))
          const fold = side(top, shoulder(top) - 0.13)
          rod(satin, belt, fold, 0.012)
          rod(satin, fold, side(foot, ride + 0.086), 0.011)
        }
        const divider = velt ? 0.083 : 0.122
        seam(front + 0.513, front + 0.472)
        seam(rear - 0.458, rear - 0.61)
        if (sedan) seam(divider, divider)
        for (const z of sedan ? [divider - 0.17, rear - 0.596] : [rear - 0.733]) {
          const [x, y] = side(z, shoulder(z) - 0.091)
          box(satin, x, y, z, 0.018, 0.045, 0.176)
          box(velt ? paint : bright, x + k * 0.009, y + 0.009, z, 0.02, 0.027, 0.155)
        }
        if (velt && !style.livery) {
          for (const [u, v] of [
            [front + 0.421, front + 0.55],
            [front + 0.55, rear - 0.66],
            [rear - 0.66, rear - 0.426],
          ]) {
            rod(satin, side(u, 0.462), side(v, 0.462), 0.034)
            rod(paint, side(u, 0.447, 0.014), side(v, 0.447, 0.014), 0.021)
          }
        }
      } else if (kite || wedge || hyper || electric || meridian) {
        sheet(
          carbon,
          [k * W * 0.982, 0.29, -0.19],
          [k * W * 0.97, 0.364, rear - 0.55],
          [k * W * 0.993, 0.681, rear - 0.51],
          [k * W * 0.977, 0.6, rear - 1.03]
        )
        rod(
          hyper || meridian ? accent : paint,
          [k * W * 0.99, 0.277, -0.26],
          [k * W * 1.004, 0.68, rear - 0.521],
          0.052
        )
      } else {
        const pos = front + (tern ? 0.48 : 0.549)
        rod(satin, [k * W * 0.96, ride + 0.089, pos], [k * W * 0.967, 0.675, pos], 0.013)
        rod(satin, [k * W * 0.966, ride + 0.095, rear - 0.556], flank, 0.012)
        if (!tern)
          box(
            muscle || rook ? bright : satin,
            k * W * 0.968,
            0.661,
            rear - 0.819,
            0.022,
            0.039,
            0.175
          )
        if ((muscle || rally) && !style.livery)
          box(muscle ? carbon : accent, k * W * 0.974, 0.353, rocker + span / 2, 0.02, 0.088, span)
      }
    }
    for (let i = 1; i < roof.length; i++) {
      const [z0, w0, h0] = roof[i - 1],
        [z1, w1, h1] = roof[i]
      const cabin = i === 2
      for (const k of [-1, 1]) {
        const a = [k * w0, h0, z0],
          b = [k * w1, h1, z1],
          c = [k * W * 0.868, profile(z1).edge, z1],
          d = [k * W * 0.868, profile(z0).edge, z0]
        const m = cabin && !(electric || wedge || hyper || meridian) ? paint : glass
        sheet(m, [0, h0 + (cabin ? 0.037 : 0.019), z0], a, b, [0, h1 + (cabin ? 0.037 : 0.019), z1])
        sheet(glass, a, b, c, d)
        if (sedan && !cabin) {
          // Sink pillar ends into the scuttle and rear deck.
          const joint = i === 3 ? b : a
          const post = [joint[0], joint[1] - 0.028, joint[2]]
          rod(paint, i === 3 ? a : b, post, i === 3 ? 0.079 : 0.059)
        } else rod(paint, a, b, cabin ? 0.052 : i === 3 ? 0.084 : 0.054)
        rod(satin, d, c, 0.043)
        if (rook) {
          const up = ([x, y, z]) => [x + k * 0.026, y + 0.02, z]
          const trimPoint = (z) => [k * W * 0.915, profile(z).top - 0.044, z]
          rod(bright, trimPoint(z0), trimPoint(z1), 0.018)
          rod(bright, up(a), up(b), 0.018)
          if (i === 3) {
            // Swept rear quarter window narrows into a thick C pillar.
            const divide = [k * 0.866, profile(1.108).top - 0.043, 1.108]
            sheet(paint, [k * (w0 + 0.017), h0 - 0.006, z0], b, c, divide)
            rod(bright, [k * (w0 + 0.022), h0, z0], divide, 0.015)
          }
        }
        if (sedan || strata) {
          const edging = velt ? bright : satin
          const sill = (z) => [k * W * 0.912, profile(z).top - 0.042, z]
          const line = ([x, y, z]) => [x + k * 0.03, y - 0.017, z]
          const end = velt ? 1.127 : pax ? 1.135 : 1.211
          if (i === 3) {
            const joint = sill(end)
            const crown = [k * (w0 + 0.035), h0 + 0.004, z0]
            sheet(paint, crown, b, sill(z1), joint)
            rod(edging, line(a), joint, 0.019)
            rod(edging, sill(z0), joint, 0.015)
          } else {
            rod(edging, line(a), line(b), 0.017)
            rod(edging, sill(z0), sill(z1), 0.015)
          }
          if (i === 2 && sedan) {
            const joint = velt ? 0.083 : 0.122
            rod(satin, [k * (w1 + 0.016), h1 - 0.026, joint - 0.05], sill(joint), 0.067)
            rod(satin, [k * (w1 + 0.018), h1 - 0.027, z1 - 0.055], sill(z1 + 0.023), 0.028)
          }
        }
        if (cabin && !sedan) {
          const aZ = z1 - (z1 - z0) * 0.2
          rod(
            satin,
            [k * (w1 + 0.013), h1 - 0.01, aZ],
            [k * W * 0.88, profile(aZ + 0.12).top - (rook ? 0.058 : 0.015), aZ + 0.12],
            0.049
          )
        }
        if (i === 3 && !rook && !sedan && !strata) {
          rod(
            paint,
            a,
            [k * W * 0.883, profile(z1 - 0.11).top - 0.006, z1 - 0.11],
            hatch ? 0.109 : muscle ? 0.13 : 0.069
          )
          if (hyper || wedge) rod(paint, a, [k * W * 0.844, P[6] - 0.036, R - 0.28], 0.089)
        }
      }
    }
    // Rear window louvres on the original fastback. The hypercar exposes an engine
    // spine, the Kestrel gets a cantilevered lip above its near-vertical hatch.
    if (retro || hyper) {
      for (let j = 0; j < 5; j++) {
        const t = 0.29 + 0.14 * j,
          z = roof[2][0] * (1 - t) + roof[3][0] * t,
          y = roof[2][2] * (1 - t) + roof[3][2] * t + 0.049
        box(satin, 0, y, z, roof[2][1] * 2 + 0.05 + t * 0.098, 0.019, 0.069)
      }
      if (hyper) rod(paint, [0, roof[2][2] + 0.044, roof[2][0]], [0, P[6] + 0.046, R - 0.47], 0.082)
    }
    if (tern) {
      // Fresh air vent on the roof, two bonnet latches and a vent bank
      // immediately before the windscreen. The wing shades the rear glass.
      const z = roof[1][0] + 0.213,
        y = roof[1][2] + 0.044
      box(carbon, 0, y + 0.028, z, 0.492, 0.081, 0.27)
      box(paint, 0, y + 0.071, z - 0.022, 0.536, 0.028, 0.262)
      box(satin, 0, y + 0.027, z - 0.141, 0.39, 0.016, 0.021)
      box(carbon, 0, 0.631, F - 0.045, 1.551, 0.211, 0.094)
      for (const k of [-1, 1]) {
        const crest = [0, 0.596, F - 0.11]
        rod(accent, crest, [k * 0.159, 0.673, F - 0.11], 0.038)
        rod(light, [k * 0.071, 0.618, F - 0.119], [k * 0.158, 0.617, F - 0.119], 0.012)
        for (let i = 0; i < 4; i++) {
          const vz = F + 0.353 + i * 0.068
          box(carbon, k * 0.325, profile(vz).top + 0.004, vz, 0.23, 0.018, 0.048)
          box(satin, k * 0.325, profile(vz).top + 0.018, vz - 0.025, 0.232, 0.01, 0.013)
        }
        box(satin, k * 0.527, profile(F + 0.16).top, F + 0.16, 0.066, 0.013, 0.098)
        box(bright, k * 0.527, profile(F + 0.16).top + 0.011, F + 0.16, 0.021, 0.015, 0.071)
        if (!style.aero) {
          rod(carbon, [k * 0.64, 1.419, 1.061], [k * 0.64, 1.533, 1.384], 0.049)
          box(satin, k * 0.783, 1.523, 1.419, 0.035, 0.144, 0.286)
          box(accent, k * 0.806, 1.55, 1.406, 0.017, 0.032, 0.229)
        }
      }
      if (!style.aero) {
        box(carbon, 0, 1.515, 1.428, 1.602, 0.048, 0.277)
        box(paint, 0, 1.547, 1.417, 1.575, 0.029, 0.242)
        box(red, 0, 1.503, 1.573, 0.51, 0.024, 0.016)
      }
      // Windscreen banner, rear strut braces and wiper.
      rod(carbon, [-0.745, 1.363, -0.47], [0.745, 1.363, -0.47], 0.058)
      rod(carbon, [-0.37, 0.952, 1.546], [0.318, 1.075, 1.463], 0.024)
      for (const k of [-1, 1])
        rod(trim, [k * 0.664, 1.351, 1.274], [-k * 0.642, 0.948, 1.56], 0.019)
    } else if (relay) {
      // The long, smooth bonnet has twin banks of heat extractors.
      for (const k of [-1, 1]) {
        const vent = (u, z) => [k * u, profile(z).top + 0.006, z]
        sheet(
          carbon,
          vent(0.35, -1.849),
          vent(0.574, -1.897),
          vent(0.552, -1.512),
          vent(0.392, -1.528)
        )
        for (let i = 0; i < 5; i++) {
          const z = -1.82 + 0.064 * i
          rod(satin, vent(0.37, z), vent(0.567, z - 0.039), 0.025)
        }
        for (let i = 0; i < 3; i++) {
          const z = front + 0.594 + i * 0.09
          rod(carbon, [k * W * 0.984, 0.49, z], [k * W * 0.982, 0.671, z + 0.07], 0.041)
          rod(trim, [k * W * 1.004, 0.494, z], [k * W * 1.002, 0.667, z + 0.07], 0.011)
        }
        const edge = [k * 0.691, 1.208, 0.718]
        rod(bright, [k * 0.718, 1.18, -0.048], edge, 0.024)
        rod(bright, edge, [k * 0.843, 0.872, 1.575], 0.024)
        if (!style.aero) {
          rod(paint, [0, 0.937, R - 0.021], [k * 0.978, 0.893, R - 0.043], 0.069)
          rod(satin, [0, 0.897, R - 0.037], [k * 0.977, 0.852, R - 0.043], 0.038)
          sheet(
            paint,
            [k * 0.978, 0.89, R - 0.044],
            [0, 0.924, R - 0.021],
            [0, 0.838, R - 0.162],
            [k * 0.964, 0.76, R - 0.172]
          )
          sheet(
            paint,
            [0, 0.935, R + 0.018],
            [k * 0.982, 0.891, R - 0.009],
            [k * 0.976, 0.73, R - 0.012],
            [0, 0.766, R + 0.007]
          )
          tri(
            paint,
            [k * 0.966, 0.76, R - 0.17],
            [k * 0.982, 0.891, R - 0.009],
            [k * 0.976, 0.73, R - 0.012]
          )
        }
      }
    } else if (meridian) {
      // Twin buttresses leave a tunnel under each shoulder. The faceted
      // engine cover runs right down the middle, clear of the sail panels.
      for (const k of [-1, 1]) {
        const a = [k * 0.526, 1.103, -0.118],
          b = [k * 0.754, 0.905, R - 0.393]
        const c = [k * 0.936, 0.773, R - 0.356],
          d = [k * 0.736, 0.937, 0.194]
        sheet(paint, a, b, c, d)
        rod(paint, a, b, 0.056)
        rod(carbon, b, c, 0.043)
        rod(accent, a, b, 0.018)
        for (let i = 0; i < 6; i++) {
          const z = 0.695 + 0.161 * i
          const inner = [k * 0.103, profile(z).top + 0.099, z]
          const outer = [k * 0.488, profile(z + 0.064).top + 0.039, z + 0.064]
          rod(satin, inner, outer, 0.046)
          rod(carbon, [inner[0], inner[1] - 0.046, z], outer, 0.052)
        }
        for (let i = 0; i < 3; i++) {
          const x = k * (0.491 + 0.148 * i)
          rod(carbon, [x, 0.246, R + 0.087], [x, 0.128, R + 0.204], 0.034)
          rod(accent, [x, 0.236, R + 0.116], [x, 0.137, R + 0.233], 0.012)
        }
        if (!style.aero) {
          rod(carbon, [k * 0.646, 0.813, R - 0.384], [k * 0.879, 0.968, R - 0.138], 0.058)
          rod(paint, [k * 1.09, 0.961, R - 0.166], [k * 0.229, 0.91, R - 0.084], 0.066)
          rod(accent, [k * 1.094, 0.979, R - 0.128], [k * 0.225, 0.924, R - 0.049], 0.019)
        }
      }
      for (const i of [4, 5, 6])
        rod(satin, [0, P[i] + 0.056, stations[i]], [0, P[i + 1] + 0.048, stations[i + 1]], 0.112)
    }
    if (id === 'kestrel' && !style.aero) {
      for (const k of [-1, 1]) {
        rod(
          satin,
          [k * 0.617, roof[1][2] + 0.063, roof[1][0] + 0.089],
          [k * 0.627, roof[2][2] + 0.057, roof[2][0] - 0.053],
          0.042
        )
        box(carbon, k * 0.62, roof[1][2] + 0.041, roof[1][0] + 0.143, 0.082, 0.071, 0.185)
        box(carbon, k * 0.62, roof[2][2] + 0.029, roof[2][0] - 0.118, 0.078, 0.068, 0.155)
      }
      box(carbon, 0, roof[2][2] + 0.045, roof[2][0] + 0.119, 1.539, 0.07, 0.298)
      box(paint, 0, roof[2][2] + 0.093, roof[2][0] + 0.114, 1.565, 0.037, 0.317)
      box(red, 0, roof[2][2] + 0.04, roof[2][0] + 0.277, 0.784, 0.032, 0.027)
    }
    if (electric || hyper) {
      for (const k of [-1, 1]) {
        const tip = [k * 0.37, profile(R - 0.19).top + 0.019, R - 0.19]
        rod(carbon, [k * 0.55, profile(rear + 0.226).top + 0.015, rear + 0.226], tip, 0.039)
        for (let i = 0; i < 3; i++) {
          const z = rear + 0.24 + i * 0.097
          rod(
            satin,
            [k * 0.565, profile(z).top + 0.013, z],
            [k * 0.701, profile(z + 0.04).top - 0.01, z + 0.04],
            0.029
          )
        }
      }
    }
    if (muscle || rally || pax) {
      // Protruding scoop and a split satin hood stripe.
      box(paint, 0, P[2] + 0.012, front - 0.025, 0.757, 0.078, 0.54)
      box(carbon, 0, P[2] + 0.013, front - 0.309, 0.665, 0.052, 0.063)
      if (muscle && !style.livery)
        for (const k of [-1, 1])
          for (const [a, b, material] of [
            [0, 1, satin],
            [1, 2, satin],
            [5, 6, satin],
            [6, 7, satin],
          ]) {
            strip(
              material,
              [k * 0.17, P[a] + 0.004, stations[a]],
              [k * 0.17, P[b] + 0.004, stations[b]],
              0.124,
              0
            )
          }
    }
    const tail = P[7] - 0.201
    if (rook) {
      // A shallow power bulge, recessed extractor slots and a long shut line.
      for (const k of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const surfaceAt = (f, i, dy) => [k * f, P[i] + dy, stations[i]]
          const rise = [0.008, 0.051, 0.065, 0.011]
          const ridge = (i) => surfaceAt(0.166, i, rise[i])
          const ridgeMaterial = stage < 2 || !style.livery ? satin : paint
          sheet(
            ridgeMaterial,
            surfaceAt(0, j, rise[j]),
            ridge(j),
            ridge(j + 1),
            surfaceAt(0, j + 1, rise[j + 1])
          )
          sheet(
            ridgeMaterial,
            ridge(j),
            surfaceAt(0.285, j, 0.002),
            surfaceAt(0.285, j + 1, 0.002),
            ridge(j + 1)
          )
          if (!style.livery && stage === 3) rod(bright, ridge(j), ridge(j + 1), 0.009)
          rod(carbon, surfaceAt(0.493, j, 0), surfaceAt(0.493, j + 1, 0), 0.012)
        }
        for (let j = 0; j < 6; j++) {
          const z = front + 0.031 + j * 0.066
          const y = profile(z).top
          box(carbon, k * 0.389, y + 0.002, z, 0.141, 0.018, 0.031)
          box(satin, k * 0.389, y + 0.01, z - 0.015, 0.142, 0.014, 0.018)
        }
        for (let j = 0; j < 3; j++) {
          const z = front + 0.515 + j * 0.049
          rod(satin, [k * 0.963, 0.56, z], [k * 0.964, 0.686, z - 0.04], 0.02)
        }
      }
      // Heated glass lines and parked wiper.
      if (!ghost) {
        for (let i = 1; i < 7; i++) {
          const t = i / 7
          const z = roof[2][0] + (roof[3][0] - roof[2][0]) * t
          const y = roof[2][2] + (roof[3][2] - roof[2][2]) * t
          for (const k of [-1, 1])
            rod(trim, [0, y + 0.023, z], [k * (0.59 + t * 0.136), y + 0.006, z], 0.005)
        }
      }
      rod(carbon, [0.44, 0.89, 1.785], [-0.37, 0.963, 1.62], 0.025)
      if (stage === 0) {
        // Ragged strips holding a damaged backlight together.
        for (const x of [-0.53, -0.42])
          rod(trim, [x, 0.901, 1.785], [x - 0.021, 1.026, 1.414], 0.037)
      }
      box(carbon, 0, 0.524, F - 0.037, 1.659, 0.244, 0.074)
      for (let j = -2; j <= 2; j++) box(trim, 0, 0.529 + j * 0.038, F - 0.078, 0.827, 0.008, 0.017)
      box(bright, 0, 0.409, F - 0.115, 1.631, 0.048, 0.077)
      box(carbon, 0, 0.399, F - 0.148, 1.55, 0.022, 0.031)
      box(carbon, 0, 0.532, F - 0.085, 0.193, 0.118, 0.025)
      // Tiny wing emblem, repeated on the rear deck.
      for (const k of [-1, 1]) {
        rod(accent, [0, 0.49, F - 0.11], [k * 0.092, 0.571, F - 0.11], 0.022)
        rod(light, [k * 0.014, 0.546, F - 0.118], [k * 0.067, 0.569, F - 0.118], 0.008)
        box(bright, k * 0.866, 0.409, F + 0.013, 0.079, 0.048, 0.292)
        box(satin, k * 0.652, 0.406, F - 0.125, 0.066, 0.096, 0.107)
      }
      box(bright, 0, tail - 0.14, R + 0.064, 1.836, 0.047, 0.079)
      box(carbon, 0, tail - 0.146, R + 0.101, 1.801, 0.018, 0.017)
    }
    if (sedan) {
      // A painted, recessed licence surround stays separated from the lamp clusters.
      box(paint, 0, tail - 0.078, R + 0.011, W * 1.797, 0.399, 0.043)
      box(carbon, 0, tail - 0.208, R + 0.04, 0.544, 0.151, 0.013)
      box(velt ? bright : satin, 0, tail - 0.123, R + 0.051, 0.57, 0.023, 0.036)
      box(paint, 0, tail - 0.337, R + 0.024, W * 1.841, 0.097, 0.116)
      if (velt) {
        box(satin, 0, tail - 0.33, R + 0.082, W * 1.813, 0.029, 0.008)
        for (const k of [-1, 1]) {
          const edge = [k * W * 0.911, tail - 0.33, R + 0.078]
          const turn = [k * W * 0.971, tail - 0.327, R - 0.046]
          const flank = [k * W * 0.982, tail - 0.318, R - 0.246]
          const down = ([x, y, z]) => [x, y - 0.083, z]
          rod(satin, edge, turn, 0.024)
          rod(satin, turn, flank, 0.024)
          sheet(paint, edge, turn, down(turn), down(edge))
          sheet(paint, turn, flank, down(flank), down(turn))
        }
        box(paint, 0, tail - 0.385, R + 0.032, W * 1.832, 0.074, 0.113)
      }
      box(red, 0, P[5] + 0.066, roof[3][0] - 0.042, 0.432, 0.021, 0.031)
    } else {
      box(strata ? paint : carbon, 0, tail, R + 0.016, W * 1.843, 0.267, 0.053)
      box(satin, 0, tail - 0.211, R + 0.021, W * 1.779, 0.127, 0.056)
    }
    box(carbon, 0, 0.218, R + 0.01, W * 1.842, 0.171, 0.155)
    // Bespoke fascia profiles. Set the lower grille into a chamfered splitter,
    // leaving the painted nose continuous below the lamps.
    const blade = wedge || hyper || meridian
    const apron = W * widths[0]
    const mouth = kite ? 0.245 : blade ? 0.217 : muscle ? 0.404 : hatch ? 0.355 : 0.304
    box(carbon, 0, mouth, F - 0.036, apron * 1.36, blade ? 0.134 : 0.194, 0.086)
    if (car.project) {
      // Roll the bumper into each front wheel opening. These ledges support
      // the lamp housings and keep the painted reveal above the intakes.
      const y = kite ? 0.415 : caldera ? 0.429 : P[0] - 0.213
      for (const k of [-1, 1]) {
        const a = [0, y, F - 0.101]
        const b = [k * apron * 0.919, y, F - 0.084]
        const c = [k * apron * 1.008, y + 0.008, F - 0.039]
        const d = [k * profile(F + 0.187).wide * 0.999, y + 0.018, F + 0.187]
        const inside = [0, y + 0.009, F + 0.111]
        const height = kite || caldera ? 0.054 : 0.093
        const below = ([x, h, z]) => [x, h - height, z + 0.008]
        for (const [u, v] of [
          [a, b],
          [b, c],
          [c, d],
        ]) {
          tri(paint, u, v, inside)
          sheet(paint, u, v, below(v), below(u))
          tri(satin, below(u), below(v), below(inside))
        }
        if (velt || strata) {
          const corner = [k * 0.854, P[0] - 0.019, F - 0.047]
          rod(paint, [k * 0.854, y, F - 0.047], corner, 0.021)
          // Taper the outside of the lamp into the fender.
          sheet(paint, corner, [k * apron, P[0] - 0.071, F + 0.024], c, [k * 0.854, y, F - 0.047])
        }
      }
    }
    if (velt) {
      const y = P[0] - 0.109
      box(bright, 0, y, F - 0.018, 0.831, 0.192, 0.062)
      box(carbon, 0, y, F - 0.051, 0.8, 0.165, 0.019)
      for (let i = -2; i <= 2; i++) box(trim, 0, y + i * 0.032, F - 0.062, 0.783, 0.007, 0.01)
      box(satin, 0, 0.485, F - 0.097, 1.535, 0.027, 0.015)
      if (build >= 1) {
        // Cooler fins are the only giveaway with the bonnet shut.
        for (let i = -2; i <= 2; i++)
          box(build === 3 ? bright : trim, 0, mouth + i * 0.032, F - 0.093, 0.831, 0.011, 0.008)
        for (const k of [-1, 1]) box(satin, k * 0.36, mouth, F - 0.099, 0.017, 0.159, 0.012)
      }
    }
    if (strata || pax) {
      box(satin, 0, P[0] - 0.106, F - 0.018, 0.689, 0.171, 0.054)
      box(carbon, 0, P[0] - 0.111, F - 0.045, 0.644, 0.134, 0.017)
      box(trim, 0, P[0] - 0.107, F - 0.06, 0.632, 0.016, 0.008)
    }
    if (muscle) box(carbon, 0, P[0] - 0.134, F - 0.022, apron * 1.826, 0.193, 0.073)
    if (!blade) {
      for (let i = -1; i <= 1; i++)
        box(satin, 0, mouth + i * 0.051, F - 0.081, apron * 1.22, 0.014, 0.019)
      if (electric) box(accent, 0, P[0] - 0.095, F - 0.059, 0.81, 0.012, 0.022)
      if (muscle) box(bright, 0, P[0] - 0.121, F - 0.078, 1.504, 0.012, 0.014)
      if (retro) box(carbon, 0, 0.464, F - 0.023, 0.584, 0.026, 0.033)
    }
    for (const k of [-1, 1]) {
      const m = k * apron
      const l = [0, 0.137, F - 0.138],
        a = [m * 0.79, 0.135, F - 0.119],
        b = [m * 1.051, 0.141, F + 0.078],
        c = [m * 1.095, 0.147, F + 0.327]
      const raised = (t) => [t[0], t[1] + 0.051, t[2]]
      for (const [one, two] of [
        [l, a],
        [a, b],
        [b, c],
      ]) {
        sheet(carbon, one, two, raised(two), raised(one))
        rod(satin, raised(one), raised(two), 0.018)
      }
      sheet(satin, raised(l), raised(a), raised(b), [0, 0.171, F + 0.09])
      sheet(satin, raised(b), raised(c), [m * 0.56, 0.157, F + 0.292], [m * 0.56, 0.147, F + 0.021])
      if (blade) {
        // Inboard hood ducts and a curved air intake under each daytime light.
        const hood = (x, d, rise = 0.007) => [k * x, profile(F + d).top + rise, F + d]
        const lo = hyper ? 0.251 : 0.147,
          hi = hyper ? 0.403 : 0.352
        sheet(
          carbon,
          hood(lo, 0.158),
          hood(hi, 0.191),
          hood(hi + 0.092, 0.451),
          hood(lo + 0.039, 0.419)
        )
        for (let i = 0; i < 4; i++)
          rod(
            satin,
            hood(lo + 0.03, 0.204 + i * 0.056, 0.018),
            hood(hi + 0.024, 0.229 + i * 0.056, 0.018),
            0.017
          )
        rod(paint, [m * 0.26, 0.283, F - 0.079], [m * 0.45, 0.143, F - 0.092], 0.051)
        rod(trim, [m * 0.71, 0.198, F - 0.092], [m * 0.94, 0.234, F + 0.021], 0.021)
        // Swept LED blades continue over the fender crown.
        const led = (x, d) => [m * x, profile(F + d).top + 0.011, F + d]
        const p = led(0.502, 0.061),
          q = led(0.847, 0.153),
          tip = led(0.959, 0.414)
        sheet(carbon, p, q, tip, led(0.741, 0.373))
        rod(light, [p[0], p[1] + 0.009, p[2]], [q[0], q[1] + 0.011, q[2]], 0.032)
        rod(light, [q[0], q[1] + 0.011, q[2]], tip, 0.035)
        if (hyper) rod(light, led(0.656, 0.225), led(0.873, 0.302), 0.021)
        if (meridian) {
          // Vertical projector steps in the black pocket and a warm edge
          // tell the pair apart from the Solstice at the starting line.
          for (let j = 0; j < 3; j++) {
            const d = 0.175 + j * 0.071
            const y = profile(F + d).top + 0.047
            const x = m * (0.722 + j * 0.051)
            box(satin, x, y - 0.008, F + d, 0.151, 0.042, 0.068)
            box(light, x, y + 0.007, F + d - 0.027, 0.108, 0.022, 0.042)
          }
          rod(accent, [m * 0.872, q[1] + 0.026, q[2]], [tip[0], tip[1] + 0.039, tip[2]], 0.016)
        }
        for (let j = 0; j < 3; j++) {
          const z = front - 0.159 + j * 0.103
          rod(
            carbon,
            [k * W * 0.696, profile(z).edge + 0.047, z],
            [k * W * 0.873, profile(z + 0.064).edge + 0.044, z + 0.064],
            0.032
          )
        }
      } else {
        rod(satin, [m * 0.637, mouth + 0.08, F - 0.071], [m * 0.744, 0.173, F - 0.051], 0.047)
        if (retro) {
          box(light, m * 0.744, 0.389, F - 0.057, 0.257, 0.051, 0.029)
          box(accent, m * 0.905, 0.389, F - 0.057, 0.073, 0.051, 0.031)
          rod(satin, [m * 0.427, 0.533, F + 0.027], [k * 0.457, profile(front).top, front], 0.012)
        }
        if (rally || hatch) {
          box(carbon, m * 0.821, 0.294, F - 0.034, 0.178, 0.159, 0.066)
          box(light, m * 0.819, 0.297, F - 0.074, 0.115, 0.076, 0.017)
        }
      }
    }
    if (style.aero === 2) {
      // Two cambered planes, supported by swept swan necks. The Kestrel
      // cantilevers its wing off the roof instead of piercing the backlight.
      const height = hatch ? roof[2][2] + 0.15 : P[6] + 0.44
      const at = hatch ? roof[2][0] + 0.311 : R - 0.063
      const half = W * 1.13
      for (const k of [-1, 1]) {
        const foot = hatch ? roof[2][0] - 0.057 : R - 0.298
        const mount = hatch ? roof[2][2] + 0.017 : profile(foot).top - 0.006
        const x = k * W * 0.51
        box(satin, x, mount, foot, 0.118, 0.048, 0.19)
        const a = [x, mount, foot - 0.045],
          b = [x, height + 0.081, at - 0.217],
          c = [x, height + 0.067, at - 0.027]
        const d = [x, height - 0.022, at - 0.033],
          e = [x, height + 0.017, at - 0.16]
        sheet(carbon, a, b, e, [x, mount, foot + 0.064])
        sheet(satin, b, c, d, e)
        rod(satin, a, b, 0.032)
        rod(carbon, c, d, 0.043)
        rod(vinyl, b, c, 0.016)
        const point = (u, h, z) => [k * u * half, height + h, at + z]
        for (const [u0, u1] of [
          [0, 0.64],
          [0.64, 1],
        ]) {
          const foil = (u, h, z) => point(u, h + (u > 0.64 ? 0.034 : 0), z + u * 0.062)
          sheet(
            carbon,
            foil(u0, 0.004, -0.214),
            foil(u0, -0.021, 0.06),
            foil(u1, -0.021, 0.06),
            foil(u1, 0.004, -0.214)
          )
          sheet(
            satin,
            foil(u0, -0.021, 0.06),
            foil(u0, 0.027, 0.218),
            foil(u1, 0.027, 0.218),
            foil(u1, -0.021, 0.06)
          )
          rod(vinyl, foil(u0, 0.027, 0.218), foil(u1, 0.027, 0.218), 0.027)
          rod(satin, foil(u0, 0.004, -0.214), foil(u1, 0.004, -0.214), 0.043)
          rod(carbon, foil(u0, -0.021, 0.06), foil(u1, -0.021, 0.06), 0.038)
        }
        const end = [
          point(1, 0.065, -0.194),
          point(1, 0.192, 0.292),
          point(1, -0.116, 0.218),
          point(1, -0.087, -0.156),
        ]
        sheet(carbon, ...end)
        rod(vinyl, end[0], end[1], 0.026)
        rod(satin, end[1], end[2], 0.028)
        for (let j = 0; j < 3; j++) {
          const z = 0.183 - j * 0.081
          sheet(
            vinyl,
            point(1.003, 0.084, z),
            point(1.003, 0.079, z - 0.047),
            point(1.003, -0.049, z + 0.022),
            point(1.003, -0.05, z + 0.068)
          )
        }
      }
    } else if (!style.aero && velt) {
      // A flush lip wraps around both trunk corners. Keep the car unbadged.
      const h = P[7] + 0.033
      for (const k of [-1, 1]) {
        const tip = [k * 0.814, h - 0.036, R - 0.019]
        const crest = [0, h, R + 0.015]
        sheet(paint, [0, P[7] + 0.004, R - 0.136], [k * 0.816, h - 0.064, R - 0.141], tip, crest)
        rod(paint, crest, tip, 0.036)
        rod(
          build === 3 ? satin : paint,
          [0, h - 0.025, R + 0.017],
          [k * 0.811, h - 0.06, R - 0.017],
          0.019
        )
      }
    } else if (!style.aero && (pax || caldera || kite)) {
      if (pax) box(paint, 0, P[6] + 0.023, R - 0.123, 1.51, 0.049, 0.169)
      const y = P[6] + (pax ? 0.314 : kite ? 0.128 : 0.266)
      for (const k of [-1, 1]) {
        const outside = k * W * (pax ? 0.819 : 0.867)
        const lip = [outside, y - (caldera ? 0.059 : 0), R - 0.099]
        const foot = [outside * (caldera ? 0.882 : 0.993), profile(R - 0.331).top - 0.06, R - 0.331]
        const higher = ([x, h, z]) => [x, h + 0.046, z - 0.007]
        const leading = ([x, h, z]) => [x, h - 0.024, z - 0.191]
        const mid = [0, y, R - 0.074]
        sheet(paint, foot, [foot[0], foot[1], foot[2] + 0.22], lip, leading(lip))
        rod(paint, foot, leading(lip), 0.06)
        rod(paint, [foot[0], foot[1], foot[2] + 0.22], lip, 0.053)
        sheet(paint, mid, lip, higher(lip), higher(mid))
        sheet(paint, higher(mid), higher(lip), leading(lip), leading(mid))
        sheet(satin, mid, lip, leading(lip), leading(mid))
      }
    } else if (!style.aero && rook) {
      // Rising ducktail grown out of the rear deck, short enough to keep the lights visible.
      for (const k of [-1, 1]) {
        const frontEdge = [k * 0.915, 0.818, R - 0.174],
          tip = [k * 0.964, 0.926, R + 0.019],
          back = [k * 0.92, 0.784, R + 0.009]
        const face = stage < 2 ? satin : paint
        sheet(face, [0, 0.854, R - 0.199], frontEdge, tip, [0, 0.963, R + 0.052])
        sheet(face, [0, 0.963, R + 0.052], tip, back, [0, 0.79, R + 0.017])
        tri(face, frontEdge, tip, back)
        rod(satin, [0, 0.958, R + 0.052], tip, 0.023)
        rod(bright, [0, 0.793, R + 0.019], [k * 0.889, 0.794, R + 0.014], 0.014)
      }
    } else if (!style.aero && !hatch && !muscle && !electric && !relay && !meridian) {
      const y = P[6] + (rally ? 0.324 : hyper ? 0.227 : wedge ? 0.041 : 0.145)
      const width = W * (rally || hyper ? 2.14 : 2.03)
      box(satin, 0, y - 0.023, R - 0.112, width - 0.025, 0.035, 0.213)
      box(hyper ? carbon : paint, 0, y + 0.013, R - 0.154, width, 0.057, 0.216)
      for (const k of [-1, 1]) {
        rod(
          satin,
          [k * W * 0.596, P[6] - 0.112, R - 0.268],
          [k * W * 0.693, y, R - 0.123],
          rally ? 0.079 : 0.046
        )
        if (!wedge)
          box(
            hyper ? paint : satin,
            (k * width) / 2,
            y,
            R - 0.125,
            0.031,
            rally || hyper ? 0.216 : 0.138,
            0.308
          )
      }
    } else if (!style.aero && (muscle || electric))
      box(electric ? carbon : paint, 0, P[7] + 0.032, R - 0.043, W * 1.82, 0.077, 0.168)
    // A rolled metal lip, recessed barrel and dark interior on each pipe.
    // All exit geometry shares existing body batches. Keep the electric
    // diffuser sealed, with two flush charge indicators instead.
    if (!ghost && !electric) {
      const [width, height] = car.bore.map((r) => r * (1 + build * 0.052))
      const points = hyper || meridian ? 6 : 16
      const z = R + (velt ? 0.125 + build * 0.014 : 0.209)
      const flame = [],
        colors = []
      const flameStop = (x, angle, spread, length, rgba) => {
        // Unequal tongue lengths break up the far edge, while the first
        // section stays seated inside the lip on either bank.
        const sway = 0.034 * length * Math.sign(x)
        const stretch = 1 + 0.18 * sin(3 * angle + 34 * x) * length
        flame.push(
          x + width * cos(angle) * spread + sway,
          0.263 + height * sin(angle) * spread + 0.078 * length,
          length * stretch
        )
        colors.push(...rgba)
      }
      const profile = [
        [0.77, 0, [0.07, 0.28, 1, 0.7]],
        [0.61, 0.15, [0.16, 0.54, 1, 0.57]],
        [0.71, 0.29, [0.74, 0.43, 0.54, 0.29]],
        [0.48, 0.47, [1, 0.24, 0.011, 0.31]],
        [0.39, 0.68, [1, 0.06, 0.004, 0.1]],
        [0.13, 1, [1, 0.021, 0, 0]],
      ]
      for (const x of car.outlets) {
        const lip = (angle, size, depth) => [
          x + width * cos(angle) * size,
          0.263 + height * sin(angle) * size,
          z - depth + (muscle ? sin(angle) * 0.026 : 0),
        ]
        for (let i = 0; i < points; i++) {
          const a = (2 * PI * i) / points,
            b = (2 * PI * (i + 1)) / points
          sheet(satin, lip(a, 1, 0.161), lip(a, 1, 0.016), lip(b, 1, 0.016), lip(b, 1, 0.161))
          sheet(bright, lip(a, 1, 0.016), lip(a, 0.93, 0), lip(b, 0.93, 0), lip(b, 1, 0.016))
          sheet(bright, lip(a, 0.93, 0), lip(a, 0.8, 0.003), lip(b, 0.8, 0.003), lip(b, 0.93, 0))
          sheet(
            satin,
            lip(a, 0.8, 0.003),
            lip(a, 0.78, 0.039),
            lip(b, 0.78, 0.039),
            lip(b, 0.8, 0.003)
          )
          tri(carbon, lip(a, 0.78, 0.039), lip(b, 0.78, 0.039), lip(a, 0, 0.039))
          for (let j = 1; j < profile.length; j++) {
            const start = profile[j - 1],
              end = profile[j]
            flameStop(x, a, ...start)
            flameStop(x, b, ...start)
            flameStop(x, b, ...end)
            flameStop(x, b, ...end)
            flameStop(x, a, ...end)
            flameStop(x, a, ...start)
          }
        }
        outlets.push(flare(x, 0.263, z + 0.034, muscle ? '#ff8954' : '#88c8ff', 0.64, 0.51, 0))
      }
      // One draw for the entire exhaust bank. The same vertices stretch and
      // contract with torque cut and boost, including during replay.
      const shape = new T.BufferGeometry()
      shape.setAttribute('position', new T.Float32BufferAttribute(flame, 3))
      shape.setAttribute('color', new T.Float32BufferAttribute(colors, 4))
      const heat = simple('#fff', {
        vertexColors: true,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      })
      heat.forceSinglePass = true
      plume = add(shape, heat, 0, 0, z)
      plume.name = 'Exhaust'
    }
    // Rolled lamp rings are revolved in the same batches as the chrome.
    function roundLamp(mat, x, y, z, outer, inner, depth = 0) {
      const point = (r, i, offset) => [
        x + r * cos((i * PI) / 10),
        y + r * sin((i * PI) / 10),
        z + offset,
      ]
      for (let j = 0; j < 20; j++) {
        const a = point(outer, j, 0),
          b = point(outer, j + 1, 0)
        if (inner) sheet(mat, a, b, point(inner, j + 1, depth), point(inner, j, depth))
        else tri(mat, a, b, [x, y, z + depth])
      }
    }
    for (const k of [-1, 1]) {
      const x = k * W,
        y = tail,
        z = R + 0.056
      if (velt) {
        const center = k * 0.673
        box(carbon, center, y, z - 0.019, 0.408, 0.24, 0.039)
        box(red, center, y + 0.061, z, 0.381, 0.09, 0.021)
        box(hot, center, y + 0.058, z + 0.012, 0.316, 0.017, 0.009)
        box(bright, k * 0.608, y - 0.015, z, 0.252, 0.044, 0.022)
        box(accent, k * 0.801, y - 0.015, z, 0.12, 0.043, 0.022)
        box(red, center, y - 0.077, z, 0.381, 0.057, 0.021)
        for (const h of [0.061, -0.077])
          rod(red, [k * 0.856, y + h, z], [x * 0.971, y + h, R - 0.202], 0.047)
        rod(satin, [k * 0.448, y + 0.126, R + 0.034], [k * 0.448, y - 0.195, R + 0.034], 0.011)
      } else if (strata || caldera) {
        for (const u of strata ? [0.426, 0.723] : [0.381, 0.563, 0.751]) {
          const size = strata ? (u > 0.5 ? 0.133 : 0.107) : 0.081
          const cx = k * u
          roundLamp(satin, cx, y, z, size + 0.009, size, 0.014)
          roundLamp(red, cx, y, z + 0.012, size, size * 0.389, 0.018)
          roundLamp(hot, cx, y, z + 0.031, size * 0.801, size * 0.681)
          roundLamp(caldera && u < 0.4 ? accent : carbon, cx, y, z + 0.029, size * 0.4, 0)
        }
      } else if (pax) {
        box(carbon, k * 0.679, y, z - 0.022, 0.343, 0.251, 0.044)
        box(red, k * 0.679, y + 0.012, z, 0.313, 0.198, 0.016)
        roundLamp(hot, k * 0.698, y + 0.014, z + 0.011, 0.082, 0.068)
        box(accent, k * 0.682, y - 0.094, z + 0.014, 0.308, 0.029, 0.021)
        box(carbon, x * 1.031, 0.195, rear + 0.436, 0.207, 0.27, 0.029)
      } else if (kite) {
        box(red, k * 0.431, y + 0.032, z, 0.866, 0.089, 0.027)
        box(hot, k * 0.436, y + 0.05, z + 0.017, 0.861, 0.019, 0.011)
        box(red, k * 0.687, y - 0.039, z, 0.353, 0.033, 0.022)
        rod(red, [k * 0.85, y + 0.031, z], [x * 0.969, y + 0.081, R - 0.241], 0.051)
      } else if (rook) {
        for (const u of [0.431, 0.725]) {
          const cx = k * u
          roundLamp(bright, cx, y, z, 0.129, 0.114, 0.017)
          roundLamp(red, cx, y, z + 0.013, 0.111, 0.071, 0.015)
          roundLamp(hot, cx, y, z + 0.02, 0.091, 0.077, 0.012)
          roundLamp(carbon, cx, y, z + 0.017, 0.069, 0)
          roundLamp(u > 0.5 ? accent : red, cx, y, z + 0.023, 0.037, 0, 0.005)
        }
        box(satin, k * 0.689, tail - 0.196, R + 0.07, 0.058, 0.087, 0.115)
      } else if (tern) {
        for (const cx of [k * 0.491, k * 0.735]) {
          const r = 0.089
          for (const side of [-1, 1]) {
            box(red, cx + side * r, y, z, 0.034, r * 2, 0.03)
            box(red, cx, y + side * r, z, 0.21, 0.033, 0.03)
          }
          box(hot, cx, y + 0.036, z, 0.082, 0.022, 0.023)
        }
        box(hot, k * 0.495, y - 0.193, z, 0.244, 0.032, 0.02)
      } else if (relay) {
        for (const height of [0.067, -0.038]) {
          box(red, k * 0.586, y + height, z, 0.714, 0.042, 0.018)
          box(hot, k * 0.704, y + height + 0.012, z + 0.012, 0.428, 0.011, 0.008)
        }
        rod(red, [k * 0.959, y + 0.069, z], [k * 0.841, y - 0.038, z], 0.042)
      } else if (meridian) {
        for (let i = 0; i < 3; i++) {
          const to = k * (0.929 - i * 0.176)
          rod(red, [to, y + 0.112, z], [to - k * 0.094, y - 0.092, z], 0.05)
          rod(hot, [to, y + 0.101, z + 0.026], [to - k * 0.068, y - 0.051, z + 0.026], 0.019)
        }
        box(red, k * 0.235, y - 0.087, z, 0.481, 0.025, 0.029)
      } else if (muscle) {
        for (let j = 0; j < 3; j++) {
          box(red, k * (0.452 + j * 0.172), y, z, 0.126, 0.183, 0.035)
          box(hot, k * (0.454 + j * 0.172), y + 0.048, z + 0.019, 0.069, 0.052, 0.017)
        }
      } else if (hatch) {
        box(red, k * 0.732, y, z, 0.216, 0.217, 0.043)
        box(hot, k * 0.751, y - 0.036, z + 0.024, 0.164, 0.043, 0.016)
        box(red, k * 0.525, y + 0.074, z, 0.24, 0.044, 0.037)
      } else if (rally) {
        for (const a of [0.492, 0.747]) {
          box(red, k * a, y, z, 0.196, 0.191, 0.042)
          box(carbon, k * a, y, z + 0.025, 0.102, 0.089, 0.021)
          box(hot, k * a, y + 0.061, z + 0.029, 0.125, 0.024, 0.015)
        }
        box(carbon, k * 1.009, 0.207, rear + 0.432, 0.218, 0.265, 0.039)
      } else if (electric || wedge || hyper) {
        const h = hyper ? -0.068 : wedge ? 0.061 : 0.021
        rod(red, [k * 0.024, y + h, z], [x * 0.873, y + 0.058, z], 0.046)
        rod(
          hot,
          [x * 0.38, y + h * 0.6 + 0.031, z + 0.028],
          [x * 0.884, y + 0.069, z + 0.023],
          0.018
        )
        rod(red, [x * 0.878, y + 0.063, z], [x * 0.735, y - 0.08, z], 0.04)
        if (wedge)
          for (let j = 0; j < 4; j++)
            box(red, k * (0.439 + j * 0.083), y - 0.044, z, 0.036, 0.084, 0.02)
        if (hyper) rod(red, [x * 0.742, y - 0.075, z], [x * 0.418, y - 0.075, z], 0.033)
      } else {
        box(red, x * 0.559, y + 0.041, z, 0.69, 0.097, 0.021)
        box(hot, x * 0.559, y + 0.06, z + 0.014, 0.644, 0.023, 0.019)
        box(red, x * 0.579, y - 0.066, z, 0.618, 0.027, 0.026)
        box(accent, x * 0.861, y - 0.066, z + 0.019, 0.096, 0.04, 0.018)
      }
      if (electric) {
        box(carbon, k * 0.64, 0.259, R + 0.094, 0.398, 0.116, 0.139)
        for (let i = 0; i < 6; i++)
          box(accent, k * (0.497 + i * 0.057), 0.267, R + 0.168, 0.041, 0.026, 0.011)
      }
      // Front light signatures, from hidden lamps to a thin blade.
      const a = kite
        ? 0.559
        : caldera
          ? 0.548
          : tern
            ? 0.633
            : rook
              ? 0.56
              : retro
                ? 0.663
                : blade
                  ? P[0] + 0.063
                  : P[0] - 0.102
      if (velt || strata) {
        const span = velt ? 0.406 : 0.482
        const mx = k * (velt ? 0.642 : 0.611)
        box(satin, mx, a, F - 0.025, span, 0.168, 0.068)
        box(glass, mx, a, F - 0.056, span - 0.024, 0.143, 0.018)
        for (const u of velt ? [0.53, 0.692] : [0.456, 0.631]) {
          const cx = k * u
          roundLamp(bright, cx, a, F - 0.068, 0.068, 0.049, -0.014)
          roundLamp(light, cx, a, F - 0.082, 0.047, 0, -0.008)
        }
        box(accent, k * 0.799, a, F - 0.074, 0.055, 0.128, 0.019)
        if (velt) {
          box(carbon, k * 0.691, mouth, F - 0.032, 0.207, 0.147, 0.083)
          roundLamp(trim, k * 0.697, mouth, F - 0.075, 0.059, 0.043, -0.01)
          roundLamp(light, k * 0.697, mouth, F - 0.085, 0.042, 0)
        }
      } else if (pax) {
        for (const [h, radius] of [
          [a, 0.122],
          [mouth, 0.093],
        ]) {
          const cx = k * (h === a ? 0.594 : 0.699)
          roundLamp(satin, cx, h, F - 0.035, radius + 0.016, radius, -0.041)
          roundLamp(bright, cx, h, F - 0.076, radius, radius * 0.76, -0.013)
          roundLamp(h === a ? light : accent, cx, h, F - 0.089, radius * 0.751, 0, -0.008)
        }
      } else if (kite) {
        // Retractable headlamp pods standing proud of the low nose.
        const pos = k * 0.595
        const pod = (s, h, d) => [pos + s * 0.169, a + h, F + d]
        sheet(
          paint,
          pod(-1, 0.079, -0.026),
          pod(1, 0.079, -0.026),
          pod(1, 0.041, 0.427),
          pod(-1, 0.041, 0.427)
        )
        for (const side of [-1, 1]) {
          sheet(
            paint,
            pod(side, 0.079, -0.026),
            pod(side, 0.041, 0.427),
            pod(side, -0.111, 0.293),
            pod(side, -0.111, -0.027)
          )
        }
        rod(satin, pod(-1, -0.087, -0.024), pod(1, -0.087, -0.024), 0.048)
        box(carbon, k * 0.595, a, F - 0.036, 0.319, 0.13, 0.027)
        box(light, k * 0.595, a, F - 0.053, 0.272, 0.091, 0.009)
        box(accent, k * 0.708, 0.381, F - 0.037, 0.123, 0.032, 0.035)
      } else if (caldera) {
        // Sweep the three projector barrels back into the curve of the bonnet.
        const lens = (u, h, z) => [k * u, h, F + z]
        const row = [
          [0.342, 0.559],
          [0.445, 0.615],
          [0.583, 0.651],
          [0.749, 0.678],
          [0.827, 0.626],
        ]
        for (let i = 1; i < row.length; i++) {
          const [u, h] = row[i - 1],
            [v, j] = row[i]
          const base = (x) => lens(x, 0.441 + (x - 0.34) * 0.084, -0.026)
          sheet(glass, base(u), base(v), lens(v, j, -0.026), lens(u, h, -0.026))
          sheet(
            satin,
            lens(u, h, -0.026),
            lens(v, j, -0.026),
            lens(v, j - 0.007, 0.342),
            lens(u, h - 0.007, 0.342)
          )
        }
        for (const [u, h] of [row[0], row.at(-1)])
          sheet(
            paint,
            lens(u, h, -0.026),
            lens(u, h - 0.007, 0.342),
            lens(u, 0.419, 0.339),
            lens(u, 0.433, -0.026)
          )
        for (const [u, r] of [
          [0.421, 0.051],
          [0.574, 0.081],
          [0.743, 0.069],
        ]) {
          const h = a + 0.19 * (u - 0.57)
          roundLamp(satin, k * u, h, F - 0.013, r + 0.018, r, -0.056)
          roundLamp(light, k * u, h, F - 0.07, r, 0, -0.011)
        }
      } else if (tern) {
        for (const u of [0.365, 0.645]) {
          const cx = k * u
          const size = u > 0.5 ? 0.132 : 0.104
          roundLamp(satin, cx, a, F - 0.089, size + 0.011, size, -0.036)
          roundLamp(bright, cx, a, F - 0.126, size, size * 0.87, -0.014)
          roundLamp(light, cx, a, F - 0.14, size * 0.865, size * 0.659, -0.009)
          roundLamp(satin, cx, a, F - 0.125, size * 0.654, 0)
          roundLamp(u > 0.5 ? light : accent, cx, a, F - 0.135, size * 0.51, 0, -0.018)
        }
      } else if (relay) {
        box(carbon, k * 0.537, a - 0.012, F - 0.051, 0.666, 0.141, 0.036)
        for (const h of [0.032, -0.024]) {
          box(light, k * 0.536, a + h, F - 0.079, 0.545, 0.022, 0.022)
          rod(light, [k * 0.806, a + h, F - 0.079], [k * 0.896, a + h + 0.028, F + 0.01], 0.023)
        }
        rod(accent, [k * 0.068, a + 0.057, F - 0.065], [k * 0.13, a - 0.049, F - 0.065], 0.018)
      } else if (rook) {
        const cx = k * 0.625
        roundLamp(satin, cx, a, F - 0.029, 0.19, 0.174, -0.067)
        roundLamp(bright, cx, a, F - 0.096, 0.174, 0.154, -0.018)
        roundLamp(carbon, cx, a, F - 0.09, 0.154, 0.145, -0.022)
        roundLamp(light, cx, a, F - 0.111, 0.145, 0.112, -0.009)
        roundLamp(accent, cx, a, F - 0.102, 0.108, 0.094, -0.011)
        roundLamp(light, cx, a, F - 0.101, 0.094, 0, -0.018)
        if (stage === 0 && k === 1) {
          for (const d of [-1, 1])
            rod(
              carbon,
              [cx - 0.117, a - d * 0.117, F - 0.136],
              [cx + 0.117, a + d * 0.117, F - 0.136],
              0.044
            )
        }
        box(satin, k * 0.721, 0.29, F - 0.05, 0.241, 0.119, 0.071)
        box(accent, k * 0.72, 0.288, F - 0.091, 0.178, 0.071, 0.014)
      } else if (retro) {
        box(carbon, k * 0.676, 0.653, -1.887, 0.412, 0.206, 0.31)
        box(paint, k * 0.674, 0.762, -1.882, 0.423, 0.042, 0.327)
        box(light, k * 0.67, 0.671, -2.05, 0.334, 0.119, 0.025)
      } else if (!blade) {
        box(carbon, k * W * 0.569, a, F - 0.051, 0.47, 0.134, 0.033)
        box(
          light,
          k * W * 0.589,
          a + 0.021,
          F - 0.082,
          0.393,
          electric || hyper ? 0.029 : 0.068,
          0.019
        )
        box(accent, k * W * 0.748, a - 0.024, F - 0.083, 0.071, 0.047, 0.022)
      }
      if (rally)
        for (let j = 0; j < 2; j++) {
          box(carbon, k * (0.11 + j * 0.217), 0.429, F - 0.06, 0.208, 0.216, 0.148)
          box(light, k * (0.11 + j * 0.217), 0.437, F - 0.139, 0.173, 0.175, 0.018)
        }
      if (!ghost) {
        if (tern) {
          flare(k * 0.644, a, F - 0.17, '#d4faff', 1.024, 0.543, 0.69)
          flare(k * 0.365, a, F - 0.175, '#ffa457', 0.516, 0.486, 0.36)
        } else if (rook) {
          flare(k * 0.625, a, F - 0.15, '#ffd78f', 1.179, 0.659, 0.81)
          flare(k * 0.625, a, F - 0.152, '#ffe0b3', 1.57, 0.092, 0.57)
        } else {
          flare(k * 0.632, a, retro ? -2.062 : F - 0.104, '#b8eaff', 1.08, 0.46, 0.8)
          flare(k * 0.632, a, retro ? -2.083 : F - 0.109, '#f6fcff', 1.86, 0.118, 0.61)
        }
        lights.push(
          flare(x * 0.668, y, R + 0.108, '#ff1732', 1.25, 0.56, 0.77),
          flare(x * 0.683, y + 0.044, R + 0.102, '#ff3f52', 1.8, 0.144, 0.72)
        )
        if (electric) outlets.push(flare(k * 0.64, 0.265, R + 0.192, '#68eaff', 1.21, 0.186, 0))
        puddles.push(film(shine, x * 0.66, 0.076, R + 1.3, 1.24, 2.86, '#ff1839', 0.66))
        film(shine, x * 1.045, 0.064, F - 4.34, 5.56, 12.8, '#badfff', 0.33).rotation.z = PI
      }
      if (rook) continue
      const my = roof[0][2] + 0.086,
        mz = roof[1][0] - 0.17
      rod(carbon, [k * W * 0.831, my - 0.064, mz], [k * W * 1.021, my, mz], 0.046)
      if (car.project) {
        // A sloping cap on a black pedestal with recessed, dark mirror glass.
        const shape = [
          [-0.101, -0.044],
          [-0.101, 0.045],
          [0.041, 0.059],
          [0.099, 0.029],
          [0.101, -0.02],
          [0.073, -0.044],
        ]
        const node = (i, scale, depth) => {
          const [u, v] = shape[i % shape.length]
          return [k * (W * 1.068 + u * scale), my + v * scale, mz + depth + u * 0.19]
        }
        for (let i = 0; i < shape.length; i++) {
          const j = i + 1
          const finish = i >= 4 ? satin : velt ? bright : paint
          sheet(
            finish,
            node(i, 0.7, -0.079),
            node(j, 0.7, -0.079),
            node(j, 1, 0.024),
            node(i, 1, 0.024)
          )
          sheet(finish, node(i, 1, 0.024), node(j, 1, 0.024), node(j, 1, 0.057), node(i, 1, 0.057))
          sheet(
            satin,
            node(i, 1, 0.057),
            node(j, 1, 0.057),
            node(j, 0.814, 0.065),
            node(i, 0.814, 0.065)
          )
          tri(glass, node(i, 0.814, 0.065), node(j, 0.814, 0.065), node(0, 0, 0.061))
          tri(velt ? bright : paint, node(i, 0.7, -0.079), node(j, 0.7, -0.079), node(0, 0, -0.089))
        }
      } else {
        box(tern ? accent : paint, k * W * 1.056, my, mz, 0.204, 0.102, 0.144)
        box(glass, k * W * 1.087, my + 0.007, mz + 0.074, 0.142, 0.063, 0.017)
      }
    }
    // Stock projects keep a flush valance. A track diffuser arrives with the full build.
    if (!car.project || build >= 2) {
      for (let i = -2; i <= 2; i++) box(satin, i * 0.157, 0.18, R + 0.101, 0.025, 0.125, 0.145)
      if (build === 3) box(satin, 0, 0.237, R + 0.113, 0.672, 0.03, 0.088)
    }
    badge(
      plate,
      0,
      tail - 0.208,
      R + 0.077,
      0.462,
      0.122,
      driver ? '#ffe3ac' : '#b4fcff',
      '#0d1526'
    )
    if (rook) {
      if (stage >= 2) badge('ROOKERY  S', 0, tail, R + 0.071, 0.497, 0.085, '#090b15', '#ffda94')
      else for (const x of [-0.149, 0.149]) roundLamp(trim, x, tail, R + 0.054, 0.011, 0)
    } else if (tern || relay || meridian)
      badge(
        tern ? 'TERN  23' : relay ? 'R / GT' : 'MERIDIAN',
        0,
        tail,
        R + 0.075,
        tern ? 0.526 : 0.385,
        0.083,
        '#090b15',
        '#fff9e2'
      )
    else if (!car.project && !electric && !wedge && !hyper)
      badge('M  /  C', 0, tail, R + 0.071, 0.327, 0.086, '#090b15', '#fff9e2')
    function geometry(data) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(data, 3))
      geo.computeVertexNormals()
      return geo
    }
    let tubes, spill
    if (style.glow) {
      tubes = simple(lamps[style.glow])
      for (const k of [-1, 1]) {
        box(
          tubes,
          k * W * 0.976,
          ride - 0.022,
          (front + rear) / 2,
          0.044,
          0.024,
          rear - front - 0.96
        )
        box(tubes, k * W * 0.6, 0.127, R + 0.05, 0.528, 0.019, 0.035)
        box(tubes, k * W * 0.53, 0.134, F - 0.117, 0.49, 0.015, 0.031)
      }
      // One soft pool on the deck. Side tubes and bumper segments retain
      // dark contact patches under all four wheels, even while the body rolls.
      const width = 2 * W + 2.8,
        length = R - F + 2.65
      const throwMap = surface(256, 384, (c, w, h) => {
        c.scale(w / width, h / length)
        c.translate(width / 2, (length - F - R) / 2)
        c.globalCompositeOperation = 'lighter'
        function pool(x, z, a, b, strength) {
          c.save()
          c.translate(x, z)
          c.scale(a, b)
          const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1)
          for (const [stop, gain] of [
            [0, 1],
            [0.24, 0.61],
            [0.54, 0.177],
            [1, 0],
          ])
            gradient.addColorStop(stop, 'rgba(255,255,255,' + gain * strength + ')')
          c.fillStyle = gradient
          c.fillRect(-1, -1, 2, 2)
          c.restore()
        }
        for (const k of [-1, 1]) {
          pool(k * W * 0.93, 0, 1.26, 2.09, 0.92)
          pool(k * W * 0.96, 0, 0.37, 1.38, 0.87)
          for (const z of [F, R]) pool(k * 0.421, z, 0.948, 1.22, 0.76)
        }
      })
      owned.add(throwMap)
      spill = film(throwMap, 0, 0.053, (R + F) / 2, width, length, lamps[style.glow], 1)
      spill.material.forceSinglePass = true
      spill.renderOrder = 1
    }
    if (!ghost) {
      for (const [material, positions] of batches) add(geometry(positions), material)
      film(shadow, 0, 0.037, 0.1, 3.62, (R - F) * 1.38, '#fff', 0.93, false)
    } else {
      // Keep the ghost legible at close range without additional sprite overhead.
      const outline = simple('#88ebff', {
        transparent: true,
        opacity: 0.084,
        depthWrite: false,
        side: T.DoubleSide,
      })
      add(geometry([...batches.get(paint), ...batches.get(glass), ...batches.get(satin)]), outline)
    }
    // Build one tyre, barrel and rotating face in local space. Mirroring and
    // sharing the buffers keeps four independently steering wheels inexpensive.
    batches.clear()
    const hub =
        radius *
        (style.wheels ? 0.8 : rally || tern ? 0.67 : hyper || electric || meridian ? 0.81 : 0.736),
      shoulder = 0.122
    function polar(x, r, q) {
      return [x, r * cos(q), r * sin(q)]
    }
    function ring(mat, x0, r0, x1, r1) {
      for (let i = 0; i < 28; i++) {
        const a = (i * PI) / 14,
          b = ((i + 1) * PI) / 14
        sheet(mat, polar(x0, r0, a), polar(x1, r1, a), polar(x1, r1, b), polar(x0, r0, b))
      }
    }
    const rim = ghost
      ? simple('#91fafe', { transparent: true, opacity: 0.11, depthWrite: false })
      : enamel(car.rim, 45, '#fff8df')
    const rubber = ghost ? rim : enamel('#14141d', 8, '#363846')
    ring(rubber, -shoulder, radius - 0.015, -0.089, radius)
    ring(rubber, -0.089, radius, 0.094, radius)
    ring(rubber, 0.094, radius, shoulder, radius - 0.022)
    ring(rubber, shoulder, radius - 0.022, shoulder, hub)
    ring(rim, shoulder, hub, shoulder + 0.006, hub - 0.026)
    if (!ghost) {
      ring(carbon, 0.109, 0, 0.109, hub)
      ring(satin, 0.112, 0, 0.112, hub - 0.052)
      ring(rim, 0.112, hub - 0.07, 0.113, hub - 0.066)
      ring(satin, 0.112, hub - 0.033, 0.128, hub - 0.026)
      ring(rubber, 0.124, hub + 0.018, 0.123, hub + 0.022)
      ring(rim, 0.137, 0.061, 0.137, 0.065)
      ring(rim, 0.142, 0.026, 0.142, 0.033)
      ring(carbon, 0.138, 0.063, 0.138, 0.009)
      ring(accent, 0.141, 0.036, 0.141, 0)
      // Build each custom face in the existing wheel batches. The rim lip,
      // hub and spokes thus rotate as a single piece without more materials.
      function bladeFace(from, to, left, right, depth, inset, bevel) {
        const arc = (r, stops, side, x) => polar(x, r, stops[side])
        const one = arc(from, left, 0, depth),
          two = arc(to, right, 0, inset)
        const three = arc(to, right, 1, inset),
          four = arc(from, left, 1, depth)
        sheet(rim, one, two, three, four)
        if (bevel) {
          sheet(satin, one, two, arc(to, right, 0, 0.116), arc(from, left, 0, 0.116))
          sheet(rim, three, four, arc(from, left, 1, 0.116), arc(to, right, 1, 0.116))
        }
      }
      if (style.wheels) {
        ring(rim, 0.129, hub - 0.025, 0.123, hub - 0.042)
        ring(satin, 0.129, hub - 0.011, 0.132, hub - 0.016)
        ring(rim, 0.135, 0.044, 0.146, 0.038)
        for (let i = 0; i < 5; i++) {
          const a = (i * 2 * PI) / 5
          sheet(
            satin,
            polar(0.144, 0.043, a - 0.092),
            polar(0.144, 0.055, a - 0.092),
            polar(0.144, 0.055, a + 0.092),
            polar(0.144, 0.043, a + 0.092)
          )
        }
      }
      if (style.wheels === 1) {
        for (let i = 0; i < 5; i++) {
          const a = (2 * PI * i) / 5
          const root = [a - 0.43, a + 0.43],
            mid = [a - 0.199, a + 0.23],
            end = [a - 0.106, a + 0.196]
          bladeFace(0.045, hub * 0.63, root, mid, 0.137, 0.15, true)
          bladeFace(hub * 0.63, hub - 0.026, mid, end, 0.15, 0.13, true)
          sheet(
            satin,
            polar(0.139, 0.07, a - 0.233),
            polar(0.153, hub * 0.626, a - 0.139),
            polar(0.153, hub * 0.626, a - 0.075),
            polar(0.139, 0.07, a - 0.171)
          )
        }
      } else if (style.wheels === 2) {
        for (let i = 0; i < 10; i++) {
          const a = (2 * PI * i) / 10
          for (const d of [-1, 1]) {
            const mid = a + d * 0.225,
              end = a + d * 0.478
            bladeFace(
              0.061,
              hub * 0.61,
              [a - 0.092, a + 0.092],
              [mid - 0.057, mid + 0.057],
              0.132,
              0.15,
              false
            )
            bladeFace(
              hub * 0.61,
              hub - 0.023,
              [mid - 0.057, mid + 0.057],
              [end - 0.039, end + 0.039],
              0.15,
              0.122,
              false
            )
          }
          for (const u of [a, a + PI / 10])
            sheet(
              carbon,
              polar(0.133, hub - 0.012, u - 0.018),
              polar(0.133, hub - 0.021, u - 0.018),
              polar(0.133, hub - 0.021, u + 0.018),
              polar(0.133, hub - 0.012, u + 0.018)
            )
        }
      } else if (style.wheels === 3) {
        ring(rim, 0.135, 0.059, 0.155, hub * 0.568)
        ring(satin, 0.155, hub * 0.561, 0.155, hub * 0.605)
        ring(accent, 0.156, hub * 0.526, 0.156, hub * 0.549)
        for (let i = 0; i < 12; i++) {
          const a = (2 * PI * i) / 12
          bladeFace(
            hub * 0.597,
            hub - 0.024,
            [a - 0.219, a + 0.189],
            [a + 0.11, a + 0.378],
            0.154,
            0.13,
            true
          )
        }
      } else {
        // Factory tooling. All faces retain the same contact patch,
        // independent brake caliper and optional paint as the custom wheels.
        const tip = hub - 0.023
        const bevel = (a, span) => [a - span, a + span]
        // The slotted rotor is visible between the spokes. The caliper stays
        // on the upright while these marks rotate with the hub.
        for (let i = 0; i < 18; i++) {
          const a = (i * PI) / 9
          sheet(
            carbon,
            polar(0.114, hub * 0.48, a),
            polar(0.114, hub * 0.63, a + 0.08),
            polar(0.114, hub * 0.63, a + 0.125),
            polar(0.114, hub * 0.48, a + 0.05)
          )
        }
        if (!electric && !hyper) {
          const bolts = hatch ? 4 : 5
          for (let i = 0; i < bolts; i++) {
            const a = (2 * PI * i) / bolts
            sheet(
              rim,
              polar(0.143, 0.042, a - 0.113),
              polar(0.143, 0.053, a - 0.096),
              polar(0.143, 0.053, a + 0.096),
              polar(0.143, 0.042, a + 0.113)
            )
          }
        }
        if (rook) {
          ring(rim, 0.128, tip, 0.114, tip - 0.029)
          ring(carbon, 0.115, tip - 0.029, 0.115, tip - 0.037)
        } else if (muscle) {
          // Polished deep dish and cast centre.
          ring(rim, 0.128, tip, 0.117, tip - 0.037)
          ring(satin, 0.118, tip - 0.037, 0.118, tip - 0.045)
        } else if (electric) {
          ring(satin, 0.137, 0.059, 0.147, hub * 0.55)
          ring(accent, 0.149, hub * 0.4, 0.149, hub * 0.423)
        } else if (rally || retro) {
          ring(rim, 0.126, tip + 0.005, 0.136, tip - 0.017)
          ring(satin, 0.137, tip - 0.019, 0.137, tip - 0.023)
        }
        for (let i = 0; i < car.spokes; i++) {
          const a = (2 * PI * i) / car.spokes
          if (velt) {
            // Broad, dished six-spokes are deliberately plain on the sleeper.
            const shoulder = bevel(a, 0.231)
            bladeFace(0.057, hub * 0.637, bevel(a, 0.389), shoulder, 0.129, 0.153, true)
            bladeFace(hub * 0.637, tip, shoulder, bevel(a, 0.119), 0.153, 0.129, true)
          } else if (pax) {
            bladeFace(0.057, tip, bevel(a, 0.132), bevel(a, 0.064), 0.149, 0.128, true)
          } else if (strata) {
            bladeFace(0.057, tip, bevel(a, 0.232), bevel(a + 0.169, 0.103), 0.132, 0.146, true)
          } else if (caldera) {
            bladeFace(0.057, hub * 0.548, bevel(a, 0.342), bevel(a, 0.209), 0.14, 0.152, true)
            for (const dir of [-1, 1])
              bladeFace(
                hub * 0.548,
                tip,
                bevel(a + dir * 0.102, 0.104),
                bevel(a + dir * 0.318, 0.056),
                0.152,
                0.124,
                true
              )
          } else if (kite) {
            bladeFace(0.057, tip, bevel(a, 0.279), bevel(a - 0.193, 0.094), 0.145, 0.129, true)
          } else if (rook) {
            const end = tip - 0.034
            bladeFace(0.057, end, bevel(a, 0.108), bevel(a, 0.043), 0.136, 0.121, true)
            for (const d of [-1, 1])
              bladeFace(
                0.1,
                end,
                bevel(a + d * 0.066, 0.04),
                bevel(a + d * 0.22, 0.043),
                0.134,
                0.122,
                false
              )
          } else if (retro) {
            // Five stars cast around a vent in each shoulder.
            const knee = bevel(a, 0.17)
            bladeFace(0.058, hub * 0.61, bevel(a, 0.401), knee, 0.135, 0.151, true)
            for (const d of [-1, 1])
              bladeFace(
                hub * 0.61,
                tip - 0.01,
                bevel(a + d * 0.085, 0.085),
                bevel(a + d * 0.133, 0.056),
                0.151,
                0.132,
                true
              )
          } else if (tern) {
            // Six thick webs with paired cooling cuts for dockside duty.
            bladeFace(0.058, tip, bevel(a, 0.37), bevel(a, 0.187), 0.143, 0.132, true)
            for (const d of [-1, 1]) {
              const b = a + 0.099 * d
              sheet(
                satin,
                polar(0.146, 0.1, b - 0.031),
                polar(0.144, 0.161, b - 0.025),
                polar(0.144, 0.161, b + 0.025),
                polar(0.146, 0.1, b + 0.031)
              )
            }
          } else if (relay) {
            bladeFace(0.057, tip, bevel(a, 0.131), bevel(a + 0.248, 0.063), 0.131, 0.147, true)
          } else if (meridian) {
            for (const d of [-1, 1])
              bladeFace(
                0.059,
                tip,
                bevel(a + 0.098 * d, 0.084),
                bevel(a + 0.365 * d, 0.043),
                0.141,
                0.129,
                true
              )
          } else if (hatch) {
            // Eight short, scooped directional fans.
            bladeFace(
              0.059,
              hub * 0.72,
              bevel(a, 0.204),
              bevel(a + 0.129, 0.112),
              0.13,
              0.151,
              true
            )
            bladeFace(
              hub * 0.72,
              tip,
              bevel(a + 0.129, 0.112),
              bevel(a + 0.314, 0.185),
              0.151,
              0.13,
              true
            )
          } else if (muscle) {
            const shoulder = hub * 0.56
            bladeFace(0.059, shoulder, bevel(a, 0.483), bevel(a, 0.229), 0.132, 0.147, true)
            bladeFace(shoulder, tip - 0.031, bevel(a, 0.229), bevel(a, 0.277), 0.147, 0.12, true)
            sheet(
              carbon,
              polar(0.149, shoulder, a - 0.08),
              polar(0.123, tip - 0.032, a - 0.123),
              polar(0.123, tip - 0.032, a + 0.123),
              polar(0.149, shoulder, a + 0.08)
            )
          } else if (rally) {
            bladeFace(0.058, tip - 0.012, bevel(a, 0.124), bevel(a, 0.057), 0.142, 0.132, true)
            // Recessed studs, alternating with each spoke at the bead.
            for (const u of [a, a + PI / 10])
              sheet(
                carbon,
                polar(0.14, tip, u - 0.031),
                polar(0.14, tip - 0.013, u - 0.031),
                polar(0.14, tip - 0.013, u + 0.031),
                polar(0.14, tip, u + 0.031)
              )
          } else if (wedge) {
            // Y-shaped forged spokes with a broad, inset fork.
            bladeFace(0.056, hub * 0.535, bevel(a, 0.292), bevel(a, 0.115), 0.126, 0.147, true)
            for (const d of [-1, 1])
              bladeFace(
                hub * 0.535,
                tip,
                bevel(a + d * 0.057, 0.057),
                bevel(a + d * 0.28, 0.057),
                0.147,
                0.13,
                true
              )
          } else if (electric) {
            bladeFace(
              hub * 0.537,
              tip,
              bevel(a, 0.412),
              bevel(a + 0.263, 0.279),
              0.148,
              0.132,
              true
            )
            sheet(
              satin,
              polar(0.149, hub * 0.543, a - 0.39),
              polar(0.135, tip, a + 0.033),
              polar(0.135, tip, a + 0.16),
              polar(0.149, hub * 0.543, a - 0.195)
            )
          } else {
            // Thin, paired swept spokes meet at a single centre lock.
            bladeFace(0.058, tip, bevel(a, 0.102), bevel(a + 0.344, 0.041), 0.138, 0.13, true)
            bladeFace(
              0.059,
              tip,
              bevel(a - 0.151, 0.049),
              bevel(a + 0.117, 0.025),
              0.134,
              0.128,
              true
            )
          }
        }
      }
    }
    const wheelGeo = Array.from(batches, ([material, positions]) => [geometry(positions), material])
    const caliper = ghost
      ? null
      : new T.BoxGeometry(0.012, build >= 2 ? 0.172 : 0.144, build >= 2 ? 0.067 : 0.059)
    for (const k of [-1, 1])
      for (const axle of car.axles) {
        const arm = new T.Group(),
          disc = new T.Group()
        root.add(arm)
        arm.add(disc)
        disc.name = 'Wheel face'
        disc.scale.x = k
        if (caliper)
          add(
            caliper,
            hyper || muscle ? red : accent,
            k * 0.123,
            0.016,
            (axle < 0 ? 1 : -1) * (hub - 0.093),
            arm
          )
        for (const [geo, mat] of wheelGeo) add(geo, mat, 0, 0, 0, disc)
        wheels.push({ disc, arm, axle, k })
      }
    function release() {
      const geos = new Set()
      root.traverse((obj) => {
        if (obj.isMesh) geos.add(obj.geometry)
      })
      geos.forEach((g) => g.dispose())
      materials.forEach((m) => m.dispose())
      owned.forEach((m) => m.dispose())
      group.remove(root)
    }
    function recolor(color, options) {
      if (ghost) return
      if (coverage) coverage.value = 1
      paint.color.set(stage === 0 ? '#ae6130' : stage === 1 ? '#ce7b37' : color)
      coat.value = stage < 2 ? 1 : options.finish
      paint.shininess = [81, 10, 129][coat.value]
      paint.specular.set(['#f8cfb6', '#4f4b50', '#f3efff'][coat.value])
      rim.color.set(stage === 0 ? '#636473' : rims[options.rim] || car.rim)
      rim.specular.set(options.rim === 3 ? '#717a91' : '#fff8df')
      const enamelTrim = meridian ? '#ffa326' : tern ? '#ff5218' : '#f4f8ff'
      vinyl.color.set(
        factory && !options.accent ? (meridian ? enamelTrim : '#fff3db') : accents[options.accent]
      )
      if (options.accent || style.livery) accent.color.copy(vinyl.color)
      else
        accent.color.set(
          factory ? enamelTrim : electric ? '#8df5ff' : driver ? '#ffab48' : '#4fdffa'
        )
      if (tubes) {
        tubes.color.set(lamps[options.glow])
        spill.material.color.copy(tubes.color)
      }
    }
    function pose(p, t, braking) {
      const speed = p.speed || 0,
        slide = p.slide || 0,
        drift = p.drift || 0,
        steering = p.steer || 0
      const yaw =
        -Math.atan2(slide, max(17, speed)) * 0.64 - steering * drift * (rook ? 0.49 : 0.39)
      const roll = min(0.066, max(-0.066, p.sway || 0))
      const pitch = min(0.042, max(-0.042, p.tilt || 0))
      root.rotation.y = yaw
      body.rotation.set(pitch, 0, roll, 'YXZ')
      body.position.y =
        (build >= 2 ? -0.021 : 0) +
        0.009 * min(1, speed / 55) * (sin(p.s * 0.49) + 0.5 * sin(p.s * 0.92))
      for (const { arm, disc, axle, k } of wheels) {
        arm.position.set(k * (W - 0.074), radius, axle)
        arm.rotation.y = axle < 0 ? -0.224 * steering - 0.23 * yaw : 0
        disc.rotation.x = -p.s / radius
      }
      if (ghost) return
      const tunnel = min(1, max(0, min(p.s - Pass.tunnelStart + 8, Pass.tunnelEnd + 21 - p.s) / 28))
      roadLight.value.set(p.s, tunnel, p.boost > 0 ? 1 : 0)
      coastLight.value = Pass.track === 4 ? 1 : 0
      if (spill) spill.material.opacity = 0.92 + tunnel * 0.18 + (p.boost ? 0.22 : 0)
      red.color.set(braking ? '#ff5044' : '#fc1027')
      for (const g of lights) g.material.opacity = braking ? 1.48 : 0.77
      const boost = min(1, max(0, (p.boost || 0) * 5))
      const cut = !electric && !braking && speed > 12 ? sin(PI * (p.shift || 0)) : 0
      const load = max(boost, 0.68 * cut)
      const pulse = load * (1 + 0.092 * sin(t * 27) + 0.057 * sin(t * 71))
      for (const g of outlets) {
        g.visible = load > 0
        g.material.opacity = pulse * (electric ? 1.5 : 1.12)
      }
      if (plume) {
        plume.visible = load > 0
        plume.scale.z = 0.02 + pulse * (hyper ? 0.82 : hatch ? 0.42 : 0.648)
        plume.material.opacity = pulse * 0.83
      }
      for (const m of puddles) m.material.opacity = braking ? 1.21 : 0.71
    }
    // All panels share the same screen-space mask. Fading face by face would
    // expose the interior and let several layers obscure the driver's car.
    // Install once on a live rival before its first frame, then vary a uniform.
    let coverage, samples
    function fade(value) {
      if (!coverage) {
        coverage = { value }
        for (const material of materials) {
          const compile = material.onBeforeCompile
          const key = material.customProgramCacheKey() + '/live'
          if (!material.transparent) material.alphaToCoverage = true
          material.customProgramCacheKey = () => key
          material.onBeforeCompile = (shader, renderer) => {
            compile.call(material, shader, renderer)
            shader.uniforms.coverage = coverage
            const gl = renderer.getContext()
            samples ??= gl.getParameter(gl.SAMPLES)
            const mask = material.transparent
              ? 'diffuseColor.a *= coverage;'
              : `if (coverage < 1.) {
                  if (coverage == 0.) discard;
                  float pixel = fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)));
                  float noise = fract(52.982 * pixel);
                  ${
                    samples > 1
                      ? 'diffuseColor.a = clamp(coverage + (noise - .5) / ' +
                        samples +
                        '., 0., 1.);'
                      : 'if (noise >= coverage) discard;'
                  }
                }`
            shader.fragmentShader =
              'uniform float coverage;\n' +
              shader.fragmentShader.replace(
                '#include <alphatest_fragment>',
                mask + '\n#include <alphatest_fragment>'
              )
          }
          material.needsUpdate = true
        }
      }
      coverage.value = value
    }
    return { id, layout, recolor, pose, release, plate, fade }
  }
  function set(p, t, braking = false) {
    const a = Pass.path(p.s, p.lane, p.x)
    group.position.set(a.x, a.y, a.z)
    let pitch = a.pitch
    if (Pass.track === 4) {
      // The centreline tilts less than the outer wheels on the banked fork.
      // Use the current branch at both axles to avoid crossing a seam early.
      const branch = Pass.divided(p.s)
      const front = Pass.path(p.s + 1.45, p.lane, p.x, branch)
      const rear = Pass.path(p.s - 1.45, p.lane, p.x, branch)
      pitch = Math.atan2(front.y - rear.y, Math.hypot(front.x - rear.x, front.z - rear.z))
    }
    group.rotation.set(pitch, -a.a, a.bank, 'YXZ')
    model.pose(p, t, braking)
  }
  function setLive(player, rival, t, bumper) {
    // The server stops each clock exactly on the line. Animate a run-out on
    // the remaining asphalt without changing either driver's results or HUD.
    const age = rival.done ? max(0, player.time - rival.time) : 0
    const ease = T.MathUtils.smoothstep
    const coast = rival.speed * age * (1 - 0.12 * age)
    const reveal = (1 - ease(age, 1.3, 2.5)) * (1 - ease(abs(player.s - rival.s), 205, 250))
    group.visible = reveal > 0
    if (!group.visible) return 0
    let pose = rival
    if (age) {
      const settle = Math.exp(-age * 5)
      pose = {
        ...rival,
        s: rival.s + coast,
        speed: rival.speed * (1 - age * 0.24),
        slide: rival.slide * settle,
        steer: rival.steer * settle,
        drift: rival.drift * settle,
        boost: 0,
      }
    }
    set(pose, t, age > 0.2 || rival.brake)
    // Compare the actual decks in world space, including the split and merge.
    // Fade earlier behind the driver where the chase camera can catch a roof.
    const self = Pass.path(player.s, player.lane, player.x)
    const other = group.position
    const side = abs((other.x - self.x) * cos(self.a) + (other.z - self.z) * sin(self.a))
    const gap = pose.s - player.s
    const overlap =
      (1 - ease(abs(gap), 3.3, gap < 0 ? 8 : 6.5)) *
      (1 - ease(side, 1.1, 3.25)) *
      (1 - ease(abs(other.y - self.y), 0.65, 1.85))
    model.fade(reveal * (1 - (bumper ? 1 : 0.76) * overlap))
    return reveal * overlap
  }
  function follow(p, t) {
    group.visible = true
    model.fade(1)
    set(p, t, p.brake)
  }
  function dispose() {
    model?.release()
    model = null
    scene.remove(group)
  }
  configure()
  return {
    group,
    set,
    setLive,
    follow,
    // The Foundry positions the whole car independently on its short courses.
    roll(p, t, brake) {
      model.pose(p, t, brake)
    },
    configure,
    dispose,
    get id() {
      return model?.id
    },
  }
}
