// A handoff presents an earned cup. It never buys a car or settles a race.
// The same sequence can be opened from Standings as a keepsake.
window.MovingUp = function ({
  scene,
  renderer,
  workshop,
  car,
  driver,
  photo,
  level,
  shelfOnly,
  slot,
  sound,
  leave,
}) {
  const T = THREE,
    root = document.getElementById('promotion')
  const { mix, clamp } = Pass
  const smooth = (n) => {
    const k = clamp(n)
    return k * k * (3 - 2 * k)
  }
  const rank = Math.min(level, 4)
  const previous = level - 1,
    won = Club.cups[previous],
    cup = Club.cups[rank]
  const rival = Club.rivals[previous],
    next = Club.rivals[rank]
  const road = Club.tracks[cup.rounds[0]].name
  const feature = Club.cars.find((c) => c.division === level)
  const accent = ['#ff9c4c', '#72fadf', '#b399fe', '#ffe794'][rank - 1]
  const table = Club.standings(driver, previous)
  const note = [
    'I promised you the warehouse. The lock sticks. Lift the door a little when you turn the key.',
    'I wore a groove in that floor trying to get the brakes right. Your turn. Try the second drawer.',
    'You can hear Aurora from the new place. When she sounds her horn, look out over the water.',
    'I took the last train home. Someone in a blue Solstice was waiting outside your new place.',
  ][previous]
  const invitation = [
    'Bring that car up to the mill. I want to see how late you brake.',
    'I’ll be at the pier. Think you can get there before the second horn?',
    'I’ll take the top deck. First one to Meridian buys breakfast.',
    'Meet me at the tunnel before sunrise. There’s something I want you to see.',
  ][previous]
  const bench = shelfOnly ? null : PitBench({ driver, slot, level, photo, accent })
  const lens = new T.PerspectiveCamera(38, 1, 0.09, 90)
  const model = Club.spec(driver.selected, driver.garage[driver.selected])
  const parked = Pass.spawn()
  const fog = scene.fog
  scene.fog = null
  parked.x = 0
  car.configure(model.id, model.paint, null, model.plate, {
    ...model.style,
    number: driver.identity?.number,
  })
  car.group.visible = true
  car.set(parked, 0)
  car.group.position.set(0, 0, 0)
  car.group.rotation.set(0, -1.52, 0)
  workshop.set(rank, level, driver.contracts)
  workshop.group.visible = true
  const bay = 'Bay 0' + (rank + 1)
  let stage = 'bench',
    age = 0,
    clock = 0,
    calm = false,
    focused = false,
    stamped = false
  const button = (id, label, style = '') =>
    '<button type="button" class="' + style + '" data-move="' + id + '">' + label + '</button>'
  root.style.setProperty('--bay', accent)
  root.innerHTML =
    '<div class="moveLabel"></div><div class="moveBody"></div>' +
    button('skip', 'Skip', 'moveSkip') +
    '<div class="moveCut"></div>'
  const body = root.querySelector('.moveBody'),
    place = root.querySelector('.moveLabel')
  const cut = root.querySelector('.moveCut'),
    skip = root.querySelector('.moveSkip')
  const caption = (by, words) => '<p><b>' + by + '</b> “' + words + '”</p>'
  const focus = () => body.querySelector('.go')?.focus({ preventScroll: true })
  function display(nextStage) {
    stage = root.dataset.beat = nextStage
    age = 0
    focused = false
    const found = stage === 'bench',
      close = stage === 'cups'
    skip.textContent = found ? 'Skip' : 'Continue'
    skip.hidden = shelfOnly
    place.textContent = found ? won.bay + '   /   Workbench' : bay + '   /   ' + cup.bay
    body.innerHTML = found
      ? '<div class="moveEyebrow">' +
        won.name +
        ' cup   /   Champion</div>' +
        '<h2>New<br><em>keys.</em></h2>' +
        caption(rival.name, note) +
        '<div class="buttons">' +
        button('take', 'Take the keys &nbsp; ↗', 'go') +
        '</div>' +
        '<button type="button" class="moveKey" tabindex="-1" aria-hidden="true" data-move="take"></button>'
      : close
        ? '<div class="moveEyebrow">Trophy shelf &nbsp; / &nbsp; 0' +
          level +
          ' of 05</div>' +
          '<h2>' +
          won.name +
          '<br><em>cup.</em></h2>' +
          '<p><b>Points</b> You ' +
          table.you +
          ' &nbsp; / &nbsp; ' +
          rival.name +
          ' ' +
          table.rival +
          '<br>' +
          won.sponsor +
          ' &nbsp; · &nbsp; ' +
          table.count +
          '/3 marks' +
          (table.complete ? '<br>' + table.reward : '') +
          '</p>' +
          '<div class="buttons">' +
          (shelfOnly
            ? button('events', 'Back to race book', 'go')
            : button('back', 'Back to the car', 'go')) +
          '</div>'
        : '<div class="moveSeal"><canvas width="600" height="256" aria-label="' +
          cup.name +
          ' license stamp"></canvas></div>' +
          '<div class="moveEyebrow">' +
          road +
          ' &nbsp; / &nbsp; Next rival</div>' +
          '<h2>' +
          next.name +
          '<em>.</em></h2><p>“' +
          invitation +
          '”</p>' +
          '<div class="buttons">' +
          (level === 1 ? button('second', 'Pip’s note &nbsp; ↗', 'go') : '') +
          button('lot', 'See ' + feature.name + ' &nbsp; ↗', level === 1 ? '' : 'go') +
          button('shop', 'Workshop') +
          '</div>' +
          '<div class="moveLinks">' +
          button('cups', 'View trophy') +
          button('events', 'Race book &nbsp; →') +
          '</div>'
    if (!found && !close) {
      const ctx = body.querySelector('canvas').getContext('2d')
      DriverCard.stamp(ctx, level, 300, 128, 574)
      if (nextStage === 'bay' && !calm) sound('shutter')
    }
    body.inert = nextStage === 'bay' && !calm
    body.style.opacity = body.inert ? '0' : '1'
    if (!body.inert) {
      focus()
      focused = true
    }
  }
  display(shelfOnly ? 'cups' : 'bench')
  function exit(destination = shelfOnly ? 'events' : 'career') {
    leave(destination)
  }
  root.onclick = (e) => {
    const action = e.target.closest('button')?.dataset.move
    if (action === 'skip') return exit()
    if (action === 'take' && stage === 'bench') {
      sound('purchase')
      if (calm) display('bay')
      else {
        stage = 'lifting'
        body.inert = true
        age = 0
        skip.focus({ preventScroll: true })
      }
    } else if (action === 'cups') display('cups')
    else if (action === 'back') display('return')
    else if (['lot', 'events', 'shop', 'second'].includes(action)) exit(action)
  }
  function frame(dt, reduced, w, h) {
    calm = reduced
    age += dt
    clock += dt
    if (stage === 'lifting' && (calm || age >= 0.64)) display('bay')
    if (stage === 'bench' || stage === 'lifting') {
      const lift = stage === 'lifting' ? smooth(age / 0.71) : 0
      cut.style.opacity = String(smooth((lift - 0.43) / 0.49))
      body.style.opacity = String(1 - lift)
      bench.draw(renderer, w, h, clock, lift, calm)
      return
    }
    const reveal = stage === 'bay' && !calm
    const door = reveal ? smooth((age - 0.08) / 1.48) : 1
    const push = reveal ? smooth(age / 2.75) : 1
    const text = reveal ? smooth((age - 1.13) / 0.48) : 1
    const tall = w / h < 1.05
    cut.style.opacity = String(reveal ? 1 - smooth(age / 0.36) : 0)
    body.style.opacity = String(text)
    if (!focused && text >= 1) {
      body.inert = false
      focused = true
      if (document.activeElement === skip || document.activeElement === document.body) focus()
    }
    if (stage === 'bay') {
      const seal = body.querySelector('.moveSeal')
      const press = calm ? 1 : smooth((age - 1.21) / 0.24)
      if (!stamped && press === 1) {
        stamped = true
        sound('stamp')
      }
      seal.style.transform = 'rotate(-7deg) scale(' + (1 + 1.39 * (1 - press)) + ')'
      seal.style.opacity = String(press)
    }
    workshop.frame({ phase: 'garage', reveal: door, time: clock, calm })
    lens.aspect = w / h
    const trophy = stage === 'cups'
    const dist = trophy ? 2.59 : 7.79
    const width = tall ? (trophy ? 2.58 : 6.22) : trophy ? Math.max(2.7, level * 0.69) : 9
    lens.fov = Math.max(
      trophy ? 31 : 38,
      (360 / Math.PI) * Math.atan(width / (2 * dist * lens.aspect))
    )
    const point = workshop.point
    if (trophy) {
      const x = 3.21 + (level - 1) * 0.206
      lens.position.copy(point(x - 0.38, 1.63, -1.85))
      lens.lookAt(point(x, 1.46, -4.42))
    } else {
      lens.position.copy(point(mix(-3.8, -2.6, push), mix(1.14, 1.68, push), mix(6.85, 6.95, push)))
      lens.lookAt(point(0.1, 1.21, -0.5))
    }
    lens.setViewOffset(w, h, (tall ? 0 : -0.164) * w, (tall ? 0.157 : 0.014) * h, w, h)
    lens.updateProjectionMatrix()
    renderer.render(scene, lens)
  }
  return {
    frame,
    skip: () => exit(),
    close() {
      root.onclick = null
      root.replaceChildren()
      scene.fog = fog
      workshop.group.visible = false
      bench?.dispose()
    },
  }
}
