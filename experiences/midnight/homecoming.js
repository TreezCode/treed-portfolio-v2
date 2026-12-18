// The cut from the driver inside the bay to the car waiting in the street
// uses the same garage, door and lens marks as First Night. Dialogue waits
// for the driver. No timer can accept a choice, award money or finish a race.
window.Homecoming = function ({
  scene,
  overlook,
  camera,
  renderer,
  workshop,
  car,
  rival,
  sound,
  rev,
  remember,
  leave,
}) {
  const T = THREE,
    ui = document.getElementById('society')
  const { PI, sin, exp } = Math
  const { clamp, mix } = Pass
  const smooth = (n) => {
    const k = clamp(n)
    return k * k * (3 - 2 * k)
  }
  const brass = new T.Scene()
  const lens = new T.PerspectiveCamera(22, 1, 0.1, 60)
  lens.position.z = 11.6
  const glow = new T.Group()
  scene.add(glow)
  for (const side of [-1, 1]) {
    const flare = new T.Sprite(
      new T.SpriteMaterial({
        map: INK.glow,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color: '#ffe2a8',
      })
    )
    flare.scale.set(4.5, 1.48, 1)
    flare.position.set(0.76 * side, 0.56, -2.25)
    glow.add(flare)
  }
  const spill = new T.PointLight('#ffebb1', 0, 8, 1.65)
  spill.position.set(0, 0.8, -2.9)
  glow.add(spill)
  const still = Pass.spawn()
  still.x = 0
  let savedFog,
    driver,
    h,
    first,
    model,
    act,
    age = 0,
    t = 0,
    calm = false,
    answer,
    welcome,
    token,
    flipped = false,
    yaw = 0,
    staged = '',
    snapshot,
    backdrop,
    echo = false
  const sceneCar = (target, config, plate) =>
    target.configure(
      config.id,
      config.paint,
      target === rival ? { paint: config.paint, name: plate || config.plate } : null,
      plate || config.plate,
      target === car ? { ...config.style, number: driver.identity?.number } : config.style
    )
  function park(target, x, z, angle, stage = false, revving = false, metres = 0) {
    const y = stage && z < -5 ? -0.079 : 0
    const vibration = age - (revving || 0)
    const wobble =
      revving !== false && vibration >= 0 && !calm
        ? sin(vibration * 36) * exp(-2.8 * vibration) * 0.021
        : 0
    target.group.visible = true
    still.s = metres
    target.set(still, t, false)
    if (stage) target.group.position.copy(workshop.point(x, y, z))
    else target.group.position.set(x, y, z)
    target.group.rotation.set(
      wobble,
      angle + (stage ? workshop.group.rotation.y : 0),
      wobble * 0.5,
      'YXZ'
    )
  }
  function aim(eye, at, fov, offset) {
    camera.clearViewOffset()
    camera.position.copy(eye)
    camera.lookAt(at)
    camera.fov = fov
    const { clientWidth: w, clientHeight: h } = renderer.domElement
    camera.setViewOffset(w, h, 0, offset * h, w, h)
    camera.updateProjectionMatrix()
  }
  const carDetails = {
    tr33z: 'Does the passenger window still stick? Mine too.',
    kestrel: 'Did Pip tell you who used to deliver flowers in one of these? I did.',
    hammer: 'Remember when I heard yours two streets over? Now there are two of us.',
  }
  const buttons = (choices) =>
    '<div class="buttons">' +
    choices
      .map(
        ([action, label], i) =>
          '<button type="button" class="' +
          (i === 0 ? 'go' : '') +
          '" data-story="' +
          action +
          '">' +
          label +
          '</button>'
      )
      .join('') +
    '</div>'
  const signals = [
    ['lights', 'Flash twice'],
    ['rev', 'Rev the engine'],
  ]
  function caption(where, who, line, choices, other = '') {
    return (
      '<div class="place">' +
      where +
      '</div>' +
      other +
      '<div class="dialogue"><div aria-live="polite"><b>' +
      who +
      '</b><p>' +
      line +
      '</p></div>' +
      buttons(choices) +
      '</div>'
    )
  }
  function detail(label, value) {
    return '<div><dt>' + label + '</dt><dd>' + value + '</dd></div>'
  }
  function gift(credits) {
    const carName = Club.getCar(driver.starter).name
    const rows =
      detail(
        'First car',
        carName + (carName.toUpperCase() === first.plate ? '' : ' · ' + first.plate)
      ) +
      (h.first ? detail('First run', Society.clock(h.first.time)) : '') +
      (h.finish ? detail('First Keys', Society.clock(h.finish)) : '') +
      detail('Cups won', '5 / 5') +
      detail('Partners', driver.contracts.length + ' / 5')
    const menu = credits
      ? [
          ...(h.first ? [['memory', 'Race your first night']] : []),
          ['race', 'Race Astra again'],
          ['out', 'Garage'],
        ]
      : [['bay', 'Answer Pip']]
    return (
      '<div class="place">' +
      (credits ? 'Sable Pass &nbsp; / &nbsp; First Keys' : 'Bay 01 &nbsp; / &nbsp; Spare key') +
      '</div>' +
      '<button data-story="flip" class="keyTurn" aria-label="Turn the key over"><span>↻ &nbsp; Turn key</span></button>' +
      '<div class="presentation">' +
      (credits
        ? '<div class="overline">Treehouse Arcade</div><h2>Midnight<br><em>Society</em></h2>' +
          '<p>For everyone who waited for us.</p><dl>' +
          rows +
          '</dl>' +
          '<div class="credits"><b>Joey Kubalak</b> &nbsp; Game direction<br><b>Joey &amp; Astra</b> &nbsp; Design and development</div>' +
          (h.first
            ? '<p class="tapeNote">Pip kept your first run in the ' +
              Club.getCar(h.first.id).name +
              '. You can drive beside it.</p>'
            : '')
        : '<div class="overline">Astra</div><h2>One more<br><em>key.</em></h2><p>It opens the bay. Pip had it cut the night you bought the ' +
          carName +
          '.</p><p>One rule in the Midnight Society. When the radio crackles at three past midnight, you answer.</p>') +
      buttons(menu) +
      '</div>'
    )
  }
  function page() {
    const memory =
      driver.greeting === 'lights'
        ? 'Two flashes. I promised I’d remember.'
        : driver.greeting === 'rev'
          ? 'I’d know that engine anywhere.'
          : 'Pip heard you coming up the pass.'
    switch (act) {
      case 'invitation':
        return caption(
          'Sable overlook &nbsp; / &nbsp; Midnight cup',
          'Astra',
          Society.invitation(h),
          [['photo', 'Ask about the photo']]
        )
      case 'photo':
        return caption(
          'Bay 01 &nbsp; / &nbsp; From Pip’s workbench',
          'Astra',
          'That’s me. Forty minutes with the engine running. I was scared to pull out. Then somebody flashed twice from the street.',
          [['bet', 'Who was it?']],
          '<figure class="print"><img alt="Astra’s first blue coupe in the rented bay, still on learner plates."><figcaption>Bay 01 &nbsp; / &nbsp; Astra’s first night</figcaption></figure>'
        )
      case 'bet':
        return caption(
          'Sable overlook &nbsp; / &nbsp; Channel 01',
          'Astra',
          'Pip. He let me win the first bend. Never gave me another inch. Tonight he bet me twenty you’d take the cup and go home.',
          [['reveal', 'What did you bet?']]
        )
      case 'reveal':
        return caption(
          'Pip’s workshop &nbsp; / &nbsp; Bay 01',
          'Astra',
          'I bet you’d come back for the ' + model + '. ' + carDetails[driver.starter],
          driver.greeting === 'rev' ? [signals[1], signals[0]] : signals
        )
      case 'answer':
        return caption(
          'First Keys &nbsp; / &nbsp; Sable Pass',
          'Astra',
          (answer === driver.greeting
            ? memory
            : driver.greeting === 'lights'
              ? 'Two flashes last time. I remember.'
              : driver.greeting === 'rev'
                ? 'Last time you shook Pip’s windows.'
                : 'There you are.') + ' Two stock cars. I’ll take Service. You pick your line.',
          [
            ['race', 'Race Astra'],
            ['out', 'Later'],
          ]
        )
      case 'ending':
        return caption(
          'Sable overlook &nbsp; / &nbsp; First Keys',
          'Astra',
          (h.finish ? Society.clock(h.finish) + ' in the ' + model + '. ' : '') +
            'I don’t think I’ve ever been this happy to see somebody else’s taillights.',
          [
            ['key', 'Take the key'],
            ['print', 'Save our photo'],
          ]
        )
      case 'key':
        return gift(false)
      case 'bay':
        return caption(
          '00:03 &nbsp; / &nbsp; Bay 01',
          'Pip',
          'New driver. Bought their first car tonight. Been sitting in there for forty minutes.',
          h.answer === 'rev' ? [signals[1], signals[0]] : signals
        )
      case 'return':
        return caption(
          '00:03 &nbsp; / &nbsp; Outside Bay 01',
          'Pip',
          (welcome === 'lights' ? 'Two flashes back.' : 'Hear that? They’re revving back.') +
            ' Guess I owe Astra twenty.',
          [['reply', 'Open the radio']]
        )
      case 'reply':
        return caption(
          'Channel 01 &nbsp; / &nbsp; Incoming',
          'Astra',
          'Put it in their tank, Pip.' + '<br>And hey, let them have the first bend.',
          [['credits', 'Leave the light on']]
        )
      case 'credits':
        return gift(true)
    }
  }
  function cut(next) {
    echo = false
    age = 0
    act = next
    staged = ''
    flipped = false
    yaw = 0
    ui.dataset.beat = act
    ui.innerHTML =
      page() +
      (act === 'credits' ? '' : '<button class="depart" data-story="out">Back to career</button>')
    ui.querySelector('.go')?.focus({ preventScroll: true })
    ui.scrollTop = 0
    if (act === 'photo' && snapshot) ui.querySelector('img').src = snapshot
    if (act === 'key') sound('purchase')
    if (act === 'key' || act === 'credits') {
      if (!token) {
        token = SocietyKey({ model, plate: first.plate, paint: first.paint })
        brass.add(token)
      }
    }
  }
  ui.onclick = (e) => {
    const b = e.target.closest('button')
    if (!b) return
    const next = b.dataset.story
    if (next === 'print') return keepsake()
    if (next === 'flip') {
      flipped = !flipped
      b.setAttribute('aria-pressed', String(flipped))
      return
    }
    if (next === 'out' || next === 'race' || next === 'memory') return leave(next)
    if (next === 'lights' || next === 'rev') {
      const early = act === 'reveal'
      if (early) answer = next
      else welcome = next
      remember(early ? 'answer' : 'welcome', next)
      if (next === 'rev') rev()
      else sound('lights')
      cut(early ? 'answer' : 'return')
      echo = true
      return
    }
    cut(next)
  }
  function start(profile, which, quiet) {
    driver = profile
    h = profile.homecoming || {}
    first = Club.career(driver, 15).car
    model = Club.getCar(first.id).name
    answer = h.answer
    welcome = h.welcome
    calm = quiet
    savedFog = scene.fog
    scene.fog = null
    workshop.set(0, 0, [])
    t = 0
    cut(which)
  }
  function close() {
    scene.fog = savedFog
    workshop.group.visible = overlook.group.visible = glow.visible = rival.group.visible = false
    car.group.visible = true
    camera.clearViewOffset()
    if (token) {
      brass.remove(token)
      token.userData.dispose()
      token = null
    }
    backdrop?.dispose()
    backdrop = brass.background = snapshot = null
    ui.replaceChildren()
    delete ui.dataset.beat
  }
  function photo() {
    // Print the actual rented workshop from a fixed lens, even in portrait.
    const lens = camera.clone()
    lens.clearViewOffset()
    lens.aspect = 1.5
    lens.fov = 43
    lens.position.copy(workshop.point(-4.46, 1.77, 4.64))
    lens.lookAt(0, 0.83, 0)
    lens.updateProjectionMatrix()
    sceneCar(car, { ...Club.spec('tr33z'), paint: '#307fea' }, 'LEARNER')
    park(car, 0, 0, 0.15, true)
    workshop.group.visible = true
    workshop.frame({ phase: 'invite', calm: true })
    overlook.group.visible = rival.group.visible = glow.visible = false
    const size = renderer.getSize(new T.Vector2()),
      ratio = renderer.getPixelRatio()
    try {
      renderer.setDrawingBufferSize(840, 560, 1)
      renderer.render(scene, lens)
      snapshot = renderer.domElement.toDataURL('image/jpeg', 0.91)
    } finally {
      renderer.setDrawingBufferSize(size.x, size.y, ratio)
    }
    ui.querySelector('img').src = snapshot
  }
  // A companion to the old print from the workbench. Always expose the
  // entire negative, even when the driver is holding a phone vertically.
  function keepsake() {
    if (staged !== act) stage()
    ridge(false)
    const frame = document.createElement('canvas')
    frame.width = 1800
    frame.height = 1240
    const c = frame.getContext('2d')
    const paper = c.createLinearGradient(0, 0, 1800, 1240)
    paper.addColorStop(0, '#e3d7c4')
    paper.addColorStop(0.48, '#fff6e5')
    paper.addColorStop(1, '#e9dcc6')
    c.fillStyle = paper
    c.fillRect(0, 0, 1800, 1240)
    const shot = camera.clone()
    shot.clearViewOffset()
    shot.position.set(-2.6, 1.97, 8.82)
    shot.lookAt(0, 1.34, 0)
    shot.setViewOffset(1700, 1000, 0, 62, 1700, 1000)
    shot.updateProjectionMatrix()
    const size = renderer.getSize(new T.Vector2()),
      ratio = renderer.getPixelRatio()
    try {
      renderer.setDrawingBufferSize(1700, 1000, 1)
      renderer.render(scene, shot)
      c.drawImage(renderer.domElement, 50, 50)
    } finally {
      renderer.setDrawingBufferSize(size.x, size.y, ratio)
      renderer.render(scene, camera)
    }
    c.fillStyle = '#23243d'
    c.font = 'italic bold 55px Georgia'
    c.fillText('Same bend next year?', 62, 1165, 636)
    c.save()
    c.translate(764, 1173)
    c.rotate(-0.075)
    c.fillStyle = '#245086'
    c.font = 'bold 69px "Segoe Script", cursive'
    c.fillText('Astra', 0, 0, 244)
    c.restore()
    c.textAlign = 'right'
    c.font = 'italic 900 43px Arial'
    c.fillText('MIDNIGHT SOCIETY', 1738, 1131)
    c.fillStyle = '#56494a'
    c.font = 'bold 29px monospace'
    c.fillText(
      'SABLE PASS   /   ' + first.plate + (h.finish ? '   /   ' + Society.clock(h.finish) : ''),
      1735,
      1181
    )
    MidnightTicket.save({ frame, id: 'first-keys' })
  }
  function stage() {
    const bay = ['reveal', 'answer', 'bay', 'return', 'reply'].includes(act)
    if (act === 'photo' && !snapshot) photo()
    workshop.group.visible = bay
    overlook.group.visible = !bay
    glow.visible = false
    const early = ['invitation', 'photo', 'bet'].includes(act)
    const hero = early ? Club.builtSpec(driver, driver.homecoming?.finalCar || 'solstice') : first
    sceneCar(car, hero)
    if (['bay', 'return', 'reply'].includes(act)) {
      const id = driver.starter === 'kestrel' ? 'tr33z' : 'kestrel'
      sceneCar(rival, Club.spec(id), 'NEW')
    } else
      sceneCar(
        rival,
        {
          ...(early ? Club.spec('solstice') : hero),
          paint: '#198bff',
          style: { glow: 1, rim: 1, wheels: 2 },
        },
        'ASTRA'
      )
    staged = act
  }
  function ridge(portrait) {
    const light = act === 'ending' || act === 'credits' || act === 'key'
    const motion = calm ? 1 : smooth(age / 6.3)
    overlook.frame(t, calm)
    park(car, -1.88, 0, -0.052)
    park(rival, 1.88, 0, 0.052)
    const open = act === 'bet' ? -1 : 1
    const side = light ? -1 : 1
    const distance = portrait ? 12.75 : mix(9, 8.6, motion)
    const eye = new T.Vector3(side * open * mix(3.5, 0.2, motion), mix(2.1, 1.55, motion), distance)
    aim(
      eye,
      new T.Vector3(0, 1, 0),
      portrait ? Math.max(55, 31 / camera.aspect) : 48,
      portrait ? 0.138 : 0.085
    )
  }
  function bay(portrait) {
    const outside = ['bay', 'return', 'reply'].includes(act)
    const rolling = act === 'reveal' || act === 'bay'
    const u = calm || !rolling ? 1 : smooth(age / 3.1)
    const signal = act === 'answer' ? answer : act === 'return' ? welcome : null
    workshop.frame({
      phase: 'arrival',
      time: t,
      seconds: calm || !rolling ? 3.55 : age,
      calm,
      guest: true,
    })
    const guest = outside ? car : rival
    const inside = outside ? rival : car
    const x = 2.25 + (outside ? 0 : 7 * (1 - u) ** 2)
    const roll = act === 'reply' ? 3.15 * (calm ? 1 : smooth(age / 3.3)) : 0
    park(
      inside,
      0.17 * roll,
      -roll,
      outside ? -0.17 : 0.34,
      true,
      signal === 'rev' ? (outside ? 0.94 : 0) : false,
      roll
    )
    park(
      guest,
      x,
      -8.05,
      PI / 2 + 0.69,
      true,
      signal === 'rev' ? (outside ? 0 : 0.94) : false,
      9.25 - x
    )
    // The same two pools of light exchange places at the end of the story.
    const from = signal && age > 0.85 ? (!outside ? guest : inside) : outside ? guest : inside
    glow.visible = true
    glow.position.copy(from.group.position)
    glow.rotation.copy(from.group.rotation)
    const pulse = (d) => exp(-(((age - d) / 0.098) ** 2))
    const answerLight =
      calm || signal !== 'lights' ? 0 : pulse(0.16) + pulse(0.49) + pulse(1.12) + pulse(1.45)
    for (const o of glow.children) if (o.isSprite) o.material.opacity = answerLight * 0.74
    spill.intensity = 1.2 + answerLight * 39
    const q = workshop.point
    // Reverse the first-night view. The player is now outside, looking
    // past the familiar roofline into the bay they started in.
    if (outside) {
      const move = act === 'bay' ? u : 1
      aim(
        q(mix(6.85, 5.86, move), mix(2.38, 1.93, move), -11.49),
        q(1.14, 0.74, -4.74),
        portrait ? Math.min(112, 51 / camera.aspect) : 56,
        portrait ? 0.115 : 0.07
      )
      return
    }
    const fit = (2 * Math.atan(6.5 / (2 * camera.aspect * 5.7)) * 180) / PI
    aim(
      q(mix(3.84, 1.48, u), mix(1.82, 1.17, u), mix(5.76, -1.41, u)),
      q(mix(0, 2.12, u), 0.74, mix(-0.35, -8.05, u)),
      Math.max(fit, mix(54, 48, u)),
      portrait ? 0.118 : 0.086
    )
  }
  function present(dt, w, h) {
    if (!backdrop) {
      ridge(w < h)
      renderer.render(scene, camera)
      backdrop = INK.surface(512, 320, (c) => {
        c.filter = 'blur(11px)'
        c.drawImage(renderer.domElement, -26, -26, 564, 372)
        c.filter = 'none'
        c.fillStyle = '#07091e99'
        c.fillRect(0, 0, 512, 320)
        const glint = c.createRadialGradient(373, 131, 4, 373, 131, 181)
        glint.addColorStop(0, '#ffb3634f')
        glint.addColorStop(1, '#5f346200')
        c.fillStyle = glint
        c.fillRect(0, 0, 512, 320)
      })
      brass.background = backdrop
    }
    const portrait = w / h < 1.05
    const dir = flipped ? PI : 0
    yaw = calm ? dir : mix(yaw, dir, 1 - exp(-dt * 6.2))
    const size = portrait
      ? Math.min(0.346, (w / h) * 0.76)
      : Math.min(h < 530 ? 0.69 : 0.79, (w / h) * 0.47)
    token.scale.setScalar(size * (calm ? 1 : 0.88 + 0.12 * smooth(age / 0.85)))
    token.rotation.set(
      0.07,
      yaw + (calm ? 0 : 0.205 * sin(age * 0.82 + 0.61)),
      -0.063 + (calm ? 0 : 0.035 * sin(age * 0.61))
    )
    lens.setViewOffset(w, h, (portrait ? 0.03 : -0.236) * w, (portrait ? 0.227 : 0.025) * h, w, h)
    lens.updateProjectionMatrix()
    renderer.render(brass, lens)
  }
  function frame(dt, quiet, w, h) {
    calm = quiet
    age += dt
    t = calm ? 0 : t + dt
    if (echo && age >= 0.94) {
      echo = false
      if ((act === 'answer' ? answer : welcome) === 'rev') rev()
      else sound('lights')
    }
    if (staged !== act) stage()
    if (act === 'key' || act === 'credits') return present(dt, w, h)
    if (workshop.group.visible) bay(w < h)
    else ridge(w < h)
    renderer.render(scene, camera)
  }
  function audio() {
    return act === 'reveal' || act === 'bay'
      ? { phase: age < 3.55 ? 'arrival' : 'astra', seconds: age, calm }
      : null
  }
  return { start, close, frame, sound: audio }
}
