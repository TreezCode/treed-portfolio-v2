// Staging a garage entry is local. Only the final selected kit is sent.
window.RaceEntry = (() => {
  const $ = (id) => document.getElementById(id)
  function source(profile, slot, active = false, extended = false, street = false) {
    return {
      active,
      ...(profile.builds ? { built: true } : {}),
      name: Club.driverName(profile, slot),
      number: profile.identity?.number || '0' + (slot + 1),
      selected: Club.raceNightCar(profile.selected, extended, street)
        ? profile.selected
        : profile.starter,
      cars: Club.roster
        .filter((c) => Club.raceNightCar(c.id, extended, street))
        .map(({ id }) => CrewKit.from(profile, slot, id, street))
        .filter(Boolean),
    }
  }
  // The server and both renderers use the same stage numbers. Labels stay
  // in workshop order so two drivers can compare a column at a glance.
  const stages = ['Stock', 'I', 'II', 'III']
  function parts(id, kit) {
    const electric = id === 'specter'
    return Club.buildParts.map(({ id: key }, i) => {
      const name = [
        electric ? 'Motor' : 'Engine',
        electric ? 'Reduction' : 'Gears',
        'Tires',
        'Brakes',
        electric ? 'Inverter' : 'Turbo',
        'Suspension',
      ][i]
      const short = key === 'suspension' ? 'Susp.' : electric && key === 'gears' ? 'Ratio' : name
      const level = kit ? CrewKit.level(kit, key) : 0
      return { key, name, short, level, stage: stages[level] }
    })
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
      draft,
      offline = false,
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
          <div class="kitAdvice"><p id="kitRule" role="status"></p>
          <button id="kitRevert" type="button" hidden>Restore build</button></div>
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
        <p id="kitGuide">On your other device, choose Drivers → Save to file. Load that file here.</p>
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
    // A room may borrow less of a driver's build. Never mutate the source
    // item or manufacture a level the selected garage hasn't fitted.
    const ceiling = () => garage.source?.cars.find((car) => car.id === cars.value) || selected()
    function entry() {
      const kit = {
        ...selected(),
        name: name.value,
        number: digits.value.padStart(2, '0'),
        plate: plate.value.toUpperCase(),
      }
      if (!draft) return kit
      const levels = {}
      kit.parts = []
      delete kit.levels
      const car = ceiling()
      for (const part of Club.buildParts) {
        const id = part.id
        const level = Math.min(draft[id] ?? 0, CrewKit.level(car, id))
        if (!level) continue
        if (Club.parts.includes(part)) {
          kit.parts.push(id)
          if (level === 1) continue
        }
        levels[id] = level
      }
      if (Object.keys(levels).length) kit.levels = levels
      return kit
    }
    function stagePicker(item, span, fitted) {
      const select = document.createElement('select')
      select.dataset.part = item.key
      select.setAttribute('aria-label', item.name + ' stage')
      for (let n = fitted; n >= 0; n--)
        select.add(
          new Option((n ? 'Stage ' + stages[n] : 'Stock') + (n === fitted ? ' · Fitted' : ''), n)
        )
      select.value = String(item.level)
      select.onchange = () => {
        draft[item.key] = Number(select.value)
        preview()
      }
      span.classList.add('canTune')
      span.title = 'Choose ' + item.name.toLowerCase() + ' stage for this room'
      span.append(select)
    }
    function setupParts() {
      draft = Object.fromEntries(
        Club.buildParts.map(({ id }) => [id, CrewKit.level(selected(), id)])
      )
    }
    $('kitRevert').onclick = () => {
      const original = ceiling()
      for (const part of Club.buildParts) draft[part.id] = CrewKit.level(original, part.id)
      preview()
      $('kitParts').querySelector('select')?.focus({ preventScroll: true })
    }
    function preview() {
      const kit = entry()
      const hostModel = state.rule === 'matched' && seat !== 0
      const id = hostModel ? state.cars[0] : kit.id
      const tuned = state.rule === 'tuned'
      const model = CrewKit.car(id, kit, state.rule)
      const number = /^(?:0[1-9]|[1-9]\d)$/.test(kit.number) ? kit.number : selected().number
      const registration = /^[A-Z0-9]{1,7}$/.test(kit.plate) ? kit.plate : selected().plate
      const personal = kit.id === id
      const photo = [id, number, registration, model.paint, JSON.stringify(model.style)].join('/')
      if (lastPhoto !== photo) {
        // Use the same WebGL subject and camera as the license card.
        const profile = {
          ...Club.defaultProfile(),
          selected: id,
          identity: { number },
          garage: { [id]: { ...kit, plate: registration, parts: personal ? kit.parts : [] } },
          ...(personal && kit.levels ? { builds: { levels: { [id]: kit.levels } } } : {}),
        }
        $('kitShot').replaceChildren(portrait(profile, false, false))
        lastPhoto = photo
      }
      $('kitClass').textContent =
        state.rule + (tuned && state.limit ? '  /  Max ' + state.limit : '  /  Grid preview')
      $('kitDigits').textContent = number
      $('kitModel').textContent = Club.getCar(id).name
      $('kitRating').textContent = 'Rating ' + model.rating
      carLabels(model.rating)
      const street = state.grid === 3
      const editing = street && tuned
      const car = ceiling()
      const focus = document.activeElement?.dataset.part
      const items = street
        ? parts(kit.id, kit)
        : Club.parts.map((part) => ({ name: part.name, level: +kit.parts.includes(part.id) }))
      $('kitParts').classList.toggle('kitStages', street)
      const adjustable = editing && items.some((item) => CrewKit.level(car, item.key) > 0)
      const reduced = adjustable && items.some((item) => item.level < CrewKit.level(car, item.key))
      $('kitRevert').hidden = !reduced
      $('kitParts').classList.toggle('kitAdjust', adjustable)
      $('kitParts').replaceChildren(
        ...items.map((item) => {
          const { name, level, stage } = item
          const span = document.createElement('span')
          span.className = level ? (tuned ? 'fitted' : 'parked') : ''
          span.textContent = editing && item.key === 'suspension' ? 'Susp.' : name
          span.title = level ? (tuned ? 'Active' : 'Fitted, inactive') : 'Factory part'
          if (street) {
            const mark = document.createElement('b')
            mark.textContent = level ? stage : '–'
            span.style.setProperty('--stage', level)
            span.setAttribute(
              'aria-label',
              name +
                ' · ' +
                (level ? 'Stage ' + stage : 'Stock') +
                (level && !tuned ? ' · off' : '')
            )
            span.append(mark)
            const fitted = CrewKit.level(car, item.key)
            if (editing && fitted) stagePicker(item, span, fitted)
          }
          return span
        })
      )
      if (focus)
        $('kitParts')
          .querySelector('select[data-part="' + focus + '"]')
          ?.focus({ preventScroll: true })
      const count = items.filter((item) => item.level > 0).length
      const ownRating = CrewKit.car(kit.id, kit, 'tuned').rating
      const limited = tuned && state.limit
      const over = !!limited && model.rating > state.limit
      $('kitRating').classList.toggle('kitOver', over)
      $('kitRule').classList.toggle('kitOver', over)
      $('kitApply').disabled = offline || over
      $('kitRule').textContent = over
        ? model.rating -
          state.limit +
          ' over the limit. ' +
          (adjustable && Club.spec(id).rating <= state.limit
            ? 'Lower a stage.'
            : 'Choose another car.')
        : state.rule === 'balanced'
          ? (ownRating === model.rating
              ? 'All cars run at ' + model.rating
              : 'Rating ' + ownRating + ' → ' + model.rating + ' for this race') + '. Upgrades off.'
          : state.rule === 'matched'
            ? 'Everyone drives the host’s model with stock performance and their own look.'
            : adjustable
              ? reduced
                ? 'Room only · Your garage is unchanged.'
                : 'Choose part stages for this room only.'
              : tuned
                ? count
                  ? count +
                    (count === 1 ? ' upgrade active' : ' upgrades active') +
                    ' for this race.'
                  : 'Stock performance. This car has no fitted upgrades.'
                : count
                  ? 'Fitted parts are off. The host can switch to Tuned.'
                  : 'Stock performance. Each driver chooses their own car.'
      if (!street && (garage.built || garage.source?.built))
        $('kitRule').textContent +=
          ' Original cars only. Tuned caps the four parts shown at Stage I.'
    }
    function changeCar() {
      setupParts()
      plate.value = selected().plate
      alert()
      preview()
    }
    function carLabels(current) {
      for (const [i, kit] of garage.cars.entries()) {
        const model = Club.getCar(kit.id)
        const rating =
          state.limit && state.rule === 'tuned'
            ? cars.selectedIndex === i
              ? current
              : CrewKit.car(kit.id, kit, 'tuned').rating
            : null
        const value = model.name + (rating ? ' · ' + rating : '')
        if (cars.options[i].textContent !== value) cars.options[i].textContent = value
      }
    }
    function selectSource() {
      garage = options[Number(picker.value)]
      name.value = garage.name
      digits.value = garage.number
      $('kitCarLabel').firstElementChild.textContent = garage.loaner ? 'Loaner car' : 'Garage car'
      cars.replaceChildren(...garage.cars.map(({ id }) => new Option('', id)))
      cars.value = garage.cars.some(({ id }) => id === garage.selected)
        ? garage.selected
        : garage.cars[0].id
      changeCar()
    }
    function sync(next, lost) {
      if (!dialog.open) return
      if (!next.byo || next.phase === 'running' || state.grid !== next.grid) return close()
      const changed =
        state.rule !== next.rule ||
        state.cars[0] !== next.cars[0] ||
        state.limit !== next.limit ||
        offline !== !!lost
      state = next
      offline = $('kitReset').disabled = !!lost
      if (changed) preview()
    }
    function close() {
      sequence++
      if (dialog.open) dialog.close()
    }
    function open(next, index) {
      const extended = next.grid >= 2,
        street = next.grid === 3
      // A legacy driver may have joined between visits. Never reuse a
      // cached model list if the room's eligible cars have changed.
      if (grid !== next.grid) imported = lastEntry = null
      grid = next.grid
      state = next
      seat = index
      lastPhoto = null
      offline = false
      const current = state.kits[seat]
      const pick = state.picks[seat]
      options = entries(extended, street).map((item) =>
        item.cars.length
          ? item
          : {
              ...item,
              selected: pick,
              loaner: true,
              cars: Club.roster
                .filter((c) => Club.raceNightCar(c.id, extended, street))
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
        const value = source(profile, 0, false, state.grid >= 2, state.grid === 3)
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
      if ($('kitApply').disabled) return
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
      options = garage = state = draft = null
    }
    function dispose() {
      close()
      imported = lastEntry = null
      dialog.replaceChildren()
      dialog.onclose = null
    }
    return { open, sync, close, dispose }
  }
  return { source, editor, parts }
})()
