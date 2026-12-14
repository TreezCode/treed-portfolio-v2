// A cut brass key and a two-sided enamel badge, scaled to a four-unit
// studio portrait. Bake the small parts together once when the case opens.
window.SocietyKey = function SocietyKey({
  model = 'TR33Z',
  plate = '',
  paint = '#ff5827',
  bay = 0,
} = {}) {
  const T = THREE
  const { cos, sin, PI } = Math,
    tau = 2 * PI
  const name = String(model)
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, '')
    .slice(0, 12)
  const badge =
    String(plate)
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '')
      .slice(0, 7) || name.slice(0, 7)
  const lacquer = new T.Color(paint).convertLinearToSRGB()
  const group = new T.Group()
  group.name = 'First Keys'
  const brass = 0,
    grip = 1,
    front = 2,
    back = 3,
    flute = 4,
    hardware = 5
  const pos = [],
    normal = [],
    part = [],
    uv = [],
    ix = []
  const point = new T.Vector3(),
    n = new T.Vector3()
  const matrix = new T.Matrix4()
  function assembly(x, y, z, spin, yaw) {
    matrix.makeRotationFromEuler(new T.Euler(0, yaw, spin, 'ZXY'))
    matrix.setPosition(x, y, z)
  }
  function add(g, id = brass) {
    const start = pos.length / 3,
      { position: p, normal: ns } = g.attributes
    for (let i = 0; i < p.count; i++) {
      point.fromBufferAttribute(p, i)
      uv.push(
        (point.x * (id === back ? -1 : 1) + 66 + (id === back ? 132 : 0)) / 264,
        (point.y + 190) / 218
      )
      point.applyMatrix4(matrix)
      pos.push(point.x, point.y, point.z)
      n.fromBufferAttribute(ns, i).transformDirection(matrix)
      normal.push(n.x, n.y, n.z)
      part.push(id)
    }
    if (g.index) for (const i of g.index.array) ix.push(start + i)
    else for (let i = 0; i < p.count; i++) ix.push(start + i)
    g.dispose()
  }
  const outline = (points) => new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  function cast(shape, depth, bevel, center = 0, id = brass) {
    const g = new T.ExtrudeGeometry(shape, {
      depth,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 3,
      curveSegments: 8,
    })
    add(g.translate(0, 0, center - depth * 0.5), id)
  }
  function wire(fn, radius, steps = 64, id = hardware) {
    const curve = new T.Curve()
    curve.getPoint = (s) => new T.Vector3(...fn(s))
    add(new T.TubeGeometry(curve, steps, radius, 9, false), id)
  }
  function rivet(x, y, z, r) {
    add(new T.SphereGeometry(r, 16, 10).scale(1, 1, 0.68).translate(x, y, z), hardware)
  }
  // Wind the split ring twice and cap both cuts.
  const ring = (t) => {
    const radius = 55 + 2.4 * t
    const theta = 1.08 + tau * 1.93 * t
    return [radius * cos(theta), radius * sin(theta), 11 * t - 5.5]
  }
  wire(ring, 2.78, 176)
  for (const t of [0, 1]) rivet(...ring(t), 2.78)
  for (const sign of [-1, 1]) {
    const z = sign * 9
    wire(
      (t) => [sign * 26 + 1.4 * cos(t * tau), -61 + 22 * sin(t * tau), z / 2 + 16 * cos(t * tau)],
      2.3,
      48
    )
  }

  // The key bow has a through-slot, an inset painted grip and a swaged pin.
  assembly(-26, -82, -9, -0.395, -0.07)
  function bow(d) {
    const s = new T.Shape()
    s.moveTo(-46 + d, 5)
    s.bezierCurveTo(-46 + d, 22 - d, 46 - d, 22 - d, 46 - d, 5)
    s.lineTo(37 - d, -65 + d)
    s.lineTo(20 - d * 0.52, -88 + d)
    s.lineTo(-20 + d * 0.52, -88 + d)
    s.lineTo(-37 + d, -65 + d)
    s.closePath()
    const h = new T.Path()
    const r = d ? 8.7 : 5.6
    h.absarc(-13, 0, r, PI / 2, (3 * PI) / 2, false)
    h.absarc(13, 0, r, -PI / 2, PI / 2, false)
    h.closePath()
    s.holes.push(h)
    return s
  }
  cast(bow(0), 9, 1.65)
  cast(bow(3.9), 12.45, 1.27, 0, grip)
  cast(
    outline([
      [-15, -83],
      [15, -83],
      [15, -103],
      [11, -107],
      [11, -121],
      [4, -131],
      [11, -138],
      [11, -164],
      [3, -174],
      [10, -182],
      [10, -195],
      [3, -200],
      [10, -207],
      [10, -229],
      [0, -241],
      [-12, -229],
      [-12, -109],
      [-15, -105],
    ]),
    5.7,
    1.35
  )
  for (const k of [-1, 1]) {
    cast(
      outline([
        [-7, -105],
        [-3, -105],
        [-3, -233],
        [-7, -229],
      ]),
      0.1,
      0.26,
      k * 4.2,
      flute
    )
    cast(
      outline([
        [-9, -103],
        [-8, -103],
        [-8, -227],
        [-9, -226],
      ]),
      0.2,
      0.27,
      k * 4.28
    )
    cast(
      outline([
        [-1, -104],
        [1, -104],
        [1, -236],
        [-1, -235],
      ]),
      0.12,
      0.26,
      k * 4.26
    )
    cast(
      outline([
        [-16, -91],
        [16, -91],
        [16, -100],
        [-16, -100],
      ]),
      0.55,
      0.72,
      k * 4.5
    )
    for (let i = -1; i <= 1; i++) {
      const x = 14 * i
      cast(
        outline([
          [x - 13, -55],
          [x - 4, -55],
          [x + 13, -23],
          [x + 4, -23],
        ]),
        0.82,
        0.52,
        k * 8.04
      )
    }
    for (let i = 0; i < 3; i++) {
      const y = -59 - i * 3
      cast(
        outline([
          [-13, y],
          [13, y],
          [13, y - 1],
          [-13, y - 1],
        ]),
        0.17,
        0.12,
        k * 7.59,
        flute
      )
    }
    rivet(0, -72, k * 7.5, 4.07)
    for (const side of [-1, 1]) wire((t) => [side * (39.5 - 8.7 * t), 4 - 66 * t, k * 7.55], 0.4, 2)
  }

  // The fob hangs on a separate jump ring so the blade and badge can overlap.
  assembly(26, -82, 9, 0.267, 0.047)
  function lozenge(inset, radius) {
    const shape = new T.Shape(),
      a = 60 - inset,
      t = 21 - inset,
      b = -181 + inset
    shape.moveTo(0, t)
    shape.quadraticCurveTo(8, t, 13, t - 10)
    shape.lineTo(a - 3, -68)
    shape.quadraticCurveTo(a + 3, -80, a - 3, -92)
    shape.lineTo(13, b + 10)
    shape.quadraticCurveTo(0, b - 10, -13, b + 10)
    shape.lineTo(-a + 3, -92)
    shape.quadraticCurveTo(-a - 3, -80, -a + 3, -68)
    shape.lineTo(-13, t - 10)
    shape.quadraticCurveTo(-8, t, 0, t)
    const h = new T.Path()
    h.absarc(0, 0, radius, 0, tau, false)
    shape.holes.push(h)
    return shape
  }
  cast(lozenge(0, 7.6), 6.4, 1.86)
  cast(lozenge(3.7, 10.7), 0.7, 0.65, 5.36, front)
  cast(lozenge(3.7, 10.7), 0.7, 0.65, -5.36, back)
  for (const side of [-1, 1]) {
    add(new T.TorusGeometry(8.1, 1.66, 10, 36).translate(0, 0, 5.59 * side), hardware)
    const star = outline([
      [0, -145],
      [1.8, -152],
      [7, -154],
      [1.8, -156],
      [0, -163],
      [-1.8, -156],
      [-7, -154],
      [-1.8, -152],
    ])
    cast(star, 0.23, 0.34, side * 6.53)
    rivet(0, -154, side * 6.86, 1.66)
    for (const k of [-1, 1]) rivet(49 * k, -80, side * 6.52, 1.48)
  }
  // The personalized lettering and reverse stamping share one tiny atlas.
  const enamel = INK.surface(1024, 848, (c, w, h) => {
    const gold = '#ffda88',
      ivory = '#fff3cd'
    for (let i = 0; i < 2; i++) {
      c.save()
      c.translate(w * (0.25 + i * 0.5), (28 * h) / 218)
      c.scale(w / 264, h / 218)
      c.fillStyle = INK.grad(c, -22, 182, ['#224b63', '#164661', '#0c253c', '#143343', '#245970'])
      c.fillRect(-66, -28, 132, 218)
      c.lineJoin = 'round'
      const line = (pts, tone, width = 1, fill) => {
        c.beginPath()
        for (const [x, y] of pts) c.lineTo(x, y)
        if (fill) {
          c.fillStyle = fill
          c.fill()
        }
        c.strokeStyle = tone
        c.lineWidth = width
        c.stroke()
      }
      const label = (txt, y, font, span, color = ivory) => {
        c.textAlign = 'center'
        c.font = font
        c.fillStyle = '#07111c'
        c.fillText(txt, 0, y + 0.87, span)
        c.fillStyle = color
        c.fillText(txt, 0, y, span)
      }
      for (const k of [-1, 1]) {
        line(
          [
            [10 * k, 12],
            [51 * k, 70],
            [52 * k, 75],
          ],
          gold,
          0.76
        )
        line(
          [
            [52 * k, 85],
            [51 * k, 90],
            [9 * k, 158],
          ],
          gold,
          0.76
        )
      }
      c.save()
      c.translate(0, 27)
      line(
        [
          [0, -6],
          [1.2, -1.3],
          [5, 0],
          [1.2, 1.3],
          [0, 6],
          [-1.2, 1.3],
          [-5, 0],
          [-1.2, -1.3],
          [0, -6],
        ],
        ivory,
        0.45,
        ivory
      )
      c.restore()
      if (bay) {
        const ink = ['', '#ff9c4c', '#72fadf', '#b399fe', '#ffe794'][bay - 1]
        label('B A Y', 55, 'bold 11px Arial', 45, ink)
        label('0' + bay, 96, 'italic 1000 47px Arial', 72)
        line(
          [
            [-28, 103],
            [28, 103],
          ],
          ink,
          1
        )
        label(name, 119, '900 12px Arial', 51, ink)
      } else if (i === 0) {
        INK.disk(c, 0, 62, 20, INK.grad(c, 42, 73, ['#fff3bc', '#ffb350', '#f4653a']))
        line(
          [
            [-41, 79],
            [-19, 59],
            [-8, 68],
            [10, 47],
            [40, 79],
            [-41, 79],
          ],
          gold,
          1.6,
          '#102738'
        )
        line(
          [
            [-10, 69],
            [10, 47],
            [2, 65],
            [0, 61],
          ],
          ivory,
          0.65,
          ivory
        )
        line(
          [
            [-39, 78],
            [-19, 59],
            [-23, 70],
            [-25, 67],
          ],
          gold,
          0.64,
          gold
        )
        line(
          [
            [11, 50],
            [28, 78],
            [38, 78],
          ],
          gold,
          0.65,
          '#df8540'
        )
        for (let j = 0; j < 3; j++)
          line(
            [
              [-38 + j * 6, 84 + j * 4.1],
              [38 - j * 6, 84 + j * 4.1],
            ],
            gold,
            1.52
          )
        label(name, 110, '900 15px Arial', 66)
        label(
          badge === name.slice(0, 7) ? 'M / C' : badge,
          124,
          'bold 10px Consolas, monospace',
          43,
          gold
        )
      } else {
        label('M/C', 87, 'bold 35px Georgia,serif', 78)
        label('FIRST KEYS', 108, 'bold 10px Arial', 62, gold)
        label(badge, 123, 'bold 10px Consolas, monospace', 43)
        for (let j = 0; j < 3; j++) {
          c.save()
          c.translate(j * 7 - 7, 49)
          line(
            [
              [-1, -7],
              [4, -7],
              [-2, 6],
              [-7, 6],
            ],
            gold,
            0.28,
            gold
          )
          c.restore()
        }
        line(
          [
            [-35, 94],
            [35, 94],
          ],
          gold,
          1
        )
      }
      c.restore()
    }
  })
  const mesh = new T.BufferGeometry()
  mesh.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  mesh.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  mesh.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  mesh.setAttribute('finish', new T.Float32BufferAttribute(part, 1))
  mesh.setIndex(ix)
  mesh.computeBoundingBox()
  const center = mesh.boundingBox.getCenter(new T.Vector3())
  const scale = 4 / (mesh.boundingBox.max.y - mesh.boundingBox.min.y)
  mesh.translate(-center.x, -center.y, -center.z)
  mesh.scale(scale, scale, scale)
  // A pair of soft boxes, a blue garage window and the low strip of sunset.
  // View-relative highlights slide across the bevel as the owner turns the key.
  const metal = new T.ShaderMaterial({
    uniforms: { paint: { value: lacquer }, badgeMap: { value: enamel } },
    vertexShader: `
      attribute float finish;
      varying float layer;
      varying vec3 normalEye,eye,local;
      varying vec2 address;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        normalEye=normalMatrix*normal;
        eye=-v.xyz;
        local=position;
        layer=finish;
        address=uv;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: `
      uniform sampler2D badgeMap;
      uniform vec3 paint;
      varying float layer;
      varying vec3 normalEye,eye,local;
      varying vec2 address;
      float grit(vec2 p){
        vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
        v+=dot(v,v.yzx+33.33);
        return fract((v.x+v.y)*v.z);
      }
      void main(){
        vec3 N=normalize(normalEye),V=normalize(eye);
        vec3 r=reflect(-V,N);
        vec2 q=local.xy;
        float grainWeight=1.-smoothstep(.002,.009,length(fwidth(q)));
        float worn=mix(.5,grit(floor((q+local.z*.29)*390.)),grainWeight);
        float brush=mix(.5,grit(floor(q*vec2(17.,500.))),grainWeight);
        float key=r.x*.745+r.y*.63+.19*q.x+.066*q.y;
        float fade=1.-smoothstep(.04,.26,fwidth(key));
        float tilt=(.255*sin(key*16.+.86)+.16*cos(key*30.+2.64))*fade;
        float pool=exp(-7.*abs(key-.075));
        float sharp=exp(-64.*abs(key+.16))+.75*exp(-38.*abs(key-.29));
        float side=smoothstep(.69,.94,abs(r.x))*.66;
        float gleam=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float shade=clamp(.5+tilt+pool*.42+sharp*.5+side+gleam-.14*(1.-N.z),0.,1.);
        if(layer>4.5){
          float sky=dot(N,normalize(vec3(-.42,.82,.29)));
          float streak=dot(r,normalize(vec3(.22,.78,.49)));
          float highlight=pow(max(0.,streak),5.);
          float caustic=exp(-6.*abs(q.x-.28*q.y+.11));
          shade=clamp(.47+.32*sky+.45*highlight+.52*caustic+.26*gleam+
            .29*smoothstep(.68,.92,-r.x)-.17*smoothstep(.41,.87,r.x),0.,1.);
        }
        vec3 color=mix(vec3(.26,.097,.045),vec3(1.,.68,.25),smoothstep(0.,.74,shade));
        color=mix(color,vec3(1.,.97,.79),smoothstep(.65,1.,shade));
        color+=.076*(worn-.54)+.052*(brush-.5);
        if(layer>.5 && layer<1.5){
          float edge=(.61+.33*smoothstep(-.32,.85,q.y));
          color=paint*(.28+.43*shade+.14*N.y)*edge+.1*pool+.16*sharp+gleam*.46+.041*(worn-.4);
        }
        if(layer>1.5 && layer<3.5){
          vec3 ink=texture2D(badgeMap,address).rgb;
          color=pow(max(ink,vec3(.0)),vec3(.45455))*(.82+.18*shade);
          float edge=abs(address.x-(layer<2.5?.25:.75))/.22+abs(address.y-.5)/.475;
          float glaze=smoothstep(.87,1.09,edge)*smoothstep(-.08,.65,r.y+.34);
          color+=vec3(.68,.94,1.)*(.082*pool+.082*sharp+.081*side+gleam*.44+.13*glaze)+.032*(worn-.5);
        }
        if(layer>3.5 && layer<4.5)color*=vec3(.49,.39,.31);
        gl_FragColor=vec4(color,1.);
      }`,
  })
  group.add(new T.Mesh(mesh, metal))
  group.userData.dispose = () => {
    enamel.dispose()
    metal.dispose()
    mesh.dispose()
  }
  return group
}
