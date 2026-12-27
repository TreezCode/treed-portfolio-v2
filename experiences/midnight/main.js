;(() => {
  'use strict'
  const T = THREE,
    $ = (id) => document.getElementById(id),
    { max, min, PI, cos, sin, abs } = Math
  const { finish, dt, path, clamp, mix, step, spawn } = Pass
  const reduced = matchMedia('(prefers-reduced-motion: reduce)'),
    finePointer = matchMedia('(any-pointer: fine)')
  // A phone can report a second fine pointer (pen or trackpad). Trust the
  // primary input, with a fallback for touch browsers that omit pointer data.
  const touchFirst =
    matchMedia('(pointer: coarse)').matches ||
    (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches)
  let touch = touchFirst
  function syncInputUI() {
    // Driving follows the latest input. Keep touch menus in place even if
    // a tablet driver briefly uses a keyboard or an external mouse.
    $('stage').classList.toggle('touchMenu', touchFirst || touch)
    $('stage').classList.toggle('touchDrive', touch)
  }
  syncInputUI()
  let key,
    live,
    tape,
    race,
    desk,
    driveName = 'Sable Pass',
    sectors = Club.tracks[0].zones,
    releases = 0,
    points = 0,
    high = 0,
    heatPeak = 0,
    carAngle = 0,
    chaseSteer = 0,
    chaseZoom = 0,
    lastFrame = 0
  const cameras = ['Chase', 'Wide', 'Bumper']
  const cameraKey = 'treehouse:midnight:camera:v1'
  let cameraIndex = 0
  try {
    cameraIndex = Math.max(0, cameras.indexOf(localStorage.getItem(cameraKey)))
  } catch {}
  function cycleCamera() {
    cameraIndex = (cameraIndex + 1) % cameras.length
    try {
      localStorage.setItem(cameraKey, cameras[cameraIndex])
    } catch {}
    const button = $('options').querySelector('[data-camera]')
    if (button) button.textContent = 'Camera · ' + cameras[cameraIndex]
  }
  const sessionRecords = new Map()
  const keys = new Set(),
    pads = new Map()
  const stick = window.TouchSteering(off)
  let cruising = false
  let p = spawn(),
    r = spawn(true),
    mode = 'garage',
    best = null,
    lap = [],
    count = 0,
    snap = 0,
    elapsed = 0,
    prior = 0,
    tick = 0,
    acc = 0,
    brake = false,
    checkpoint = 0,
    splitUntil = 0,
    reported = false,
    renderer
  // The graphics fallback also enters a scene before a course exists.
  let shown = -1
  const radio = window.MotorRadio()
  let reel,
    chapter,
    lookout,
    mergeTime = 0,
    rivalMerge = 0,
    shot,
    finishState,
    mountain,
    secondRun,
    wayRun,
    ugRun,
    legendRun,
    stockTrace,
    express,
    field,
    meridianTime = 0
  let modelId = 'tr33z',
    revUntil = 0,
    pierTime = 0,
    branchPeak = 0,
    exitSpeed = 0,
    targetTime = 0
  const routeName = (lane) =>
    shown === 3
      ? Lumen.route(lane)
      : shown === 2
        ? lane
          ? 'Yard'
          : 'Quay'
        : lane
          ? 'Service road'
          : 'Ridge road'
  function dockSection() {
    if (p.s >= Pass.tunnelStart && p.s < Pass.tunnelEnd) return 'tunnel'
    if (p.s >= Pass.commit && p.s < Pass.join) return p.lane ? 'yard' : 'quay'
    if (p.s >= 2400 && p.s < 2890) return 'pier'
    return 'open'
  }
  function rev(enable = true) {
    if (enable && !radio.enabled) radio.toggle()
    revUntil = elapsed + 1.05
  }
  // Auto gas is armed by an actual pedal press, never just by entering a race.
  // Keep keyboard coasting and the original manual pedal slide independent.
  function pedal() {
    if (touch && stick.auto) return cruising && !brake
    return held('ArrowUp', 'KeyW') || (tick > 0 && [...pads.values()].includes('Space'))
  }
  function sliding() {
    return held('Space', 'ShiftLeft', 'ShiftRight') && !(touch && stick.auto && brake)
  }
  function acoustics(p, focus) {
    if (!radio.enabled || mode === 'pause') return
    const audible = mode === 'race' || !!shot
    let commuter = null
    if (audible && field) {
      for (const c of (shot?.field || field).cars) {
        if (
          c.done ||
          abs(c.s - p.s) > 65 ||
          (Pass.divided(c.s) && Pass.divided(p.s) && c.lane !== p.lane)
        )
          continue
        if (!commuter || abs(c.s - p.s) < abs(commuter.s - p.s)) commuter = c
      }
    }
    const harbor =
      shown === 2 && (mode === 'race' || shot)
        ? { target: targetTime, time: p.time, section: dockSection(), replay: !!shot }
        : null
    radio.duck(
      mode === 'society' ||
        mode === 'promotion' ||
        (mode === 'garage' && desk.screen === 'story') ||
        (!!harbor &&
          !shot &&
          !!tick &&
          (p.time < 0.85 || (p.time > targetTime - 0.14 && p.time < targetTime + 0.9)))
    )
    radio.update({
      mode: shot
        ? 'driving'
        : mode === 'race'
          ? tick
            ? 'driving'
            : 'countdown'
          : mode === 'result'
            ? 'finish'
            : 'garage',
      player: p,
      rival: race?.solo || focus?.pose ? { ...r, done: true, s: -500 } : r,
      gear: p.gear,
      rpm: p.rpm,
      carId: focus?.index >= 0 ? liveModels[focus.index].id : modelId,
      rivalId: live && rivals.includes(r) ? liveModels[rivals.indexOf(r)].id : rival.id,
      garageRev: (mode === 'garage' || mode === 'society') && elapsed < revUntil,
      firstNight:
        mode === 'society'
          ? chapter.sound()
          : mode === 'garage'
            ? { ...desk.firstNight(), calm: reduced.matches }
            : null,
      harbor,
      coast: shown === 4 && audible,
      commuter,
      express:
        shown === 3 && audible
          ? { ...trainAt(p.time), s: p.s, lane: p.lane, replay: !!shot }
          : null,
      blackpine: shown === 1 && (mode === 'race' || shot) ? { s: p.s, replay: !!shot } : null,
      throttle: focus?.pose ? !!p.throttle : shot ? shot.throttle : mode === 'race' && pedal(),
      brake: focus?.pose ? p.brake : (mode === 'race' || shot) && brake,
      tunnel:
        shown === 1 ? 0 : clamp(min(p.s - Pass.tunnelStart + 8, Pass.tunnelEnd + 21 - p.s) / 28),
    })
  }
  const text = (id, value) => {
    if ($(id).textContent !== value) $(id).textContent = value
  }
  function time(n) {
    return (
      Math.floor(n / 60) +
      ':' +
      String(Math.floor(n) % 60).padStart(2, '0') +
      '.' +
      String(Math.floor(n * 100) % 100).padStart(2, '0')
    )
  }
  function off() {
    cruising = false
    keys.clear()
    pads.clear()
    stick.reset()
    document.querySelectorAll('.held').forEach((b) => b.classList.remove('held'))
  }
  function useTouch(enabled) {
    if (enabled === touch) return
    off()
    touch = enabled
    syncInputUI()
    $('pads').hidden = mode !== 'race' || !touch
  }
  const feedback = Afterburn.create({ $, text, reduced })
  const director = RaceCamera.create({ $, text, time, off, reduced })
  function state(m, entrance) {
    director.reset()
    mode = m
    off()
    $('stage').dataset.state = m
    $('garage').hidden = m !== 'garage'
    $('hud').hidden = m !== 'race'
    $('pads').hidden = m !== 'race' || !touch
    $('panel').hidden = ['garage', 'race', 'replay', 'lobby', 'society', 'promotion'].includes(m)
    $('society').hidden = m !== 'society'
    $('promotion').hidden = m !== 'promotion'
    $('reel').hidden = m !== 'replay'
    $('pause').hidden = m !== 'race'
    $('stage').querySelector('header').inert = !$('panel').hidden
    radio.scene(m, tick, entrance, shown)
    document.activeElement?.blur()
  }
  function dialog(m, over, title, body, buttons) {
    state(m)
    text('eyebrow', over)
    text('heading', title)
    $('detail').innerHTML = body
    $('options').replaceChildren()
    buttons.forEach(([label, act], i) => {
      const b = document.createElement('button')
      b.textContent = label
      if (act === cycleCamera) b.dataset.camera = ''
      b.onclick = act
      b.className = i ? '' : 'go'
      $('options').append(b)
    })
    $('panel').firstElementChild.scrollTop = 0
    $('options').firstChild?.focus({ preventScroll: true })
  }
  function loadRecord() {
    best = null
    reported = false
    high = 0
    if (!key) return
    const record = readRecord(key)
    best = record?.best ?? null
    high = record?.high ?? 0
  }
  function readRecord(id) {
    try {
      const raw = sessionRecords.get(id) ?? JSON.parse(localStorage.getItem(id))
      let valid = null
      if (
        raw &&
        Number.isFinite(raw.time) &&
        raw.time > 0 &&
        Array.isArray(raw.lap) &&
        raw.lap.length > 1 &&
        raw.lap.length < 8000 &&
        raw.lap.every(
          (a, i) =>
            Array.isArray(a) &&
            a.length === 5 &&
            a.every(Number.isFinite) &&
            a[0] >= 0 &&
            a[0] <= finish &&
            (!i || a[0] >= raw.lap[i - 1][0]) &&
            abs(a[1]) < 20 &&
            abs(a[3]) < 100 &&
            a[4] >= 0 &&
            a[4] < 100 &&
            (a[2] === 0 || a[2] === 1)
        )
      )
        valid = raw
      return { best: valid, high: Number.isSafeInteger(raw?.high) ? raw.high : 0 }
    } catch {}
  }
  try {
    renderer = new T.WebGLRenderer({
      canvas: $('road'),
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
  } catch {
    dialog(
      'error',
      'Graphics unavailable',
      'WebGL 2 needed',
      'Try another browser with hardware acceleration enabled.',
      [
        ['Try again', () => location.reload()],
        ['Back to arcade', () => $('mark').click()],
      ]
    )
    return
  }
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.09, 950)
  scene.fog = new T.FogExp2('#604878', 0.004)
  const ambient = new T.HemisphereLight('#fff0ed', '#a676b0', 1.7)
  scene.add(ambient)
  function light(col, power, x, y, z) {
    const l = new T.DirectionalLight(col, power)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  const keyLight = light('#ffccb3', 2.17, -5, 8, 3)
  const rim = light('#66d7ff', 3.4, 3, 1, -4)
  const bounce = light('#ff304b', 1.05, -5, 1, 1)
  const daylight = { ambient, keyLight, rim, bounce, fog: scene.fog }
  let sky
  const motorcade = buildMotorcade(scene)
  const car = buildCoupe(scene, 'you'),
    rival = buildCoupe(scene, 'rival'),
    ghost = buildCoupe(scene, 'ghost')
  const liveModels = [rival]
  const racePins = ['bot', 'rook', 'vale'].map($)
  let rivals = []
  function clearGrid() {
    for (const model of liveModels) model.group.visible = false
    for (const pin of [...racePins, $('you')]) {
      pin.style.removeProperty('background')
      pin.style.removeProperty('top')
    }
    rivals = []
  }
  const course = new T.Group()
  scene.add(course)
  function changeTrack(index) {
    if (shown === index) return
    if (sky) {
      course.userData.coast?.reset()
      const mats = new Set()
      course.traverse((o) => {
        o.geometry?.dispose()
        if (o.material) mats.add(o.material)
      })
      for (const mat of mats) {
        if (mat.map && !Object.values(INK).includes(mat.map)) mat.map.dispose()
        mat.dispose()
      }
      course.clear()
      delete course.userData.stockLines
      delete course.userData.secondSigns
      delete course.userData.waySigns
      delete course.userData.legendSigns
      delete course.userData.undergroundSigns
      delete course.userData.harbor
    }
    Pass.selectTrack(index)
    INK.selectTrack(index)
    scene.fog.color.set(INK.fog || '#604878')
    scene.fog.density = index === 1 ? 0.0048 : 0.004
    sky = buildPass(course)
    express = index === 3 ? buildExpress(course) : null
    driveName = Club.tracks[index].name
    sectors = Club.tracks[index].zones
    shown = index
  }
  // The route preview uses the same samples as the running cars.
  function drawMap() {
    const sample = (lane) => {
      const points = []
      for (let s = 0; s <= finish; s += 14) {
        const p = path(s, lane)
        points.push([p.x, -p.z])
      }
      return points
    }
    const routes = [sample(0), sample(1)],
      all = routes.flat()
    const heading = Math.atan2(all.at(-1)[1] - all[0][1], all.at(-1)[0] - all[0][0])
    const u = (p) => p[0] * cos(heading) + p[1] * sin(heading)
    const v = (p) => p[1] * cos(heading) - p[0] * sin(heading)
    const left = min(...all.map(u)),
      top = min(...all.map(v))
    const sx = 304 / (max(...all.map(u)) - left),
      sy = min(0.128, 72 / (max(...all.map(v)) - top))
    const pts = routes.map((road) =>
      road.map((p) =>
        [(8 + (u(p) - left) * sx).toFixed(1), (9 + (v(p) - top) * sy).toFixed(1)].join(',')
      )
    )
    const route = pts[0].join(' '),
      spur = pts[1].slice(Math.floor(Pass.split / 14), Math.ceil(Pass.join / 14) + 1).join(' ')
    const dot = (i) => {
      const [x, y] = pts[0].at(i).split(',')
      return (
        '<circle cx="' + x + '" cy="' + y + '" r="5" fill="' + (i ? '#dfff68' : 'white') + '"/>'
      )
    }
    $('routeMap').innerHTML =
      '<svg viewBox="0 0 320 90" aria-hidden="true"><polyline stroke="#abe8ff" stroke-width="3" fill="none" points="' +
      route +
      '"/><polyline stroke="#ffac78" stroke-width="3" fill="none" points="' +
      spur +
      '"/>' +
      dot(0) +
      dot(-1) +
      '</svg><span>0' +
      (shown + 1) +
      ' &nbsp; / &nbsp; ' +
      driveName +
      '</span>'
  }
  let workshop, secondBay, longStage
  const trainAt = (t) =>
    race?.chapter === 'relay' ? LongRuns.train(race, t) : Lumen.train(t, targetTime)
  function preview(model, index, screen, rank, cups, contracts, spare, bayShot) {
    if (screen === 'way') {
      radio.workshop(false)
      $('routeMap').hidden = true
      if (workshop) workshop.group.visible = false
      ;(longStage ??= window.buildLongStage()).set(model, bayShot)
      modelId = model.id
      p.tune = model.tune
      revUntil = 0
      return
    }
    if (longStage) {
      longStage.dispose()
      longStage = null
    }
    if (screen === 'second') {
      radio.workshop(true)
      $('routeMap').hidden = true
      if (workshop) workshop.group.visible = false
      ;(secondBay ??= window.buildSecondBay()).set(model, spare, bayShot)
      modelId = model.id
      p.tune = model.tune
      revUntil = 0
      return
    }
    const inside = ['shop', 'studio', 'collection', 'story', 'lot'].includes(screen)
    radio.workshop(['shop', 'studio', 'collection'].includes(screen))
    if (!inside) changeTrack(index)
    else {
      if (!workshop) workshop = window.buildWorkshop(scene)
      workshop.set(rank, cups, contracts, spare)
    }
    if (workshop) workshop.group.visible = inside
    course.visible = !inside
    $('routeMap').hidden = !['quick', 'career'].includes(screen)
    if (!$('routeMap').hidden) drawMap()
    car.configure(model.id, model.paint, undefined, model.plate, model.style)
    modelId = model.id
    p.tune = model.tune
    revUntil = 0
  }
  const fx = $('film').getContext('2d')
  let w,
    h,
    portrait = false,
    slow = 0,
    pixelCap = 1.4
  function size() {
    w = $('stage').clientWidth
    h = $('stage').clientHeight
    portrait = h > w
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(min(pixelCap, window.devicePixelRatio, Math.sqrt(1800000 / (w * h))))
    renderer.setSize(w, h, false)
    fx.canvas.width = w
    fx.canvas.height = h
  }
  window.addEventListener('resize', size)
  size()
  // Shoot the pinned car without changing the car assigned to the next race.
  // The championship unlocks the same overlook seen in the final chapter.
  function licensePortrait(profile, outdoor, front) {
    const id = Club.driverCar(profile)
    if (!id) return null
    const model = Club.builtSpec(profile, id)
    const print = document.createElement('canvas')
    print.width = 1152
    print.height = 648
    const ratio = renderer.getPixelRatio()
    const lens = new T.PerspectiveCamera(outdoor && profile.medal ? 36 : 33, 16 / 9, 0.09, 950)
    const backdrop =
      outdoor && profile.medal
        ? (lookout ??= MidnightLookout(scene))
        : (workshop ??= window.buildWorkshop(scene))
    const subject = buildCoupe(scene, 'you')
    // A direct #license visit takes this photo before the first garage frame
    // hides the rival and ghost. Keep only the subject, set and lights in shot.
    const hidden = scene.children.filter(
      (node) => node.visible && !node.isLight && node !== subject.group && node !== backdrop.group
    )
    const fog = scene.fog
    try {
      for (const node of hidden) node.visible = false
      scene.fog = null
      backdrop.group.visible = true
      if (backdrop === lookout) lookout.frame(0, true)
      else {
        workshop.set(Club.rank(profile), Math.floor(profile.round / 3), profile.contracts)
        workshop.frame({ phase: 'garage', calm: true })
      }
      subject.configure(id, model.paint, null, model.plate, {
        ...model.style,
        number: profile.identity.number,
      })
      subject.set(spawn(), 0)
      subject.group.position.set(0, 0, 0)
      subject.group.rotation.set(0, (front ? PI : 0) - 0.94, 0)
      lens.position.set(0, backdrop === lookout ? 1.18 : 1.51, backdrop === lookout ? 6.36 : 6.68)
      lens.lookAt(-0.16, 0.72, 0)
      renderer.setDrawingBufferSize(print.width, print.height, 1)
      renderer.render(scene, lens)
      print.getContext('2d').drawImage(renderer.domElement, 0, 0)
    } finally {
      subject.dispose()
      renderer.setDrawingBufferSize(w, h, ratio)
      backdrop.group.visible = false
      for (const node of hidden) node.visible = true
      scene.fog = fog
    }
    return print
  }
  // Render the actual paint, geometry and lighting at a consistent print size.
  // Read back before the browser discards the WebGL drawing buffer.
  $('saveCar').onclick = () => {
    if (!desk.inspecting || mode !== 'garage') return
    const lens = camera.clone()
    lens.clearViewOffset()
    lens.aspect = 16 / 9
    lens.fov = 33
    lens.updateProjectionMatrix()
    const frame = document.createElement('canvas')
    frame.width = 1600
    frame.height = 900
    const ratio = renderer.getPixelRatio()
    try {
      renderer.setDrawingBufferSize(frame.width, frame.height, 1)
      renderer.render(scene, lens)
      frame.getContext('2d').drawImage(renderer.domElement, 0, 0)
    } finally {
      renderer.setDrawingBufferSize(w, h, ratio)
      renderer.render(scene, camera)
    }
    MidnightTicket.save({ frame, id: modelId })
  }
  function printBay(profile, slot) {
    const trip = desk.screen === 'way'
    const studio = trip ? longStage : secondBay
    if (!studio || (!trip && (!profile.garage.rookery || desk.screen !== 'second'))) return
    const print = trip ? window.RoadPrint : window.GaragePrint
    print(
      profile,
      slot,
      (draw) => {
        // Render a fresh, full-width frame independent of the phone's orientation.
        const target = renderer.getRenderTarget()
        try {
          renderer.setPixelRatio(1)
          renderer.setSize(1920, 1080, false)
          studio.frame(renderer, 0, true, 1920, 1080)
          draw(renderer.domElement)
        } finally {
          renderer.setRenderTarget(target)
          size()
          studio.frame(renderer, 0, reduced.matches, w, h)
        }
      },
      modelId
    )
  }
  function garage(home = false) {
    reel = finishState = shot = null
    field = null
    brake = false
    off()
    state('garage')
    p = spawn()
    r = spawn(true)
    if (home) desk.go('home')
    else desk.returnToMenu(race)
    race = null
  }
  let visit
  function openPromotion(level, shelfOnly = false) {
    const driver = desk.profile
    if (
      !driver.starter ||
      !Number.isInteger(level) ||
      level < 1 ||
      level > Math.floor(driver.round / 3) ||
      (!shelfOnly && level > 4) ||
      visit
    )
      return
    if (!workshop) workshop = window.buildWorkshop(scene)
    // The print on the bench belongs to the car that drove here. A pinned
    // license favorite can be different. Photograph the bay we're leaving.
    const photo =
      !shelfOnly &&
      licensePortrait(
        {
          ...driver,
          round: (level - 1) * 3,
          identity: { ...driver.identity, favorite: driver.selected },
        },
        false,
        false
      )
    clearGrid()
    course.visible = rival.group.visible = ghost.group.visible = false
    motorcade(null, p, elapsed)
    field = shot = finishState = reel = race = null
    $('routeMap').hidden = $('turntable').hidden = true
    fx.clearRect(0, 0, w, h)
    p = spawn()
    r = spawn(true)
    modelId = driver.selected
    state('promotion')
    visit = window.MovingUp({
      scene,
      renderer,
      workshop,
      car,
      driver,
      photo,
      level,
      shelfOnly,
      slot: desk.slot,
      sound: radio.play,
      leave(destination) {
        visit.close()
        visit = null
        state('garage')
        desk.finishVisit(shelfOnly ? null : level, destination)
      },
    })
    visit.frame(0, reduced.matches, w, h)
  }
  function openSociety(which) {
    const driver = desk.profile
    if (driver.round !== 15 || (!driver.medal && which !== 'invitation')) return
    if (!workshop) workshop = window.buildWorkshop(scene)
    changeTrack(0)
    course.visible = false
    clearGrid()
    rival.group.visible = ghost.group.visible = false
    motorcade(null, p, elapsed)
    field = shot = finishState = reel = race = null
    $('routeMap').hidden = $('turntable').hidden = true
    fx.clearRect(0, 0, w, h)
    p = spawn()
    r = spawn(true)
    modelId = driver.starter
    state('society')
    chapter ??= window.Homecoming({
      overlook: (lookout ??= MidnightLookout(scene)),
      scene,
      camera,
      renderer,
      workshop,
      car,
      rival,
      sound: radio.play,
      rev: () => rev(false),
      remember: desk.remember,
      leave: exitSociety,
    })
    chapter.start(driver, which, reduced.matches)
  }
  function exitSociety(next) {
    const driver = desk.profile
    chapter.close()
    if (next === 'race') {
      launch({ ...Club.career(driver, 15), slot: desk.slot, screen: 'career' })
      return
    }
    const memory = driver.homecoming?.first
    if (next === 'memory' && driver.medal && memory) {
      const challenge = Society.unpack(memory)
      if (challenge) {
        launch({
          title: 'First night',
          mode: 'memory',
          slot: desk.slot,
          screen: 'career',
          solo: true,
          car: Club.career(driver, 15).car,
          level: 1,
          track: 0,
          challenge,
          ghostId: memory.id,
        })
        return
      }
    }
    garage(true)
    desk.go('career')
  }
  let rivalName = 'Astra'
  function connect(entry) {
    if (live) return
    if (window.Clubhouse && !entry) return window.Clubhouse.enter(connect)
    if (window.Clubhouse || location.port === '4350') history.replaceState(null, '', '#live')
    $('stage').classList.add('linked')
    $('pause').setAttribute('aria-label', 'Race options')
    $('graphics').querySelector('p').textContent =
      'Restoring graphics. The live race clock is running.'
    live = LiveRace.open({
      director,
      entry,
      launch,
      time,
      entries: desk.raceEntries,
      portrait: licensePortrait,
      lobby(driver, id, track) {
        if (mode !== 'lobby') state('lobby')
        clearGrid()
        race = field = shot = null
        tick = 0
        p = spawn()
        r = spawn(true)
        $('turntable').hidden = true
        preview(driver, track, 'home')
      },
      leave() {
        live = null
        if ((window.Clubhouse || location.port === '4350') && location.hash === '#live')
          history.replaceState(null, '', location.pathname + location.search)
        clearGrid()
        $('stage').classList.remove('linked')
        $('pause').setAttribute('aria-label', 'Pause')
        $('graphics').querySelector('p').textContent =
          'Waiting for graphics to return. Your race clock has stopped.'
        garage(true)
      },
    })
  }
  function launch(config) {
    if (config.mode === 'shakedown')
      Object.assign(config, { from: 0, to: config.track === 2 ? 1000 : 1460, solo: true })
    race = config
    changeTrack(config.track)
    if (workshop) workshop.group.visible = false
    course.visible = true
    const style = [
      'career',
      'memory',
      'test',
      'shakedown',
      'second',
      'way',
      'underground',
    ].includes(config.mode)
      ? {
          ...config.car.style,
          number:
            desk.profile.identity?.number ??
            (config.car.style?.livery >= 6 ? '0' + (config.slot + 1) : undefined),
        }
      : config.car.style
    car.configure(config.car.id, config.car.paint, undefined, config.car.plate, style)
    modelId = config.car.id
    // Everyone in a live room sees the same train or ship, regardless of car.
    const timetable = config.mode === 'live' ? Club.spec('vesper') : config.car
    targetTime =
      shown === 3
        ? config.schedule || Lumen.target(timetable.tune)
        : shown === 2
          ? Club.hornTarget(timetable)
          : 0
    const challenger = config.mode === 'career' ? config.d : (config.invite?.driver ?? config.level)
    rivalName = config.opponent?.name || 'Astra'
    if (config.mode === 'live') {
      rivals = config.opponentsAtStart
      config.opponents.forEach((driver, i) => {
        const model = (liveModels[i] ??= buildCoupe(scene, 'rival'))
        model.configure(driver.id, undefined, driver, driver.plate, driver.style)
      })
    } else
      rival.configure(
        config.rivalCar ||
          (config.mode === 'second'
            ? 'comet'
            : config.rematch
              ? config.car.id
              : config.grid
                ? 'solstice'
                : Club.cars[[0, 3, 4, 5, 6, 6][challenger]].id),
        undefined,
        config.opponent
      )
    ghost.configure(config.ghostId || config.car.id)
    key = config.event
      ? Afterburn.key(config.slot, config.event)
      : config.mode === 'memory' ||
          config.mode === 'live' ||
          config.mode === 'duel' ||
          config.mode === 'free' ||
          config.mode === 'shakedown' ||
          config.mode === 'test' ||
          config.mode === 'descent' ||
          config.mode === 'second' ||
          config.mode === 'way' ||
          config.mode === 'underground' ||
          config.mill
        ? null
        : [
            'treehouse:midnight:v' + GhostTape.recordVersion(config),
            config.slot,
            config.mode,
            config.track,
            config.car.id,
            config.car.rating,
            config.day || '',
            config.mode === 'career'
              ? [
                  config.round,
                  config.pro ? 'pro' : 'standard',
                  config.rematch ? 'stock' : 'tuned',
                  config.car.tune.grip,
                  config.car.tune.braking,
                  ...(config.car.stage >= 2 ||
                  Club.isUsed(config.car.id) ||
                  desk.profile.builds?.levels?.[config.car.id]
                    ? [
                        config.car.tune.cruise,
                        config.car.tune.top,
                        config.car.tune.power,
                        +!!config.car.tune.gears,
                      ]
                    : []),
                ].join('-')
              : config.grid || config.traffic || (config.mode === 'race' && config.level === 5)
                ? [config.grid ? 4 : 2, MotorField.record(config.traffic), config.level].join('-')
                : '',
          ].join(':')
    if (key) key = desk.recordKey(key, config.slot)
    loadRecord()
    if (config.event && best && !desk.matchGhost(config.slot, config.event, best.time)) best = null
    start()
  }
  function resetField() {
    feedback.reset()
    meridianTime = 0
    if (race.mode === 'live') {
      field = race.timeline
      field.hits = field.passes = 0
      return
    }
    field =
      race.grid || race.traffic
        ? MotorField.create({
            p,
            r: race.solo ? undefined : r,
            level: race.level,
            track: shown,
            traffic: race.traffic,
            grid: race.grid,
          })
        : null
  }
  function start() {
    if (!race) {
      desk.run()
      return
    }
    if (race.mode === 'career' && race.settled) race = { ...race, settled: false, repeated: true }
    if (race.screen === 'legends' && race.settled)
      race = { ...race, settled: false, advance: false, award: null }
    if (race.mode === 'underground' && race.settled)
      race = { ...race, settled: false, advance: false, award: null }
    if (race.mode === 'way' && race.settled) race = { ...race, settled: false, passed: false }
    if (race.mode === 'second' && race.settled)
      race = { ...race, settled: false, returnToBuild: false, fit: false }
    reel = MotorHighlights.tape()
    finishState = shot = null
    p = spawn()
    if (race.mode === 'shakedown') {
      p.x = 0
      race.challenge = testTimes.get(testKey(race))
    }
    // Leave the recorded grid spot for the driver from First Night.
    if (race.mode === 'memory') p.x = -p.x
    p.tune = { ...race.car.tune }
    tape = race.mode === 'trial' ? GhostTape.record(race.track, race.car.id) : null
    if (race.mill) p.s = PineRun.start
    mountain =
      shown === 1 ? PineRun.begin(p.tune, race.mode === 'second' ? !!race.from : race.mill) : null
    stockTrace =
      (race.mode === 'mill' || race.mode === 'descent') && desk.showStock
        ? MillReport.run(race.mode, race.slot, race.car.id, 0)
        : null
    if (stockTrace) PineRun.mark(course, stockTrace)
    r = spawn(true)
    // Standard fields fixed builds. Pro and First Keys match performance at launch.
    const tune =
      race.mode === 'career' && !race.rematch && !race.pro
        ? Club.cars[[0, 3, 4, 5, 6][race.d]].base
        : p.tune
    if (race.mode === 'live') {
      p = { ...race.lineup }
      r = rivals[0]
    } else
      Racing.setup(r, race.level, race.mode === 'underground' ? race.rivalTune : tune, race.track)
    legendRun = race.legend ? LegendRuns.begin(race.legend, course) : null
    ugRun = race.mode === 'underground' ? UndergroundRuns.begin(race, p, r, course) : null
    wayRun = race.mode === 'way' ? LongRuns.begin(race, p, r, course) : null
    secondRun = race.mode === 'second' ? SecondRuns.begin(race, p, r, course) : null
    if (race.mode === 'career') Racing.champion(r, race)
    if (race.invite?.driver === 2) {
      r.driver.route = 0
      r.driver.fixedRoute = true
    }
    resetField()
    splits =
      race.mode === 'shakedown'
        ? [0.25, 0.5, 0.75].map((f) => f * race.to)
        : race.mill || secondRun || wayRun || ugRun
          ? []
          : shown === 1
            ? [1370, Pass.join, PineRun.finish]
            : shown === 3
              ? [Pass.join, 3660]
              : shown === 2
                ? [Pass.join, 3470]
                : [Pass.tunnelEnd, Pass.join, 3470]
    pierTime = branchPeak = exitSpeed = mergeTime = rivalMerge = 0
    lap = []
    count = 2.4
    tick = snap = acc = 0
    points = heatPeak = releases = 0
    chaseSteer = chaseZoom = 0
    checkpoint = splitUntil = 0
    brake = false
    state('race', 'tick')
    $('bot').hidden = !!race.solo && !race.challenge && !stockTrace
    $('rook').hidden = $('vale').hidden = !race.grid
    $('pos').querySelector('sub').textContent = race.grid ? '/ 4' : '/ 2'
    if (race.mode === 'live') {
      $('pos').querySelector('sub').textContent = '/ ' + (rivals.length + 1)
      $('you').style.background = race.car.paint
      racePins.forEach((pin, i) => {
        pin.hidden = i >= rivals.length
        if (!pin.hidden) pin.style.background = race.opponents[i].paint
      })
    }
    $('pos').hidden = !!race.solo
    $('timer').hidden = race.mode === 'free'
    hud()
  }
  function pause() {
    if (mode !== 'race') return
    if (live) {
      off()
      return live.exitMenu()
    }
    dialog(
      'pause',
      driveName,
      'Race paused',
      race.title +
        ' &nbsp; / &nbsp; ' +
        Club.getCar(race.car.id).name +
        '<br>Time is frozen. Resume when you’re ready.',
      [
        ['Resume', () => state('race')],
        ['Retry', start],
        ['Camera · ' + cameras[cameraIndex], cycleCamera],
        [radio.available ? 'Midnight Radio' : 'Sound', radio.open],
        ['Garage', () => garage()],
      ]
    )
  }
  function how() {
    const steer = touch
      ? '<span id="touchGuide">' + stick.guide + '</span>'
      : 'Use <strong>W A S D</strong> or the <strong>arrow keys</strong> to drive. Brake with S or ↓ before sharp bends.'
    dialog(
      'help',
      'Drive school',
      'How to drive',
      steer +
        '<br><br>Hold <strong>' +
        (touch ? 'DRIFT' : 'Space') +
        '</strong> while turning above 70 km/h. Release on green to boost. Slide the other way within 2.5 s to link turns.<br><br>Neon Harbor · Quay left, Yard right. Beat the second horn at Aurora Pier.<br>Glass District · Skyway left, Arcade right. Beat Lumen 03 to Meridian Bridge.<br>Other roads · Ridge left, service road right.',
      [
        ['Start race', start],
        ['Back', () => garage()],
      ]
    )
  }
  function result() {
    if (race.mode === 'descent') return endMill()
    if (race.mode === 'free') {
      const speed = p.speed
      p = spawn()
      p.speed = speed
      p.tune = race.car.tune
      if (mountain) mountain = PineRun.begin(p.tune, false)
      resetField()
      pierTime = branchPeak = exitSpeed = 0
      checkpoint = 0
      snap = 0
      lap = []
      reel = MotorHighlights.tape()
      return
    }
    finishState = { p, r, brake }
    const trial = race.mode === 'trial',
      drift = race.mode === 'drift',
      duel = race.mode === 'duel'
    const order = race.grid ? Lumen.standings(p, r, field.racers, rivalName) : null
    const place = order ? order.findIndex((x) => x.index === 0) : null
    const won = !race.solo && (order ? place === 0 : !r.done || p.time < r.time)
    const cleared = race.event && won && Afterburn.met(race.event, p.bestLinks, feedback.near)
    const eventTime = race.event && desk.eventBest(race.slot, race.event)
    const fresh =
      !!key &&
      (!race.event || (cleared && (!eventTime || p.time < eventTime))) &&
      (!best || p.time < best.time)
    const newScore = drift && points > high
    if (fresh || newScore) {
      high = Math.max(high, points)
      best = fresh ? { time: p.time, lap, high } : { ...best, high }
      sessionRecords.set(key, best)
      try {
        localStorage.setItem(key, JSON.stringify(best))
        reported = false
      } catch {
        reported = true
      }
    }
    if (fresh && race.event) desk.saveEvent(race.slot, race.event, p.time)
    const other = r.done
      ? rivalName +
        ' finished ' +
        abs(p.time - r.time).toFixed(2) +
        ' s ' +
        (won ? 'behind.' : 'ahead.')
      : rivalName + ' was ' + Math.ceil(finish - r.s).toLocaleString('en-US') + ' m behind.'
    const receipt = desk.settle(race, {
      done: true,
      time: p.time,
      lap,
      merge: mergeTime,
      rivalMerge,
      won,
      impacts: p.impacts,
      links: p.bestLinks,
      lane: p.lane,
      pierTime,
    })
    let label = fresh ? 'Personal best' : driveName,
      title = won ? 'First place' : 'Second place',
      detail = other
    const stat = (value, label) => '<span><b>' + value + '</b><small>' + label + '</small></span>'
    let trialWin = false
    const stats =
      '<span class="finishStats">' +
      stat(routeName(p.lane), 'Route') +
      (mountain
        ? stat(mountain.report(p).clean + '/4', 'Clean hairpins')
        : stat(Math.round(p.best) + ' m', 'Best drift')) +
      stat(p.bestLinks + '×', 'Best chain') +
      '</span>'
    let extra = reported
      ? 'Ghost saved for this session only.'
      : 'Your fastest ghost will join the next run.'
    if (trial) {
      // A driver file carries medal times, while the actual ghost stays on
      // the device that recorded it. A new local ghost may still be slower.
      const prior = desk.trialBest(race) ?? Infinity
      const record = fresh && Math.floor(p.time * 100) < prior
      trialWin = record
      title = record ? 'Personal best' : 'Time trial'
      label = driveName
      detail = 'Best ' + TrackMastery.format(min(prior, Math.floor(best.time * 100)))
      if (prior < Math.floor(best.time * 100)) extra = 'Local ghost · ' + time(best.time)
      if (race.challenge) {
        // Judge a challenge at the hundredth shown on both clocks.
        const delta = (Math.floor(p.time * 100) - Math.floor(race.challenge.time * 100)) / 100
        trialWin = delta < 0
        title = delta === 0 ? 'Dead heat' : delta < 0 ? 'Ghost beaten' : 'Ghost wins'
        detail =
          (race.challenge.apex ? 'Apex ' : race.challenge.astra ? 'Astra ' : 'Ghost ') +
          time(race.challenge.time) +
          ' · ' +
          abs(delta).toFixed(2) +
          ' s apart'
        extra = (record ? 'Personal best · ' : '') + 'Save your ghost to send a rematch.'
      }
    }
    if (race.mode === 'memory') {
      const then = race.challenge.time
      const diff = Math.floor(then * 100) - Math.floor(p.time * 100)
      label = 'Sable Pass · Your first night'
      title = diff === 0 ? 'Side by side' : diff > 0 ? 'Look how far' : 'One more lap'
      detail = 'First run ' + time(then)
      extra =
        (diff === 0
          ? 'Exactly the same time.'
          : (Math.abs(diff) / 100).toFixed(2) +
            ' s ' +
            (diff > 0 ? 'quicker' : 'slower') +
            ' than your first run.') + '<br>Pip · “I kept the light on.”'
    }
    if (drift) {
      title = points.toLocaleString('en-US') + ' pts'
      label = newScore ? 'New drift record' : driveName
      detail = 'Best ' + high.toLocaleString('en-US') + ' pts'
    }
    if (duel) {
      label = 'Couch Rivals · ' + driveName
      title =
        race.player === 1
          ? 'Pass the keys'
          : p.time === race.first
            ? 'Dead heat'
            : (p.time < race.first ? 'Driver 2' : 'Driver 1') + ' wins'
      detail =
        race.player === 1 ? 'Driver 1' : 'Driver 2 &nbsp; / &nbsp; Driver 1 ' + time(race.first)
      extra =
        race.player === 1
          ? 'Driver 2 gets the same car and road.'
          : 'Margin &nbsp; ' + abs(p.time - race.first).toFixed(2) + ' seconds'
    }
    if (receipt) {
      if (receipt.trophy) title = race.cup.name + ' cup'
      if (race.rematch && won) title = 'Midnight Society'
      label = race.title + ' / ' + driveName
      const bonuses = [
        ['Cup bonus', receipt.bonus],
        [race.cup.sponsor, receipt.sponsor],
        ['★ Pro', receipt.proBonus],
        ['Pier', receipt.dockBonus],
      ].filter(([, value]) => value > 0)
      const breakdown = bonuses.length
        ? [['Purse', receipt.payout], ...bonuses]
            .map(([label, value]) => label + ' ' + Club.cash(value))
            .join(' · ')
        : ''
      extra =
        '<span class="finishPay"><span>Earned <b>+' +
        Club.cash(receipt.amount) +
        '</b></span><span>Wallet <b>' +
        Club.cash(receipt.money) +
        '</b></span></span>' +
        (breakdown ? '<span class="finishBreakdown">' + breakdown + '</span>' : '') +
        (receipt.paintUnlocked ? 'Aurora paint unlocked<br>' : '') +
        '<span class="finishStandings">' +
        Society.report(desk.profile, race, receipt)
          .split('<br>')
          .map((line, index) => (index ? '<span class="partner">' + line + '</span>' : line))
          .join('') +
        '</span>' +
        (race.rematch
          ? ''
          : receipt.trophy
            ? race.round === 14
              ? 'Astra · “Pull over at the lookout. I’ll show you that photo.”'
              : race.round === 11
                ? 'Astra · “Meet me at Sunbreak. Check the bench before you leave.”'
                : race.opponent.name + ' left something on your workbench.'
            : !won && race.mustWin
              ? race.final
                ? 'Win the final to take the cup.'
                : 'Win this heat to advance.'
              : receipt.advanced
                ? 'Next round open.'
                : 'Purse paid.')
      if (desk.temporary) extra += ' · Session only'
    }
    let shift
    if (race.mode === 'night') {
      shift = desk.settleShift(race, {
        done: true,
        time: p.time,
        pierTime,
        lane: p.lane,
        won,
        impacts: p.impacts,
        releases,
        links: p.bestLinks,
        branchPeak,
      })
      title =
        shift.total === 21
          ? 'Harbor champion'
          : shift.marks === 3
            ? 'Perfect shift'
            : shift.fresh
              ? 'Star earned'
              : 'Night shift'
      label = race.title + ' / ★ ' + shift.marks + ' of 3'
      if (race.solo)
        detail = (p.impacts ? p.impacts + ' hits' : 'No hits') + ' · ' + releases + ' boosts'
      extra =
        '★ ' +
        shift.total +
        ' / 21 · ' +
        shift.hint +
        (race.shift === 2 ? ' Peak ' + Math.round(branchPeak) + ' km/h.' : '') +
        (desk.temporary ? ' · Session only' : '')
    }
    if (order) {
      title = Lumen.places[place]
      detail = Lumen.board(order, time)
    }
    if (field && race.traffic)
      extra =
        field.passes +
        (field.passes === 1 ? ' clean pass · ' : ' clean passes · ') +
        (feedback.near ? feedback.summary() + ' · ' : '') +
        field.hits +
        (field.hits === 1 ? ' traffic contact' : ' traffic contacts')
    if (race.event) {
      label = 'Afterburn / ' + race.title
      title = cleared ? (fresh ? 'New best' : 'Race cleared') : won ? 'Target missed' : 'Try again'
      const mark = Afterburn.objective(race.event, p.bestLinks, feedback.near)
      const previous = best?.time || eventTime
      const record = previous && !fresh ? ' · Best ' + time(previous) : ''
      extra = cleared
        ? '✓ ' + race.title + ' cleared'
        : (won ? '✓ Win' : 'Win required') + ' · ' + mark
      if (feedback.near) extra += ' · ' + feedback.summary()
      extra += record + (reported ? ' · Session only' : '')
      if (!race.grid) detail = won ? 'First place' : 'Second place'
    }
    const lead = duel
      ? race.player === 1
        ? ['Driver 2 · Start', () => launch({ ...race, player: 2, first: p.time })]
        : ['Rematch', () => launch({ ...race, player: 1, first: null })]
      : receipt && receipt.advanced
        ? ['Continue', () => garage()]
        : ['Race again', start]
    const buttons = [
      lead,
      ['Watch highlights', watch],
      [
        'Save race card',
        () =>
          MidnightTicket.save({
            player: p,
            rival: r,
            place,
            meridian: meridianTime ? targetTime - meridianTime : null,
            best: best?.time || p.time,
            record: fresh,
            won,
            trackName: driveName,
            rivalName,
            carName: Club.getCar(race.car.id).name,
            identity: race.mode === 'career' ? desk.profile.identity : null,
            solo: race.solo,
          }),
      ],
      [
        receipt && receipt.advanced ? 'Replay race' : 'Garage',
        receipt && receipt.advanced ? start : () => garage(),
      ],
    ]
    if (race.event) {
      buttons[3] = ['Event list', () => garage()]
      if (cleared) {
        const final = race.event === Afterburn.events.at(-1)
        buttons[0] = [
          final ? 'Event list' : 'Next race',
          () => {
            garage()
            if (!final) desk.nextHeat()
          },
        ]
        buttons[3] = ['Race again', start]
      }
    }
    if (receipt?.trophy && race.round < 14)
      buttons[0] = ['Visit workbench', () => openPromotion(race.d + 1)]
    if (receipt?.advanced && race.round === 14)
      buttons[0] = ['Answer Astra', () => openSociety('invitation')]
    if (receipt && race.rematch && won) buttons[0] = ['Meet Astra', () => openSociety('ending')]
    if (race.mode === 'memory') {
      buttons[0] = ['Drive again', start]
      buttons[2] = ['View your key', () => openSociety('credits')]
    }
    if (shift?.marks === 3) {
      buttons[0] = [
        'Next invitation',
        () => {
          garage()
          desk.nextShift()
        },
      ]
      buttons[3] = ['Night shift', () => garage()]
    }
    if (trial) {
      const data = tape.finish()
      if (data)
        buttons.push([
          'Save ghost',
          () => {
            const file = new Blob([JSON.stringify(data)], { type: 'application/json' })
            const link = document.createElement('a')
            link.href = URL.createObjectURL(file)
            link.download =
              'midnight-' +
              driveName.toLowerCase().replaceAll(' ', '-') +
              '-' +
              race.car.id +
              '-ghost.json'
            document.body.append(link)
            link.click()
            link.remove()
            setTimeout(() => URL.revokeObjectURL(link.href), 10000)
          },
        ])
      else extra = 'Only trials under four minutes can be shared.'
    }
    if (race.screen === 'legends') {
      const goal = legendRun?.result(p)
      const finish = desk.finishLegends(race, p.time, goal)
      const actions = [
        ...(finish.next
          ? [
              [
                finish.next,
                () => {
                  race.advance = true
                  garage()
                },
              ],
            ]
          : []),
        ['Race again', start],
        ['Club Legends', () => garage()],
        ['Watch highlights', watch],
        ...(buttons[4] ? [buttons[4]] : []),
      ]
      dialog('result', race.title, finish.title, finish.body, actions)
      finishState.won = finish.celebrate
      director.present(p, race, finish.title, finish.celebrate)
      if (finish.celebrate) director.celebrate()
      radio.play(finish.celebrate ? 'win' : 'finish')
      return
    }
    if (trial) extra = desk.medalLine(race, p.time) + '<br>' + extra
    let transit = ''
    if (meridianTime) {
      const margin = targetTime - meridianTime
      const stamp = margin >= 0 && race.mode === 'race' ? desk.punch({ ...race, deck: p.lane }) : 0
      transit =
        '<span class="transitResult">' +
        (margin >= 0 ? 'Beat Lumen 03 by ' : 'Lumen 03 ahead by ') +
        abs(margin).toFixed(2) +
        ' s' +
        (stamp
          ? ' · ' + (stamp === 3 ? 'Both routes stamped' : routeName(p.lane) + ' stamped')
          : '') +
        '</span><br>'
    }
    const pierResult = pierTime
      ? 'Pier ' +
        pierTime.toFixed(2) +
        ' s · ' +
        abs(targetTime - pierTime).toFixed(2) +
        (pierTime <= targetTime ? ' s early' : ' s late') +
        '<br>'
      : ''
    dialog(
      'result',
      label,
      title,
      '<span class="finishTime"><strong>' +
        time(p.time) +
        '</strong><span>' +
        detail +
        '</span></span>' +
        stats +
        pierResult +
        transit +
        '<span class="receipt">' +
        extra +
        '</span>',
      buttons
    )
    const celebrate = race.event ? cleared : won || trialWin || shift?.fresh || newScore
    finishState.won = !!celebrate
    director.present(p, race, title, celebrate)
    if (celebrate) director.celebrate()
    radio.play(celebrate ? 'win' : 'finish')
  }
  function endUnderground(data) {
    const { title, body, next } = desk.settleUnderground(race, data)
    const actions = data.won
      ? [
          [next, () => garage()],
          ['Race again', start],
        ]
      : [
          ['Retry', start],
          ['Invitations', () => garage()],
        ]
    dialog('result', race.opponent.name + '  /  ' + race.title, title, body, actions)
    director.present(p, race, title, data.won, { clock: data.time })
    if (data.won) director.celebrate()
    radio.play(data.won ? 'win' : 'finish')
  }
  function endWay(data) {
    const { title, body, next } = desk.settleWay(race, data)
    const actions = data.won
      ? [
          [next, () => garage()],
          ['Race again', start],
        ]
      : [
          ['Retry', start],
          ['Back to the car', () => garage()],
        ]
    dialog('result', Club.getCar(race.chapter).name + '  /  ' + race.title, title, body, actions)
    director.present(p, race, title, data.won, { clock: data.time })
    if (data.won) director.celebrate()
    radio.play(data.won ? 'win' : 'finish')
  }
  function endSecond(data) {
    const { title, body } = desk.settleSecond(race, data)
    const advance = race.fit
      ? ['Fit the panels', 'Wire the lights', 'Back to the mill'][race.second]
      : race.second === 2
        ? 'Back to the mill'
        : 'Next test'
    const retry = ['Retry', start]
    const back = ['Workbench', () => garage()]
    const switchSetup = [
      race.part === 'brake' ? 'Try sport tires' : 'Try track brakes',
      () => desk.swapSetup(race),
    ]
    const actions = data.won
      ? [[advance, () => garage()], race.second === 0 ? switchSetup : ['Race again', start]]
      : [retry, back]
    if (!data.won && race.second === 0) actions.push(switchSetup)
    dialog('result', 'Second Keys  /  ' + race.title, title, body, actions)
    director.present(p, race, title, data.won, { clock: data.time })
    if (data.won) director.celebrate()
    radio.play(data.won ? 'win' : 'finish')
  }
  // Keep comparisons in this tab only. A dealer loan can't post a record,
  // award credits, or certify a car in the driver's garage.
  const testTimes = new Map()
  const testKey = (run) => desk.recordKey([run.slot, run.car.id, run.track].join(':'), run.slot)
  function endShakedown(before) {
    const elapsed = p.time - (dt * (p.s - race.to)) / (p.s - before)
    const owned = race.driveKind === 'owned'
    const target = Club.worksTarget(race.car.id, race.track)
    const awarded = owned && desk.settleWorks(race, { time: elapsed, impacts: p.impacts })
    const previous = race.challenge
    const diff = previous ? elapsed - previous.time : 0
    const margin = awarded
      ? 'Clean run · ' + target.toFixed(1) + ' s target met.'
      : previous
        ? abs(diff) < 0.005
          ? 'Matched your last run.'
          : abs(diff).toFixed(2) + (diff < 0 ? ' s quicker' : ' s slower') + ' than your last run.'
        : ''
    // Reuse the ordinary ghost renderer and equal-distance sector timing.
    // Store the previous setup, even when the new one was slower.
    testTimes.set(testKey(race), { lap, time: elapsed })
    const title = awarded ? 'Works certified' : owned ? 'Works test' : 'Test drive'
    const goal = awarded
      ? (Club.rank(desk.profile) >= 3
          ? 'Stage III parts are ready to fit.'
          : 'Reach Elite to fit Stage III parts.') +
        (Club.isUsed(race.car.id) ? ' Laureate wrap unlocked.' : '')
      : owned && !Club.certified(desk.profile, race.car.id)
        ? p.impacts
          ? 'Keep it clean. Beat ' + target.toFixed(1) + ' s without contact.'
          : elapsed > target
            ? 'Cut ' + (elapsed - target).toFixed(2) + ' s to earn your certificate.'
            : 'Garage changed. Check your driver and try again.'
        : owned
          ? 'Certified · ' + Club.getCar(race.car.id).name
          : 'Loan returned · Your garage is unchanged.'
    dialog(
      'result',
      race.title + ' / ' + (race.track === 2 ? 'Neon Harbor' : 'Blackpine'),
      title,
      '<span class="finishTime"><strong>' +
        elapsed.toFixed(2) +
        ' s</strong><span>' +
        Math.round(p.speed * 3.6) +
        ' km/h at the line · ' +
        (p.impacts ? p.impacts + (p.impacts === 1 ? ' hit' : ' hits') : 'Clean') +
        '</span></span>' +
        (margin ? '<br>' + margin : '') +
        '<br><span class="receipt">' +
        goal +
        '</span>',
      [
        [race.screen === 'lot' ? 'Back to the lot' : 'Back to tuning', () => garage()],
        ['Drive again', start],
      ]
    )
    director.present(p, race, title, awarded, { clock: elapsed })
    if (awarded) director.celebrate()
    radio.play(awarded ? 'win' : 'finish')
  }
  function endTest() {
    const other = desk.compare(race, { pierTime, exitSpeed, lane: p.lane })
    const delta = other?.lane === p.lane ? pierTime - other.pierTime : null
    const comparison =
      delta !== null
        ? abs(delta) < 0.005
          ? 'Both setups ran the same time.'
          : abs(delta).toFixed(2) +
            (delta < 0 ? ' s faster' : ' s slower') +
            ' than the other setup.'
        : other
          ? 'Run both setups on the same route to compare.'
          : 'Try the other setup on this route.'
    dialog(
      'result',
      'Test drive / ' + routeName(p.lane),
      race.title,
      '<span class="finishTime"><strong>' +
        pierTime.toFixed(2) +
        ' s</strong><span>At the pier · ' +
        exitSpeed +
        ' km/h at the merge</span></span><br>' +
        comparison +
        '<br><span class="receipt">Free test · Your car is unchanged.</span>',
      [
        [race.fitted ? 'Try without' : 'Try with part', () => desk.run(!race.fitted)],
        ['Retry', start],
        ['Test bench', () => garage()],
      ]
    )
    director.present(p, race, 'At the pier', false, { clock: pierTime })
  }
  function endMill(before) {
    const stats = mountain.report(p)
    const full = race.mode === 'descent'
    if (!full) stats.time -= (dt * (p.s - PineRun.finish)) / (p.s - before)
    const test = race.mode === 'test'
    if (!test && !race.build && !stats.impacts && lap.length < 7999) stats.lap = lap
    const other = test ? desk.compare(race, stats) : null
    const record = test || full ? null : desk.saveMill(race, stats)
    const builds = PineRun.builds
    const next = (race.build + 1) % builds.length
    const tryBuild = (index) => ['Try ' + builds[index][0], () => desk.swapBuild(index)]
    const actions = [
      test
        ? [race.fitted ? 'Try without' : 'Try with part', () => desk.run(!race.fitted)]
        : tryBuild(next),
      ['Retry', start],
      [test ? 'Test bench' : 'Setups', () => garage()],
    ]
    if (!test) {
      for (let i = 0; i < builds.length; i++) {
        if (i !== race.build && i !== next) actions.push(tryBuild(i))
      }
    }
    dialog(
      'result',
      (full ? 'Full descent / ' : 'Mill Run / ') +
        Club.getCar(race.car.id).name +
        ' · ' +
        (test ? race.title : builds[race.build][0]),
      stats.time.toFixed(2) + ' s',
      MillReport.report(race, stats, record, other, desk.temporary),
      actions
    )
  }
  function watch() {
    reel.play()
    state('replay')
    $('closeReel').focus({ preventScroll: true })
    playback(0)
  }
  function stopReplay() {
    if (mode !== 'replay') return
    ;({ p, r, brake } = finishState)
    shot = null
    state('result')
    director.present(p, race, '', finishState.won, { still: true })
    $('options').children[1].focus({ preventScroll: true })
  }
  function playback(delta) {
    shot = reel.view(delta)
    if (!shot) return stopReplay()
    ;({ p, r, brake } = shot)
    const names =
      shown === 4
        ? [sectors[0], 'Daybreak', sectors[4], sectors[5]]
        : shown === 3
          ? [sectors[0], routeName(finishState.p.lane), sectors[3], sectors[5]]
          : shown === 2
            ? [sectors[0], routeName(finishState.p.lane), sectors[3], sectors[5]]
            : shown === 1
              ? [sectors[0], sectors[3], sectors[4], sectors[5]]
              : [sectors[0], sectors[1], routeName(finishState.p.lane), sectors[5]]
    text('shot', '0' + (shot.shot + 1) + '  /  ' + names[shot.shot])
  }
  function held(...names) {
    return names.some((k) => keys.has(k) || [...pads.values()].includes(k))
  }
  function advance() {
    if (count > 0) {
      const digit = Math.ceil(count)
      count = max(0, count - dt)
      if (count < dt * 0.5) count = 0
      if (Math.ceil(count) !== digit) radio.play(count ? 'tick' : 'go')
      return
    }
    const prev = p.impacts
    brake = held('KeyS', 'ArrowDown')
    const gas = pedal()
    if (!gas && tick === 0) return
    const steering = stick.active
      ? stick.sample()
      : Number(held('ArrowRight', 'KeyD')) - Number(held('ArrowLeft', 'KeyA'))
    if (!tick) radio.scene(mode, 1)
    if (!(tick % 6) && lap.length < 7999)
      lap.push([+p.s.toFixed(2), +p.x.toFixed(3), p.lane, +p.slide.toFixed(2), +p.speed.toFixed(2)])
    const hot = p.heat > 0.23
    const before = p.s
    const rivalBefore = r.s
    const input = {
      throttle: gas,
      brake,
      steering,
      drift: sliding(),
    }
    tape?.push(input)
    if (field) field.step(input)
    else {
      step(p, input)
      if (!race.solo) {
        step(r, Racing.rival(p, r, race.level, race.track))
        Pass.separate(p, r)
      }
    }
    if (hot && p.heat === 0 && p.links > 0 && p.impacts === prev) {
      releases++
      points += Math.round(heatPeak * 10) * min(p.links, 5)
    }
    heatPeak = p.combo
    tick++
    feedback.observe(p, field, tick)
    if (race.mode === 'shakedown' && p.s >= race.to) return endShakedown(before)
    if (mountain) {
      mountain.step(p, brake, p.impacts !== prev)
      if (secondRun) {
        const outcome = secondRun.step(p, r, before, rivalBefore, mountain)
        if (outcome) return endSecond(outcome)
      }
      if (race.mill && p.s >= PineRun.finish) return endMill(before)
    }
    if (legendRun) legendRun.step(p, before)
    if (ugRun) {
      const outcome = ugRun.step(p, r, before, rivalBefore, mountain)
      if (outcome) return endUnderground(outcome)
    }
    if (wayRun) {
      const outcome = wayRun.step(p, r, before, rivalBefore, mountain)
      if (outcome) return endWay(outcome)
    }
    if (shown === 2) {
      if (p.s >= Pass.commit && p.s < Pass.rejoin) branchPeak = max(branchPeak, p.speed * 3.6)
      if (before < Pass.join && p.s >= Pass.join) exitSpeed = Math.round(p.speed * 3.6)
      if (before < Club.pierStation && p.s >= Club.pierStation) {
        pierTime = p.time - (dt * (p.s - Club.pierStation)) / (p.s - before)
        if (race.mode === 'test') return endTest()
      }
    }
    if (shown === 3 && before < Lumen.gate && p.s >= Lumen.gate)
      meridianTime = p.time - (dt * (p.s - Lumen.gate)) / (p.s - before)
    if (!(tick % 4) || p.done) reel.sample(p, r, gas, brake, field)
    if (!hot && p.heat > 0.23) radio.play('ready')
    if (race.round === 14) {
      if (before < Pass.join && p.s >= Pass.join)
        mergeTime = p.time - (dt * (p.s - Pass.join)) / (p.s - before)
      if (rivalBefore < Pass.join && r.s >= Pass.join)
        rivalMerge = r.time - (dt * (r.s - Pass.join)) / (r.s - rivalBefore)
    }
    if (p.s >= splits[checkpoint]) {
      compareGhost(splits[checkpoint++])
      if (checkpoint === splits.length && race.mode !== 'free') radio.prepareFinish()
    }
    if (p.impacts !== prev) snap = 1
    snap = max(0, snap - 4 * dt)
    if (p.done) result()
  }
  // Compare equal progress, not screen distance. The fork rejoins before the second split.
  let splits = []
  function compareGhost(at) {
    const opponent = race.challenge || best
    const i = opponent?.lap.findIndex((a) => a[0] >= at)
    if (!(i > 0)) return
    const a = opponent.lap[i - 1][0],
      b = opponent.lap[i][0]
    const ghostTime = (i - 1 + (at - a) / (b - a)) * dt * 6
    const margin = p.time - ghostTime
    $('splitTime').classList.toggle('ahead', margin <= 0)
    const name =
      race.mode === 'shakedown'
        ? 'Last run'
        : race.challenge?.memory
          ? 'First night'
          : race.challenge?.apex
            ? 'Apex'
            : race.challenge?.astra
              ? 'Astra'
              : 'Ghost'
    text('splitTime', name + '  ' + (margin > 0 ? '+' : '−') + abs(margin).toFixed(2) + ' s')
    splitUntil = p.time + 2.7
  }
  function hud() {
    const docks = shown === 2
    const horn = $('horn')
    const active =
      docks &&
      race.mode !== 'shakedown' &&
      !legendRun &&
      !wayRun &&
      !ugRun &&
      ((pierTime ? p.time - pierTime < 3.4 : p.s < Club.pierStation) ||
        (p.time >= targetTime && p.time < targetTime + 1.4))
    horn.hidden = !active
    const city = shown === 3
    const schedule =
      city &&
      (!legendRun || race.legend.rule.section === 'train') &&
      !ugRun &&
      !(wayRun && race.leg === 1) &&
      (meridianTime ? p.time - meridianTime < 3 : p.s < Lumen.gate)
    $('lumen').hidden = !schedule
    $('splitTime').hidden = active || schedule || p.time >= splitUntil
    if (schedule) {
      const ahead = p.s - trainAt(p.time).front
      const gap = targetTime - meridianTime
      $('lumen').classList.toggle('ahead', meridianTime ? gap >= 0 : ahead >= 0)
      text(
        'trainGap',
        meridianTime
          ? (gap >= 0 ? 'Beat train by ' : 'Behind by ') + abs(gap).toFixed(2) + ' s'
          : !tick
            ? (wayRun && race.leg === 0 ? 'Signal · ' : 'Meridian · ') +
              targetTime.toFixed(1) +
              ' s'
            : Math.round(abs(ahead)) + ' m ' + (ahead < 0 ? 'ahead' : 'behind')
      )
    }
    $('passes').hidden = !race.traffic && !race.event
    const targetMet = race.event && Afterburn.met(race.event, p.bestLinks, feedback.near)
    $('passes').classList.toggle('met', !!targetMet)
    if (race.event)
      text(
        'passes',
        targetMet
          ? '✓ Target · Win the race'
          : Afterburn.objective(race.event, p.bestLinks, feedback.near)
      )
    else if (race.traffic)
      text(
        'passes',
        field.passes + ' clean · ' + field.hits + (field.hits === 1 ? ' hit' : ' hits')
      )
    if (active) {
      const gap = targetTime - (pierTime || p.time)
      horn.classList.toggle('missed', gap < 0)
      horn.classList.toggle(
        'signal',
        tick > 0 && (p.time < 1 || (p.time >= targetTime && p.time < targetTime + 1.4))
      )
      text(
        'horn',
        pierTime
          ? 'Pier · ' + abs(gap).toFixed(2) + (gap >= 0 ? ' s early' : ' s late')
          : gap >= 0
            ? 'Aurora  /  ' + gap.toFixed(1) + ' s'
            : 'Horn · +' + abs(gap).toFixed(1) + ' s'
      )
    }
    const order = race.grid ? Lumen.standings(p, r, field.racers, rivalName) : null
    const rank = live
      ? rivals.filter(
          (c) =>
            !c.dnf &&
            (c.s > p.s || (p.done && c.done && Math.floor(c.time * 100) < Math.floor(p.time * 100)))
        ).length
      : order
        ? order.findIndex((entry) => entry.index === 0)
        : p.s >= r.s
          ? 0
          : 1
    const near = order?.[rank ? rank - 1 : 1]
    const other = near?.state || r
    const lead = p.s >= other.s,
      m = (secondRun || wayRun || ugRun || race.mode === 'shakedown' ? race.to : finish) - p.s,
      delta = Math.round(abs(p.s - other.s))
    const section = city
      ? Lumen.section(p)
      : mountain
        ? PineRun.section(p.s, p.lane)
        : docks
          ? p.s < 560
            ? sectors[0]
            : p.s < Pass.commit
              ? sectors[1]
              : p.s < Pass.join
                ? routeName(p.lane)
                : p.s < 2400
                  ? sectors[2]
                  : p.s < Pass.tunnelStart
                    ? sectors[3]
                    : p.s < Pass.tunnelEnd
                      ? sectors[4]
                      : sectors[5]
          : p.s < Pass.tunnelStart
            ? sectors[0]
            : p.s < Pass.tunnelEnd
              ? sectors[1]
              : p.s < Pass.commit
                ? sectors[2]
                : p.s < Pass.join
                  ? p.lane
                    ? 'Service road'
                    : 'Ridge road'
                  : p.s < 2770
                    ? sectors[3]
                    : p.s < 3470
                      ? sectors[4]
                      : sectors[5]
    const ghostS =
      (stockTrace || race.challenge)?.lap?.[Math.floor(tick / 6)]?.[0] ??
      (race.mode === 'shakedown' ? race.to : race.mill ? PineRun.finish : finish)
    text(
      'sector',
      legendRun
        ? legendRun.hint(p)
        : ugRun
          ? ugRun.hint(p)
          : wayRun
            ? wayRun.hint(p)
            : secondRun
              ? secondRun.hint(p)
              : section
    )
    text(
      'gap',
      race.mode === 'shakedown'
        ? race.title
        : race.challenge
          ? (race.challenge.memory
              ? 'First night'
              : race.challenge.apex
                ? 'Apex'
                : race.challenge.astra
                  ? 'Astra'
                  : 'Ghost') +
            ' ' +
            (p.s >= ghostS ? '−' : '+') +
            Math.round(abs(ghostS - p.s)) +
            ' m'
          : stockTrace
            ? PineRun.margin(stockTrace, p)
            : race.solo
              ? race.mode === 'drift'
                ? points + ' pts'
                : race.mode === 'duel'
                  ? 'Driver ' + race.player
                  : race.title
              : delta
                ? (near?.name || rivalName) + ' ' + (lead ? '−' : '+') + delta + ' m'
                : (w <= 360 ? 'Even · ' : 'Level with ') + (near?.name || rivalName)
    )
    if ($('pos').firstChild.data !== String(rank + 1)) $('pos').firstChild.data = String(rank + 1)
    text('timer', time(p.time))
    text(
      'remaining',
      secondRun && race.second < 2
        ? Math.ceil(m) + ' m to bridge'
        : race.mill
          ? Math.ceil(PineRun.finish - p.s) + ' m to bridge'
          : race.mode === 'shakedown' && race.driveKind === 'owned'
            ? Math.ceil(m) +
              ' m · ' +
              (p.impacts
                ? 'Contact'
                : Club.worksTarget(race.car.id, race.track).toFixed(1) + ' s target')
            : race.mode === 'test'
              ? Math.ceil(Club.pierStation - p.s) + ' m to pier'
              : Math.ceil(m) + ' m to go'
    )
    text('km', Math.round(p.speed * 3.6) + '')
    text('gear', 'G' + p.gear)
    $('meter').firstElementChild.style.width = clamp(p.speed / p.tune.top) * 100 + '%'
    const progress =
      secondRun || wayRun || ugRun || race.mode === 'shakedown'
        ? (p.s - race.from) / (race.to - race.from)
        : race.mill
          ? (p.s - PineRun.start) / (PineRun.finish - PineRun.start)
          : p.s / finish
    $('you').style.left = $('course').style.width = clamp(progress) * 100 + '%'
    $('bot').style.left =
      clamp(
        secondRun || wayRun || ugRun || race.mode === 'shakedown'
          ? ((race.mode === 'shakedown' ? ghostS : r.s) - race.from) / (race.to - race.from)
          : stockTrace && race.mill
            ? (ghostS - PineRun.start) / (PineRun.finish - PineRun.start)
            : (race.challenge || stockTrace ? ghostS : r.s) / finish
      ) *
        100 +
      '%'
    if (live) {
      for (let i = 0; i < rivals.length; i++) {
        const pin = racePins[i]
        pin.hidden = !!rivals[i].dnf
        pin.style.left = clamp(rivals[i].s / finish) * 100 + '%'
        pin.style.top = 'calc(50% + ' + (race.opponents[i].index - 1.5) * 3 + 'px)'
      }
    } else if (order) {
      $('rook').style.left = clamp(field.racers[0].s / finish) * 100 + '%'
      $('vale').style.left = clamp(field.racers[1].s / finish) * 100 + '%'
    }
    const line = p.s < Pass.commit ? Number(p.x > 0) : p.lane
    const safe = Pass.braking(p, line)
    const note = tick && p.time >= 0.8 && mountain?.note(p, safe)
    const pace = $('pace')
    pace.hidden = !note
    if (note) {
      pace.dataset.state = note.state
      pace.classList.toggle('left', note.dir === -1)
      pace.style.setProperty('--progress', note.progress * 100 + '%')
      text('paceName', note.label)
      text('paceTurn', note.dir === -1 ? 'Left' : 'Right')
      text('paceTarget', note.target + ' km/h')
      text('paceCue', note.cue)
      pace.dataset.grip = note.grip
      pace.style.setProperty('--used', Math.round(note.used * 100) + '%')
      text('loadLabel', note.grip === 'over' ? 'Slide' : note.grip === 'edge' ? 'Limit' : 'Load')
    }
    const slowing = (docks || city) && p.speed > safe - 2 && safe < p.tune.top - 2
    const auto = touch && stick.auto
    const needsGo = auto && !cruising
    text('driveAction', needsGo ? 'GO' : 'DRIFT')
    $('pedals').classList.toggle('launch', needsGo)
    const hint = count
      ? Math.ceil(count)
      : needsGo
        ? tick
          ? 'Tap GO to accelerate'
          : 'Tap GO to launch'
        : !tick
          ? touch
            ? auto
              ? 'Ready'
              : 'Hold GAS to launch'
            : 'Hold ↑ or W to launch'
          : p.time < 0.8
            ? 'GO'
            : p.s > Pass.split - 250 && p.s < Pass.commit
              ? docks
                ? '← Quay     /     Yard →'
                : city
                  ? '← Skyway    /    Arcade →'
                  : '← Ridge     /     Service →'
              : slowing
                ? 'Brake · ' + Math.round(safe * 3.6) + ' km/h'
                : p.s >= Pass.commit && p.s < Pass.commit + 65
                  ? routeName(p.lane)
                  : m < 190 && m > 50
                    ? 'Finish ahead'
                    : !docks && !city && abs(path(p.s + p.speed * 1.26, p.lane).k) > 0.01
                      ? path(p.s + p.speed * 1.26, p.lane).k < 0
                        ? '❮❮   Brake left'
                        : 'Brake right   ❯❯'
                      : ''
    text('hint', note ? '' : String(hint))
    $('hint').classList.toggle('braking', slowing && !count)
    $('hint').classList.toggle('big', !!count || hint === 'GO')
    $('hint').classList.toggle('launch', !count && !tick)
    feedback.paint(p, touch, needsGo)
  }
  function drawGhost() {
    const opponent = stockTrace || race.challenge || best
    const i = Math.floor(tick / 6),
      a = opponent.lap[i],
      b = opponent.lap[i + 1]
    ghost.group.visible =
      !!a &&
      !!b &&
      (abs(a[0] - p.s) > 3 || abs(a[1] - p.x) > 2.7 || (Pass.divided(p.s) && a[2] !== p.lane)) &&
      abs(a[0] - p.s) < 190
    if (!ghost.group.visible) return
    const t = tick / 6 - i
    ghost.set(
      {
        ...Pass.sample({ s: a[0], x: a[1], lane: a[2] }, { s: b[0], x: b[1], lane: b[2] }, t),
        slide: a[3],
        speed: a[4],
        tilt: 0,
        sway: 0,
        drift: 0,
        steer: 0,
      },
      elapsed
    )
  }
  // The camera travels around the passenger side of the starter, then
  // settles just inside the open door. All coordinates are in bay space.
  function meetAstra({ phase, seconds }, calm) {
    const smooth = (n) => {
      const x = clamp(n)
      return x * x * (3 - 2 * x)
    }
    const time = phase === 'arrival' && !calm ? seconds : 3.55
    const first = smooth(time / 1.65),
      second = smooth((time - 1.65) / 1.75)
    const reveal = smooth((time - 0.35) / 2.45)
    const depart = phase === 'gone' && !calm ? smooth((seconds - 0.5) / 1.3) : 0
    const along = (a, b, c) => mix(mix(a, b, first), c, second)
    const point = workshop.point
    const eye = point(along(3.6, 2.7, 1.6), along(1.76, 1.24, 1.14), along(6.3, 0.8, -1.6))
    const aim = point(
      mix(0.1, 2.05, reveal) - 0.7 * depart,
      mix(0.82, 0.75, reveal),
      mix(-0.2, -8.05, reveal)
    )
    camera.position.copy(eye)
    camera.lookAt(aim)
    const fit = (2 * Math.atan(6.45 / (2 * camera.aspect * 5.7)) * 180) / PI
    camera.fov = mix(max(47, fit), max(38, fit), reveal)
    camera.setViewOffset(w, h, 0, (portrait ? 0.08 : 0.06) * h, w, h)
  }
  function render(p, focus) {
    const menu = mode === 'garage' || mode === 'help' || mode === 'lobby'
    const interior = menu && workshop?.group.visible
    const calm = reduced.matches,
      t = calm ? 0 : elapsed
    const sec = min(0.1, max(0, elapsed - lastFrame))
    lastFrame = elapsed
    if (mode === 'promotion') {
      visit.frame(sec, calm, w, h)
      return
    }
    if (mode === 'society') {
      chapter.frame(sec, calm, w, h)
      return
    }
    if (menu && desk.screen === 'way' && longStage) {
      longStage.frame(renderer, sec, calm, w, h)
      fx.clearRect(0, 0, w, h)
      return
    }
    if (menu && desk.screen === 'second' && secondBay) {
      secondBay.frame(renderer, sec, calm, w, h)
      fx.clearRect(0, 0, w, h)
      return
    }
    const driving = mode === 'race' || mode === 'pause'
    const bumper = driving && !focus && cameraIndex === 2
    const wide = driving && !focus && cameraIndex === 1
    const sceneTime = interior ? desk.firstNight() : null
    if (interior) workshop.frame({ ...sceneTime, time: t, calm })
    if (menu) {
      const deck = desk.screen !== 'home'
      const berth = !interior && shown === 2
      const city = !interior && shown === 3
      const coast = !interior && shown === 4
      const mill = !interior && shown === 1 && (desk.screen === 'mill' || desk.screen === 'test')
      // Track out from the taillights on first arrival. Keep the actual car
      // between the wordmark and the two thumb controls on a portrait phone.
      const pull = !calm && !deck && city ? (1 - clamp(t / 2.35)) ** 3 : 0
      // The same car stays parked in view beneath the club menu as it rolls in.
      const menuShift = !deck && !calm ? desk.directory : 0
      const angle = desk.rotation
      carAngle +=
        Math.atan2(sin(angle - carAngle), cos(angle - carAngle)) *
        (calm ? 1 : 1 - Math.exp(-sec * 6.6))
      p.x = 2.1
      p.s = coast ? 2716 : city ? 2750 : mill ? 2440 : berth ? 2622 : 44
      const v = interior ? { x: 0, y: 0, z: 0 } : path(p.s, 0, p.x)
      camera.fov = portrait ? Math.max(58, 38 / camera.aspect) : Math.max(42, 70 / camera.aspect)
      sky.rotation.y = berth || mill || city ? PI + 0.17 : PI - (portrait ? 0.55 : 0.59)
      const orbit =
        (interior ? 0 : carAngle) -
        (coast ? v.a - 0.49 : city ? v.a - 0.76 : mill ? v.a + 0.52 : berth ? v.a - 0.6 : 0.74) +
        0.055 * sin(t * 0.32) -
        0.43 * pull
      const ticket = desk.screen === 'underground' || desk.screen === 'legends'
      const shortTicket = ticket && portrait && h < 720
      const distance = shortTicket
        ? 9 + Math.max(0, 625 - h) / 28
        : portrait
          ? deck
            ? 9.0
            : 7.7
          : deck
            ? 8.55
            : 7.75
      camera.position.set(
        v.x + (distance - 1.85 * pull) * sin(orbit),
        v.y + 1.55 + 0.08 * cos(t * 0.42) - 0.82 * pull,
        v.z + (distance - 1.85 * pull) * cos(orbit)
      )
      camera.lookAt(v.x, v.y + 0.62, v.z)
      camera.setViewOffset(
        w,
        h,
        portrait
          ? 0
          : (ticket && h <= 605
              ? -0.266
              : desk.screen === 'afterburn' && h <= 530
                ? -0.245
                : deck
                  ? -0.204
                  : -0.175 - 0.04 * menuShift) * w,
        (shortTicket
          ? -Math.min(0.425, 0.31 + (720 - h) * 0.00076)
          : ticket && !portrait && h <= 605
            ? 0.038
            : coast && deck
              ? portrait
                ? -0.35
                : -0.105
              : portrait
                ? deck
                  ? -0.31
                  : -0.045 - 0.2 * menuShift
                : deck
                  ? -0.052
                  : -0.105) * h,
        w,
        h
      )
      if (desk.inspecting) {
        camera.clearViewOffset()
        const radius = 7
        camera.fov = Math.max(36, (360 / PI) * Math.atan(3.05 / (radius * camera.aspect)))
        camera.position.set(
          v.x + radius * sin(orbit),
          v.y + (portrait ? 2.3 : 1.43),
          v.z + radius * cos(orbit)
        )
        camera.lookAt(v.x, v.y + 0.69, v.z)
      }
      if (desk.screen === 'story' && sceneTime.phase !== 'invite') meetAstra(sceneTime, calm)
      if (desk.screen === 'story' && sceneTime.phase === 'invite') {
        camera.position.copy(workshop.point(-3.95, 1.2, 5.6))
        camera.lookAt(0, 0.68, 0)
        camera.fov = portrait ? Math.max(58, 39 / camera.aspect) : 42
        camera.setViewOffset(w, h, 0, h * (portrait ? 0.08 : 0.08), w, h)
      }
    } else if (focus && (focus.solo || (!calm && (focus.grid || focus.phase !== undefined)))) {
      camera.clearViewOffset()
      sky.rotation.y = PI + 0.17
      director.lens(camera, p, portrait, w, h)
    } else if (shot && !calm) {
      camera.clearViewOffset()
      sky.rotation.y = PI + 0.17
      MotorHighlights.direct(camera, p, shot.shot, shot.phase, portrait)
    } else {
      camera.clearViewOffset()
      sky.rotation.y = PI + 0.17
      const a = path(p.s, p.lane, p.x),
        entry = calm ? 0 : clamp(count / 2.4) ** 2,
        dist = (wide ? 9.6 : 7.15) + p.speed * 0.013 + entry * 3.9
      // A tire catch can reverse the slide in one tick. Ease the camera independently.
      chaseSteer = mix(chaseSteer, clamp(p.slide * 0.034, -0.37, 0.37), 1 - Math.exp(-sec * 10))
      chaseZoom = mix(
        chaseZoom,
        (10 * p.speed) / 64 + (p.boost > 0 ? 3 : 0),
        1 - Math.exp(-sec * 7)
      )
      const steer = chaseSteer,
        ang = a.a + steer * 0.38 + entry * 0.21
      const shake = calm ? 0 : snap * 0.07
      camera.fov = (portrait ? 81 : 55) + (calm ? 0 : chaseZoom)
      camera.position.set(
        a.x - dist * sin(ang) + shake * cos(t * 81),
        a.y + 2.69 - a.pitch * dist + entry * 2.18 + shake * sin(t * 41),
        a.z + dist * cos(ang)
      )
      const c = Pass.look(p, 12, 0.88)
      camera.lookAt(c.x + sin(ang) * 0.8, c.y + 0.44, c.z - cos(ang) * 0.8)
      if (wide) {
        camera.position.y += 1.32
        camera.fov += 5
        camera.lookAt(c.x, c.y + 0.34, c.z)
      }
      if (bumper) {
        const nose = Pass.look(p, 1.64),
          ahead = Pass.look(p, 19, 0.84)
        camera.fov = (portrait ? 88 : 69) + (calm ? 0 : chaseZoom * 0.65)
        camera.position.set(nose.x, nose.y + 1.04 + shake * 0.25, nose.z)
        camera.lookAt(ahead.x, ahead.y + 0.74, ahead.z)
      }
      camera.rotateZ(-a.bank * 0.45 + (calm ? 0 : p.sway * 0.22))
    }
    camera.updateProjectionMatrix()
    sky.position.copy(camera.position)
    car.group.visible = !bumper && !(focus?.index >= 0)
    if (car.group.visible) car.set(p, t, focus?.pose ? p.brake : brake)
    if (shown === 4) {
      if (interior) course.userData.coast.reset()
      else course.userData.coast.frame(p.s, menu ? t : p.time, calm, daylight)
    }
    if (shown === 1 && !interior) course.userData.blackpine?.(p.s, t, calm)
    if (shown === 3 && !interior) {
      course.userData.glass?.(p.s, t, calm)
      express(menu ? p.s + (portrait ? 13 : 22) : trainAt(p.time).front, p.s, t, calm)
    }
    if (shown === 2)
      course.userData.harbor?.(
        p.s,
        t,
        calm,
        !driving || !tick
          ? ''
          : p.time < 1
            ? 'start'
            : p.time >= targetTime && p.time < targetTime + 1.4
              ? 'horn'
              : ''
      )
    if (interior) {
      car.group.position.set(0, 0, 0)
      car.group.rotation.set(0, -carAngle, 0)
    }
    if (live && driving) {
      for (let i = 0; i < rivals.length; i++) {
        const model = liveModels[i],
          remote = rivals[i]
        if (focus?.index === i) model.follow(p, t)
        else if (remote.dnf) model.group.visible = false
        else model.setLive(p, remote, t, bumper)
      }
    } else {
      rival.group.visible =
        !menu && !focus?.solo && !race?.solo && abs(p.s - r.s) < 250 && r.s < finish
      if (rival.group.visible) rival.set(r, t, r.brake)
    }
    motorcade(menu || focus?.solo ? null : shot?.field || field, p, t)
    ghost.group.visible = false
    const racing = mode === 'race' || mode === 'pause'
    if (course.userData.stockLines) course.userData.stockLines.visible = racing && !!stockTrace
    if (course.userData.legendSigns) course.userData.legendSigns.visible = !menu && !!race?.legend
    if (course.userData.undergroundSigns)
      course.userData.undergroundSigns.visible = !menu && race?.mode === 'underground'
    if (course.userData.waySigns) course.userData.waySigns.visible = !menu && race?.mode === 'way'
    if (course.userData.secondSigns)
      course.userData.secondSigns.visible = !menu && race?.mode === 'second'
    if (racing && !focus && (stockTrace?.lap || race?.challenge || best)) drawGhost()
    renderer.render(scene, camera)
    fx.clearRect(0, 0, w, h)
    director.confetti(fx, w, h)
    if (live && driving && !focus) driverMarkers(bumper)
    if (!menu && !focus) {
      if (!calm && !shot && !bumper) wake()
    }
    if (
      interior ||
      calm ||
      (p.s > Pass.tunnelStart && p.s < Pass.tunnelEnd) ||
      (shown === 4 && p.s > Pass.tunnelStart)
    )
      return
    const speed = p.speed / 64
    const downpour = race?.mode === 'second' && race.second === 2
    fx.strokeStyle = downpour ? '#e1efff58' : '#dfefff41'
    fx.lineWidth = downpour ? 1.03 : 0.82
    fx.beginPath()
    for (let i = 0; i < (downpour ? 450 : 260); i++) {
      const n = ((i * 83.77 + ((i % 17) + 45) * t * 0.75) % (w + 130)) - 75
      const v = ((i * 63.39 + t * (419 + (i % 21) * 13)) % (h + 54)) - 34
      const dx = (n - w / 2) * speed * 0.042,
        dy = (v - h / 2) * speed * 0.041
      fx.moveTo(n, v)
      fx.lineTo(n + dx - 2.5, v + 8 + (i % 7) + dy)
    }
    fx.stroke()
  }
  function wake() {
    const push = clamp((p.speed - 13) / 42)
    if (push <= 0) return
    fx.save()
    fx.globalCompositeOperation = 'lighter'
    for (const k of [-1, 1]) {
      // Motion of each wheel in screen space drives its own sheet of spray.
      const world = car.group.localToWorld(new T.Vector3(k * 1.05, 0.24, 1.8)).project(camera)
      const x = (world.x + 1) * 0.5 * w,
        y = (1 - world.y) * 0.5 * h
      const blur = p.drift * 0.24 + push * 0.14
      for (let i = 0; i < 42; i++) {
        const t = (elapsed * (2 + (i % 7) * 0.15) + i * 0.73491) % 1
        const dx = t * (w * 0.08 * k + sin(i * 62) * h * 0.056) - p.slide * h * 0.012 * t
        const dy = t * h * (0.102 + sin(i * 54.92) * 0.077) - (1 - t) * t * 0.17 * h * p.drift
        fx.strokeStyle = 'rgba(183,196,228,' + (1 - t) * blur + ')'
        fx.lineWidth = (i % 7) * 0.36 + 0.3
        fx.beginPath()
        fx.moveTo(x + dx, y + dy)
        fx.lineTo(x + dx * 1.12, y + dy * 1.12)
        fx.stroke()
      }
      if (snap > 0 && Math.sign(p.x) === k) {
        fx.strokeStyle = '#ffc163'
        fx.lineWidth = 1.8
        for (let i = 0; i < 18; i++) {
          const t = (elapsed * 5 + i * 0.281) % 1,
            dx = k * w * t * 0.14,
            dy = h * (sin(i * 1.4) * 0.1 - 0.08) * t
          fx.beginPath()
          fx.moveTo(x + dx, y + dy)
          fx.lineTo(x + dx * 1.12, y + dy * 1.12)
          fx.stroke()
        }
      }
    }
    if (p.boost > 0) {
      fx.lineWidth = 1.65
      for (let i = 0; i < 70; i++) {
        const f = (elapsed * 2.66 + i * 0.731) % 1
        const x = cos(i * 4.18) * w * 0.72,
          y = sin(i * 4.18) * h * 0.78
        const k = 0.36 + 0.61 * f
        fx.strokeStyle = 'rgba(115,238,255,' + f * 0.24 * clamp(p.boost * 3) + ')'
        fx.beginPath()
        fx.moveTo(w / 2 + x * k, h * 0.42 + y * k)
        fx.lineTo(w / 2 + x * (k + 0.15), h * 0.42 + y * (k + 0.15))
        fx.stroke()
      }
    }
    fx.restore()
  }
  // A color and call sign stay with the actual car through close passes.
  function driverMarkers(bumper) {
    const labels = []
    for (let i = 0; i < rivals.length; i++) {
      const model = liveModels[i],
        remote = rivals[i],
        driver = race.opponents[i]
      const gap = remote.s - p.s
      if (!model.group.visible || remote.done || gap > 105 || gap < (bumper ? 3 : -3)) continue
      if (Pass.divided(remote.s) && Pass.divided(p.s) && remote.lane !== p.lane) continue
      const roof = model.group.position.clone()
      roof.y += 1.7
      roof.project(camera)
      const x = (w * (1 + roof.x)) / 2,
        y = (h * (1 - roof.y)) / 2
      if (roof.z > 1 || roof.z < 0 || y < 0.24 * h || y > 0.71 * h || x < 13 || x > w - 13) continue
      fx.save()
      fx.translate(x, y)
      fx.globalAlpha = clamp((108 - gap) / 38)
      fx.lineWidth = 2
      fx.strokeStyle = '#060b23'
      fx.fillStyle = driver.paint
      fx.beginPath()
      fx.moveTo(-9, -7)
      fx.lineTo(0, -4)
      fx.lineTo(9, -7)
      fx.lineTo(0, 1)
      fx.closePath()
      fx.stroke()
      fx.fill()
      if (gap > 3 && y > h * 0.33 && x > 24 && x < w - 24) {
        fx.font = 'italic 900 ' + (w > 920 ? 13 : 11) + 'px Arial'
        const label = driver.label.toUpperCase()
        const width = min(fx.measureText(label).width, w > 920 ? 156 : 108)
        const center = clamp(x, width / 2 + 6, w - width / 2 - 6)
        if (
          !labels.some((b) => abs(center - b.x) < (width + b.width) / 2 + 10 && abs(y - b.y) < 25)
        ) {
          labels.push({ x: center, y, width })
          fx.textAlign = 'center'
          fx.lineWidth = 4
          fx.lineJoin = 'round'
          fx.strokeText(label, center - x, -13, width)
          fx.fillStyle = '#fff8eb'
          fx.fillText(label, center - x, -13, width)
        }
      }
      fx.restore()
    }
  }
  function driveLive() {
    brake = held('KeyS', 'ArrowDown')
    const frame = live.drive(
      {
        throttle: pedal(),
        brake,
        steering: Number(held('ArrowRight', 'KeyD')) - Number(held('ArrowLeft', 'KeyA')),
        drift: sliding(),
      },
      stick.active ? stick.sample : null
    )
    if (frame.chime) radio.play(frame.count ? 'tick' : 'go')
    if (frame.first) radio.scene('race', 1)
    if (frame.gate && shown === 3) meridianTime = frame.gate
    if (frame.gate && shown === 2) pierTime = frame.gate
    mountain?.step(frame.player, brake, p.impacts !== frame.player.impacts)
    if (p.impacts !== frame.player.impacts) snap = 1
    snap = max(0, snap - 4 * dt * max(0, frame.tick - tick))
    if (p.heat <= 0.23 && frame.player.heat > 0.23) radio.play('ready')
    p = frame.player
    rivals = frame.rivals
    let nearest = -1
    for (let i = 0; i < rivals.length; i++) {
      if (rivals[i].dnf) continue
      if (nearest < 0 || abs(rivals[i].s - p.s) < abs(rivals[nearest].s - p.s)) nearest = i
    }
    r = rivals[max(nearest, 0)]
    rivalName = race.opponents[max(nearest, 0)].label
    count = frame.count
    tick = frame.tick
    if (frame.lost && cruising) off()
    if (!frame.lost) feedback.observe(p, field, tick)
    hud()
    if (nearest < 0) text('gap', 'Last driver running')
    if (frame.message) {
      text(
        'hint',
        frame.message === 'Hold gas' && touch && stick.auto
          ? cruising
            ? 'Ready'
            : 'Tap GO'
          : frame.message
      )
      $('hint').classList.toggle('big', frame.message.length <= 2)
      $('hint').classList.remove('braking', 'launch')
    }
    if (p.done) text('remaining', 'Across the line')
    director.update(race, frame, count, rivalName)
  }
  function loop(now) {
    const delta = clamp((now - prior) / 1000, 0, 0.1)
    prior = now
    if (!document.hidden) {
      if (mode === 'replay') playback(delta)
      if (mode === 'race' && live) driveLive()
      else if (mode === 'race') {
        acc += delta
        while (acc + 1e-9 >= dt && mode === 'race') {
          advance()
          acc -= dt
        }
        if (mode === 'race') {
          hud()
          director.update(race, null, count, rivalName)
        }
      }
      const rolling = mode === 'result' && director.animateFinish(delta)
      if (rolling || !['pause', 'result'].includes(mode)) elapsed += delta
      if (mode === 'garage') desk.tick(delta, reduced.matches)
      if (delta > 0.038) slow++
      else slow = max(0, slow - 0.5)
      if (slow > 22 && pixelCap > 0.78) {
        pixelCap = max(0.78, pixelCap * 0.83)
        slow = 0
        size()
      }
      const focus = director.view
      acoustics(focus?.pose || p, focus)
      render(focus?.pose || p, focus)
    }
    requestAnimationFrame(loop)
  }
  $('closeReel').onclick = stopReplay
  $('pause').onclick = pause
  // Clicking a header tool with a mouse must not steal Space from the next drift.
  for (const b of [$('full'), $('sound')]) {
    b.addEventListener('click', (event) => {
      if (event.detail > 0 && mode === 'race') b.blur()
    })
  }
  $('full').hidden = !document.fullscreenEnabled
  $('full').onclick = async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen()
      else await $('stage').requestFullscreen()
    } catch {
      $('full').hidden = true
    }
  }
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (e.pointerType === 'touch' || e.pointerType === 'pen') useTouch(true)
      else if (
        e.pointerType === 'mouse' &&
        finePointer.matches &&
        !e.target.closest?.('[data-key],.steerRail,.steerOpen,#steerSheet')
      )
        useTouch(false)
    },
    true
  )
  const driveKeys = new Set([
    'KeyW',
    'KeyA',
    'KeyS',
    'KeyD',
    'ArrowUp',
    'ArrowDown',
    'ArrowLeft',
    'ArrowRight',
    'Space',
    'ShiftLeft',
    'ShiftRight',
  ])
  window.addEventListener('keydown', (e) => {
    const k = e.code
    if (document.querySelector('dialog[open]')) return
    if (mode === 'lobby' && e.target.matches?.('select,input')) return
    if (e.altKey || e.ctrlKey || e.metaKey) return
    if (director.finishing && ['Enter', 'Space', 'Escape', 'KeyP'].includes(k)) {
      e.preventDefault()
      if (!e.repeat) director.reveal()
      return
    }
    if (mode === 'promotion') {
      if (!e.repeat && k === 'Escape') visit.skip()
      if (!e.repeat && k === 'KeyM') radio.toggle()
      if (!e.repeat && k === 'KeyF') $('full').click()
      return
    }
    if (mode === 'society') {
      if (!e.repeat && k === 'Escape') exitSociety()
      if (!e.repeat && k === 'KeyM') radio.toggle()
      if (!e.repeat && k === 'KeyF') $('full').click()
      return
    }
    if (!e.repeat && driveKeys.has(k)) useTouch(false)
    if (mode === 'garage' && desk.inspecting && ['ArrowLeft', 'ArrowRight'].includes(k)) {
      e.preventDefault()
      desk.rotate(k === 'ArrowLeft' ? -0.22 : 0.22)
      return
    }
    if (mode === 'race' && ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'].includes(k))
      e.preventDefault()
    if (e.repeat) return
    if ((e.code === 'Space' || e.code === 'Enter') && e.target.matches?.('button, a')) {
      if (e.code === 'Space' && mode === 'race') e.target.click()
      return
    }
    if (k === 'KeyV' && live && mode === 'race') director.next()
    else if (k === 'KeyC' && (mode === 'race' || mode === 'pause')) cycleCamera()
    else if (radio.available && k === 'KeyN') radio.skip(e.shiftKey ? -1 : 1)
    else if (k === 'KeyF') $('full').click()
    else if (k === 'KeyM') radio.toggle()
    else if (k === 'Escape' || k === 'KeyP') {
      if (live && mode === 'lobby') live.back()
      else if (shot) stopReplay()
      else if (mode === 'race') pause()
      else if (mode === 'pause') state('race')
      else if (mode === 'garage') desk.escape()
      else garage()
    } else if (k === 'KeyR' && race && !live) start()
    else if (
      mode === 'garage' &&
      desk.screen === 'home' &&
      !desk.directory &&
      ['Enter', 'Space', 'KeyW', 'ArrowUp'].includes(k) &&
      !document.activeElement.matches('button,a')
    ) {
      e.preventDefault()
      start()
      keys.add(k)
    } else if (mode === 'race') keys.add(k)
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  const buttons = [...document.querySelectorAll('[data-key]')]
  function refreshPads() {
    for (const b of buttons) b.classList.toggle('held', [...pads.values()].includes(b.dataset.key))
  }
  for (const b of buttons) {
    // Crossing the line hides the pedals. Don't synthesize a tap on a menu
    // action (including Leave room) under a finger still holding the gas.
    b.addEventListener('touchend', (e) => e.preventDefault(), { passive: false })
    b.onpointerdown = (e) => {
      e.preventDefault()
      b.setPointerCapture(e.pointerId)
      if (touch && stick.auto && b.dataset.key === 'Space') cruising = true
      pads.set(e.pointerId, b.dataset.key)
      refreshPads()
    }
    b.onpointermove = (e) => {
      if (!pads.has(e.pointerId) || mode !== 'race') return
      // A vertical wobble or the gap between circles shouldn't drop a linked
      // slide. Stay in this finger's row and switch at the closest pad.
      let target = b,
        distance = Infinity
      for (const pad of b.parentElement.children) {
        if (pad.hidden) continue
        const box = pad.getBoundingClientRect()
        const gap = abs(e.clientX - box.x - box.width / 2)
        if (gap < distance) {
          target = pad
          distance = gap
        }
      }
      if (target.dataset.key !== pads.get(e.pointerId)) {
        if (touch && stick.auto && target.dataset.key === 'Space') cruising = true
        pads.set(e.pointerId, target.dataset.key)
        refreshPads()
      }
    }
    b.onpointerup =
      b.onpointercancel =
      b.onlostpointercapture =
        (e) => {
          if (e.type === 'pointercancel' && pads.has(e.pointerId)) cruising = false
          pads.delete(e.pointerId)
          refreshPads()
        }
  }
  function interrupt() {
    if (live) return off()
    if (shot) stopReplay()
    else pause()
  }
  // Three.js recreates its GPU resources when the browser restores the context.
  // Keep the timer stopped and wait for an explicit Resume in the meantime.
  $('graphics').addEventListener('cancel', (e) => e.preventDefault())
  $('road').addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    interrupt()
    $('graphics').showModal()
  })
  $('road').addEventListener('webglcontextrestored', () => $('graphics').close())
  window.addEventListener('blur', interrupt)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interrupt()
  })
  document.oncontextmenu = (e) => e.preventDefault()
  desk = window.Pit({
    afterburnBest: (id) => readRecord(id)?.best?.time,
    promote: openPromotion,
    portrait: licensePortrait,
    printBay,
    society: openSociety,
    launch,
    help: how,
    preview,
    rev,
    sound: radio.play,
    connect: LiveRace.available ? connect : null,
  })
  garage(true)
  function shortcut() {
    if (live || mode !== 'garage') return
    if (LiveRace.auto) return connect()
    if (location.hash === '#account' && window.Keeper) {
      desk.go('drivers')
      return window.Keeper.open()
    }
    if (location.hash === '#long-way-home' || Club.isTrip(location.hash.slice(1)))
      return desk.openWay(location.hash.slice(1))
    if (location.hash === '#legends') return desk.go('legends')
    if (location.hash === '#used') return desk.openUsed()
    if (location.hash === '#underground') return desk.go('underground')
    if (location.hash === '#second-keys') return desk.go('second')
    if (location.hash === '#drivers') return desk.go('drivers')
    if (location.hash === '#radio') return radio.open()
    if (location.hash === '#license') {
      if (desk.screen !== 'home') desk.go('home')
      return desk.openLicense()
    }
    if (location.hash === '#afterburn') return desk.go('afterburn')
    if (location.hash === '#apex') desk.glass('apex')
    if (location.hash === '#rush') desk.glass(false, true)
    if (location.hash === '#summit') desk.blackpine(4, 4)
    if (location.hash === '#blackpine-apex') desk.blackpine(3, 5)
    if (location.hash === '#night') desk.go('night')
    if (location.hash === '#challenge') desk.glass(true)
    if (location.hash === '#glass' || location.hash === '#glass-district') desk.glass()
    if (location.hash === '#first-night') desk.openNight()
    if (location.hash === '#society') {
      if (desk.profile.handoff) return openPromotion(desk.profile.handoff)
      if (desk.profile.round === 15) openSociety(desk.profile.medal ? 'ending' : 'invitation')
      else desk.go('career')
    }
    if (location.hash === '#sunbreak' || location.hash === '#daybreak') desk.daybreak()
    if (location.hash === '#sunbreak-apex') desk.daybreak(true)
    if (location.hash === '#blackpine' || location.hash === '#mill-run') desk.blackpine()
    if (location.hash === '#mill-run') desk.go('mill')
    if (location.hash === '#descent') desk.openDescent()
  }
  shortcut()
  window.addEventListener('hashchange', shortcut)
  requestAnimationFrame(loop)
})()
