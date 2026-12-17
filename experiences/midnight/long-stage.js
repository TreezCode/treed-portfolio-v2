// The Long Way Home. One live diorama at a time. Each entrance travels through
// real scenery, with the same body, paint and wheel geometry used on the road.
window.buildLongStage = function buildLongStage() {
  const T = THREE
  const { cos, sin, PI, min, max, atan } = Math
  const { surface, grad, disk, halo, glow } = INK
  const ease = (a, b, n) => T.MathUtils.smoothstep(n, a, b)
  const mix = T.MathUtils.lerp
  let setPiece,
    shot,
    age = 0,
    time = 0

  function make(id) {
    const dock = id === 'tern',
      coast = id === 'meridian'
    const scene = new T.Scene()
    scene.background = new T.Color(coast ? '#633357' : '#090b24')
    const camera = new T.PerspectiveCamera(45, 1, 0.08, 110)
    const car = window.buildCoupe(scene, 'parked')
    const mirror = new T.WebGLRenderTarget(1, 1)
    const reflected = new T.PerspectiveCamera()
    let dirty = true,
      previous
    let seed = 2323
    function rand() {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      return seed / 4294967296
    }
    const batch = new Map()
    const resources = new Set([mirror])
    function keep(resource) {
      resources.add(resource)
      return resource
    }
    function put(object, x, y, z, parent = scene) {
      parent.add(object)
      object.position.set(x, y, z)
      return object
    }
    function plane(x, y, z, w, h, map, parent = scene, transparent = false) {
      const material = keep(
        new T.MeshBasicMaterial({ map: keep(map), transparent, side: T.DoubleSide })
      )
      return put(new T.Mesh(keep(new T.PlaneGeometry(w, h)), material), x, y, z, parent)
    }
    // Copper fasteners, rails, gantries and gutters share one draw per rigid part.
    const dummy = new T.Object3D()
    function beam(x, y, z, w, h, d, color, angle = 0, parent = scene) {
      if (!batch.has(parent)) batch.set(parent, [])
      dummy.position.set(x, y, z)
      dummy.scale.set(w, h, d)
      dummy.rotation.set(0, 0, angle)
      dummy.updateMatrix()
      batch.get(parent).push([dummy.matrix.clone(), new T.Color(color)])
    }
    function build() {
      const box = keep(new T.BoxGeometry())
      const colors = []
      for (const k of [0.76, 0.53, 1.31, 0.27, 1, 0.69])
        for (let i = 0; i < 4; i++) colors.push(k, k, k)
      box.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      const metal = keep(new T.MeshBasicMaterial({ vertexColors: true }))
      for (const [parent, rows] of batch) {
        const part = keep(new T.InstancedMesh(box, metal, rows.length))
        rows.forEach(([m, color], i) => {
          part.setMatrixAt(i, m)
          part.setColorAt(i, color)
        })
        parent.add(part)
      }
      batch.clear()
    }
    function bloom(x, y, z, w, h, color, opacity, parent = scene) {
      const mat = keep(
        new T.SpriteMaterial({
          map: glow,
          color,
          opacity,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        })
      )
      const sprite = put(new T.Sprite(mat), x, y, z, parent)
      sprite.scale.set(w, h, 1)
      return sprite
    }
    const ambient = put(
      new T.HemisphereLight(coast ? '#fff2ed' : '#f3edff', '#9a80b7', 1.47),
      0,
      1,
      0
    )
    const key = put(new T.DirectionalLight(coast ? '#ffdb9b' : '#fff1d8', 2.23), 4, 6, 4)
    put(new T.DirectionalLight(coast ? '#ff9567' : dock ? '#49ffe8' : '#6aafff', 3.75), -3, 2, -5)
    put(new T.DirectionalLight(coast ? '#b6dcff' : '#ff568b', 1.98), -3, 1, 3)
    const lamp = put(
      new T.PointLight(dock ? '#ff9649' : coast ? '#fff4c3' : '#b0ebff', 10, 6),
      -1,
      2,
      1
    )

    // An angular panorama keeps lights stationary as the lens tracks the car.
    function horizon() {
      const texture = surface(4096, 1024, (c, w, h) => {
        const hy = 685
        const hue = coast
          ? ['#1f215b', '#654b91', '#d0688b', '#ff9464', '#ffdd98']
          : dock
            ? ['#020721', '#160c3b', '#532573', '#ed4084', '#fcb07b']
            : ['#090a28', '#111a5f', '#2c4da8', '#8455b9', '#ee999f']
        c.fillStyle = grad(c, 26, hy, hue)
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 2200; i++) {
          c.fillStyle = 'rgba(232,244,255,' + rand() * 0.75 + ')'
          c.fillRect(rand() * w, rand() * 494, 1.4, 1.45)
        }
        for (let i = 0; i < 470; i++) {
          const x = rand() * w,
            y = 120 + rand() * 480
          const dx = rand() * 250
          c.fillStyle = i % 5 ? '#33204518' : '#ffbf9027'
          c.beginPath()
          c.moveTo(x, y)
          c.lineTo(x + dx * 0.8, y - 4 - rand() * 10)
          c.lineTo(x + dx, y - 3)
          c.closePath()
          c.fill()
        }
        const sun = coast ? 2650 : dock ? 1670 : 1510
        const height = coast ? 563 : 482
        halo(c, sun, height, 377, coast ? '#ffbb6799' : '#9de3fe4f')
        halo(c, sun, height, 165, coast ? '#ffeea6f0' : '#ffb7a994')
        if (!coast) disk(c, sun, height, 44, '#fffbe1')
        if (!coast) disk(c, sun + 11, height - 13, 40, dock ? '#bd4d88' : '#9052ae')
        for (let i = 0; i < 3; i++) {
          c.fillStyle = (
            coast ? ['#fd9879', '#cf6673', '#894d72'] : ['#a9447f', '#64265d', '#253067']
          )[i]
          c.beginPath()
          c.moveTo(0, hy)
          for (let x = 0; x < w + 7; x += 7) {
            const peaks =
              66 + 22 * sin(0.04 * x + 3 * i) + 38 * sin(0.011 * x + 2 * i) + 15 * rand()
            c.lineTo(
              x,
              hy - peaks * (coast ? 1.22 - 0.88 * Math.exp(-0.000012 * (x - sun) ** 2) : 1) + i * 21
            )
          }
          c.lineTo(w, hy)
          c.fill()
        }
        if (!coast) {
          for (let layer = 0; layer < 3; layer++) {
            for (let x = 0; x < w; ) {
              const width = 19 + rand() * 57
              const top =
                hy -
                47 -
                (0.57 + rand() * 0.58) * (135 + 77 * sin(x * 0.013 + layer * 2) + (dock ? 0 : 108))
              const tint = ['#e78c73', '#41e8ff', '#ff4778', '#b8dfff', '#9d79ff'][
                Math.floor(rand() * 5)
              ]
              c.fillStyle = ['#6c3975', '#352764', '#111737'][layer]
              c.fillRect(x, top, width, hy - top)
              c.fillStyle = '#050c283c'
              c.fillRect(x, top, width * 0.22, hy - top)
              c.fillStyle = tint
              if (rand() < 0.63) {
                c.fillRect(x, top, width, 2)
                c.fillRect(x + width * 0.13, top - 16, 1, 16)
                halo(c, x + width * 0.13, top - 16, 8, tint)
              }
              for (let a = 4; a < width - 3; a += 6)
                for (let b = 9; b < hy - top - 4; b += 8) {
                  if (rand() < 0.4) continue
                  c.globalAlpha = rand() * 0.74
                  c.fillRect(x + a, top + b, 4, 2.7)
                }
              c.globalAlpha = 1
              if (rand() < 0.25) c.fillRect(x + width - 3, top + 4, 2, hy - top - 4)
              x += width + rand() * 23
            }
          }
        }
        c.fillStyle = grad(
          c,
          hy,
          h,
          coast ? ['#ffa887', '#b64168', '#43265c'] : ['#311843', '#131c40', '#040823']
        )
        c.fillRect(0, hy, w, h - hy)
        for (let i = 0; i < 5000; i++) {
          c.fillStyle = (
            coast
              ? ['#ffe9a97a', '#ffad7b7c', '#ffd9bd8b']
              : ['#40b6ec68', '#ff61ca5d', '#f998745e']
          )[i % 3]
          c.fillRect(rand() * w, hy + rand() * (h - hy), 1 + rand() * 22, 1.5)
        }
      })
      const vertices = [],
        uv = []
      for (let i = 0; i <= 90; i++) {
        const a = i * 0.04 - 2.53
        for (const y of [-17, 34.25]) {
          vertices.push(51.2 * sin(a), y, -51.2 * cos(a))
          uv.push(i / 90, y < 0 ? 0 : 1)
        }
      }
      const g = keep(new T.BufferGeometry())
      g.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      const idx = []
      for (let k = 0; k < 180; k += 2) idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3)
      g.setIndex(idx)
      scene.add(
        new T.Mesh(g, keep(new T.MeshBasicMaterial({ map: keep(texture), side: T.DoubleSide })))
      )
    }
    horizon()
    const grain = keep(
      surface(512, 512, (c, w, h) => {
        c.fillStyle = '#777'
        c.fillRect(0, 0, w, h)
        for (let i = 0; i < 31000; i++) {
          c.fillStyle = i % 2 ? '#ffffff48' : '#00000058'
          c.fillRect(rand() * w, rand() * h, rand() * 6 + 1, 1 + rand() * 2)
        }
      })
    )
    const deck = put(
      new T.Mesh(
        keep(new T.PlaneGeometry(34, 25)),
        keep(
          new T.ShaderMaterial({
            uniforms: {
              history: { value: mirror.texture },
              grain: { value: grain },
              sheen: { value: coast ? 0.067 : dock ? 0.27 : 0.18 },
            },
            vertexShader: `varying vec4 clip; varying vec2 field;
      void main(){
        field=position.xy;
        clip=projectionMatrix*modelViewMatrix*vec4(position,1.);
        gl_Position=clip;
      }`,
            fragmentShader: `varying vec4 clip; varying vec2 field;
      uniform sampler2D history;
      uniform sampler2D grain;
      uniform float sheen;
      void main(){
        float grit=texture2D(grain,field*vec2(.27,.6)).r;
        float s=texture2D(grain,field*vec2(.048,.077)).r;
        vec2 uv=clip.xy/clip.w*vec2(.5,-.5)+.5;
        uv.y+=(grit-.21)*.042;
        vec2 blur=vec2(.001,.0045);
        vec3 wet=.40*texture2D(history,uv).rgb+.30*(texture2D(history,uv+blur).rgb+texture2D(history,uv-blur).rgb);
        vec2 tile=fract(field*vec2(.25,.28));
        float seam=min(min(tile.x,tile.y),min(1.-tile.x,1.-tile.y));
        float join=smoothstep(0.,.004,seam);
        vec3 light=mix(vec3(.018,.044,.09),vec3(.13,.046,.09),smoothstep(-5.,4.,field.x));
        vec3 color=(light*(grit+.15)+wet*(.38+1.8*s)*sheen)*(.41+.59*join);
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`,
          })
        )
      ),
      0,
      0,
      4
    )
    deck.rotation.x = -PI / 2
    function stripe(parent, x, y, z, w, h) {
      beam(x, y, z, w, h, 0.04, '#ee9c37', 0, parent)
      for (let i = -w / 2 + 0.08; i < w / 2 - 0.04; i += 0.19)
        beam(x + i, y, z + 0.025, 0.089, h * 1.12, 0.023, '#1e1b30', -0.43, parent)
    }
    function crane(x, y, z, angle) {
      const crane = put(new T.Group(), x, y, z)
      crane.rotation.y = angle
      const steel = '#321f52',
        amber = '#ff9759'
      const b = (x, y, w, h, tint = steel, roll = 0) => beam(x, y, 0, w, h, 0.41, tint, roll, crane)
      for (const side of [-1, 1]) {
        b(1.9 * side, 3.8, 0.55, 8, steel, side * 0.19)
        b(1.9 * side - 0.24, 3.8, 0.06, 8, '#fa6766', side * 0.19)
        b(1.6 * side, 5.3, 0.19, 6.8, steel, side * -0.53)
      }
      b(-2.9, 7.64, 16, 0.47)
      b(-2.9, 7.91, 16, 0.065, amber)
      b(1.2, 9.2, 0.37, 4.3)
      b(1.2, 11.45, 0.23, 0.23, '#ff5241')
      b(3.55, 8.35, 2.4, 0.91)
      for (const k of [-9, -5, 5]) {
        const dx = k - 1.2
        b(1.2 + dx * 0.5, 9.5, Math.hypot(dx, 3.52), 0.073, steel, Math.atan2(-3.52, dx))
      }
      for (let i = -10; i < 5; i += 0.81) b(i, 7.56, 0.19, 0.1, '#ffe796')
      for (const x of [-6.1, -5.56]) b(x, 5.84, 0.063, 3.7)
      b(-5.83, 4.05, 1.43, 0.41, amber)
      bloom(1.2, 11.45, 0.32, 2.6, 2.6, '#ff324b', 0.77, crane)
    }
    function harbor() {
      crane(2, -1.5, -14, 0.02)
      crane(-14, -2, -9, -0.24)
      for (let i = -15; i < 15; i += 0.88) {
        beam(i, 0.28, -7.8, 0.06, 0.52, 0.065, '#493557')
        beam(i, 0.55, -7.8, 0.075, 0.071, 0.075, '#ffef98')
      }
      beam(0, 0.36, -7.8, 32, 0.071, 0.071, '#af5262')
      beam(0, 0.19, -7.8, 32, 0.038, 0.023, '#371837')
      const blue = '#124775',
        dark = '#14223f',
        rail = '#30749a',
        amber = '#ff893f'
      for (const side of [-1, 1]) {
        beam(side * 1.59, 1.43, -2.91, 0.115, 2.84, 5.86, blue)
        for (let i = 0; i < 28; i++)
          beam(side * 1.52, 1.39, -0.09 - i * 0.209, 0.07, 2.71, 0.115, rail)
        for (const y of [0.11, 2.74]) beam(side * 1.47, y, -2.95, 0.043, 0.057, 5.8, amber)
        beam(side * 1.59, 1.42, 0, 0.145, 2.84, 0.16, rail)
        beam(side * 1.65, 1.42, 0.085, 0.034, 2.81, 0.035, '#b6f2f8')
        for (let i = 0; i < 4; i++) {
          const x = side * 6.83,
            y = 1.2 + 2.4 * (i % 2),
            z = -5.8 + 3 * Math.floor(i / 2)
          const tint = [dark, '#993e4c', '#233059', '#134658'][i]
          if (i === 3 && side < 0) continue
          beam(x, y, z, 5.9, 2.39, 2.6, tint)
          for (let j = 0; j < 27; j++)
            beam(x - 2.76 + 0.21 * j, y, z + 1.32, 0.088, 2.23, 0.063, tint)
          beam(x, y + 1.15, z + 1.32, 5.88, 0.04, 0.055, '#996481')
          for (const dx of [-2.71, 2.71]) beam(x + dx, y - 1.1, z + 1.32, 0.25, 0.08, 0.065, amber)
        }
      }
      beam(0, 1.42, -5.8, 3.33, 2.84, 0.084, dark)
      beam(0, 2.84, -2.86, 3.33, 0.12, 6, blue)
      beam(0, 2.94, 0, 3.35, 0.089, 0.081, rail)
      for (let i = 0; i < 7; i++) beam(0, 2.76, -0.12 - i * 0.82, 1.68, 0.041, 0.097, '#ffca73')
      beam(0, 2.89, 0.174, 2.61, 0.046, 0.06, '#fff3c8')
      bloom(0, 2.885, 0.22, 5, 0.8, '#ffb04b', 0.81)
      // Lamps pick out the handrail against the water. The palms stand clear
      // of the truck route at the quay edge.
      for (let i = 0; i < 18; i++) {
        const z = -6.9 + i * 1.24
        beam(-9.15, 0.39, z, 0.082, 0.78, 0.082, '#443154')
        beam(-9.15, 0.791, z, 0.089, 0.074, 0.094, i % 4 ? '#6de9f6' : '#ffd07d')
        if (i % 4 === 0) bloom(-9.15, 0.81, z, 1.03, 0.86, '#ff8a65', 0.88)
      }
      beam(-9.15, 0.69, 3, 0.088, 0.071, 22, '#68416c')
      beam(-9.15, 0.59, 3, 0.042, 0.041, 22, '#383055')
      const palm = surface(550, 790, (c) => {
        c.fillStyle = '#1d1642'
        c.beginPath()
        c.moveTo(181, 790)
        c.bezierCurveTo(188, 650, 264, 560, 251, 240)
        c.lineTo(269, 240)
        c.bezierCurveTo(287, 458, 255, 612, 225, 790)
        c.fill()
        for (let i = 0; i < 8; i++) {
          c.save()
          if (i % 2) {
            c.translate(520, 0)
            c.scale(-1, 1)
          }
          c.fillStyle = ['#170f34', '#271943', '#170e2e', '#251331'][i >> 1]
          c.translate(260, 240)
          c.rotate(-1.22 + i * 0.246)
          const r = 198 + rand() * 72
          for (let j = 0; j < 19; j++) {
            const u = j / 19,
              ty = r * (u * u - 0.48 * u)
            c.beginPath()
            const bx = r * u
            c.moveTo(bx, ty)
            c.lineTo(bx + r * 0.114, ty + r * (0.19 + 0.17 * sin(u * PI)) * (1.08 - u * 0.83))
            c.lineTo(bx + r * 0.087, ty + r * 0.036)
            c.fill()
          }
          c.beginPath()
          c.moveTo(0, 0)
          c.quadraticCurveTo(r * 0.62, -r * 0.36, r, r * 0.52)
          c.quadraticCurveTo(r * 0.64, -r * 0.24, 0, 0)
          c.fill()
          c.restore()
        }
      })
      for (const [x, z, h] of [
        [-8.31, 1.69, 6.15],
        [-7.84, 0.41, 4.58],
        [-7.59, 9.26, 5.7],
        [5.94, 1.08, 6.24],
      ]) {
        const leaf = plane(x, h * 0.5, z, 0.69 * h, h, palm)
        leaf.rotation.y = x < 0 ? 0.89 : -0.29
        leaf.material.alphaTest = 0.21
      }
      // Drops glint at the edge of each pool of light.
      const rain = keep(new T.BufferGeometry())
      const points = []
      for (let i = 0; i < 540; i++) {
        const x = rand() * 19 - 11,
          y = rand() * 8,
          z = rand() * 8 - 1.63
        points.push(x, y, z, x, y, z)
      }
      rain.setAttribute('position', new T.Float32BufferAttribute(points, 3))
      const weather = { value: 0 }
      scene.add(
        new T.LineSegments(
          rain,
          keep(
            new T.ShaderMaterial({
              uniforms: { t: weather },
              transparent: true,
              depthWrite: false,
              blending: T.AdditiveBlending,
              vertexShader: `uniform float t; varying float strength;
        void main() {
          vec3 drop=position;
          float k=fract(17.32*position.x);
          drop.y=mod(drop.y-t*(4.+5.*k),8.);
          strength=(.25+.75*k)*smoothstep(.12,1.4,drop.y)*smoothstep(.8,3.8,abs(position.x));
          drop.xy+=vec2(-.035,.145)*float(gl_VertexID%2);
          gl_Position=projectionMatrix*modelViewMatrix*vec4(drop,1.);
        }`,
              fragmentShader: `varying float strength;
          void main(){gl_FragColor=vec4(.4,.74,.96,strength*.25);}`,
            })
          )
        )
      )
      const doors = []
      for (const side of [-1, 1]) {
        const arm = put(new T.Group(), side * 1.545, 0, 0.12)
        doors.push(arm)
        const x = -side * 0.768
        const panel = (dx, y, z, w, h, d, c) => beam(x + dx, y, z, w, h, d, c, 0, arm)
        panel(0, 1.435, 0, 1.54, 2.74, 0.075, blue)
        for (let j = -3; j <= 3; j++) panel(j * 0.208, 1.43, 0.051, 0.104, 2.62, 0.07, '#1b6391')
        for (const y of [0.127, 2.74]) panel(0, y, 0.054, 1.51, 0.095, 0.046, rail)
        for (const dx of [-0.636, 0.636]) {
          panel(dx, 1.42, 0.118, 0.061, 2.65, 0.065, '#83abc4')
          panel(dx - 0.026, 1.42, 0.153, 0.011, 2.65, 0.011, '#b9efff')
          for (const y of [0.28, 0.9, 1.97, 2.57]) {
            panel(dx, y, 0.146, 0.128, 0.082, 0.095, '#475978')
            panel(dx, y + 0.025, 0.194, 0.13, 0.018, 0.012, '#c9c0b7')
          }
          panel(dx, 0.9, 0.19, 0.096, 0.139, 0.061, dark)
          panel(dx - Math.sign(dx) * 0.18, 0.92, 0.21, 0.39, 0.045, 0.036, '#ffb358')
        }
        stripe(arm, x, 0.24, 0.143, 1.12, 0.091)
        // Inside faces appear as the doors sweep past 90 degrees.
        for (const offset of [-0.69, 0.69]) panel(offset, 1.39, -0.056, 0.1, 2.71, 0.046, rail)
        for (let r = 0; r < 6; r++) panel(0, 0.16 + r * 0.51, -0.069, 1.42, 0.083, 0.076, rail)
        panel(-0.62 * side, 1.41, -0.118, 0.034, 2.59, 0.027, '#ff9d58')
        for (let r = 0; r < 3; r++)
          panel(0.39 * side, 1.15 + r * 0.17, -0.128, 0.18, 0.095, 0.039, amber)
        const image = surface(512, 640, (c, w, h) => {
          c.fillStyle = grad(c, 0, h, ['#fff0c8', '#ff9764'])
          c.fillRect(0, 0, w, h)
          c.fillStyle = dark
          c.fillRect(9, 10, w - 18, h - 20)
          c.fillStyle = '#ffac67'
          c.font = '900 58px Arial'
          c.textAlign = 'center'
          c.fillText(side === 1 ? 'AUCTION' : 'NEON', 256, 92)
          c.fillStyle = '#fff2ca'
          c.font = 'italic 1000 314px Arial'
          c.fillText(side === 1 ? '23' : 'NH', 243, 408, 455)
          c.fillStyle = '#ff9553'
          c.fillRect(39, 452, 434, 8)
          c.font = '900 51px Arial'
          c.fillText(side === 1 ? 'LOT   /   023' : 'HARBOR', 256, 548)
        })
        plane(x, 1.74, 0.122, 1.024, 1.28, image, arm)
        for (const y of [0.37, 1.29, 2.42])
          panel(0.74 * side, y, 0.071, 0.18, 0.13, 0.096, '#b1a7a1')
      }
      for (let j = 0; j < 2; j++) {
        beam(j ? 1.74 : -1.74, 0.007, 3.38, 0.076, 0.011, 6.6, '#e79a61')
        for (let k = 0; k < 15; k++)
          beam(j ? 1.91 : -1.91, 0.008, 0.48 + 0.42 * k, 0.25, 0.013, 0.18, k % 2 ? dark : amber)
      }
      for (let x = -6; x < 8; x += 0.62) beam(x, 0.008, 6.59, 0.37, 0.01, 0.069, '#ffd3a5')
      for (const x of [-3.3, 3.3]) {
        beam(x, 2.31, -1.2, 0.086, 4.65, 0.1, dark)
        beam(x, 4.67, -1.2, 1.1, 0.29, 0.17, '#382939')
        beam(x, 4.67, -1.1, 0.88, 0.18, 0.04, x < 0 ? '#95f6ff' : '#ffe9a8')
        bloom(x, 4.65, -1, 3.8, 2.1, x < 0 ? '#35c8ff' : '#ff7530', 1.06)
        for (let j = 0; j < 4; j++)
          beam(x, 0.39 + j * 0.22, -1.2, 0.35, 0.218, 0.32, j % 2 ? dark : amber)
      }
      const docket = surface(472, 134, (c, w, h) => {
        c.fillStyle = '#ffeac8'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#201530'
        c.font = '900 51px monospace'
        c.fillText('NHXU 023 408', 18, 62)
        for (let i = 0; i < 112; i++) c.fillRect(10 + 4 * i, 76, 1 + rand() * 2.56, 44)
      })
      plane(-0.77, 0.539, 0.188, 0.854, 0.244, docket, doors[1])
      const stamp = surface(390, 154, (c, w, h) => {
        c.fillStyle = '#202035'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#ff8348'
        c.font = '900 70px Arial'
        c.fillText('SPARES', 24, 84)
        c.font = '900 29px Arial'
        c.fillText('PIER   6      /      AS IS', 27, 130)
      })
      plane(0.77, 0.54, 0.182, 0.78, 0.307, stamp, doors[0])
      const latch = put(new T.Group(), 0, 0.96, 0.43)
      beam(0, 0, 0, 0.52, 0.051, 0.058, '#ff8221', 0, latch)
      beam(0, -0.041, 0, 0.17, 0.25, 0.075, '#a82a1e', 0, latch)
      beam(0, -0.041, 0.042, 0.12, 0.137, 0.012, '#ffd059', 0, latch)
      const cabinLight = bloom(0, 1.27, -0.08, 4, 3, '#ff944e', 0)
      const sign = surface(640, 180, (c, w, h) => {
        c.fillStyle = '#191732'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#71fff5'
        c.fillRect(0, 0, w, 8)
        c.fillRect(0, h - 8, w, 8)
        c.font = '1000 italic 88px Arial'
        c.textAlign = 'center'
        c.fillText('LOT   /   23', 320, 121)
      })
      plane(0, 1.99, -5.72, 2.5, 0.7, sign)
      return (phase, claim, owned, t) => {
        weather.value = t
        const drop = ease(0, 0.16, phase)
        latch.rotation.z = drop * 2.6
        latch.visible = drop < 1
        latch.position.set(drop * 0.5, 0.96 - drop * drop, 0.43 + drop * 0.69)
        const open = ease(0.01, 0.47, phase)
        doors.forEach((arm, i) => {
          const amount = ease(0.035 * i, 0.52 + 0.054 * i, phase)
          arm.rotation.y = (i ? 1 : -1) * (amount * 2.91 + 0.054 * sin(PI * amount))
        })
        const roll = ease(0.272, 0.983, phase)
        cabinLight.material.opacity = 0.38 * sin(PI * open)
        lamp.position.set(-0.82, 2.45, -1.7 + roll * 5.38)
        lamp.intensity = 8 + 9 * sin(PI * claim)
        key.intensity = 0.85 + roll * 1.3
        return {
          x: 0,
          z: mix(-2.53, 3.41, roll),
          yaw: PI,
          drive: 5.94 * roll,
          radius: 7.52 - 1.69 * ease(0.08, 0.36, phase) + 1.75 * roll,
          bearing:
            0.28 -
            0.28 * ease(0.03, 0.39, phase) +
            0.92 * ease(0.46, 1, phase) +
            owned * 0.2 -
            0.27 * sin(PI * claim),
          eye: 1.93 - 0.84 * open + 1.01 * roll - 0.34 * sin(PI * claim),
          focus: mix(1.36, 0.86, roll),
          width: mix(9.26, 9.08, roll) - 1.34 * sin(PI * claim),
          lookZ: mix(0, 3.41, roll),
        }
      }
    }

    function rail() {
      const ink = '#111532',
        frame = '#434675',
        ice = '#6af4ff',
        pink = '#ff5a9d'
      // The depot has an arrival road and a through line. The car occupies
      // its own bay between them, behind the departing train.
      for (let i = 0; i < 2; i++) {
        const z = i ? -7.4 : 3.94
        for (const side of [-1, 1]) {
          beam(0, 0.026, z + side * 0.72, 35, 0.047, 0.115, '#889bd3')
          beam(0, 0.009, z + side * 0.72, 35, 0.017, 0.35, ink)
        }
        for (let j = -22; j < 24; j++) beam(j * 0.68, 0.002, z, 0.15, 0.009, 1.72, '#303050')
        beam(0, 0.012, z + (i ? 1 : -1) * 1.18, 34, 0.021, 0.098, ice)
      }
      // Elevated parallel tracks, cantilevered bridge and contact lines.
      for (let x = -26; x <= 26; x += 6.4) {
        beam(x, -1, -12, 1, 9, 1.9, ink)
        beam(x - 0.49, 2, -10.98, 0.065, 4, 0.038, pink)
        beam(x - 1.03, 3.42, -12, 0.54, 3.34, 1.3, frame, -0.73)
        beam(x + 1.03, 3.42, -12, 0.54, 3.34, 1.3, frame, 0.73)
        beam(x, 6.54, -10.91, 0.15, 4.1, 0.11, ink)
        beam(x, 8.47, -10.8, 0.32, 0.08, 0.14, '#ff996a')
      }
      for (const [y, d, col] of [
        [4.8, 0.7, ink],
        [4.65, 0.044, ice],
        [5.14, 0.073, '#fbd2ed'],
        [7.92, 0.023, ink],
        [8.43, 0.018, ink],
      ])
        beam(0, y, -11.21, 62, d, d > 0.4 ? 2 : 0.13, col)
      for (let i = -4; i < 5; i++) {
        const x = i * 5.6 - 2.8
        beam(x, 3.03, -4.35, 0.29, 6.06, 0.44, ink)
        beam(x, 2.95, -4.12, 0.18, 5.86, 0.047, frame)
        beam(x, 1.82, -4.08, 0.051, 3.64, 0.044, i % 2 ? ice : pink)
        for (const dir of [-1, 1]) {
          beam(x + 0.54 * dir, 4.83, -4.32, 0.18, 2, 0.21, frame, -dir * 0.69)
          beam(x + 0.54 * dir, 4.83, -4.19, 0.041, 2, 0.035, ice, -dir * 0.69)
        }
        beam(x, 0.38, -4.35, 0.65, 0.76, 0.88, '#242746')
        beam(x, 0.76, -4.31, 0.67, 0.063, 0.88, '#e59aff')
        for (const y of [0.46, 1.08]) beam(x, y, -5.03, 5.65, 0.048, 0.08, frame)
        beam(x, 1.11, -5.03, 5.65, 0.021, 0.091, ice)
        beam(x, 5.55, -2.31, 0.082, 0.14, 5.2, '#b0f9ff')
        beam(x, 5.55, -2.31, 0.54, 0.32, 5.78, ink)
        bloom(x, 1.3, -4.03, 1.31, 5.68, i % 2 ? ice : pink, 0.52)
      }
      for (const z of [-4.6, -3.74, -1.27, 0]) {
        beam(0, 5.64, z, 47, 0.3, 0.15, frame)
        beam(0, 5.47, z, 47, 0.06, 0.12, ice)
      }
      for (let i = -11; i <= 11; i++) {
        beam(i * 1.24, 5.82, -2.14, 0.093, 0.29, 5.33, frame)
        for (const z of [-2.78, 2.26])
          beam(i * 1.24, 0.018, z, 0.71, 0.024, 0.062, i % 2 ? ice : '#305589')
      }
      for (const side of [-1, 1]) {
        beam(0, 0.016, side * 1.86, 16, 0.021, 0.086, '#aecbe8')
        for (let i = 0; i < 3; i++) {
          const x = side * (3.46 + i * 0.315)
          beam(x, 0.015, 0.01, 0.094, 0.02, 3.68, i === 2 ? pink : '#e59ff7')
        }
      }

      function train(distant = false) {
        const carriages = put(new T.Group(), 0, 0, 0)
        const metal = '#899cc6',
          body = '#d8e3fa',
          teal = '#276ba3'
        const graphic = surface(2048, 384, (c, w, h) => {
          c.fillStyle = grad(c, 0, h, [ink, '#394c7c', '#c6eafa', '#93acd0'])
          c.fillRect(0, 0, w, h)
          c.fillStyle = grad(c, 20, 273, ['#081535', '#29357b', '#282651', ink])
          c.fillRect(0, 17, w, 235)
          c.fillStyle = ice
          c.fillRect(0, 256, w, 8)
          c.fillStyle = '#0e2947'
          c.fillRect(0, 268, w, 16)
          c.fillStyle = '#cfebff'
          c.fillRect(0, 292, w, 3)
          for (let i = 0; i < 9; i++) {
            const x = 22 + i * 224
            const door = i === 2 || i === 6
            c.save()
            c.beginPath()
            c.roundRect(x, 54, 206, 159, 13)
            c.clip()
            c.fillStyle = grad(c, 58, 206, [ice, '#77bbf2', '#9582bc', teal])
            c.fillRect(x, 54, 206, 159)
            c.fillStyle = '#c6f7ff'
            c.fillRect(x - 4, 67, 216, 7)
            c.fillStyle = '#191d50'
            for (let j = 0; j < 4; j++) {
              c.fillRect(x + 34 + j * 44, 73, 2, 22)
              c.beginPath()
              c.arc(x + 35 + j * 44, 99, 6, 0, PI * 2)
              c.strokeStyle = '#152043'
              c.lineWidth = 3
              c.stroke()
            }
            if (!door)
              for (let j = 0; j < 2; j++) {
                const px = x + 48 + j * 100,
                  py = 111 + rand() * 64
                c.fillStyle = '#303261'
                c.fillRect(px - 22, py + 27, 56, 107)
                disk(c, px + 4, py + 30, 28, '#303261')
                disk(c, px, py, 19, '#24284d')
              }
            for (let j = 0; j < 3; j++) {
              c.fillStyle = '#edffff22'
              c.beginPath()
              c.moveTo(x + j * 78, 55)
              c.lineTo(x + 34 + j * 78, 55)
              c.lineTo(x - 46 + j * 78, 216)
              c.lineTo(x - 78 + j * 78, 216)
              c.fill()
            }
            c.restore()
            if (door) {
              c.fillStyle = '#20294b'
              c.fillRect(x + 100, 21, 9, 359)
              for (const k of [-3, 208]) c.fillRect(x + k, 26, 3, 358)
            }
          }
          c.fillStyle = ink
          c.fillRect(674, 18, 690, 234)
          c.fillStyle = '#fff5e9'
          c.font = 'italic 900 91px Arial'
          c.fillText(distant ? 'LOCAL' : 'LUMEN', 814, 152)
          c.fillStyle = ice
          c.fillText(distant ? '01' : '03', 1170, 152)
          c.font = '700 26px Arial'
          c.fillText(
            distant ? 'GLASS DISTRICT       /       LOCAL' : 'GLASS DISTRICT       /       EXPRESS',
            811,
            202
          )
          c.save()
          c.transform(1, 0, -0.41, 1, 0, 0)
          for (let i = 0; i < 3; i++) c.fillRect(783 + 33 * i, 86, 22, 68)
          c.restore()
          c.fillStyle = '#212747'
          for (let i = 0; i < w; i += 54) c.fillRect(i, 356, 44, 5)
        })
        for (let i = 0; i < 3; i++) {
          const x = i * 11.69
          const part = (y, z, w, h, d, tint) => beam(x, y, z, w, h, d, tint, 0, carriages)
          part(1.59, 0, 11.52, 2.33, 1.97, body)
          part(2.71, 0, 11.21, 0.26, 1.78, metal)
          part(2.94, 0, 7.1, 0.23, 1.13, teal)
          part(0.37, 0, 11.04, 0.49, 1.71, ink)
          part(0.48, 0.98, 11.44, 0.07, 0.11, metal)
          part(0.51, 0.974, 11.39, 0.052, 0.14, ice)
          part(2.72, 0.99, 11.17, 0.038, 0.08, ice)
          plane(x, 1.613, 1.01, 11.52, 2.17, graphic, carriages)
          if (i < 2) beam(x + 5.83, 1.44, 0, 0.28, 1.88, 1.84, ink, 0, carriages)
          for (const d of [-1, 1]) {
            beam(x + d * 4.19, 0.29, 0.79, 1.76, 0.35, 0.29, frame, 0, carriages)
            for (let j = 0; j < 8; j++)
              beam(
                x + d * 4.19 - 0.67 + 0.18 * j,
                0.29,
                0.944,
                0.088,
                0.28,
                0.044,
                ink,
                0,
                carriages
              )
          }
        }
        beam(-5.79, 1.92, 0, 0.12, 1.1, 1.72, ink, 0, carriages)
        for (const z of [-0.81, 0.81]) {
          beam(-5.82, 0.82, z, 0.16, 0.35, 0.25, '#ff813b', 0, carriages)
          bloom(-5.84, 0.8, z, 3.27, 1.65, '#ff4729', 1.25, carriages)
        }
        return carriages
      }
      const express = train()
      const service = train(true)
      service.position.set(-13, 5.11, -12)
      const ticker = surface(1240, 192, (c, w, h) => {
        c.fillStyle = ink
        c.fillRect(0, 0, w, h)
        c.fillStyle = ice
        c.fillRect(0, 0, 208, h)
        c.fillStyle = '#002245'
        c.font = '1000 italic 118px Arial'
        c.fillText('03', 29, 141)
        c.fillStyle = '#ebecff'
        c.font = '1000 italic 92px Arial'
        c.fillText('MERIDIAN BRIDGE', 268, 112)
        c.fillStyle = ice
        c.font = '900 31px Arial'
        c.fillText('GLASS DISTRICT     /     PLATFORM 03', 270, 161)
      })
      for (const x of [0, -16.8, 16.8]) {
        beam(x, 3.45, -4.21, 5.21, 0.92, 0.19, frame)
        plane(x, 3.45, -4.08, 5.1, 0.79, ticker)
        for (const dx of [-1.27, 1.27]) beam(x + dx, 4.62, -4.24, 0.076, 1.57, 0.097, ink)
      }
      const flash = bloom(-1, 1.7, 1.42, 8, 0.32, ice, 0)
      return (phase, claim, owned, t) => {
        const leave = phase ** 1.78
        const pan = ease(0.36, 0.97, phase)
        express.position.set(-11.68 + 53 * leave, 0, 4.02)
        express.visible = phase < 0.82
        // A distant third rail service passes the high deck at a steady pace.
        service.position.x = ((t * 4.7 + 29) % 104) - 58
        flash.material.opacity = 0.4 * (1 - ease(0.66, 0.83, phase)) * ease(0.5, 0.63, phase)
        lamp.position.set(mix(-4, 4, ease(0.51, 0.89, phase)), 1.25, -0.82)
        lamp.intensity = 6 + 28 * flash.material.opacity + 11 * sin(PI * claim)
        key.intensity = 1.2 + pan * 0.97
        return {
          x: 0,
          z: 0,
          yaw: 2.52,
          drive: 0,
          radius: mix(11.7, 8.65, pan) - 1.18 * sin(PI * claim),
          bearing: 0.128 * (1 - pan) - 0.39 * sin(PI * pan) + 0.14 * pan + owned * 0.18,
          eye: 1.74 - 0.71 * sin(PI * pan) + 0.12 * pan - 0.39 * sin(PI * claim),
          focus: mix(1.48, 0.74, pan),
          width: mix(14.72, 11.55, pan) - 1.45 * sin(PI * claim),
          lookZ: 0,
        }
      }
    }

    function bluff() {
      // Reuse the actual striped keeper's station on the headland. This is a
      // local frame of reference and must not change the active road survey.
      const station = new T.Group()
      const sweep = window.CoastBeacon({ scene: station })
      const site = station.children[0]
      site.position.set(0, 0, 0)
      site.rotation.y = -0.51
      station.scale.setScalar(0.154)
      station.traverse((o) => {
        if (o.isMesh) keep(o.geometry)
        if (o.material) keep(o.material)
      })
      put(station, 3.76, 0.48, -16.4)

      // Geometric coastal plantings frame the light before the shutter opens.
      const trees = keep(new T.IcosahedronGeometry(1))
      const leaves = keep(new T.InstancedMesh(trees, keep(new T.MeshBasicMaterial()), 28 * 5))
      scene.add(leaves)
      for (let i = 0; i < 28; i++) {
        const x = (i % 2 ? 1 : -1) * (5.71 + rand() * 8),
          z = rand() * 4 - 8.6
        const h = 1.79 + rand() * 3.8
        beam(x, h * 0.31, z, 0.107, h * 0.66, 0.095, '#391b38')
        for (let j = 0; j < 5; j++) {
          const r = 0.56 - 0.09 * j
          dummy.position.set(x + rand() * 0.1, h * (0.23 + j * 0.156), z)
          dummy.scale.set(r, h * (0.33 - j * 0.04), r * 0.88)
          dummy.rotation.set(0, rand(), rand() * 0.09)
          dummy.updateMatrix()
          leaves.setMatrixAt(i * 5 + j, dummy.matrix)
          leaves.setColorAt(
            i * 5 + j,
            new T.Color(['#4a2543', '#542846', '#622947', '#65304c', '#82384c'][j])
          )
        }
      }
      for (let j = -14; j <= 14; j++) {
        beam(j * 1.17, 0.22, -4.54, 0.125, 0.52, 0.125, '#663b49')
        beam(j * 1.17, 0.54, -4.54, 0.131, 0.09, 0.132, '#ffa357')
        if (j % 3 === 0) beam(j * 1.17, 0.54, -4.45, 0.092, 0.073, 0.037, '#fff3c0')
      }
      beam(0, 0.365, -4.59, 35, 0.16, 0.078, '#7d4d50')
      beam(0, 0.462, -4.59, 35, 0.036, 0.112, '#ffc87d')
      for (let i = 0; i < 2; i++) {
        beam(0, 0.007, -3.51 + i * 0.145, 34, 0.01, 0.055, '#ffa562')
        beam(0, 0.007, 2.19 + i * 0.179, 34, 0.01, 0.086, '#f9bc74')
      }
      for (let j = -8; j <= 8; j++) beam(j * 2.3, 0.008, 4.73, 1.1, 0.014, 0.112, '#fbc8a6')
      const sun = put(
        new T.Mesh(
          keep(new T.CircleGeometry(2.97, 80)),
          keep(new T.MeshBasicMaterial({ color: '#fffdd7' }))
        ),
        -8.25,
        4.85,
        -34
      )
      const ring = bloom(-8.25, 4.85, -33.8, 23, 23, '#ffc25b', 1.46)
      const streak = bloom(-8.25, 4.85, -33.8, 47, 1.26, '#ffc25b', 1.46)
      const sunPath = bloom(-5.35, 0.04, -14, 4.1, 1.37, '#ffdf78', 0.86)
      sunPath.scale.x = 8.26
      const veil = put(
        new T.Mesh(
          keep(new T.PlaneGeometry(92, 44)),
          keep(
            new T.MeshBasicMaterial({
              color: '#121445',
              transparent: true,
              opacity: 0,
              depthWrite: false,
            })
          )
        ),
        0,
        12,
        -10.74
      )
      const wings = keep(new T.BufferGeometry())
      const gulls = new T.BufferAttribute(new Float32Array(8 * 4 * 9), 3).setUsage(
        T.DynamicDrawUsage
      )
      wings.setAttribute('position', gulls)
      const flock = put(
        new T.Mesh(wings, keep(new T.MeshBasicMaterial({ color: '#632f53', side: T.DoubleSide }))),
        0,
        0,
        0
      )
      flock.frustumCulled = false
      // A counterweighted barrier marks the last departure before sunrise.
      const gate = put(new T.Group(), -2.5, 0.96, 8.6)
      beam(2.52, 0, 0, 5.21, 0.192, 0.15, '#e85741', 0, gate)
      for (let j = 0; j < 11; j++)
        beam(0.14 + j * 0.46, 0, 0.079, 0.19, 0.197, 0.023, '#ffe4b1', -0.26, gate)
      beam(-2.5, 0.57, 8.6, 0.52, 1.17, 0.58, '#462034')
      beam(-2.5, 0.82, 8.6, 0.41, 0.69, 0.71, '#f09455')
      beam(-2.5, 1.27, 8.6, 0.34, 0.17, 0.34, '#ff572e')
      const signal = bloom(-2.5, 1.32, 8.6, 2, 2, '#ff612a', 0.8)
      const sign = surface(1040, 280, (c, w, h) => {
        c.fillStyle = '#ffae64'
        c.fillRect(0, 0, w, h)
        c.fillStyle = '#28182e'
        c.fillRect(8, 8, w - 16, h - 16)
        c.fillStyle = '#ffe2b5'
        c.font = 'italic 1000 121px Arial'
        c.textAlign = 'center'
        c.fillText('SUNBREAK', 520, 150)
        c.fillStyle = '#ff9b64'
        c.font = '900 42px Arial'
        c.fillText('LIGHTHOUSE     /     EAST ROAD', 520, 221)
      })
      plane(2.51, 0, 0.135, 2.27, 0.615, sign, gate)
      const rays = bloom(0, 0.32, 2.5, 9, 0.5, '#ffbf6f', 0)
      return (phase, claim, owned, t) => {
        const lift = ease(0.016, 0.438, phase)
        gate.rotation.z = lift * 1.43
        signal.material.opacity = (1 - lift) * (0.8 + 0.2 * sin(t * 7.3))
        const rise = ease(0.1, 0.958, phase)
        const approach = ease(0.055, 1, phase)
        sun.position.y = -2.4 + 8.12 * rise
        ring.position.y = streak.position.y = sun.position.y
        ring.material.opacity = 0.25 + 1.06 * rise
        streak.material.opacity = 0.2 + 0.92 * sin(rise * 2.39)
        veil.material.opacity = 0.74 * (1 - rise)
        sunPath.material.opacity = 0.15 + rise * 0.58
        ambient.intensity = 0.05 + rise * 1.16
        lamp.position.set(-2 + 5.89 * rise, 1.85, 0.26)
        lamp.intensity = rise * 3 + sin(PI * claim) * 15
        key.intensity = 0.02 + rise * 1.34
        rays.material.opacity = 0.33 * sin(rise * PI)
        sweep(2880, t, t === 0, rise)
        let v = 0
        for (let i = 0; i < 8; i++) {
          const x = ((t * 0.86 + 19) % 66) - 27 - i * 0.82
          const y = 4.42 + 0.46 * sin(i * 1.26 + t * 0.33) - x * 0.08
          const z = -22.35 + 3 * sin(i * 1.37)
          for (const k of [-1, 1]) {
            const beat = sin(t * 5 + i * 1.09) * 0.15
            const apex = y + beat + 0.12
            gulls.setXYZ(v++, x, y, z - 0.14)
            gulls.setXYZ(v++, x + k * 0.25, apex, z)
            gulls.setXYZ(v++, x, y, z + 0.18)
            gulls.setXYZ(v++, x + k * 0.25, apex, z)
            gulls.setXYZ(v++, x + k * 0.56, apex - 0.1 + beat, z + 0.075)
            gulls.setXYZ(v++, x, y, z + 0.18)
          }
        }
        gulls.needsUpdate = true
        return {
          x: 0,
          z: 0,
          yaw: 2.41,
          drive: 0,
          radius: mix(14.85, 8.9, approach) - 1.03 * sin(PI * claim),
          bearing: -0.156 * sin(PI * approach) + 0.063 * approach + owned * 0.079,
          eye: 1.29 - 0.5 * sin(PI * approach) + 0.47 * approach - 0.49 * sin(PI * claim),
          focus: mix(1.01, 0.762, approach),
          width: mix(14.84, 10.64, approach) - 0.86 * sin(PI * claim),
          lookZ: 0,
        }
      }
    }

    const update = dock ? harbor() : coast ? bluff() : rail()
    build()
    function set(model) {
      car.configure(model.id, model.paint, undefined, model.plate, model.style)
      car.group.traverse((o) => {
        if (o.isMesh && o.material.map === INK.shine) o.visible = false
      })
      dirty = true
    }
    function frame(renderer, calm, w, h) {
      const phase = shot === 'closed' ? 0 : shot === 'reveal' && !calm ? min(age / 2.5, 1) : 1
      const owned = shot === 'owned' || shot === 'claim'
      const claim = shot === 'claim' && !calm ? min(age / 2, 1) : 1
      const pose = update(phase, claim, owned ? ease(0, 1, claim) : 0, calm ? 0 : time)
      const { x, z, yaw, drive, radius, bearing, eye, focus, width, lookZ } = pose
      car.set({ s: drive, lane: 0, x: 0, speed: 0 }, 0)
      car.group.position.set(x, 0.013, z)
      car.group.rotation.set(0, yaw, 0)
      const portrait = h > w
      const aspect = w / h
      const compact = w <= 1040
      const span =
        width * (portrait ? max(0.652, aspect * 1.14) : max(compact ? 1.05 : 1, 0.478 * aspect))
      camera.fov = (360 / PI) * atan(span / (2 * aspect * radius))
      camera.position.set(x + sin(bearing) * radius, eye, lookZ + cos(bearing) * radius)
      camera.lookAt(x, focus, lookZ)
      // Hide the menu-side bias during the two full-frame moving shots.
      const cut = shot === 'reveal' ? phase : shot === 'claim' ? claim : 1
      const sweep = ease(0, 0.36, cut) * (1 - ease(0.6, 1, cut))
      const ox = portrait ? 0 : mix(compact ? -0.232 : -0.202, -0.017, sweep) * w,
        oy = portrait ? mix(coast ? 0.224 : 0.256, 0.066, sweep) * h : (-0.061 + 0.032 * sweep) * h
      camera.setViewOffset(w, h, ox, oy, w, h)
      // A second view through the floor is cached until a camera or body moves.
      const current = [w, h, phase, claim, owned].join('/')
      if (dirty || current !== previous) {
        reflected.copy(camera)
        reflected.position.y = -eye
        reflected.lookAt(x, -focus, lookZ)
        reflected.setViewOffset(w, h, ox, -oy, w, h)
        mirror.setSize(Math.round(536 * min(1, aspect)), Math.round(536 * min(1, 1 / aspect)))
        const target = renderer.getRenderTarget()
        try {
          deck.visible = false
          renderer.setRenderTarget(mirror)
          renderer.render(scene, reflected)
        } finally {
          deck.visible = true
          renderer.setRenderTarget(target)
        }
        previous = current
        dirty = false
      }
      renderer.render(scene, camera)
    }
    function dispose() {
      car.dispose()
      for (const item of resources) item.dispose()
      resources.clear()
    }
    return { id, set, frame, dispose }
  }

  return {
    set(model, view = 'open') {
      if (setPiece?.id !== model.id) {
        setPiece?.dispose()
        setPiece = make(model.id)
        shot = null
        time = 0
      }
      if (shot !== view) age = 0
      shot = view
      setPiece.set(model)
    },
    frame(renderer, delta, calm, w, h) {
      if (!setPiece || w <= 0 || h <= 0) return
      age += delta
      if (!calm) time += delta
      setPiece.frame(renderer, calm, w, h)
    },
    dispose() {
      setPiece?.dispose()
      setPiece = null
    },
  }
}
