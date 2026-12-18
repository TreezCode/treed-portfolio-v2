// Portable envelopes evolve separately from the v1 career used by the treehouse.
// Only the first race memory travels with the story. Normal ghosts, settings,
// account credentials and arbitrary storage keys never travel with the file.
globalThis.PortableDriver = (() => {
  const game = 'Midnight Motor Club'
  const limit = 128 * 1024
  const legacyNight = ['tr33z', 'kestrel', 'hammer', 'comet', 'vesper', 'specter', 'solstice']
  const record = (x) => x !== null && typeof x === 'object' && !Array.isArray(x)
  const validClock = (x) => Number.isFinite(x) && x > 0 && x < 86400
  const millis = (x) => Number.isSafeInteger(x) && x > 0 && x < 8640000000000000
  const check = (ok) => {
    if (!ok) throw Error('Invalid driver file')
  }
  function map(raw, ids, allowed) {
    check(record(raw))
    const result = {}
    for (const id of ids)
      if (Object.hasOwn(raw, id)) {
        check(allowed(raw[id]))
        result[id] = raw[id]
      }
    check(Object.keys(raw).length === Object.keys(result).length)
    return result
  }
  function hasData(data) {
    return !!(
      data.profile.starter ||
      data.profile.identity ||
      data.profile.legends ||
      [data.night, data.mastery, data.mill, data.lumen, data.afterburn].some((x) =>
        Object.values(x).some(Boolean)
      )
    )
  }
  // Races in a borrowed car can set a record before a player starts its chapter.
  function format(data) {
    if (data.profile.builds) return 7
    if (data.profile.legends) return 6
    if (data.profile.underground) return 5
    if (
      data.profile.journey ||
      [data.lumen, data.mill, data.mastery].some((records) =>
        Object.keys(records || {}).some((k) => Club.isTrip(k.split('/')[0]))
      )
    )
      return 4
    return data.profile.second ? 3 : 2
  }
  function validate(raw) {
    check(record(raw) && raw.game === game)
    if (
      ![1, 2, 3, 4, 5, 6, 7].includes(raw.version) ||
      (raw.version === 7 && raw.profile?.builds?.version !== 1) ||
      (raw.version === 6 && raw.profile?.legends?.version !== 1) ||
      (raw.version === 5 && raw.profile?.underground?.version !== 1)
    )
      throw Error('This file needs another game version. Your drivers are unchanged.')
    check(new TextEncoder().encode(JSON.stringify(raw)).length <= limit)
    const profile = restoreProfile(raw.profile, raw.version)
    return restoreRecords(raw, profile)
  }
  function restoreProfile(src, version) {
    check(record(src) && Club.validBuilds(src))
    const profile = Club.restore({ version: 1, profile: src })
    check(Club.validBuilds(profile))
    check(
      src.starter === profile.starter && src.round === profile.round && src.money === profile.money
    )
    check(src.selected === profile.selected && (!src.identity || profile.identity))
    // Club.restore can discard malformed side records. File imports fail
    // as a whole before replacing an existing garage.
    if (Object.hasOwn(src, 'builds')) {
      check(version === 7 && profile.builds?.version === 1)
    }
    if (Object.hasOwn(src, 'legends')) {
      check(version >= 6 && profile.legends?.version === 1)
    }
    if (Object.hasOwn(src, 'underground')) {
      check(version >= 5 && profile.underground?.version === 1)
    }
    if (src.second) {
      check(version >= 3 && profile.second && Club.buildStage(profile) === Club.buildStage(src))
    }
    check(
      record(src.garage) && Object.keys(src.garage).length === Object.keys(profile.garage).length
    )
    for (const [id, item] of Object.entries(profile.garage)) {
      const old = src.garage[id]
      check(record(old) && Array.isArray(old.parts) && item.parts.length === old.parts.length)
      if (old.style?.livery >= 4) check(Club.vinyl(profile, old.style.livery, id))
    }
    if (src.journey) {
      check(version >= 4 && profile.journey && src.journey.version === 1)
      check(Object.keys(src.journey).length === Object.keys(profile.journey).length)
      for (const id of Object.keys(Club.trips)) {
        const old = src.journey[id]
        if (!old) continue
        const run = profile.journey[id]
        check(run && record(old.times) && Object.keys(old.times).length === Club.stops(profile, id))
        check(run.price === old.price && !!run.price === !!profile.garage[id])
      }
    }
    return profile
  }
  function restoreRecords(raw, profile) {
    const cars = Club.cars.map((c) => c.id)
    const roads = Club.tracks.map((_, i) => i + '/' + GhostTape.version(i))
    const builds = PineRun.builds.map((_, i) => i + '/' + GhostTape.version(1))
    let night = raw.night
    if (raw.version === 1) {
      night ??= []
      check(Array.isArray(night) && night.length <= legacyNight.length)
      night = Object.fromEntries(night.map((v, i) => [legacyNight[i], v]))
    }
    const data = {
      game,
      version: format(raw),
      profile,
      night: map(
        night,
        Club.shifts.map((s) => s.id),
        (x) => Number.isInteger(x) && x >= 0 && x < 8
      ),
      mastery: map(
        raw.version === 1 ? (raw.mastery ?? {}) : raw.mastery,
        cars.flatMap((id) => roads.map((s) => id + '/' + s)),
        (x) => Number.isSafeInteger(x) && x >= 3500 && x < 360000
      ),
      mill: map(
        raw.version === 1 ? {} : raw.mill,
        cars.flatMap((id) => builds.map((s) => id + '/' + s)),
        validClock
      ),
      lumen: map(
        raw.version === 1 ? {} : raw.lumen,
        cars,
        (x) => Number.isInteger(x) && x >= 1 && x <= 3
      ),
      afterburn: map(
        raw.version === 1 ? {} : raw.afterburn,
        Afterburn.events.map((e) => e.id),
        validClock
      ),
    }
    for (const { id } of Club.shifts) data.night[id] ??= 0
    check((data.version < 4 || raw.version >= data.version) && hasData(data))
    return data
  }
  function describe(raw) {
    const { profile } = validate(raw)
    return {
      name: profile.identity?.name || 'Unnamed driver',
      cars: Object.keys(profile.garage).length,
      round: profile.round,
      races: profile.races,
      money: profile.money,
      reputation: profile.underground ? Club.rep(profile) : null,
      legends: profile.legends ? Club.legendsSummary(profile) : null,
      ...(profile.builds
        ? {
            build:
              Club.getCar(profile.selected).name + ' · Rating ' + Club.builtSpec(profile).rating,
          }
        : {}),
    }
  }
  function date(value) {
    return millis(value)
      ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
      : ''
  }
  function legendsLabel(progress) {
    return (
      'Club Legends · ' +
      progress.clears +
      (progress.clears === 1 ? ' weekly clear' : ' weekly clears') +
      ' · ' +
      progress.signatures +
      '/' +
      Club.cars.length +
      ' signatures'
    )
  }
  function choose(data, slots, selected, fromFile) {
    const info = describe(data)
    const dialog = document.createElement('dialog')
    dialog.id = 'restoreDriver'
    dialog.setAttribute('aria-labelledby', 'restoreTitle')
    dialog.innerHTML = `<form method="dialog">
      <small>Midnight Motor Club &nbsp; / &nbsp; Safe Keeping</small>
      <h2 id="restoreTitle">Restore driver</h2>
      <strong id="restoreName"></strong>
      <p id="restoreRace"></p>
      <label for="restoreSlot">Save on this device</label>
      <select id="restoreSlot"></select>
      <p id="restoreNote"></p>
      <label id="replaceWarning"><input type="checkbox" id="replaceCheck"><span></span></label>
      <div><button type="button" id="cancelRestore">Cancel</button>
      <button type="submit" id="confirmRestore"></button></div>
    </form>`
    const part = (id) => dialog.querySelector('#' + id)
    part('restoreName').textContent = info.name + ' · ' + Club.driverTitle(data.profile)
    part('restoreRace').textContent =
      Club.cash(info.money) +
      ' · ' +
      info.cars +
      (info.cars === 1 ? ' car' : ' cars') +
      ' · ' +
      info.races +
      (info.races === 1 ? ' race' : ' races') +
      ' · ' +
      info.round +
      '/15 rounds' +
      (info.reputation == null ? '' : ' · Underground ' + info.reputation + ' REP') +
      (info.legends ? ' · ' + legendsLabel(info.legends) : '') +
      (info.build ? ' · ' + info.build : '')
    const select = part('restoreSlot')
    const confirm = part('confirmRestore')
    const replace = part('replaceCheck')
    const empty = slots.findIndex((s) => !s.occupied && !s.protected)
    const list = selected == null ? slots.map((_, i) => i) : [selected]
    if (list.every((i) => slots[i]?.protected !== false)) throw Error('No writable slot available.')
    if (selected == null && empty < 0) select.add(new Option('Choose a slot to replace', ''))
    for (const i of list) {
      const s = slots[i]
      const caption = s.protected
        ? 'Read-only'
        : s.occupied
          ? s.name + ' · ' + Club.cash(s.money)
          : 'Empty'
      const choice = new Option('0' + (i + 1) + '  /  ' + caption, i)
      choice.disabled = s.protected
      select.add(choice)
    }
    if (selected != null || empty >= 0) select.value = String(selected ?? empty)
    function update() {
      const target = select.value !== '' && slots[Number(select.value)]
      const warning = !!target?.occupied
      part('replaceWarning').hidden = !warning
      part('replaceWarning').lastElementChild.textContent =
        'Replace ' +
        target?.name +
        ' on this device' +
        (fromFile && window.Keeper ? ' and disconnect this slot from cloud saves.' : '.')
      part('restoreNote').textContent = warning
        ? 'This replaces the whole garage. A local copy of the old driver will be available in Drivers.'
        : target
          ? 'Your other drivers stay untouched. Ghosts stay on the original device.'
          : 'All three slots are in use. Choose the driver to replace.'
      confirm.textContent = warning ? 'Replace driver' : 'Restore driver'
      confirm.disabled = !target || target.protected || (warning && !replace.checked)
    }
    select.onchange = () => {
      replace.checked = false
      update()
    }
    replace.onchange = update
    update()
    document.getElementById('stage').append(dialog)
    return new Promise((resolve) => {
      part('cancelRestore').onclick = () => dialog.close()
      dialog.querySelector('form').onsubmit = (e) => {
        e.preventDefault()
        if (!confirm.disabled) dialog.close('restore')
      }
      dialog.onclose = () => {
        dialog.remove()
        resolve(dialog.returnValue === 'restore' ? Number(select.value) : null)
      }
      dialog.showModal()
      select.focus()
    })
  }
  // Compare the original values after the confirmation as well as after any
  // asynchronous account check. Restore only applies if this copy is still current.
  function apply(values, initial, key) {
    const entries = [...values].filter(([id, value]) => value !== initial.get(id))
    for (const [id, old] of initial)
      if (localStorage.getItem(key + id) !== old)
        throw Error('This slot changed in another tab. Open the preview again.')
    // Try the additional recovery record first. Write the profile and active
    // slot last so observers never see the new driver with missing medals.
    const touched = []
    try {
      for (const [id, value] of entries) {
        if (value === null) localStorage.removeItem(key + id)
        else localStorage.setItem(key + id, value)
        touched.push(id)
      }
    } catch {
      for (const id of touched.reverse()) {
        const old = initial.get(id)
        if (old === null) localStorage.removeItem(key + id)
        else localStorage.setItem(key + id, old)
      }
      throw Error('Storage unavailable. Free up space and try again.')
    }
  }
  return {
    game,
    limit,
    format,
    validate,
    restoreProfile,
    describe,
    legendsLabel,
    date,
    hasData,
    choose,
    apply,
  }
})()
