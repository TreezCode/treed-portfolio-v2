// Garage menus. The career wallet belongs to a driver, never to a preview car.
window.Pit = function ({
  preview,
  launch,
  help,
  rev,
  sound,
  connect,
  society,
  portrait,
  printBay,
  promote,
  afterburnBest,
}) {
  const { cars, tracks, parts, levels, cups, rank, cash, getCar, spec, career, shifts } = Club
  const $ = (id) => document.getElementById(id),
    root = $('garage'),
    stage = $('stage')
  const key = 'treehouse:midnight:drivers:v1:'
  let temporary = false
  const protectedSlots = new Set()
  const recovered = new Set()
  const read = (id) => {
    try {
      return localStorage.getItem(key + id)
    } catch {
      temporary = true
      return null
    }
  }
  // A car still on the road in another tab must never settle into a newly
  // restored garage, even if both drivers occupy the same slot number.
  const generations = [0, 1, 2].map((i) => read('records:' + i))
  // A personal best can change in another tab without a file restore. Keep
  // the local envelope we actually loaded, including loaner-only drivers.
  const loaded = []
  function protectedRecord(value) {
    try {
      const profile = JSON.parse(value)?.profile
      // Two different purchases can have identical levels. Compare the whole
      // save once a car or a part depends on this edition of the workshop.
      return profile?.builds !== undefined ? value : JSON.stringify(profile?.legends)
    } catch {
      return undefined
    }
  }
  // Older tabs already treat newer local envelopes as read-only. Keep normal
  // garages on v1, but never let those tabs strip a restoration from a save.
  const localSave = (profile) =>
    JSON.stringify({
      version: profile.builds
        ? 6
        : profile.legends
          ? 5
          : profile.underground
            ? 4
            : profile.journey
              ? 3
              : profile.second
                ? 2
                : 1,
      profile,
    })
  function readable(raw) {
    const profile = raw?.profile
    if (profile?.builds !== undefined || profile?.legends !== undefined)
      return (
        (profile.builds !== undefined
          ? raw.version === 6 && profile.builds?.version === 1
          : raw.version === 5) &&
        (profile.legends === undefined || profile.legends?.version === 1) &&
        (profile.underground === undefined || profile.underground?.version === 1)
      )
    if (profile?.underground !== undefined)
      return raw.version === 4 && profile.underground?.version === 1
    return (
      raw?.version === 1 ||
      (raw?.version === 2 && profile?.second?.version === 1) ||
      (raw?.version === 3 && profile?.journey?.version === 1)
    )
  }
  function keepsChapters(raw, profile) {
    return (
      (!raw.profile.second || profile.second) &&
      (!raw.profile.journey || profile.journey) &&
      (!raw.profile.underground || profile.underground) &&
      (!raw.profile.legends || profile.legends) &&
      (!raw.profile.builds || profile.builds)
    )
  }
  function restoreLocal(raw) {
    // Local v6 uses the same garage as a portable v7 driver. Reject a
    // partial restore before it can be written back over the original slot.
    if (raw.version === 6) return PortableDriver.restoreProfile(raw.profile, 7)
    if (!Club.validBuilds(raw.profile)) throw Error('Invalid build')
    const driver = Club.restore({ version: 1, profile: raw.profile })
    if (!keepsChapters(raw, driver) || !Club.validBuilds(driver)) throw Error('Invalid restoration')
    return driver
  }
  function currentSlot(i) {
    if (generations[i] !== read('records:' + i)) protectedSlots.add(i)
    const current = read(i)
    if (current !== loaded[i] && protectedRecord(current) !== protectedRecord(loaded[i]))
      protectedSlots.add(i)
    return !protectedSlots.has(i)
  }
  const write = (id, value) => {
    const event = String(id).match(/^(?:night|mill|lumen|mastery|afterburn):\d+:(\d)(?::|$)/)
    if (event && !currentSlot(Number(event[1]))) return
    try {
      if (Number.isInteger(id)) {
        if (!currentSlot(id)) return
        // Preserve one last readable copy. A backup must never crowd out
        // the real save on a device running low on storage.
        const previous = read(id)
        if (previous && !recovered.has(id) && previous !== value) {
          try {
            const raw = JSON.parse(previous)
            if (!readable(raw) || !keepsChapters(raw, profiles[id])) {
              protectedSlots.add(id)
              return
            }
            if (raw.profile) localStorage.setItem(key + 'previous:' + id, previous)
          } catch {}
        }
        try {
          localStorage.setItem(key + id, value)
        } catch (error) {
          if (error.name !== 'QuotaExceededError' || recovered.has(id)) throw error
          localStorage.removeItem(key + 'previous:' + id)
          localStorage.setItem(key + id, value)
        }
        recovered.delete(id)
        loaded[id] = value
        changed('save', id)
        return
      }
      localStorage.setItem(key + id, value)
      if (id === 'slot') changed('slot', Number(value))
      if (event) changed('save', Number(event[1]))
    } catch {
      temporary = true
    }
  }
  const readProfile = (i) => {
    const saved = read(i)
    loaded[i] = saved
    protectedSlots.delete(i)
    recovered.delete(i)
    if (!saved) return Club.defaultProfile()
    try {
      const raw = JSON.parse(saved)
      if (raw?.version > 1 && !readable(raw)) {
        protectedSlots.add(i)
        return Club.defaultProfile()
      }
      if (readable(raw) && raw.profile && typeof raw.profile === 'object') {
        const restored = restoreLocal(raw)
        if (restored.starter === raw.profile.starter) return restored
      }
    } catch {}
    try {
      const prior = JSON.parse(read('previous:' + i))
      if (!readable(prior) || !prior.profile) throw Error()
      const restored = restoreLocal(prior)
      if (!restored.starter && !restored.identity && !restored.legends) throw Error()
      recovered.add(i)
      return restored
    } catch {
      protectedSlots.add(i)
      return Club.defaultProfile()
    }
  }
  const profiles = [0, 1, 2].map(readProfile)
  let slot = Math.max(0, [0, 1, 2].indexOf(Number(read('slot')))),
    p = profiles[slot]
  const save = () => write(slot, localSave(p))
  // Loaner medals are local like ghosts, even before buying a first car.
  function loadNight(i) {
    let data
    try {
      data = JSON.parse(read('night:1:' + i))
    } catch {}
    return shifts.map((_, j) => (Number.isInteger(data?.[j]) ? data[j] & 7 : 0))
  }
  const medals = profiles.map((_, i) => loadNight(i))
  const countMarks = (n) => (n & 1) + ((n >> 1) & 1) + ((n >> 2) & 1)
  const total = () => medals[slot].reduce((a, v) => a + countMarks(v), 0)
  let shift = 0,
    millBuild = 0,
    descent = false,
    showStock = true,
    benchTrack = 2,
    fit = 0
  const trials = new Map()
  let screen = 'home',
    grid = false,
    traffic = false,
    choice = 0,
    track = 0,
    level = 1,
    mode = 'race',
    round = p.round,
    rotation = 0
  let heat = 0
  const modes = {
    race: 'Race',
    trial: 'Time trial',
    drift: 'Drift',
    duel: 'Couch Rivals',
    daily: 'Daily',
    free: 'Free drive',
  }
  const hints = {
    race: 'Race Astra to the line.',
    trial: 'Chase your fastest ghost. No rival traffic.',
    drift: 'Bank slides with a green release. Alternate turns to multiply your score.',
    duel: 'Two drivers, one car. Take turns and compare times.',
    daily: 'Same stock car and course worldwide until midnight UTC.',
    free: 'Endless practice. No rival, clock or rewards.',
  }
  let message = ''
  let challenge = null
  function chooseGhost() {
    const picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = '.json,application/json'
    picker.onchange = async () => {
      const file = picker.files[0]
      if (!file) return
      try {
        if (file.size > 32768) throw Error()
        const data = JSON.parse(await file.text())
        if (stage.dataset.state !== 'garage' || screen !== 'quick' || mode !== 'trial') return
        challenge = GhostTape.read(data)
        track = challenge.track
        choice = cars.findIndex((c) => c.id === challenge.id)
      } catch (error) {
        message =
          error?.code === 'OLD_BLACKPINE'
            ? 'Blackpine handling changed. Record a new Time Trial ghost for this road.'
            : 'Couldn’t replay that file. Choose a saved Time Trial ghost.'
      }
      if (stage.dataset.state === 'garage' && screen === 'quick' && mode === 'trial')
        render('quick')
    }
    picker.click()
  }
  function ghostControls() {
    return (
      '<div class="ghostLoad">' +
      (challenge
        ? '<span>' +
          (challenge.apex ? 'Apex' : challenge.astra ? 'Astra' : 'Ghost') +
          ' · ' +
          Math.floor(challenge.time / 60) +
          ':' +
          String(Math.floor(challenge.time) % 60).padStart(2, '0') +
          '.' +
          String(Math.floor(challenge.time * 100) % 100).padStart(2, '0') +
          '</span>' +
          btn('clear-ghost', 'Clear ghost')
        : track === 3
          ? btn('astra-ghost', 'Astra · 1:04.27') + btn('apex-ghost', 'Apex · 0:59.96')
          : track === 4
            ? btn('sunbreak-apex', 'Race Apex · 0:58.40')
            : '<span>Challenge a friend</span>') +
      btn('load-ghost', 'Load ghost') +
      '</div>' +
      (message ? '<div class="warn" role="alert">' + message + '</div>' : '')
    )
  }
  const milestone = () =>
    [p.starter, Math.floor(p.round / 3), Number(p.medal), Math.floor(p.races / 10)].join('/') +
    (p.underground ? '/' + Club.rep(p) : '') +
    (p.legends ? '/legends/' + JSON.stringify(Club.legendsSummary(p)) : '') +
    (p.builds ? '/builds/' + JSON.stringify([Object.keys(p.garage).sort(), p.builds]) : '')
  const reminder = () => (p.starter || p.legends) && read('exported:' + slot) !== milestone()
  function changed(type, index) {
    window.dispatchEvent(new CustomEvent('midnight:' + type, { detail: { slot: index } }))
  }
  const occupied = (d) => !!(d.starter || d.identity || d.legends)
  function recordKey(address, index) {
    const generation = generations[index]
    return generation ? address + ':restore:' + generation : address
  }
  function eventKey(index, event) {
    return 'afterburn:1:' + index + ':' + event.id
  }
  function eventBest(index, event) {
    const saved = Number(read(eventKey(index, event)))
    if (Number.isFinite(saved) && saved > 0) return saved
    return afterburnBest(recordKey(Afterburn.key(index, event), index))
  }
  // All side records are keyed by stable car or event IDs. The v1 on-device
  // array stays readable by the previous edition, in its original order.
  function records(index, persisted = false) {
    // A tab in a race can still be displaying an earlier wallet or records.
    // Automatic backup must reflect the committed slot, not that tab's caches.
    let profile = profiles[index]
    if (persisted) {
      const raw = JSON.parse(read(index))
      if (temporary || recovered.has(index) || (raw && !readable(raw)))
        throw Error('Unreadable driver')
      profile = raw ? restoreLocal(raw) : Club.defaultProfile()
    }
    const marks = persisted ? loadNight(index) : medals[index]
    const night = Object.fromEntries(shifts.map(({ id }, i) => [id, marks[i]]))
    const lumen = {},
      mill = {},
      afterburn = {}
    for (const { id } of cars) {
      const mark = Number(read('lumen:1:' + index + ':' + id)) & 3
      if (mark) lumen[id] = mark
      for (const i of PineRun.builds.keys()) {
        const time = persisted ? Number(read(millKey(id, i, index))) : record(id, i, index)
        if (time) mill[id + '/' + i + '/' + GhostTape.version(1)] = time
      }
    }
    for (const event of Afterburn.events) {
      const time = eventBest(index, event)
      if (time) afterburn[event.id] = time
    }
    const data = {
      game: PortableDriver.game,
      profile,
      night,
      lumen,
      mill,
      afterburn,
      mastery:
        (persisted ? TrackMastery.create(read, write, recordKey) : mastery).exportSlot(index) || {},
    }
    return { ...data, version: PortableDriver.format(data) }
  }
  function snapshot(index = slot, persisted = false) {
    if (!profiles[index] || !currentSlot(index)) return null
    const data = records(index, persisted)
    if (persisted && (temporary || !currentSlot(index))) throw Error('Driver changed')
    return PortableDriver.hasData(data) ? PortableDriver.validate(data) : null
  }
  function hasProgress() {
    return !protectedSlots.has(slot) && PortableDriver.hasData(records(slot))
  }
  function listSlots() {
    return profiles.map((driver, index) => ({
      name: Club.driverName(driver, index),
      money: driver.money,
      occupied: PortableDriver.hasData(records(index)),
      protected: !currentSlot(index),
    }))
  }
  function exportDriver() {
    const data = snapshot()
    if (!data) return
    const exportedAt = Date.now()
    const file = new Blob([JSON.stringify({ ...data, exportedAt }, null, 2)], {
      type: 'application/json',
    })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = 'midnight-driver-0' + (slot + 1) + '.json'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    write('exported:' + slot, milestone())
    write('download:' + slot, String(exportedAt))
    message = 'Download requested. Keep the JSON file private. Ghosts stay on this device.'
    render('drivers', true)
  }
  const storedNight = (data) => shifts.map(({ id }) => data.night[id] || 0)
  function slotValues(data, index) {
    const values = new Map()
    values.set('undo:' + index, null)
    values.set('previous:' + index, null)
    values.set('records:' + index, null)
    values.set('download:' + index, null)
    values.set('exported:' + index, null)
    values.set(
      'mastery:1:' + index,
      Object.keys(data.mastery).length ? JSON.stringify(data.mastery) : null
    )
    values.set(
      'night:1:' + index,
      Object.values(data.night).some(Boolean) ? JSON.stringify(storedNight(data)) : null
    )
    for (const { id } of cars) {
      values.set('lumen:1:' + index + ':' + id, data.lumen[id] ? String(data.lumen[id]) : null)
      for (const i of PineRun.builds.keys()) {
        const value = data.mill[id + '/' + i + '/' + GhostTape.version(1)]
        values.set(millKey(id, i, index), value ? String(value) : null)
      }
    }
    for (const event of Afterburn.events)
      values.set(
        eventKey(index, event),
        data.afterburn[event.id] ? String(data.afterburn[event.id]) : null
      )
    values.set(index, occupied(data.profile) ? localSave(data.profile) : null)
    values.set('slot', String(index))
    return values
  }
  // A restore is a deliberate replacement. No combining two wallets, retaining
  // someone else's stars or replaying a time trial from a previous driver.
  async function restorePreview(raw, index, beforeApply, source = 'cloud', withCommit) {
    const data = PortableDriver.validate(raw)
    const local = source !== 'cloud'
    const slots = listSlots()
    const initial = profiles.map(
      (_, i) => new Map([...slotValues(data, i).keys()].map((id) => [id, read(id)]))
    )
    if (temporary) throw Error('Storage unavailable. Free up space and try again.')
    const destination = await PortableDriver.choose(data, slots, index, local)
    if (destination === null) return null
    if (beforeApply && (await beforeApply(destination)) === false) return null
    // Let the account service lock only the selected slot and only after
    // confirmation. Its identity check and local replacement must stay together.
    const commit = () => applyRestore(data, destination, initial[destination], source)
    return withCommit ? withCommit(destination, commit) : commit()
  }
  function applyRestore(data, destination, old, source) {
    if (stage.dataset.state !== 'garage' || !currentSlot(destination))
      throw Error('This slot changed in another tab. Reload before restoring.')
    const previous = snapshot(destination)
    const values = slotValues(data, destination)
    if (previous)
      values.set(
        'undo:' + destination,
        JSON.stringify({ data: previous, generation: old.get('records:' + destination) })
      )
    const generation =
      source === 'undo'
        ? JSON.parse(old.get('undo:' + destination)).generation
        : crypto.getRandomValues(new Uint32Array(2)).join('-')
    values.set('records:' + destination, generation)
    PortableDriver.apply(values, old, key)
    generations[destination] = generation
    loaded[destination] = values.get(destination)
    resetRecords(destination)
    slot = destination
    p = profiles[slot] = data.profile
    round = p.round
    medals[slot] = storedNight(data)
    recovered.delete(slot)
    if (source !== 'cloud') changed('replaced', slot)
    changed('slot', slot)
    if (source === 'file') write('exported:' + slot, milestone())
    message = 'Restored in ' + name() + '.'
    render('drivers')
    return slot
  }
  function resetRecords(index) {
    mastery.reset(index)
    for (const { id } of cars)
      for (const i of PineRun.builds.keys()) millRecords.delete(millKey(id, i, index))
    MillReport.reset(index)
    trials.clear()
  }
  function importError(error) {
    message =
      error?.message &&
      /^(This file needs|Storage unavailable|This slot changed|No writable slot)/.test(
        error.message
      )
        ? error.message
        : 'Could not open this career. Choose a Driver’s Edition save file.'
    if (stage.dataset.state === 'garage' && screen === 'drivers') render('drivers')
  }
  function importDriver() {
    const picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = '.json,application/json'
    picker.onchange = async () => {
      const file = picker.files[0]
      if (!file) return
      try {
        if (file.size > PortableDriver.limit) throw Error()
        const raw = JSON.parse(await file.text())
        if (stage.dataset.state === 'garage' && screen === 'drivers')
          await restorePreview(raw, undefined, null, 'file')
      } catch (error) {
        importError(error)
      }
    }
    picker.click()
  }
  function undoDriver() {
    try {
      const prior = JSON.parse(read('undo:' + slot))
      return restorePreview(prior.data, slot, null, 'undo').catch(importError)
    } catch (error) {
      importError(error)
    }
  }
  const name = () => Club.driverName(p, slot)
  function openLicense() {
    const originalSlot = slot
    const snapshot = read(slot)
    window.EditLicense({
      profile: p,
      slot,
      portrait,
      saveIdentity(identity) {
        let target = profiles[originalSlot]
        // Another tab may have finished a race while the editor was open.
        // Only the identity is mine to replace.
        if (!temporary && read(originalSlot) !== snapshot) {
          if (generations[originalSlot] !== read('records:' + originalSlot)) return false
          target = readProfile(originalSlot)
          if (!currentSlot(originalSlot) || recovered.has(originalSlot)) return false
          profiles[originalSlot] = target
          if (originalSlot === slot) {
            p = target
            round = p.round
          }
        }
        target.identity = Club.identity(target, identity, originalSlot)
        write(originalSlot, localSave(target))
        if (originalSlot === slot) render(screen, true)
        return !temporary
      },
      onClose() {
        if (location.hash === '#license')
          history.replaceState(null, '', location.pathname + location.search)
        root.querySelector('[data-action="license"]')?.focus({ preventScroll: true })
      },
    })
  }
  window.addEventListener('storage', (event) => {
    if (temporary || !event.key?.startsWith(key)) return
    const id = event.key.slice(key.length)
    const recordsChanged = id.match(/^(?:night|mill|lumen|mastery|afterburn):\d+:(\d)(?::|$)/)
    const index = [0, 1, 2].find(
      (i) => id === String(i) || id === 'records:' + i || recordsChanged?.[1] === String(i)
    )
    if (index === undefined) return
    const idle =
      stage.dataset.state === 'garage' &&
      ['drivers', 'home', 'club'].includes(screen) &&
      !$('license').open
    if (index !== slot || idle) {
      const latest = readProfile(index)
      profiles[index] = latest
      if (index === slot) p = latest
      generations[index] = read('records:' + index)
      if (recordsChanged || id === 'records:' + index) {
        medals[index] = loadNight(index)
        resetRecords(index)
      }
    } else if (currentSlot(index) && !recordsChanged) {
      const latest = readProfile(index)
      if (latest.identity) profiles[index].identity = latest.identity
    }
    if (idle) {
      round = p.round
      render(screen, true)
    }
  })
  const mastery = TrackMastery.create(read, write, recordKey)
  const btn = (id, label, cl = '', disabled = false) =>
    '<button data-action="' +
    id +
    '" class="' +
    cl +
    '" ' +
    (disabled ? 'disabled' : '') +
    '>' +
    label +
    '</button>'
  const price = (id, text, cl = 'go', off = false) =>
    '<div class="buttons">' + btn(id, text, cl, off) + '</div>'
  const cycle = (i, n) => ((i % n) + n) % n
  const pair = (id, title, content) =>
    '<div class="pick">' +
    btn(id + '-', '‹', 'prev') +
    '<div><small>' +
    title +
    '</small><b>' +
    content +
    '</b></div>' +
    btn(id + '+', '›', 'next') +
    '</div>'
  const heading = (k, s) => '<div class="label">' + s + '</div><h2>' + k + '</h2>'
  const tabs = (arr, selected) =>
    '<div class="tabs">' +
    arr.map(([id, label]) => btn(id, label, id === selected ? 'on' : '')).join('') +
    '</div>'
  const driver = () => btn('drivers', '<span>' + name() + '</span> &nbsp; ⇄', 'driver')
  const licenseLink = () =>
    btn(
      'license',
      '<svg aria-hidden="true" viewBox="0 0 22 16"><rect x="1" y="1" width="20" height="14" rx="2"/><path d="M12 6h6m-6 4h4m-12 1q3-5 6 0"/><circle cx="7" cy="5.5" r="1.55"/></svg>' +
        '<span>Driver’s license</span>' +
        (p.identity
          ? '<strong>#' + p.identity.number + ' · ' + Club.driverTitle(p) + '</strong>'
          : '') +
        ' ↗',
      'licenseLink'
    )
  const bank = () => '<b class="bank">' + cash(p.money) + '</b>'
  let used = false,
    project = 0,
    road = 2
  // Keep clocks, daily seeds and mastery on the original roster.
  const catalog = () =>
    screen === 'lot' && used && p.starter
      ? Club.usedCars
      : screen === 'quick' && ['race', 'drift', 'free'].includes(mode)
        ? Club.roster
        : cars
  const current = () => catalog()[choice]
  const shopIndex = () => cars.findIndex((c) => c.id === p.selected)
  const day = () => Math.floor(Date.now() / 86400000)
  let daily
  function practice() {
    if (screen === 'mastery') return { car: spec(current().id), track }
    const d = mode === 'daily',
      car = d ? cars[daily % cars.length] : current()
    return {
      mode,
      car: spec(car.id),
      track: d ? Math.floor((daily * 13) / 7) % 5 : track,
      level: d ? 2 : level,
      day: d ? daily : undefined,
      title: modes[mode],
      challenge: mode === 'trial' ? challenge : null,
      grid: mode === 'race' && grid,
      traffic: (mode === 'race' || mode === 'free') && traffic,
      solo: !['race', 'daily'].includes(mode),
    }
  }
  function summary(car) {
    const b = car.tune
    return (
      '<div class="numbers"><span>Rating<b>' +
      car.rating +
      '</b></span><span>Cruise km/h<b>' +
      Math.round(3.6 * b.cruise) +
      '</b></span><span>Boost km/h<b>' +
      Math.round(3.6 * b.top) +
      '</b></span><span>Grip<b>' +
      Math.round(100 * b.grip) +
      '</b></span></div>'
    )
  }
  const bar = () =>
    '<div class="bar">' +
    btn('back', '‹ Back', 'back') +
    (screen === 'career' && p.round >= 3 ? btn('underground', 'Underground ↗', 'ugPass') : '') +
    (screen === 'events' ? btn('club', 'Club events ↗', 'ugPass') : '') +
    (screen === 'quick' ? btn('mastery', 'Track mastery ↗', 'masterLink') : '') +
    driver() +
    (!['quick', 'drivers', 'events', 'night', 'mill', 'mastery', 'afterburn'].includes(screen)
      ? bank()
      : '') +
    '</div>'
  function careerTicket() {
    const next = career(p)
    const label = !next
      ? 'First Night'
      : p.handoff
        ? 'Collect your keys'
        : p.medal
          ? 'Replay career finale'
          : 'Continue career'
    const cue = !next
      ? 'Three keys on Pip’s counter.<br>Choose your first car.'
      : p.handoff
        ? 'Move into the ' + cups[p.handoff].bay.toLowerCase()
        : !next.eligible
          ? next.round === 14 && !Club.finalCar(p, next.car.id)
            ? 'Solstice or certified Stage III · ' + next.target + '+'
            : next.cup.name + ' · Reach rating ' + next.target
          : next.title +
            '<br>' +
            tracks[next.track].name +
            ' &nbsp; · &nbsp; vs ' +
            next.opponent.name
    return { label, cue, next }
  }
  function main() {
    const { label, cue, next } = careerTicket()
    const races = btn('quick', 'Quick Play') + btn('club', 'Club events')
    const signal = next
      ? name() + ' &nbsp; / &nbsp; ' + getCar(p.selected).name
      : '00:03 &nbsp; / &nbsp; Glass District'
    return (
      '<div class="nightRoll"><section class="nightCover" aria-label="Choose a drive">' +
      '<div class="nightTitle"><div class="nightSignal">' +
      signal +
      '</div>' +
      '<h1><span>Midnight</span><span>Motor Club</span></h1>' +
      '<p class="careerTicket">' +
      cue +
      '</p></div>' +
      '<div class="nightLaunch"><div class="buttons">' +
      btn('career', label, 'go') +
      '<button id="start" data-action="start">Quick race</button></div>' +
      '<div class="nightNav' +
      (next ? ' returning' : '') +
      '">' +
      (next ? races : '') +
      (connect
        ? btn(
            'live',
            window.Clubhouse || location.port === '4350' ? 'Race Night' : 'Live race',
            'liveLink'
          )
        : '') +
      '<button data-action="browse" aria-controls="clubDirectory">' +
      (next ? 'More' : 'Club menu') +
      '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16"><path d="M3 6l5 5 5-5" fill="none" stroke="currentColor" stroke-width="2"/></svg></button>' +
      '</div></div></section>' +
      '<section id="clubDirectory" aria-label="Club menu"><div class="clubSheet">' +
      '<div class="nightBar">' +
      btn('cover', '↑ &nbsp; Back to title') +
      licenseLink() +
      '</div>' +
      (next
        ? '<div class="nightSignal">' +
          cups[rank(p)].bay +
          ' &nbsp; · &nbsp; ' +
          cash(p.money) +
          '</div>'
        : '<div class="buttons">' + races + '</div>') +
      '<div class="buttons"><button id="help" data-action="help">How to drive</button></div>' +
      '<div class="homeLinks">' +
      driver() +
      (reminder() ? btn('drivers', 'Back up your driver ↗', 'backupLink') : '') +
      '</div>' +
      (p.medal ? btn('credits', '★ &nbsp; Midnight Society · View your key', 'memberKey') : '') +
      '</div></section></div>'
    )
  }
  let directory = 0
  function showDirectory(open) {
    const roll = root.querySelector('.nightRoll')
    const control = roll.querySelector(open ? '[data-action="cover"]' : '[data-action="browse"]')
    control.focus({ preventScroll: true })
    roll.scrollTo({
      top: open ? $('clubDirectory').offsetTop : 0,
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  function clubEvents() {
    const recent = LegendRuns.week()
    const weekly = LegendRuns.weekly(recent, 0)
    const clears = p.legends?.weeks[recent]?.filter((run) => run?.met).length || 0
    const invites = p.underground?.runs || []
    const next = Club.gates.findIndex((_, i) => Club.access(p, i) && !invites[i]?.wins)
    return (
      '<div class="bar">' +
      btn('home', '‹ Home', 'back') +
      driver() +
      btn('career', p.starter ? 'Career ↗' : 'Start career ↗', 'ugPass') +
      '</div>' +
      heading('Club events', 'Race book') +
      (Club.access(p, 0)
        ? btn(
            'underground',
            '<span>The Underground<small>' +
              (next < 0 ? '10 of 10 won' : UndergroundRuns.names[next]) +
              ' · ' +
              Club.rep(p) +
              ' REP</small></span><strong>↗</strong>',
            'invite duelsLink'
          )
        : '<p class="fine">Win the Rookie Cup in Career to unlock The Underground.</p>') +
      '<div class="portals">' +
      btn(
        'legends',
        '<span>Club Legends<small>This week · ' +
          getCar(weekly.id).name +
          ' · ' +
          clears +
          '/3</small></span><strong>↗</strong>',
        'invite legendsLink'
      ) +
      btn(
        'night',
        '<span>Night shift<small>Neon Harbor · ★ ' +
          total() +
          ' / 21</small></span><strong>↗</strong>',
        'invite'
      ) +
      btn(
        'daybreak',
        '<span>Daybreak<small>Sunbreak · Solstice</small></span><strong>↗</strong>',
        'invite dawn'
      ) +
      btn(
        'glass',
        '<span>Glass District<small>Race Lumen 03</small></span><strong>↗</strong>',
        'invite express'
      ) +
      '</div>'
    )
  }
  function shiftRace() {
    const invite = shifts[shift]
    return {
      mode: 'night',
      invite,
      shift,
      car: spec(invite.id),
      track: 2,
      title: invite.title,
      solo: invite.driver === undefined,
      opponent: Club.rivals[invite.driver],
      level: invite.driver === 4 ? 4 : 3,
    }
  }
  function night() {
    const { invite, car } = shiftRace()
    const marks = medals[slot][shift]
    const dailyShift = day() % shifts.length
    const goals = [
      'Reach Aurora Pier within ' + invite.horn + ' s',
      invite.goal,
      'Finish within ' + invite.gold + ' s',
    ]
    return (
      bar() +
      heading('Night shift', 'Neon Harbor &nbsp; / &nbsp; ★ ' + total() + ' of 21') +
      '<div class="stamps">' +
      shifts
        .map((s, n) =>
          btn(
            'shift-' + n,
            '0' +
              (n + 1) +
              '<small>' +
              [1, 2, 4].map((bit) => (medals[slot][n] & bit ? '★' : '·')).join('') +
              '</small>',
            (n === shift ? 'on ' : '') + (dailyShift === n ? 'today' : '')
          )
        )
        .join('') +
      '</div>' +
      '<div class="shiftTitle"><b>' +
      invite.title +
      '</b><span>' +
      getCar(car.id).name +
      ' · Stock</span></div>' +
      '<div class="goals">' +
      goals
        .map(
          (g, i) =>
            '<div class="' +
            (marks & (1 << i) ? 'won' : '') +
            '"><b>' +
            (marks & (1 << i) ? '★' : '☆') +
            '</b> ' +
            g +
            '</div>'
        )
        .join('') +
      '</div>' +
      '<p class="fine">Beat the second horn. Take the Quay left or brake for the Yard on the right. Stars carry over between runs.</p>' +
      price('race', 'Start invitation') +
      (total() === 21
        ? '<p class="fine">★ All 21 stars earned · Harbor champion</p>'
        : btn('tonight', 'Tonight’s pick · ' + shifts[dailyShift].title, 'featured'))
    )
  }
  function settleShift(race, result) {
    const record = medals[slot],
      old = record[race.shift]
    const earned = Club.evaluateShift(race.invite, result)
    record[race.shift] = old | earned
    if (record[race.shift] !== old) write('night:1:' + slot, JSON.stringify(record))
    const missing = ~record[race.shift] & 7
    const hint =
      missing & 1
        ? 'Reach the pier by ' + race.invite.horn + ' s.'
        : missing & 2
          ? race.invite.goal + '.'
          : missing & 4
            ? 'Finish by ' + race.invite.gold + ' s.'
            : total() === 21
              ? 'All 21 stars earned.'
              : 'Invitation complete.'
    return {
      marks: countMarks(record[race.shift]),
      fresh: countMarks(earned & ~old),
      total: total(),
      hint,
    }
  }
  function linePass(id) {
    return Number(read('lumen:1:' + slot + ':' + id)) & 3
  }
  function punch(race) {
    const id = race.car.id
    const old = linePass(id)
    const marks = old | (1 << race.deck)
    if (old !== marks) write('lumen:1:' + slot + ':' + id, String(marks))
    return marks
  }
  const densities = { light: true, busy: 'busy', rush: 'rush' }
  function preferredTraffic(fallback = false) {
    const saved = read('traffic:' + slot)
    return saved === 'off' ? false : Object.hasOwn(densities, saved) ? densities[saved] : fallback
  }
  function trafficControls(r) {
    if (!['race', 'free'].includes(r.mode)) return ''
    const toggle = (id, on, offLabel, onLabel) =>
      btn(id, '<i></i>' + (on ? onLabel : offLabel), on ? 'on' : '')
    return (
      '<div class="raceSwitches">' +
      (r.mode === 'race' ? toggle('grid', r.grid, '2 racers', '4 racers') : '') +
      '<div class="density" role="group" aria-label="Traffic density">' +
      toggle('traffic', r.traffic, 'Traffic', 'Traffic') +
      Object.entries(densities)
        .map(([key, value]) =>
          btn(
            'density-' + key,
            key[0].toUpperCase() + key.slice(1),
            r.traffic === value ? 'on' : ''
          )
        )
        .join('') +
      '</div></div>'
    )
  }
  function trackLedger() {
    const car = current()
    return (
      bar() +
      heading('Track mastery', 'Time trial &nbsp; / &nbsp; Stock cars') +
      pair('car', car.body, car.name) +
      mastery.board(slot, car.id)
    )
  }
  function afterburn() {
    const selected = Afterburn.events[heat]
    return (
      bar() +
      heading('Afterburn', 'Quick Play &nbsp; / &nbsp; Loaner series') +
      '<div class="heatList" role="group" aria-label="Choose a race">' +
      Afterburn.events
        .map((event, i) => {
          const best = eventBest(slot, event)
          return btn(
            'heat-' + i,
            '<span>0' +
              (i + 1) +
              '</span><b>' +
              event.title +
              '<small>' +
              tracks[event.track].name +
              '</small></b><em>' +
              (best
                ? '✓ ' + TrackMastery.format(Math.floor(best * 100))
                : Club.getCar(event.car).name) +
              '</em>',
            i === heat ? 'on' : ''
          )
        })
        .join('') +
      '</div><div class="heatBrief"><small>' +
      Club.getCar(selected.car).name +
      ' / ' +
      selected.setup +
      '</small><b>Win · ' +
      Afterburn.objective(selected) +
      '</b><p>' +
      selected.tip +
      '</p></div>' +
      price('race', 'Start ' + selected.title)
    )
  }
  function quick() {
    const r = practice(),
      car = getCar(r.car.id),
      d = r.mode === 'daily'
    return (
      bar() +
      heading(
        'Quick Play',
        d
          ? 'Daily &nbsp; / &nbsp; Stock loan'
          : catalog().length +
              ' stock cars &nbsp; / &nbsp; ' +
              (catalog() === cars ? 'Club series' : 'All unlocked')
      ) +
      tabs(
        Object.entries(modes).map(([k, n]) => ['mode-' + k, n]),
        'mode-' + mode
      ) +
      (r.track === 3 && mode === 'race'
        ? '<div class="timetable"><b>Beat Lumen 03 to Meridian · ' +
          Lumen.target(r.car.tune).toFixed(1) +
          ' s</b><span>' +
          (linePass(car.id) & 1 ? '✓ ' : '← ') +
          'Skyway</span><span>' +
          (linePass(car.id) & 2 ? '✓ ' : '') +
          'Arcade →</span></div>'
        : r.track === 4 && mode === 'race'
          ? '<p>Follow the lights through Coast Tunnel. Save a boost for Sunrise Quay.</p>'
          : '<p>' +
            (challenge && mode === 'trial'
              ? challenge.apex
                ? challenge.track === 4
                  ? 'Beat 0:58.40 in the Solstice. Either road counts.'
                  : 'Apex broke a minute in the Vesper. Take either road.'
                : challenge.astra
                  ? 'Astra took the Arcade. Beat her ghost on either road.'
                  : 'Race the imported ghost in the same stock car.'
              : mode === 'trial' && r.track === 4
                ? 'Chase your best or race Apex in a stock Solstice.'
                : r.grid
                  ? 'Race Astra, Rook and Vale.'
                  : hints[mode]) +
            (r.track === 2
              ? ' Quay left. Yard right. Beat the ' +
                Club.hornTarget(r.car) +
                ' s horn at the pier.'
              : r.track === 1
                ? ' Brake on red. Aim for the speed on the arrow.'
                : '') +
            '</p>') +
      (d
        ? '<div class="contract">' +
          new Date(daily * 86400000).toISOString().slice(0, 10) +
          ' &nbsp; · &nbsp; ' +
          car.name +
          ' / ' +
          tracks[r.track].name +
          '</div>'
        : pair('car', car.body, car.name) +
          pair('track', tracks[r.track].tag, tracks[r.track].name) +
          (r.solo ? '' : pair('tier', 'Rival pace', levels[level]))) +
      trafficControls(r) +
      (mode === 'trial' ? mastery.trial(slot, car.id, r.track) : '') +
      (mode === 'trial' ? ghostControls() : ['race', 'free'].includes(mode) ? '' : summary(r.car)) +
      '<div class="buttons">' +
      btn(
        'race',
        mode === 'duel' ? 'Driver 1 · Start' : mode === 'free' ? 'Drive' : 'Start race',
        'go'
      ) +
      (r.track === 1 && !d ? btn('mill', 'Mill Run') : '') +
      (mode === 'race' ? btn('afterburn', 'Afterburn') : '') +
      '</div>'
    )
  }
  // Mill Run is a loaner challenge with independent records, available
  // even on an empty slot. The workshop has a separate owned-car comparison.
  function millRace() {
    return {
      mode: descent ? 'descent' : 'mill',
      mill: !descent,
      solo: true,
      track: 1,
      level: 1,
      car: PineRun.car(current().id, millBuild),
      build: millBuild,
      title: (descent ? 'Full descent · ' : 'Mill Run · ') + PineRun.builds[millBuild][0],
    }
  }
  function millKey(id, build, index = slot) {
    return 'mill:' + GhostTape.version(1) + ':' + index + ':' + id + ':' + build
  }
  const millRecords = new Map()
  function record(id, build, index = slot) {
    const k = millKey(id, build, index)
    const n = Number(millRecords.get(k) ?? read(k))
    return Number.isFinite(n) && n > 0 ? n : null
  }
  function saveMill(race, stats) {
    const id = race.car.id
    const previous = record(id, race.build)
    const best = !stats.impacts && (!previous || stats.time < previous)
    if (best) {
      const k = millKey(id, race.build)
      millRecords.set(k, stats.time)
      write(k, String(stats.time))
    }
    return { best, previous, stock: record(id, 0) }
  }
  function mill() {
    const car = current()
    const route = descent ? 'descent' : 'mill'
    const stock = MillReport.run(route, slot, car.id, 0)
    return (
      bar() +
      heading('On the Limit', 'Blackpine &nbsp; / &nbsp; Loaner') +
      '<div class="pineRoute">' +
      btn('sprint', 'Mill Run · 720 m', descent ? '' : 'on') +
      btn('descent', 'Descent · 4.2 km', descent ? 'on' : '') +
      '</div>' +
      pair('car', car.body, car.name) +
      '<div class="pineGrid" role="group" aria-label="Setup and best time">' +
      PineRun.builds
        .map(([name], i) => {
          const time = descent ? MillReport.run(route, slot, car.id, i)?.time : record(car.id, i)
          return btn(
            'build-' + i,
            name + '<small>' + (time ? time.toFixed(2) + ' s' : '—') + '</small>',
            i === millBuild ? 'on' : ''
          )
        })
        .join('') +
      '</div>' +
      '<div class="pineSheet"><div>Spillway &nbsp; / &nbsp; Last hairpin</div>' +
      '<div>Brake from 180 km/h<b id="millBrake"></b></div><div>Target speed<b id="millSpeed"></b></div></div>' +
      (stock
        ? '<div class="pineCompare">' +
          btn(
            'stockline',
            showStock ? 'Stock ghost on' : 'Stock ghost off',
            showStock ? 'on' : ''
          ) +
          '<span>Amber marks show where you braked.</span></div>'
        : '<p class="fine">Set a stock time without hitting the rails. Then try the upgrades against your ghost.</p>') +
      '<div class="buttons">' +
      btn('race', descent ? 'Start descent' : 'Start Mill Run', 'go') +
      btn('full-course', 'Quick Play') +
      '</div>'
    )
  }
  function lot() {
    if (!p.starter) return nightUI.keys(choice, p)
    if (used) return bar() + built.dealer(p, choice, project, road)
    const car = current(),
      owned = p.garage[car.id],
      locked = car.division > rank(p),
      next = locked
        ? 'Reach ' + cups[car.division].name
        : owned
          ? p.selected === car.id
            ? 'Selected'
            : 'Drive this car'
          : p.money < car.price
            ? 'Need ' + cash(car.price - p.money)
            : 'Buy for ' + cash(car.price)
    return (
      bar() +
      built.stockTabs(false) +
      heading('Dealership', 'Club collection') +
      pair('car', car.body + ' &nbsp; · &nbsp; ' + (choice + 1) + ' / ' + cars.length, car.name) +
      '<p>' +
      car.note +
      '</p>' +
      summary(Club.builtSpec(p, car.id)) +
      '<div class="contract">' +
      (owned ? 'In your garage' : cash(car.price) + ' &nbsp; / &nbsp; ' + cups[car.division].name) +
      '</div>' +
      (Club.isTrip(car.id) && !owned && !locked
        ? price('way-' + car.id, 'Find in The Long Way Home')
        : car.id === 'rookery' && !owned && !locked
          ? price('second', 'Restore in Second Keys')
          : price(
              'buy',
              next,
              'go',
              locked || (!owned && p.money < car.price) || p.selected === car.id
            ))
    )
  }
  const nightUI = FirstNight({ btn, bar, heading })
  const built = Built({ btn, header: nightUI.header, icon: nightUI.icon })
  let phase = 'garage',
    seconds = 0,
    replay = false,
    reply = null,
    category = 0,
    draft = null,
    inspecting = false
  const first = () => screen === 'story'
  function nextPhase(value) {
    phase = value
    seconds = 0
    render('story')
  }
  function introduction(again) {
    replay = again
    reply = null
    rotation = 0
    nextPhase('arrival')
  }
  function tick(dt, calm) {
    if (screen === 'way') return journey.tick(dt, calm)
    if (screen === 'second' && bay.cut) {
      bay.age += dt
      if (calm || bay.age >= (bay.shot === 'fit' ? 1.63 : bay.shot === 'handover' ? 2.35 : 1.84)) {
        bay.cut = false
        delete stage.dataset.bayCut
        const skip = root.querySelector('.skSkip')
        const wrap = root.querySelector('.skWrap')
        wrap.inert = false
        if (document.activeElement === skip) wrap.querySelector('h2').focus({ preventScroll: true })
        skip.remove()
      }
    }
    if (!first()) return
    seconds += dt
    if (phase === 'arrival' && seconds >= (calm ? 1.65 : 3.55)) nextPhase('astra')
    else if (phase === 'gone' && seconds >= 1.9) nextPhase('invite')
  }
  function firstNight() {
    return {
      phase: first() ? phase : screen === 'lot' && !p.starter ? 'keys' : 'garage',
      seconds,
      reply,
    }
  }
  function spare(id) {
    const backup =
      id !== p.starter
        ? p.starter
        : p.garage.rookery
          ? 'rookery'
          : Object.keys(p.garage).find((c) => c !== id)
    if (!backup || !p.garage[backup]) return null
    const model = Club.builtSpec(p, backup)
    model.style.number = p.identity?.number
    return model
  }
  function inspect(on) {
    inspecting = on
    stage.classList.toggle('inspecting', on)
    $('inspect').hidden = !on
    root.inert = on
    $('turntable').inert = on
    if (on) $('closeInspect').focus({ preventScroll: true })
    else $('angle').focus({ preventScroll: true })
  }
  function rotate(increment) {
    rotation = (rotation + increment) % (Math.PI * 2)
  }
  function testRace(fitted) {
    const item = p.garage[p.selected],
      part = parts[fit]
    const base = item.parts.filter((id) => id !== part.id)
    const car = spec(p.selected, { ...item, parts: fitted ? [...base, part.id] : base })
    return {
      mode: 'test',
      solo: true,
      level: 1,
      title: (fitted ? 'With ' : 'Without ') + part.name,
      track: benchTrack,
      mill: benchTrack === 1,
      car,
      trialKey: [slot, benchTrack, p.selected, part.id, ...base.slice().sort()].join(':'),
      fitted,
    }
  }
  function bench() {
    const mill = benchTrack === 1
    const { car, trialKey } = testRace(true),
      part = parts[fit]
    const table = trials.get(trialKey) || []
    const receipt = (result, n) =>
      '<div class="book"><b>' +
      (n ? 'With' : 'Without') +
      '</b><span>' +
      (result
        ? mill
          ? result.time.toFixed(2) + ' s · ' + result.exit + ' km/h · ' + result.impacts + ' hits'
          : result.pierTime.toFixed(2) +
            ' s · ' +
            result.exitSpeed +
            ' km/h · ' +
            (result.lane ? 'Yard' : 'Quay')
        : 'No run yet') +
      '</span></div>'
    return (
      bar() +
      heading('Test drive', getCar(car.id).name + ' &nbsp; / &nbsp; Free') +
      tabs(
        [
          ['bench-1', 'Blackpine'],
          ['bench-2', 'Neon Harbor'],
        ],
        'bench-' + benchTrack
      ) +
      pair('fit', 'Compare one part', part.name) +
      '<p>' +
      (mill
        ? [
            'Compare your launch and the exit onto the bridge.',
            'Check how quickly the car pulls away from the mill.',
            'Watch your speed through the last left at the Spillway.',
            'Use the boards to brake closer to the apex on your second run.',
          ]
        : [
            'Compare the launch and the pull after each turn.',
            'Listen for quicker shifts and watch your exit speed.',
            'Try catching a linked slide in the Yard.',
            'Brake at the first stack. Try moving your braking point closer.',
          ])[fit] +
      '</p>' +
      '<div class="label">' +
      (mill ? 'Mill Run · Bridge speed · Hits' : 'Pier time · Exit speed · Route') +
      '</div><div class="parts">' +
      receipt(table[0], 0) +
      receipt(table[1], 1) +
      '</div>' +
      '<p class="fine">' +
      (mill ? '720 m to the bridge.' : 'Drive to the pier.') +
      ' Other parts stay fitted. Times last this session.</p>' +
      '<div class="buttons">' +
      btn('bare', 'Without part') +
      btn('fitted', 'With part', 'go') +
      '</div>' +
      btn('shop', 'Back to workshop', 'featured')
    )
  }
  let bay
  function openBay() {
    if (!p.starter || rank(p) < 1) return go('career')
    const done = Club.buildStage(p)
    bay = {
      page: p.garage.rookery
        ? 'home'
        : !p.second
          ? 'covered'
          : done === 3
            ? 'claim'
            : done
              ? 'road'
              : 'offer',
      shot: p.garage.rookery ? 'display' : p.second ? 'open' : 'covered',
      index: Math.min(2, done),
      part: p.second?.part || 'brake',
      own: false,
      tests: {},
    }
    render('second')
  }
  function bayAction(id) {
    if (id === 'visit') return openBay()
    if (screen !== 'second' || !bay || !p.starter || rank(p) < 1) return
    if (id === 'back') {
      if (bay.page === 'road') return bayAction(Club.buildStage(p) === 3 ? 'finish' : 'offer')
      return go('career')
    }
    if (id === 'career') return go('career')
    if (id === 'print') return printBay(p, slot)
    const model =
      id === 'drive' ? 'rookery' : id === 'starter' ? p.starter : id === 'comet' ? 'comet' : null
    if (model) {
      if (model === 'comet' && !p.garage.comet) {
        used = false
        choice = cars.findIndex((c) => c.id === 'comet')
        return render('lot')
      }
      if (!p.garage[model]) return
      p.selected = model
      save()
      return go(id === 'starter' && bay.page === 'offer' ? 'shop' : 'career')
    }
    if (id === 'skip') {
      bay.shot = p.garage.rookery ? 'display' : 'skip'
      return render('second')
    }
    bay.shot = p.garage.rookery ? 'display' : 'open'
    if (id === 'reveal' && bay.page === 'covered') {
      if (!Club.discover(p)) return
      save()
      bay.page = 'offer'
      bay.shot = 'reveal'
      sound('shutter')
    } else if (id === 'offer') bay.page = 'offer'
    else if (id === 'project') {
      bay.index = Math.min(2, Club.buildStage(p))
      bay.page = 'road'
    } else if (id === 'finish' && Club.buildStage(p) === 3) {
      bay.page = p.garage.rookery ? 'home' : 'claim'
      if (p.garage.rookery) bay.shot = 'display'
    } else if (id === 'claim' && bay.page === 'claim') {
      if (!currentSlot(slot) || !Club.takeKeys(p, bay.part)) return
      save()
      sound('purchase')
      bay.shot = 'handover'
      bay.page = 'home'
    } else if (id.startsWith('event-')) {
      const n = Number(id.slice(6))
      if (!SecondRuns.events[n] || n > Club.buildStage(p)) return
      bay.index = n
      bay.page = 'road'
    } else if (id === 'brake' || id === 'grip') bay.part = id
    else if (id === 'own' || id === 'loan') bay.own = id === 'own'
    else if (id === 'start' && bay.page === 'road') return run()
    else return
    render('second', ['brake', 'grip', 'own', 'loan'].includes(id))
    if (id === 'reveal' || id === 'claim') rev(false)
  }
  function settleSecond(race, data) {
    const n = race.second
    const previous = bay.tests[race.part === 'brake' ? 'grip' : 'brake']
    if (n === 0) bay.tests[race.part] = data
    const receipt =
      race.slot === slot && currentSlot(slot) ? Club.recordProject(p, race, data) : null
    if (receipt) {
      if (receipt.best) save()
      bay.index = Math.min(2, n + 1)
      bay.page = n === 2 ? (p.garage.rookery ? 'home' : 'claim') : 'road'
      race.returnToBuild = true
      race.fit = receipt.first
    }
    return SecondKeys.result(race, data, receipt, previous)
  }
  const journey = LongWay({
    root,
    stage,
    save,
    sound,
    printBay,
    profile: () => p,
    slot: () => slot,
    writable: () => currentSlot(slot),
    show: (keep = false) => render('way', keep),
    go,
    run,
  })
  const legends = ClubLegends({
    portrait,
    profile: () => p,
    slot: () => slot,
    save,
    sound,
    go,
    run,
    mastery,
    writable: () => currentSlot(slot),
    active: () => screen === 'legends' && stage.dataset.state === 'garage',
    show: (keep = false) => render('legends', keep),
  })
  const circuit = Underground({
    portrait,
    profile: () => p,
    slot: () => slot,
    save,
    sound,
    go,
    run,
    writable: () => currentSlot(slot),
    show: (keep = false) => render('underground', keep),
  })
  function campaign() {
    const r = career(p, round),
      { cup, d, leg, rematch, car } = r
    const message = Society.line(p, r)
    const table = Club.standings(p, d)
    const perks = table.complete
      ? table.reward
      : table.signed
        ? cup.goal + ' · ' + table.count + '/3'
        : cup.goal + ' +' + cash(Math.round(cup.purse * 0.6))
    const podium =
      round < p.round ? 'Run again' : r.mustWin ? 'Win to advance' : 'Finish to advance'
    return (
      bar() +
      heading(
        r.rematch ? 'First keys' : cup.title,
        rematch
          ? 'Astra &nbsp; / &nbsp; Rematch'
          : 'Division 0' +
              (d + 1) +
              ' &nbsp; / &nbsp; ' +
              cup.name +
              ' &nbsp; · &nbsp; ' +
              Math.floor(p.round / 3) +
              (Math.floor(p.round / 3) === 1 ? ' cup' : ' cups')
      ) +
      (p.round >= 6 ? journey.invitation() : p.round >= 3 ? SecondKeys.invitation(p) : '') +
      '<p>' +
      message +
      '</p>' +
      '<div class="tactic">' +
      Racing.plan(r) +
      '</div>' +
      '<div class="rules">' +
      btn('standard', 'Standard', !p.pro ? 'on' : '') +
      btn('pro', 'Pro · ' + p.seals.length + '/16', p.pro ? 'on' : '') +
      '</div>' +
      '<div class="terms">' +
      (p.pro
        ? 'Win every race · Matched tune · ' +
          (p.seals.includes(round) ? '★ Earned' : 'First win +' + cash(cup.purse / 2))
        : 'Rival pace · ' +
          levels[r.level] +
          ' &nbsp; / &nbsp; ' +
          (rematch ? 'Matching cars' : 'Fixed rival car')) +
      '</div>' +
      '<div class="event"><span>' +
      tracks[r.track].name +
      '<small>' +
      (rematch ? 'Stock rematch' : ['Heat 1', 'Heat 2', 'Final'][leg] + ' · ' + podium) +
      ' &nbsp; / &nbsp; ' +
      cash(cup.purse) +
      ' win</small></span><b>0' +
      (leg + 1) +
      '</b></div>' +
      '<div class="entry">' +
      getCar(car.id).name +
      ' &nbsp; / &nbsp; vs ' +
      r.opponent.name +
      ' &nbsp; · &nbsp; ' +
      (rematch ? 'Factory spec' : 'Rating ' + car.rating + ' / ' + r.target + ' required') +
      '</div>' +
      (r.track === 2
        ? '<div class="entry tide">Aurora · ' +
          Club.hornTarget(car) +
          ' s &nbsp; ' +
          (p.pier.includes(0) ? '✓ ' : '') +
          'Quay / ' +
          (p.pier.includes(1) ? '✓ ' : '') +
          'Yard · ' +
          (p.pier.length === 2 ? 'Paint earned' : '$1,200 each') +
          '</div>'
        : '') +
      price(
        r.eligible ? 'race' : round === 14 ? 'lot' : 'shop',
        r.eligible
          ? rematch
            ? 'Race Astra'
            : r.final
              ? 'Race final'
              : 'Start heat'
          : round === 14
            ? 'Solstice or certified Stage III · ' + r.target + '+'
            : 'Raise your rating'
      ) +
      (rematch
        ? '<div class="afterRace">' +
          btn('invitation', 'Astra’s call') +
          (p.medal ? btn('ending', 'Homecoming') + btn('credits', 'Credits') : '') +
          '</div>'
        : '<button data-action="standings" class="societyStanding"><span>Cup points</span><b>You ' +
          table.you +
          ' &nbsp; / &nbsp; ' +
          r.opponent.name +
          ' ' +
          table.rival +
          '</b><i>↗</i></button>' +
          '<div class="contract"><b>' +
          cup.sponsor +
          '</b> &nbsp; ' +
          perks +
          '</div>') +
      tabs([
        ['shop', 'Workshop'],
        ['lot', 'Dealership'],
        ['events', 'Race book'],
      ])
    )
  }
  let division = 0
  function standings() {
    return (
      bar() +
      heading('Standings', cups[division].name + ' &nbsp; / &nbsp; ' + cups[division].title) +
      '<div class="tabs divisions">' +
      cups
        .map((cup, i) => btn('cup-' + i, cup.name, i === division ? 'on' : '', i > rank(p)))
        .join('') +
      '</div>' +
      Society.board(p, division, btn) +
      (division < 4 && p.round >= 3 * (division + 1)
        ? price('handoff', 'Revisit keys · ' + cups[division + 1].bay, '')
        : '') +
      price('events', 'Race book')
    )
  }
  function events() {
    return (
      bar() +
      heading('Race book', 'Career &nbsp; / &nbsp; ' + Math.floor(p.round / 3) + ' of 5 cups') +
      '<div class="afterRace">' +
      btn('standings', 'Standings') +
      (p.round >= 3 ? btn('trophies', 'Trophy shelf') : '') +
      (p.round === 15 ? btn('invitation', 'Astra’s call') : '') +
      (p.medal ? btn('ending', 'Homecoming') + btn('credits', 'Credits') : '') +
      '</div>' +
      '<div class="parts">' +
      cups
        .map((cup, i) => {
          const first = i * 3,
            lock = p.round < first
          return (
            '<div class="book"><b>' +
            cup.name +
            '</b>' +
            [0, 1, 2]
              .map((h) =>
                btn(
                  'event-' + (first + h),
                  (p.seals.includes(first + h) ? '★ ' : first + h < p.round ? '✓ ' : '') +
                    ['1', '2', 'Final'][h],
                  first + h === round ? 'on' : '',
                  lock || first + h > p.round
                )
              )
              .join('') +
            '</div>'
          )
        })
        .join('') +
      '</div>' +
      price(
        'event-' + p.round,
        p.round === 15 ? (p.seals.includes(15) ? '★ ' : '') + 'Stock rematch' : 'Current race'
      ) +
      '<p class="fine">★ Pro wins ' +
      p.seals.length +
      '/16 · ' +
      (p.pier.length === 2
        ? 'Aurora paint unlocked.'
        : 'Beat both pier routes in career to unlock Aurora paint.') +
      '</p>'
    )
  }
  function drivers() {
    const date = PortableDriver.date(Number(read('download:' + slot)))
    const full = !listSlots().some((s) => !s.occupied && !s.protected)
    return (
      heading('Drivers', 'Local profiles &nbsp; / &nbsp; ' + name()) +
      licenseLink() +
      (window.Keeper
        ? btn('keeper', 'Treehouse account <span data-keeper-status></span>', 'keeperEntry')
        : '<p>Each driver has a separate wallet, collection and records on this browser.</p>') +
      '<div class="parts">' +
      profiles
        .map((s, i) =>
          btn(
            'slot-' + i,
            '<span>' +
              Club.driverName(s, i) +
              '<small>' +
              (s.identity ? '#' + s.identity.number + ' · ' : '') +
              (s.starter ? Club.driverTitle(s) + ' · ' + getCar(s.selected).name : 'New career') +
              '</small></span><b>' +
              cash(s.money) +
              '</b>',
            'part' + (slot === i ? ' on' : '')
          )
        )
        .join('') +
      '</div>' +
      '<div class="buttons transfer">' +
      btn('export', 'Save to file', '', !hasProgress()) +
      btn('import', 'Load from file') +
      '</div>' +
      (read('undo:' + slot) ? btn('undo-driver', 'Restore previous driver', 'undoDriver') : '') +
      (date ? '<p class="fine">Last file requested · ' + date + '</p>' : '') +
      '<p class="fine" role="status">' +
      (message ||
        (full
          ? 'All three slots are in use. Preview a file before choosing a driver to replace.'
          : 'Keep your file private. Ghosts stay on this device.')) +
      '</p>' +
      price('home', 'Back to title')
    )
  }

  function back() {
    if (screen === 'mastery' || screen === 'afterburn') return 'quick'
    if (screen === 'standings') return 'events'
    if (screen === 'night') return 'club'
    if (first()) return 'career'
    if (['studio', 'collection'].includes(screen)) return 'shop'
    if (screen === 'test') return 'shop'
    return screen === 'shop' || screen === 'events' || (screen === 'lot' && p.starter)
      ? 'career'
      : 'home'
  }
  // Borrow the existing hint line so a receipt never covers a control or the car.
  let receiptTimer
  function garageReceipt(action, before) {
    const line = root.querySelector(screen === 'career' ? '.label' : '.balance')
    if (!line) return
    const hint = [...line.childNodes]
    const receipt = document.createElement('span')
    const title = document.createElement('strong')
    title.textContent = action
    receipt.className = 'garageReceipt'
    receipt.append(title)
    if (before !== undefined) {
      receipt.append(' −' + cash(before - p.money) + ' · ' + cash(p.money) + ' left')
    } else if (screen === 'studio' && !root.querySelector('[data-action="apply"]').disabled) {
      receipt.append(' · Look still in preview')
    }
    line.setAttribute('role', 'status')
    line.replaceChildren(receipt)
    receiptTimer = setTimeout(() => {
      if (line.isConnected) line.replaceChildren(...hint)
    }, 4500)
  }
  function render(target = screen, keep = false) {
    clearTimeout(receiptTimer)
    const focus = document.activeElement?.dataset.action
    const y = keep ? root.scrollTop : 0
    const menuY = keep && target === 'home' ? root.querySelector('.nightRoll')?.scrollTop : 0
    screen = target
    if (screen === 'career' && !p.starter) screen = 'lot'
    if (screen === 'lot' && !p.starter) choice = cycle(choice, 3)
    if (!current()) choice = 0
    stage.dataset.deck = screen
    delete stage.dataset.bayCut
    delete stage.dataset.wayCut
    stage.style.setProperty('--driver-ink', p.identity?.color || '#9defff')
    stage.dataset.phase = firstNight().phase
    root.innerHTML =
      {
        home: main,
        club: clubEvents,
        quick,
        mastery: trackLedger,
        afterburn,
        second: () => SecondKeys.sheet(p, bay),
        way: journey.sheet,
        underground: circuit.sheet,
        legends: legends.sheet,
        mill,
        lot,
        shop: () => (p.round >= 3 ? built.workshop(p, fit, road) : nightUI.tuning(p, fit, message)),
        studio: () => nightUI.studio(p, draft, category),
        collection: () => nightUI.collection(p),
        story: () => nightUI.story(phase, p.starter, reply, replay),
        career: campaign,
        standings,
        events,
        drivers,
        night,
        test: bench,
      }[screen]() +
      (temporary
        ? '<div class="warn">Storage unavailable. This session only.</div>'
        : protectedSlots.has(slot)
          ? '<div class="warn">This save needs another version or a backup. This slot is read-only.</div>'
          : recovered.has(slot)
            ? '<div class="warn">Recovered the previous save. Open Drivers to save a copy.</div>'
            : '')
    if (screen === 'second') {
      bay.cut =
        ['reveal', 'handover', 'fit'].includes(bay.shot) &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      bay.age = 0
      if (bay.cut) {
        stage.dataset.bayCut = bay.shot
        root.querySelector('.skWrap').inert = true
        root.querySelector('h2').tabIndex = -1
        root.insertAdjacentHTML('afterbegin', btn('bay-skip', 'Skip »', 'skSkip'))
        root.firstElementChild.focus({ preventScroll: true })
      }
    }
    if (screen === 'way') journey.mount()
    $('turntable').hidden =
      screen === 'way' ||
      screen === 'underground' ||
      screen === 'legends' ||
      screen === 'home' ||
      screen === 'club' ||
      screen === 'drivers' ||
      screen === 'standings' ||
      screen === 'second' ||
      first()
    const r =
      screen === 'legends'
        ? legends.preview()
        : screen === 'underground'
          ? circuit.preview()
          : screen === 'afterburn'
            ? Afterburn.race(Afterburn.events[heat])
            : screen === 'night'
              ? shiftRace()
              : screen === 'mill'
                ? millRace()
                : screen === 'test'
                  ? testRace(true)
                  : screen === 'quick' || screen === 'mastery'
                    ? practice()
                    : screen === 'career'
                      ? career(p, round)
                      : null
    const id =
      screen === 'way'
        ? journey.id
        : screen === 'second'
          ? 'rookery'
          : first()
            ? p.starter
            : screen === 'lot'
              ? current().id
              : p.selected || 'tr33z'
    const model = r
      ? r.car
      : screen === 'lot' && used && p.starter
        ? Club.projectSpec(id, project)
        : screen === 'studio'
          ? Club.builtSpec(
              { ...p, garage: { ...p.garage, [id]: { ...p.garage[id], ...draft } } },
              id
            )
          : Club.builtSpec(p, id)
    if (model.style && !r?.event)
      model.style.number =
        p.identity?.number ?? (model.style.livery >= 6 ? '0' + (slot + 1) : model.style.number)
    if (screen === 'second') model.style.projectStage = Club.buildStage(p)
    preview(
      model,
      screen === 'home' ? 3 : (r?.track ?? rank(p)),
      screen,
      first() ? 0 : rank(p),
      first() ? 0 : Math.floor(p.round / 3),
      first() ? [] : p.contracts,
      first() ? null : spare(id),
      screen === 'way' ? journey.shot : screen === 'second' ? bay.shot : null
    )
    if (screen === 'mill') {
      const { approach, speed } = PineRun.preview(model.tune)
      const stock = PineRun.preview(PineRun.car(model.id, 0).tune)
      const change = (amount, units) => (amount > 0 ? '<em>' + amount + units + '</em>' : '')
      $('millBrake').innerHTML =
        change(stock.approach - approach, ' m later') + approach + ' m to apex'
      $('millSpeed').innerHTML = change(speed - stock.speed, ' km/h faster') + speed + ' km/h'
    }
    root.querySelectorAll('.pick').forEach((el, i) => {
      for (const dir of ['prev', 'next'])
        el.querySelector('.' + dir).setAttribute(
          'aria-label',
          (dir === 'prev' ? 'Previous ' : 'Next ') +
            (screen === 'test' ? 'part' : ['car', 'course', 'difficulty'][i])
        )
    })
    if (screen === 'night')
      root.querySelectorAll('.stamps button').forEach((b, i) => {
        b.setAttribute('aria-pressed', String(shift === i))
        b.setAttribute(
          'aria-label',
          shifts[i].title + ', ' + countMarks(medals[slot][i]) + ' of 3 stars'
        )
      })
    if (screen === 'career')
      root
        .querySelectorAll('.rules button')
        .forEach((b) => b.setAttribute('aria-pressed', String(b.classList.contains('on'))))
    root
      .querySelectorAll(
        '.pineGrid button, .pineRoute button, .pineCompare button, [data-action^="bench-"], .raceSwitches button, .heatList button'
      )
      .forEach((b) => b.setAttribute('aria-pressed', String(b.classList.contains('on'))))
    if (first()) {
      root.querySelector('.storyCaption button')?.focus({ preventScroll: true })
    } else if (keep && focus)
      root.querySelector('[data-action="' + focus + '"]')?.focus({ preventScroll: true })
    if (!keep && document.activeElement === document.body && screen !== 'home') {
      root.querySelector('h2')?.setAttribute('tabindex', '-1')
      root.querySelector('h2')?.focus({ preventScroll: true })
    }
    root
      .querySelectorAll('[data-action^="mode-"]')
      .forEach((b) => b.setAttribute('aria-pressed', String(b.classList.contains('on'))))
    directory = 0
    if (screen === 'home') {
      const roll = root.querySelector('.nightRoll')
      roll.onscroll = () => {
        directory = Math.min(1, Math.max(0, roll.scrollTop / roll.clientHeight))
      }
      if (menuY) roll.scrollTop = menuY
    }
    if (screen === 'drivers' || screen === 'home') window.Keeper?.refresh()
    root.scrollTop = y
  }
  function go(next) {
    message = ''
    challenge = null
    if (next === 'legends') return legends.open()
    if (next === 'underground') return circuit.open()
    if (next === 'second') return openBay()
    if (next === 'test') benchTrack = fit >= 2 ? 1 : 2
    if (next === 'mill') {
      millBuild = 0
      descent = false
    }
    if (next === 'studio' && screen !== 'studio') {
      const item = p.garage[p.selected]
      category = 0
      draft = { paint: item.paint, style: Club.appearance(item.style) }
    }
    if (next === 'shop' && screen !== 'test') {
      const available = p.round >= 3 ? Club.buildParts : parts
      // A missing Stage I comes first. Later, favor a part the player can fit now.
      // Follow the note in the Velt's service folder on its first visit.
      const untouched = p.selected === 'velt' && !Club.builtSpec(p).stage
      const firstPart = available.findIndex((part) =>
        untouched ? part.id === 'turbo' : !Club.partLevel(p, p.selected, part.id)
      )
      fit =
        firstPart >= 0
          ? firstPart
          : p.round < 3
            ? 0
            : Math.max(
                0,
                available.findIndex((part) => Club.upgrade(p, p.selected, part.id).canBuy)
              )
    }
    if (next === 'quick' && !['mastery', 'afterburn'].includes(screen)) {
      grid = false
      traffic = preferredTraffic()
      choice = 0
      track = 0
      level = 1
      mode = 'race'
      daily = day()
    }
    if (next === 'lot' || (next === 'career' && !p.starter)) {
      used = p.round >= 3 && (p.round !== 14 || Club.isUsed(p.selected))
      project = 0
      choice = Math.max(0, used ? Club.usedCars.findIndex((c) => c.id === p.selected) : shopIndex())
    }
    if (next === 'career') round = p.round
    rotation = 0
    render(next)
  }
  function run(fitted = false) {
    if (screen === 'legends') {
      const config = legends.race()
      if (config) launch({ ...config, screen, slot, player: 1 })
      return
    }
    if (screen === 'underground') {
      const config = circuit.race()
      if (config) launch({ ...config, screen, slot, player: 1 })
      return
    }
    if (screen === 'way') {
      const config = journey.race()
      if (config) launch({ ...config, screen, slot, player: 1 })
      return
    }
    if (screen === 'second') {
      if (!bay || bay.page !== 'road' || bay.index > Club.buildStage(p)) return
      const starter = bay.own ? spec(p.starter, p.garage[p.starter]) : null
      const config = SecondRuns.config(bay.index, bay.part, starter)
      return launch({ ...config, screen, slot, player: 1 })
    }
    const race =
      screen === 'afterburn'
        ? Afterburn.race(Afterburn.events[heat])
        : screen === 'test'
          ? testRace(fitted)
          : screen === 'mill'
            ? millRace()
            : screen === 'night'
              ? shiftRace()
              : screen === 'career'
                ? career(p, round)
                : screen === 'quick'
                  ? practice()
                  : { mode: 'race', level: 1, track: 0, car: spec('tr33z'), title: 'Quick Play' }
    if (!race || race.eligible === false) return
    if (race.mode === 'daily' && daily !== day()) {
      daily = day()
      render('quick')
      return
    }
    launch({
      ...race,
      slot,
      screen,
      player: 1,
      repeated: race.mode === 'career' && race.round < p.round,
    })
  }
  function shakedown(tryPart) {
    const car = screen === 'lot' ? current() : getCar(p.selected)
    const loan = screen === 'lot' || tryPart
    const model =
      screen === 'lot'
        ? Club.projectSpec(car.id, project)
        : tryPart
          ? Club.upgrade(p, car.id, Club.buildParts[fit].id).preview
          : Club.builtSpec(p)
    const driveKind = !loan ? 'owned' : screen === 'lot' && project === 0 ? 'stock' : 'project'
    const title =
      car.name +
      ' · ' +
      (!loan
        ? 'Works test'
        : tryPart
          ? built.partName(car.id, Club.buildParts[fit])
          : ['Stock', 'Stage I', 'Stage II', 'Stage III'][project])
    launch({
      mode: 'shakedown',
      solo: true,
      track: road,
      level: 1,
      title,
      car: model,
      driveKind,
      screen,
      slot,
      player: 1,
    })
  }
  function settleWorks(race, data) {
    if (
      race.mode !== 'shakedown' ||
      race.driveKind !== 'owned' ||
      race.slot !== slot ||
      !currentSlot(slot) ||
      (!temporary && loaded[slot] !== read(slot))
    )
      return false
    if (!Club.certify(p, race.car.id, race.track, data.time, data.impacts)) return false
    save()
    return true
  }
  // Capture the offer and driver. A garage can change in another tab or
  // through a restore while the confirmation sheet is open.
  function order(car, part) {
    const quote = part && Club.upgrade(p, car.id, part.id)
    if (part && !quote?.canBuy) return
    const price = part ? quote.price : car.price
    const driver = p,
      driverSlot = slot,
      before = p.money,
      selected = p.selected
    const title = part ? car.name + ' / Workshop' : 'Used cars / Stock'
    const item = part
      ? built.partName(car.id, part) + ' · Stage ' + ['', 'I', 'II', 'III'][quote.next]
      : car.name
    built.confirmOrder(stage, title, item, price, before, () => {
      if (
        driver !== p ||
        driverSlot !== slot ||
        before !== p.money ||
        p.selected !== selected ||
        !currentSlot(slot) ||
        (!temporary && loaded[slot] !== read(slot))
      ) {
        render(screen, true)
        root.insertAdjacentHTML(
          'afterbegin',
          '<div role="alert" class="warn">Garage changed. Reload before buying.</div>'
        )
        root.scrollTop = 0
        return
      }
      if (part) {
        const latest = Club.upgrade(p, car.id, part.id)
        if (
          screen !== 'shop' ||
          latest.price !== price ||
          latest.next !== quote.next ||
          !Club.fitUpgrade(p, part.id)
        )
          return
      } else if (screen !== 'lot' || !used || current() !== car || !Club.purchase(p, car.id)) return
      sound('purchase')
      save()
      if (part) {
        render(screen, true)
        root.querySelector('[data-action="part-' + part.id + '"]').focus({ preventScroll: true })
      } else go('shop')
      garageReceipt(item + (part ? ' fitted' : ' purchased'), before)
    })
  }
  root.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button || button.disabled) return
    const act = button.dataset.action
    message = ''
    if (act === 'browse' || act === 'cover') return showDirectory(act === 'browse')
    if (act === 'legends') return legends.open()
    if (act.startsWith('lg-') && screen === 'legends') return legends.action(act.slice(3))
    if (act === 'underground') return circuit.open()
    if (act.startsWith('ug-') && screen === 'underground') return circuit.action(act.slice(3))
    if (act.startsWith('way-')) return journey.action(act.slice(4), screen)
    if (act === 'second') return openBay()
    if (act.startsWith('bay-')) return bayAction(act.slice(4))
    if (act === 'import') return importDriver()
    if (act === 'keeper') return window.Keeper?.open()
    if (act === 'undo-driver') return undoDriver()
    if (act === 'license') return openLicense()
    if (act === 'handoff') return promote(division + 1)
    if (act === 'trophies') return promote(Math.floor(p.round / 3), true)
    if (act === 'career' && p.handoff) return promote(p.handoff)
    if (act === 'standings') {
      division = Math.min(4, Math.floor(round / 3))
      return render('standings')
    }
    if (act.startsWith('cup-')) {
      division = Number(act.slice(4))
      return render('standings', true)
    }
    if (act === 'invitation' || act === 'ending' || act === 'credits') return society(act)
    if (act === 'export') return exportDriver()
    if (act === 'back') return screen === 'mill' ? blackpine(choice) : go(back())
    if (act === 'full-course') return blackpine(choice)
    if (act.startsWith('target-')) {
      track = Number(act.slice(7))
      mode = 'trial'
      challenge = null
      return render('quick')
    }
    if (act.startsWith('heat-')) {
      heat = Number(act.slice(5))
      return render('afterburn', true)
    }
    if (act === 'mill') return go('mill')
    if (act === 'sprint' || act === 'descent') {
      descent = act === 'descent'
      return render('mill', true)
    }
    if (act === 'stockline') {
      showStock = !showStock
      return render('mill', true)
    }
    if (act === 'glass') return glass()
    if (act === 'daybreak') return daybreak()
    if (act === 'astra-ghost') return glass(true)
    if (act === 'apex-ghost') return glass('apex')
    if (act === 'sunbreak-apex') return daybreak(true)
    if (act === 'live' && connect) return connect()
    if (act === 'load-ghost') return chooseGhost()
    if (act === 'clear-ghost') {
      challenge = null
      return render('quick', true)
    }
    if (
      act.startsWith('mode-') ||
      act.startsWith('track') ||
      act.startsWith('car+') ||
      act.startsWith('car-')
    )
      challenge = null
    if (act === 'grid') {
      grid = !grid
      return render('quick', true)
    }
    if (act === 'traffic' || act.startsWith('density-')) {
      traffic = act === 'traffic' ? !traffic : densities[act.slice(8)]
      write('traffic:' + slot, traffic === true ? 'light' : traffic || 'off')
      return render('quick', true)
    }
    if (act === 'race' || act === 'start') return run()
    if (act === 'help') return help()
    if (act === 'rev') return rev()
    if (act === 'skip') return go('career')
    if (act === 'replay') return introduction(true)
    if (act.startsWith('answer-') && first() && phase === 'astra') {
      reply = act === 'answer-rev' ? 'rev' : 'lights'
      // Signal the next visit to the cabinet in this tab, even on a replay.
      // The replay never replaces the original greeting in the career file.
      if (act === 'answer-lights') {
        try {
          sessionStorage.setItem('treehouse:two-flashes', '1')
        } catch {}
      }
      if (!replay) {
        p.greeting = reply
        save()
      }
      nextPhase('gone')
      if (reply === 'rev') rev(false)
      return
    }
    if (screen === 'lot' && p.starter && act.startsWith('dealer-')) {
      used = act === 'dealer-used'
      project = 0
      choice = Math.max(
        0,
        catalog().findIndex((c) => c.id === p.selected)
      )
      return render('lot')
    }
    if (screen === 'lot' && used && act.startsWith('dyno-')) {
      project = Number(act.slice(5))
      return render(screen, true)
    }
    if (act.startsWith('road-')) {
      road = Number(act.slice(5))
      return render(screen, true)
    }
    if (act === 'shakedown' || act === 'try-fit') return shakedown(act === 'try-fit')
    if (act === 'install' && p.round >= 3) return order(getCar(p.selected), Club.buildParts[fit])
    if (act === 'install') {
      const before = p.money
      if (Club.install(p, parts[fit].id)) {
        sound('purchase')
        save()
        render(screen, true)
        garageReceipt(parts[fit].name + ' fitted', before)
        root
          .querySelector('[data-action="part-' + parts[fit].id + '"]')
          .focus({ preventScroll: true })
      }
      return
    }
    if (act === 'plate') {
      const dialog = $('plate'),
        field = $('registration'),
        item = p.garage[p.selected]
      dialog.returnValue = ''
      field.placeholder = p.selected.slice(0, 7).toUpperCase()
      field.value = item.plate || ''
      dialog.onclose = () => {
        if (dialog.returnValue !== 'save' || item !== p.garage[p.selected]) return
        const plate = field.value.toUpperCase()
        if (plate === (item.plate || '')) return
        if (plate) item.plate = plate
        else delete item.plate
        save()
        render(screen, true)
        garageReceipt(plate ? 'Plate ' + plate + ' fitted' : 'Factory plate restored')
      }
      dialog.showModal()
      field.select()
      return
    }
    if (act === 'bare' || act === 'fitted') return run(act === 'fitted')
    if (act === 'standard' || act === 'pro') {
      p.pro = act === 'pro'
      save()
      return render(screen, true)
    }
    if (act === 'buy') {
      const id = current().id
      const start = !p.starter
      const owned = p.garage[id]
      const before = p.money
      if (owned) p.selected = id
      else if (!start && used) return order(current())
      else if (!Club.purchase(p, id)) return
      else if (!start) sound('purchase')
      save()
      if (start) return introduction(false)
      go('career')
      if (!owned) garageReceipt(getCar(id).name + ' purchased', before)
      return
    }
    const [field, value] = act.split('-')
    if (field === 'slot') {
      slot = +value
      p = profiles[slot]
      write('slot', String(slot))
      round = p.round
      return go('home')
    }
    if (field === 'event') {
      round = +value
      return render('career')
    }
    if (field === 'build') {
      millBuild = +value
    } else if (field === 'bench') {
      benchTrack = +value
    } else if (field === 'key') {
      choice = Number(value)
    } else if (field === 'drive') {
      if (!p.garage[value]) return
      p.selected = value
      save()
    } else if (screen === 'studio' && field === 'category') {
      category = Number(value)
      rotation = [0, -0.62, -0.95, 0.23][category]
    } else if (screen === 'studio' && field === 'look') {
      draft = nightUI.recipe(+value)
    } else if (screen === 'studio' && act === 'undo') {
      const prev = p.garage[p.selected]
      draft = { paint: prev.paint, style: Club.appearance(prev.style) }
    } else if (screen === 'studio' && act === 'factory') {
      draft = { paint: getCar(p.selected).paint, style: Club.appearance() }
    } else if (screen === 'studio' && act === 'apply') {
      Object.assign(p.garage[p.selected], {
        paint: draft.paint,
        style: Club.appearance(draft.style),
      })
      sound('purchase')
      save()
    } else if (screen === 'studio' && Object.hasOwn(Club.options, field)) {
      if (field === 'livery' && !Club.vinyl(p, Number(value))) return
      draft.style[field] = Number(value)
    } else if (act === 'tonight') {
      shift = day() % shifts.length
    } else if (field === 'shift') {
      shift = +value
    } else if (field === 'mode') {
      mode = value
      daily = day()
    } else if (field === 'part') {
      fit = Club.buildParts.findIndex((part) => part.id === value)
    } else if (field === 'paint' && screen === 'studio') {
      draft.paint = Club.palette(p)[+value]
    } else if (act.endsWith('+') || act.endsWith('-')) {
      const n = act.endsWith('+') ? 1 : -1
      if (act.startsWith('car'))
        choice = cycle(choice + n, screen === 'lot' && !p.starter ? 3 : catalog().length)
      if (act.startsWith('track')) track = cycle(track + n, tracks.length)
      if (act.startsWith('tier')) level = cycle(level + n, levels.length)
      if (act.startsWith('fit')) fit = cycle(fit + n, parts.length)
    } else return go(act)
    render(screen, true)
    if (act === 'apply') garageReceipt('Look applied to ' + getCar(p.selected).name)
  }
  $('angle').onclick = () => inspect(true)
  $('closeInspect').onclick = () => inspect(false)
  $('orbitLeft').onclick = () => rotate(-Math.PI / 4)
  $('orbitRight').onclick = () => rotate(Math.PI / 4)
  let dragX = null
  stage.addEventListener('pointerdown', (e) => {
    if (!inspecting || e.target.closest('button,a,dialog')) return
    dragX = e.clientX
    stage.setPointerCapture(e.pointerId)
  })
  stage.addEventListener('pointermove', (e) => {
    if (!inspecting || dragX === null || !stage.hasPointerCapture(e.pointerId)) return
    rotate(((e.clientX - dragX) * Math.PI * 2) / stage.clientWidth)
    dragX = e.clientX
  })
  stage.addEventListener('lostpointercapture', () => {
    dragX = null
  })
  function settle(race, data) {
    const receipt = Club.finish(p, race, data)
    if (receipt) {
      Society.record(p, race, data, receipt)
      save()
    }
    return receipt
  }
  function returnToMenu(race) {
    if (race?.screen === 'legends') return legends.afterRace(race)
    if (race?.mode === 'underground') return circuit.afterRace(race)
    if (race?.mode === 'way') return journey.afterRace(race)
    if (race?.mode === 'second') {
      if (!race.settled || !race.returnToBuild) {
        bay.page = 'road'
        bay.index = race.second
      }
      bay.shot = p.garage.rookery ? 'display' : race.fit ? 'fit' : 'open'
      if (race.fit) sound(race.second === 0 ? 'purchase' : 'lights')
    }
    if (race?.mode === 'career')
      round = race.round < p.round && race.repeated ? race.round : p.round
    render(race?.screen || 'home')
  }
  function blackpine(index = 3, pace = 2) {
    challenge = null
    grid = traffic = false
    choice = index
    mode = 'race'
    level = pace
    daily = day()
    track = 1
    rotation = 0
    render('quick')
  }
  function daybreak(trial = false) {
    challenge = trial ? { ...GhostTape.read(window.apexSunbreak), apex: true } : null
    choice = cars.findIndex((c) => c.id === 'solstice')
    mode = trial ? 'trial' : 'race'
    track = 4
    level = 2
    daily = day()
    grid = !trial
    traffic = !trial && preferredTraffic(true)
    rotation = 0
    render('quick')
  }
  function glass(trial = false, rush = false) {
    challenge =
      trial === 'apex'
        ? { ...GhostTape.read(window.apexGlass), apex: true }
        : trial
          ? { ...GhostTape.read(window.astraGlass), astra: true }
          : null
    choice = 4
    mode = trial ? 'trial' : 'race'
    track = 3
    level = rush ? levels.length - 1 : 2
    daily = day()
    grid = !trial
    traffic = rush ? 'rush' : !trial && preferredTraffic(true)
    rotation = 0
    render('quick')
  }
  window.DriverFiles = {
    get slot() {
      return slot
    },
    get slots() {
      return listSlots()
    },
    snapshot,
    committed: (index) => snapshot(index, true),
    validate: PortableDriver.validate,
    describe: PortableDriver.describe,
    preview: restorePreview,
  }
  return {
    blackpine,
    daybreak,
    glass,
    recordKey,
    eventBest,
    matchGhost(index, event, time) {
      return eventBest(index, event) === time
    },
    saveEvent(index, event, time) {
      write(eventKey(index, event), String(time))
    },
    trialBest(race) {
      return mastery.personal(race.slot, race.car.id, race.track)
    },
    medalLine(race, seconds) {
      return mastery.report(race, seconds) + (temporary ? ' · Session only' : '')
    },
    punch,
    saveMill,
    get showStock() {
      return showStock
    },
    swapBuild(index) {
      millBuild =
        Number.isInteger(index) && PineRun.builds[index]
          ? index
          : cycle(millBuild + 1, PineRun.builds.length)
      run()
    },
    openDescent() {
      blackpine()
      descent = true
      millBuild = 0
      render('mill')
    },
    tick,
    firstNight,
    openLicense,
    settleSecond,
    settleWorks,
    openWay: journey.open,
    settleUnderground: circuit.settle,
    finishLegends: legends.finish,
    settleWay: journey.settle,
    swapSetup(race) {
      if (race?.mode !== 'second' || race.second !== 0 || screen !== 'second') return
      bay.part = race.part === 'brake' ? 'grip' : 'brake'
      bay.index = 0
      bay.page = 'road'
      run()
    },
    get inspecting() {
      return inspecting
    },
    rotate,
    openUsed() {
      if (!p.starter) return go('career')
      used = true
      choice = 0
      project = 0
      road = 2
      rotation = 0
      message = ''
      render('lot')
    },
    openNight() {
      if (p.starter) introduction(true)
      else go('career')
    },
    run,
    settleShift,
    compare(race, result) {
      const previous = trials.get(race.trialKey) || []
      previous[Number(race.fitted)] = result
      trials.set(race.trialKey, previous)
      return previous[Number(!race.fitted)]
    },
    nextHeat() {
      heat = cycle(heat + 1, Afterburn.events.length)
      render('afterburn')
    },
    nextShift() {
      shift = cycle(shift + 1, shifts.length)
      render('night')
    },
    go,
    render,
    settle,
    finishVisit(level, destination) {
      if (p.handoff === level) {
        // A second tab may have advanced the same driver during the visit.
        if (!temporary && read(slot)) p = profiles[slot] = readProfile(slot)
        if (p.handoff === level) {
          delete p.handoff
          save()
        }
      }
      round = p.round
      if (destination === 'lot' && rank(p) >= level) {
        used = false
        choice = cars.findIndex((car) => car.division === level)
        rotation = 0
        message = ''
        return render('lot')
      }
      go(destination)
    },
    get profile() {
      return p
    },
    remember(field, value) {
      if ((field !== 'welcome' && field !== 'answer') || !['lights', 'rev'].includes(value)) return
      if (p.round !== 15 || (field === 'welcome' && !p.medal)) return
      p.homecoming ??= {}
      if (p.homecoming[field]) return
      p.homecoming[field] = value
      save()
    },
    returnToMenu,
    get rotation() {
      return rotation
    },
    get directory() {
      return directory
    },
    get slot() {
      return slot
    },
    // The race picker only needs the local driver and their eligible entries.
    raceEntries(extended = false, street = false) {
      return profiles.flatMap((driver, i) =>
        i === slot || occupied(driver)
          ? [RaceEntry.source(driver, i, i === slot, extended, street)]
          : []
      )
    },
    get screen() {
      return screen
    },
    get temporary() {
      return temporary
    },
    escape() {
      if (inspecting) return inspect(false)
      if (screen === 'home' && root.querySelector('.nightRoll')?.scrollTop > 0)
        return showDirectory(false)
      if (screen === 'legends') return legends.action('back')
      if (screen === 'underground') return circuit.action('back')
      if (screen === 'way') return journey.escape()
      if (screen === 'mill') return blackpine(choice)
      if (screen === 'second') return bayAction(bay.cut ? 'skip' : 'back')
      go(back())
    },
  }
}
