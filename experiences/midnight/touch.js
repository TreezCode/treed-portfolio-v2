// The same 120 Hz steering pulses go to solo physics, the ghost and Race Night.
// The grip follows the finger, but vertical movement never touches the pedals.
window.TouchSteering = function (releaseControls) {
  const $ = (id) => document.getElementById(id)
  const key = 'treehouse:midnight:steering:v1'
  const pedalKey = 'treehouse:midnight:pedals:v1'
  const arrows = $('left').parentElement
  const wheel =
    '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><circle cx="12" cy="12" r="2.6"/><path d="M2.6 10Q11 7 21.4 10M2.6 12Q11 13 10 21.3M21.4 12Q13 13 14 21.3"/></svg>'
  const grip = '<span class="steerTrack"><i></i></span><span class="steerGrip">' + wheel + '</span>'
  const rail = (id) =>
    '<span id="' +
    id +
    '" class="steerRail" role="slider" aria-label="Steering" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0" tabindex="0">' +
    grip +
    '</span>'
  arrows.insertAdjacentHTML('afterend', rail('stick'))
  $('mix').insertAdjacentHTML(
    'beforebegin',
    '<button type="button" id="steering" class="steerOpen" aria-label="Touch steering" aria-haspopup="dialog" title="Touch steering">' +
      wheel +
      '<span>Steering</span></button>'
  )
  $('options').insertAdjacentHTML(
    'beforebegin',
    '<button type="button" id="steeringPause" class="steerOpen" aria-haspopup="dialog"></button>'
  )
  $('liveRadio').insertAdjacentHTML(
    'beforebegin',
    '<button type="button" id="steeringLive" class="steerOpen" aria-haspopup="dialog"></button>'
  )
  $('stage').insertAdjacentHTML(
    'beforeend',
    `
    <dialog id="steerSheet" aria-labelledby="steerTitle">
      <div class="steerHeading">
        <h2 id="steerTitle">Touch steering</h2>
        <button type="button" id="steerDone">Done</button>
      </div>
      <div id="steerModes" role="group" aria-label="Steering style">
        <button type="button" id="useArrows">Arrows</button>
        <button type="button" id="useStick">Thumbstick</button>
      </div>
      <div id="steerTry">
        <div id="tryArrows">
          <button type="button" aria-label="Try steering left">❮</button>
          <button type="button" aria-label="Try steering right">❯</button>
        </div>
        ${rail('tryStick')}
        <span id="steerReadout">Center</span>
      </div>
      <p id="steerGuide"></p>
      <div id="pedalModes" role="group" aria-label="Acceleration">
        <button type="button" id="useAuto">Auto gas</button>
        <button type="button" id="useManual">Manual gas</button>
      </div>
      <p id="pedalGuide"></p>
    </dialog>`
  )
  const dialog = $('steerSheet')
  let chosen = false
  let auto = true
  try {
    chosen = localStorage.getItem(key) === 'stick'
    auto = localStorage.getItem(pedalKey) !== 'manual'
  } catch {}
  function setPedals(enabled) {
    auto = enabled
    $('stage').classList.toggle('autoGas', auto)
    document.querySelector('.gas').hidden = auto
    $('useAuto').setAttribute('aria-pressed', auto)
    $('useManual').setAttribute('aria-pressed', !auto)
    $('pedalGuide').textContent = auto
      ? 'Tap GO once to accelerate. Hold DRIFT in a turn, then lift on green. BRAKE slows you down.'
      : 'Hold GAS to drive. Slide to DRIFT and back on green. Lift to coast.'
    const guide = $('touchGuide')
    if (guide) guide.textContent = $('pedalGuide').textContent
  }
  for (const id of ['useAuto', 'useManual']) {
    $(id).onclick = () => {
      setPedals(id === 'useAuto')
      try {
        localStorage.setItem(pedalKey, auto ? 'auto' : 'manual')
      } catch {}
    }
  }
  setPedals(auto)
  function readout(value) {
    $('steerReadout').textContent = value
      ? (value < 0 ? 'Left ' : 'Right ') + Math.round(Math.abs(value) * 100) + '%'
      : 'Center'
  }
  function slider(element, update) {
    let pointer, center, travel
    const hand = element.querySelector('.steerGrip')
    function paint(value, dx) {
      element.style.setProperty('--travel', dx + 'px')
      element.style.setProperty('--turn', value * 80 + 'deg')
      element.setAttribute('aria-valuenow', Math.round(value * 100))
      element.classList.toggle('engaged', pointer != null)
      update(value)
    }
    function measure() {
      const box = element.getBoundingClientRect()
      center = box.x + box.width / 2
      travel = Math.max(1, (box.width - hand.offsetWidth) / 2 - 4)
    }
    function move(event) {
      if (event.pointerId !== pointer) return
      const dx = Math.max(-travel, Math.min(travel, event.clientX - center))
      // Absorb a few pixels of thumb wobble and reserve fine travel for straights.
      const reach = Math.max(0, (Math.abs(dx / travel) - 0.12) / 0.88)
      paint(Math.sign(dx) * reach * (0.7 + 0.3 * reach), dx)
    }
    function reset() {
      if (pointer != null && element.hasPointerCapture(pointer))
        element.releasePointerCapture(pointer)
      pointer = null
      paint(0, 0)
    }
    element.onpointerdown = (event) => {
      event.preventDefault()
      if (pointer != null) return
      pointer = event.pointerId
      element.setPointerCapture(pointer)
      measure()
      move(event)
    }
    element.onpointermove = move
    element.onlostpointercapture =
      element.onpointercancel =
      element.onpointerup =
        (e) => {
          if (e.pointerId === pointer) reset()
        }
    element.addEventListener('touchend', (e) => e.preventDefault(), { passive: false })
    if (element.id === 'tryStick') {
      element.onkeydown = (e) => {
        if (!['ArrowLeft', 'ArrowRight'].includes(e.key)) return
        e.preventDefault()
        measure()
        const direction = e.key === 'ArrowLeft' ? -1 : 1
        paint(direction, direction * travel)
      }
      element.onkeyup = element.onblur = reset
    }
    return reset
  }
  let command = 0,
    remainder = 0
  const resetRoad = slider($('stick'), (value) => {
    if (Math.sign(command) !== Math.sign(value)) remainder = 0
    command = value
  })
  const resetDemo = slider($('tryStick'), readout)
  for (const [i, button] of Array.from($('tryArrows').children).entries()) {
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId)
      readout(i ? 1 : -1)
    }
    button.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') readout(i ? 1 : -1)
    }
    button.onlostpointercapture =
      button.onpointerup =
      button.onpointercancel =
      button.onkeyup =
        () => readout(0)
  }
  function setMode(stick) {
    chosen = stick
    resetRoad()
    resetDemo()
    arrows.hidden = $('tryArrows').hidden = stick
    $('stick').hidden = $('tryStick').hidden = !stick
    $('useArrows').setAttribute('aria-pressed', !stick)
    $('useStick').setAttribute('aria-pressed', stick)
    $('steerGuide').textContent = stick
      ? 'Try the thumbstick. Drag farther to turn harder. Lift to center.'
      : 'Try the arrows. Tap to adjust your line or hold for a full turn.'
    $('steeringLive').textContent = $('steeringPause').textContent =
      'Steering · ' + (stick ? 'Thumbstick' : 'Arrows')
  }
  for (const open of document.querySelectorAll('.steerOpen')) {
    open.onclick = () => {
      releaseControls()
      dialog.showModal()
      $(chosen ? 'useStick' : 'useArrows').focus({ preventScroll: true })
    }
  }
  for (const id of ['useArrows', 'useStick']) {
    $(id).onclick = () => {
      setMode(id === 'useStick')
      try {
        localStorage.setItem(key, chosen ? 'stick' : 'arrows')
      } catch {}
    }
  }
  $('steerDone').onclick = () => dialog.close()
  dialog.onclose = resetDemo
  window.addEventListener('resize', () => {
    resetRoad()
    resetDemo()
  })
  setMode(chosen)
  return {
    get auto() {
      return auto
    },
    get guide() {
      return $('pedalGuide').textContent
    },
    get active() {
      return command !== 0
    },
    // Diffuse the rounding error across ticks so half travel produces small
    // corrections at any frame rate, including during network catch-up.
    sample() {
      remainder += Math.abs(command)
      if (remainder < 0.5) return 0
      remainder -= 1
      return Math.sign(command)
    },
    reset() {
      resetRoad()
      if (dialog.open) dialog.close()
    },
  }
}
