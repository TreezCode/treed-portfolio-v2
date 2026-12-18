// Staging a garage entry is local. Only the final selected kit is sent.
window.RaceEntry = (() => {
  const $ = (id) => document.getElementById(id)
  function source(profile, slot, active = false, extended = false) {
    return {
      active,
      ...(profile.builds ? { built: true } : {}),
      name: Club.driverName(profile, slot),
      number: profile.identity?.number || '0' + (slot + 1),
      selected: Club.raceNightCar(profile.selected, extended) ? profile.selected : profile.starter,
      cars: Club.cars
        .filter((c) => Club.raceNightCar(c.id, extended))
        .map(({ id }) => CrewKit.from(profile, slot, id))
        .filter(Boolean),
    }
  }
  function editor({ entries, portrait, choose }) {
    const dialog = $('nightEntry')
    let state,
      seat,
      options,
      imported,
      garage,
      lastPhoto,
      lastEntry,
      grid,
      sequence = 0
    dialog.innerHTML = `
      <form id="kitForm" autocomplete="off">
        <header class="kitHeader">
          <div><div class="small">Race night &nbsp; / &nbsp; Private grid</div>
          <h2 id="kitTitle">Bring your <i>own</i></h2></div>
          <button type="button" aria-label="Close garage" id="kitCancel">×</button>
        </header>
        <div class="kitPreview">
          <div class="kitPhoto"><div id="kitShot"></div>
            <span id="kitClass"></span><b id="kitDigits"></b>
            <div class="kitCaption"><strong id="kitModel"></strong>
              <span id="kitRating"></span></div>
          </div>
          <div id="kitParts"></div>
          <p id="kitRule"></p>
        </div>
        <div class="kitFields">
          <div class="kitPair">
            <label>Driver<select id="kitSource"></select></label>
            <button type="button" id="kitLoad">Load driver file</button>
            <input type="file" hidden id="kitFile" accept=".json,application/json">
          </div>
          <label id="kitCarLabel"><span>Garage</span><select id="kitCar"></select></label>
          <div class="kitPair">
            <label>Race name<input id="kitName" maxlength="16" required spellcheck="false"></label>
            <label>Race no.<input id="kitNumber" inputmode="numeric" maxlength="2" required></label>
          </div>
          <div class="kitPair">
            <label>Plate<input id="kitPlate" maxlength="7" required spellcheck="false" autocapitalize="characters"></label>
            <button type="button" id="kitDefault">Reset plate</button>
          </div>
          <p id="kitPrivacy">Drivers see your race name, number, plate, car, style and parts. Your save stays here.</p>
          <p id="kitAlert" role="alert" hidden></p>
          <div class="kitActions">
            <button type="submit" id="kitApply" class="go">Share with room</button>
            <button type="button" id="kitReset">Use loaner</button>
          </div>
        </div>
        <p id="kitGuide">Garage on another device? Choose Drivers → Save to file there, then load it here. Your career stays unchanged.</p>
      </form>`
    const picker = $('kitSource'),
      cars = $('kitCar'),
      name = $('kitName'),
      digits = $('kitNumber'),
      plate = $('kitPlate'),
      file = $('kitFile')
    function alert(message = '') {
      $('kitAlert').textContent = message
      $('kitAlert').hidden = !message
    }
    const selected = () => garage.cars.find((car) => car.id === cars.value)
    const entry = () => ({
      ...selected(),
      name: name.value,
      number: digits.value.padStart(2, '0'),
      plate: plate.value.toUpperCase(),
    })
    function preview() {
      const kit = entry()
      const hostModel = state.rule === 'matched' && seat !== 0
      const id = hostModel ? state.cars[0] : kit.id
      const tuned = state.rule === 'tuned'
      const model = CrewKit.car(id, kit, state.rule)
      const number = /^(?:0[1-9]|[1-9]\d)$/.test(kit.number) ? kit.number : selected().number
      const registration = /^[A-Z0-9]{1,7}$/.test(kit.plate) ? kit.plate : selected().plate
      const photo = [id, number, registration, model.paint, JSON.stringify(kit.style)].join('/')
      if (lastPhoto !== photo) {
        // Use the same WebGL subject and camera as the license card.
        const profile = {
          ...Club.defaultProfile(),
          selected: id,
          identity: { number },
          garage: { [id]: { ...kit, plate: registration } },
        }
        $('kitShot').replaceChildren(portrait(profile, false, false))
        lastPhoto = photo
      }
      $('kitClass').textContent = state.rule + '  /  Grid preview'
      $('kitDigits').textContent = number
      $('kitModel').textContent = Club.getCar(id).name
      $('kitRating').textContent = 'Rating ' + model.rating
      $('kitParts').replaceChildren(
        ...Club.parts.map((part) => {
          const fitted = kit.parts.includes(part.id)
          const span = document.createElement('span')
          span.className = fitted ? (tuned ? 'fitted' : 'parked') : ''
          span.textContent = part.name
          span.title = fitted ? (tuned ? 'Active' : 'Fitted, inactive') : 'Factory part'
          return span
        })
      )
      const count = kit.parts.length
      const ownRating = Club.spec(kit.id, kit).rating
      $('kitRule').textContent =
        state.rule === 'balanced'
          ? (ownRating === model.rating
              ? 'All cars run at ' + model.rating
              : 'Rating ' + ownRating + ' → ' + model.rating + ' for this race') + '. Upgrades off.'
          : state.rule === 'matched'
            ? 'Everyone drives the host’s model with stock performance and their own look.'
            : tuned
              ? count
                ? count + (count === 1 ? ' upgrade active' : ' upgrades active') + ' for this race.'
                : 'Stock performance. This car has no fitted upgrades.'
              : count
                ? 'Fitted parts are off. The host can switch to Tuned.'
                : 'Stock performance. Each driver chooses their own car.'
      if (garage.built || garage.source?.built)
        $('kitRule').textContent +=
          ' Original cars only. Tuned caps the four parts shown at Stage I.'
    }
    function changeCar() {
      plate.value = selected().plate
      alert()
      preview()
    }
    function selectSource() {
      garage = options[Number(picker.value)]
      name.value = garage.name
      digits.value = garage.number
      $('kitCarLabel').firstElementChild.textContent = garage.loaner ? 'Loaner car' : 'Garage car'
      cars.replaceChildren(...garage.cars.map(({ id }) => new Option(Club.getCar(id).name, id)))
      cars.value = garage.selected || garage.cars[0].id
      changeCar()
    }
    function sync(next, lost) {
      if (!dialog.open) return
      if (!next.byo || next.phase === 'running' || state.grid !== next.grid) return close()
      const changed = state.rule !== next.rule || state.cars[0] !== next.cars[0]
      state = next
      $('kitApply').disabled = $('kitReset').disabled = !!lost
      if (changed) preview()
    }
    function close() {
      sequence++
      if (dialog.open) dialog.close()
    }
    function open(next, index) {
      const extended = next.grid === 2
      // A legacy driver may have joined between visits. Never reuse a
      // cached model list if the room's eligible cars have changed.
      if (grid !== next.grid) imported = lastEntry = null
      grid = next.grid
      state = next
      seat = index
      lastPhoto = null
      const current = state.kits[seat]
      const pick = state.picks[seat]
      options = entries(extended).map((item) =>
        item.cars.length
          ? item
          : {
              ...item,
              selected: pick,
              loaner: true,
              cars: Club.cars
                .filter((c) => Club.raceNightCar(c.id, extended))
                .map(({ id, paint }) => ({
                  id,
                  paint,
                  name: item.name,
                  number: item.number,
                  style: Club.appearance(),
                  plate: Club.spec(id).plate,
                  parts: [],
                })),
            }
      )
      if (imported) options.push(imported)
      if (current) {
        // Reopen on the shared look, including room-only plate edits. Keep
        // the rest of that driver's garage available for a one-step swap.
        const owner = lastEntry?.key === JSON.stringify(current) ? lastEntry.source : null
        options.push({
          name: current.name,
          number: current.number,
          selected: current.id,
          cars: owner ? owner.cars.map((c) => (c.id === current.id ? current : c)) : [current],
          shared: true,
          loaner: owner?.loaner,
          source: owner,
        })
      }
      picker.replaceChildren(
        ...options.map(
          (item, i) =>
            new Option(
              item.shared
                ? 'On grid · ' + item.name
                : item === imported
                  ? 'File · ' + item.name
                  : item.name,
              i
            )
        )
      )
      picker.selectedIndex = current
        ? options.length - 1
        : Math.max(
            0,
            options.findIndex((o) => o.active)
          )
      $('kitReset').hidden = !current
      dialog.showModal()
      dialog.scrollTop = 0
      selectSource()
      sync(next, false)
    }
    picker.onchange = selectSource
    cars.onchange = changeCar
    digits.onchange = plate.onchange = preview
    $('kitDefault').onclick = () => {
      plate.value = Club.spec(cars.value).plate
      preview()
    }
    $('kitLoad').onclick = () => file.click()
    file.onchange = async () => {
      const saved = file.files[0]
      if (!saved) return
      file.value = ''
      const request = ++sequence
      try {
        const portable = window.PortableDriver
        if (saved.size > (portable?.limit ?? 128 * 1024)) throw Error()
        const raw = JSON.parse(await saved.text())
        if (!dialog.open || request !== sequence) return
        if (
          raw.game !== 'Midnight Motor Club' ||
          ![1, 2, 3, 4, 5, 6, 7].includes(raw.version) ||
          (raw.version >= 5 && !portable) ||
          (!portable && (raw.profile?.builds !== undefined || !Club.validBuilds(raw.profile)))
        )
          throw Error()
        // Validate the portable envelope when available. The standalone grid
        // only needs the v1 career nested in each supported file format.
        const profile = portable
          ? portable.validate(raw).profile
          : Club.restore({ version: 1, profile: raw.profile })
        if (
          !profile.starter ||
          profile.round !== raw.profile.round ||
          profile.money !== raw.profile.money
        )
          throw Error()
        const value = source(profile, 0, false, state.grid === 2)
        if (!value.cars.length) throw Error()
        const index = imported ? options.indexOf(imported) : options.length
        imported = options[index] = value
        picker.options[index] = new Option('File · ' + value.name, index)
        picker.selectedIndex = index
        selectSource()
      } catch {
        if (dialog.open && request === sequence)
          alert('Choose a driver file saved after your first car purchase.')
      }
    }
    function apply(kit) {
      if (!choose({ kit })) return alert('Reconnecting. Try again in a moment.')
      lastEntry = kit ? { key: JSON.stringify(kit), source: garage.source || garage } : null
      close()
    }
    $('kitForm').onsubmit = (e) => {
      e.preventDefault()
      const kit = CrewKit.read(entry())
      if (!kit)
        return alert(
          !Club.alias(name.value)
            ? 'Use a nickname with letters, numbers, spaces, hyphens or underscores. Start with a letter or number.'
            : !/^[A-Za-z0-9]{1,7}$/.test(plate.value)
              ? 'Use up to seven letters or digits for the plate.'
              : 'Choose a race number from 01 to 99.'
        )
      apply(kit)
    }
    $('kitReset').onclick = () => apply(null)
    $('kitCancel').onclick = close
    dialog.onclose = () => {
      sequence++
      $('kitShot').replaceChildren()
      picker.replaceChildren()
      cars.replaceChildren()
      $('kitForm').reset()
      options = garage = state = null
    }
    function dispose() {
      close()
      imported = lastEntry = null
      dialog.replaceChildren()
      dialog.onclose = null
    }
    return { open, sync, close, dispose }
  }
  return { source, editor }
})()
