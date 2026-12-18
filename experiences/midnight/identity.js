// One editor for a single local driver. All previews use a draft, including
// the numbered livery. Neither the wallet nor the next race depends on it.
window.EditLicense = function ({ profile, slot, portrait, saveIdentity, onClose }) {
  const dialog = document.getElementById('license')
  if (dialog.open) return
  const id = Club.identity(profile, profile.identity, slot)
  const draft = { ...profile, identity: id }
  const label = 'Driver 0' + (slot + 1)
  const emblems = ['Peak', 'Wing', 'Bolt', 'Orbit']
  const inks = ['Tangerine', 'Lime', 'Glacier', 'Amber', 'Iris', 'Rose']
  const pick = (field, i, text) =>
    '<button type="button" data-' +
    field +
    '="' +
    i +
    '" aria-label="' +
    text +
    '" title="' +
    text +
    '"></button>'
  dialog.innerHTML = `
    <div class="licHead">
      <div><span>Midnight Motor Club &nbsp; / &nbsp; Profile 0${slot + 1}</span><h2 id="licenseHeading">Driver’s license</h2></div>
      <button type="button" id="licClose" aria-label="Close license" autofocus>×</button>
    </div>
    <div class="licBody">
      <div class="printArea">
        <button type="button" id="licenseFace" aria-describedby="licenseReadout"></button>
        <span id="licenseReadout" class="licSR"></span>
        <div class="photoActions">
          <button id="flipLicense" type="button">↻ &nbsp; Turn over</button>
          <button id="licAngle" type="button">Change angle</button>
          <button id="licScene" type="button">Workshop</button>
          <button id="licPrint" type="button">Save PNG ↓</button>
        </div>
        <p id="licenseHint"></p>
      </div>
      <form id="licenseForm" novalidate>
        <div class="licFields">
          <label>Driver name<input id="driverName" maxlength="16" spellcheck="false" autocomplete="off" autocapitalize="off" placeholder="${label}" aria-describedby="licenseError"></label>
          <label>Race no.<input id="driverNumber" type="text" maxlength="2" inputmode="numeric" autocomplete="off" aria-describedby="licenseError"></label>
        </div>
        <label id="favField">Favorite car<select id="driverFavorite"></select></label>
        <fieldset><legend>Signature color</legend><div class="inks">${inks.map((n, i) => pick('ink', i, n)).join('')}</div></fieldset>
        <fieldset><legend>Emblem</legend><div class="badges">${emblems.map((n, i) => pick('symbol', i, n)).join('')}</div></fieldset>
        <div id="licenseError" role="status"></div>
        <div class="saveRow"><button type="submit" id="licSubmit">Save driver</button><button type="button" id="licCancel">Cancel</button></div>
      </form>
    </div>`
  const el = (id) => dialog.querySelector('#' + id)
  const face = el('licenseFace'),
    name = el('driverName'),
    number = el('driverNumber'),
    favorite = el('driverFavorite'),
    status = el('licenseError')
  let front = id.front,
    overlook = profile.medal && !id.bay,
    back = false,
    photo = null,
    stamp = '',
    image,
    frame = 0,
    changed = false
  name.value = id.name
  number.value = id.number
  favorite.add(new Option('Follow current car', ''))
  for (const c of Club.roster) if (profile.garage[c.id]) favorite.add(new Option(c.name, c.id))
  favorite.value = id.favorite || ''
  el('favField').hidden = !profile.starter
  const badges = [...dialog.querySelectorAll('[data-symbol]')]
  const swatches = [...dialog.querySelectorAll('[data-ink]')]
  const explain = (s, error = false) => {
    status.textContent = s
    status.classList.toggle('invalid', error)
  }
  function preview() {
    cancelAnimationFrame(frame)
    frame = 0
    const car = Club.driverCar(draft)
    const fingerprint = [
      car,
      front,
      overlook,
      profile.garage[car]?.style?.livery === 3 ? id.number : '',
    ].join('/')
    if (!back && stamp !== fingerprint) {
      photo = car ? portrait(draft, overlook, front) : null
      stamp = fingerprint
    }
    const args = { profile: draft, slot, photo }
    image = back ? DriverCard.reverse(args) : DriverCard.draw(args)
    image.setAttribute('aria-hidden', 'true')
    face.replaceChildren(image)
    face.setAttribute('aria-label', back ? 'Show license front' : 'Show career record')
    el('flipLicense').textContent = back ? '↻   Show front' : '↻   Turn over'
    el('licAngle').hidden = back || !car
    el('licScene').hidden = back || !car || !profile.medal
    el('licScene').textContent = overlook ? 'Workshop' : 'Overlook'
    el('licenseHint').textContent = back
      ? 'Your stamps update as you win cups and meet sponsor goals.'
      : !car
        ? 'Buy your first car in Career to put it on your license.'
        : profile.medal
          ? 'You earned the Sable overlook. Choose a backdrop for your car.'
          : 'Your favorite appears here. Your race car stays the same.'
    const summary =
      Club.driverName(draft, slot) +
      ', number ' +
      id.number +
      ', ' +
      Club.driverTitle(profile) +
      '. ' +
      profile.wins +
      ' wins in ' +
      profile.races +
      ' races. ' +
      Math.floor(profile.round / 3) +
      ' cups. '
    el('licenseReadout').textContent =
      summary +
      (back
        ? profile.seals.length +
          ' Pro stars. Sponsors earned ' +
          (profile.contracts.map((i) => Club.cups[i].sponsor).join(', ') || 'none') +
          '.'
        : (car ? Club.getCar(car).name : 'No car yet') +
          '. ' +
          emblems[id.emblem] +
          ' emblem in ' +
          inks[Club.inks.indexOf(id.color)] +
          '.')
  }
  function controls() {
    dialog.style.setProperty('--ink', id.color)
    swatches.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(id.color === Club.inks[i]))
      b.style.setProperty('--paint', Club.inks[i])
    })
    badges.forEach((b, i) => {
      b.setAttribute('aria-pressed', String(id.emblem === i))
      const glyph = document.createElement('canvas')
      glyph.width = glyph.height = 86
      DriverCard.emblem(
        glyph.getContext('2d'),
        i,
        43,
        43,
        65,
        id.emblem === i ? id.color : '#d6deee'
      )
      b.replaceChildren(glyph)
    })
  }
  function validate() {
    const alias = Club.alias(name.value)
    const validNumber = /^0?[1-9]$|^[1-9][0-9]$/.test(number.value)
    name.setAttribute('aria-invalid', String(alias === null))
    number.setAttribute('aria-invalid', String(!validNumber))
    if (alias !== null) id.name = alias
    if (validNumber) id.number = number.value.padStart(2, '0')
    const error =
      alias === null
        ? 'Start with a letter or digit. Spaces, hyphens and underscores are welcome.'
        : !validNumber
          ? 'Choose a number from 1 to 99.'
          : ''
    if (error) explain(error, true)
    el('licPrint').disabled = !!error
    return !error
  }
  function edit() {
    changed = true
    el('licCancel').textContent = 'Cancel'
    el('licSubmit').textContent = 'Save driver'
    el('licSubmit').disabled = false
    id.favorite = favorite.value || null
    id.front = front
    id.bay = profile.medal && !overlook
    if (validate()) explain('Unsaved changes')
    if (!frame) frame = requestAnimationFrame(preview)
  }
  function flip() {
    back = !back
    preview()
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      face.animate(
        [
          { transform: 'perspective(1100px) rotateY(-79deg)', opacity: 0.45 },
          { transform: 'perspective(1100px) rotateY(0deg)', opacity: 1 },
        ],
        { duration: 310, easing: 'cubic-bezier(.18,.8,.28,1)' }
      )
  }
  el('flipLicense').onclick = face.onclick = flip
  el('licAngle').onclick = () => {
    front = !front
    edit()
  }
  el('licScene').onclick = () => {
    overlook = !overlook
    edit()
  }
  swatches.forEach(
    (b, i) =>
      (b.onclick = () => {
        id.color = Club.inks[i]
        controls()
        edit()
      })
  )
  badges.forEach(
    (b, i) =>
      (b.onclick = () => {
        id.emblem = i
        controls()
        edit()
      })
  )
  name.oninput = number.oninput = edit
  number.onblur = () => {
    if (/^[1-9]$/.test(number.value)) number.value = number.value.padStart(2, '0')
  }
  favorite.onchange = () => {
    back = false
    edit()
  }
  el('licPrint').onclick = () => {
    if (!validate()) return
    if (frame) preview()
    MidnightTicket.save({ frame: image, id: back ? 'license-record' : 'license' })
    if (changed) explain('PNG created. Save your driver to keep these edits.')
  }
  el('licenseForm').onsubmit = (e) => {
    e.preventDefault()
    if (!validate()) {
      dialog.querySelector('[aria-invalid="true"]').focus()
      return
    }
    if (frame) preview()
    const saved = saveIdentity(Club.identity(profile, id, slot))
    name.value = id.name
    number.value = id.number
    changed = false
    el('licSubmit').textContent = 'Saved ✓'
    el('licSubmit').disabled = true
    el('licCancel').textContent = 'Done'
    explain(
      saved ? 'Driver saved on this browser.' : 'Session only. Use Drivers to export a backup.',
      !saved
    )
    const arcade = document.getElementById('mark')
    if (
      saved &&
      arcade.getAttribute('href') === '../previews/clubhouse.html' &&
      location.pathname === '/games/society.html'
    ) {
      const link = document.createElement('a')
      link.href = arcade.href
      link.textContent = 'See your keys ↗'
      status.replaceChildren('Driver saved. ', link)
    }
    el('licCancel').focus({ preventScroll: true })
  }
  el('licClose').onclick = el('licCancel').onclick = () => dialog.close()
  dialog.onclose = () => {
    cancelAnimationFrame(frame)
    dialog.replaceChildren()
    dialog.onclose = null
    onClose()
  }
  controls()
  preview()
  explain('Use a nickname. Your name appears on saved cards.')
  dialog.showModal()
  dialog.scrollTop = 0
}
