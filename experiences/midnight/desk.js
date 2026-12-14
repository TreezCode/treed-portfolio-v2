// Garage menus. The career wallet belongs to a driver, never to a preview car.
window.Pit = function ({ preview, launch, help, rev, sound, connect, society, portrait, promote }) {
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
  const write = (id, value) => {
    try {
      if (Number.isInteger(id)) {
        if (protectedSlots.has(id)) return
        // Preserve one last readable copy. A backup must never crowd out
        // the real save on a device running low on storage.
        const previous = read(id)
        if (previous && !recovered.has(id) && previous !== value) {
          try {
            const raw = JSON.parse(previous)
            if (raw.version !== 1) {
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
        return
      }
      localStorage.setItem(key + id, value)
    } catch {
      temporary = true
    }
  }
  const readProfile = (i) => {
    const saved = read(i)
    if (!saved) return Club.defaultProfile()
    protectedSlots.delete(i)
    recovered.delete(i)
    try {
      const raw = JSON.parse(saved)
      if (raw?.version > 1) {
        protectedSlots.add(i)
        return Club.defaultProfile()
      }
      if (raw?.version === 1 && raw.profile && typeof raw.profile === 'object') {
        const restored = Club.restore(raw)
        if (restored.starter === raw.profile.starter) return restored
      }
    } catch {}
    try {
      const prior = JSON.parse(read('previous:' + i))
      if (prior?.version !== 1 || !prior.profile) throw Error()
      const restored = Club.restore(prior)
      if (!restored.starter && !restored.identity) throw Error()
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
  const save = () => write(slot, JSON.stringify({ version: 1, profile: p }))
  // Loaner medals are local like ghosts, even before buying a first car.
  const medals = profiles.map((_, i) => {
    let data
    try {
      data = JSON.parse(read('night:1:' + i))
    } catch {}
    return shifts.map((_, j) => (Number.isInteger(data?.[j]) ? data[j] & 7 : 0))
  })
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
    [p.starter, Math.floor(p.round / 3), Number(p.medal), Math.floor(p.races / 10)].join('/')
  const reminder = () => p.starter && read('exported:' + slot) !== milestone()
  function exportDriver() {
    if (!hasProgress()) return
    const file = new Blob(
      [
        JSON.stringify(
          {
            game: 'Midnight Motor Club',
            version: 1,
            profile: p,
            mastery: mastery.exportSlot(slot),
            night: medals[slot],
          },
          null,
          2
        ),
      ],
      { type: 'application/json' }
    )
    const a = document.createElement('a')
    a.href = URL.createObjectURL(file)
    a.download = 'midnight-driver-0' + (slot + 1) + '.json'
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 10000)
    write('exported:' + slot, milestone())
    message = 'Download requested. Keep the JSON file private. Ghosts stay on this device.'
    render('drivers', true)
  }
  const occupied = (d) => !!(d.starter || d.identity)
  const hasProgress = () => occupied(p) || medals[slot].some(Boolean) || mastery.hasRecords(slot)
  const freeSlot = (driver, index) => !occupied(driver) && !protectedSlots.has(index)
  const nightRecord = (raw) =>
    Array.isArray(raw) &&
    raw.length === shifts.length &&
    raw.every((n) => Number.isInteger(n) && n >= 0 && n < 8)
  function importDriver() {
    const empty = profiles.findIndex(freeSlot)
    if (empty < 0) return
    const initial = read(empty)
    const picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = '.json,application/json'
    picker.onchange = async () => {
      const file = picker.files[0]
      if (!file) return
      try {
        // The first run adds at most 64,000 base64 characters to a driver.
        if (file.size > 88000) throw Error()
        const raw = JSON.parse(await file.text())
        if (raw.game !== 'Midnight Motor Club') throw Error()
        if (raw.version !== 1) {
          message = 'This file needs another game version. Your drivers are unchanged.'
          return render('drivers', true)
        }
        const restored = Club.restore(raw)
        if (
          (!occupied(restored) &&
            !mastery.validImport(raw.mastery) &&
            !(nightRecord(raw.night) && raw.night.some(Boolean))) ||
          raw.profile.starter !== restored.starter ||
          !freeSlot(profiles[empty], empty) ||
          read(empty) !== initial ||
          !Number.isSafeInteger(raw.profile.money) ||
          raw.profile.money !== restored.money ||
          raw.profile.round !== restored.round
        )
          throw Error()
        slot = empty
        p = profiles[slot] = restored
        round = p.round
        if (occupied(restored)) save()
        mastery.importSlot(slot, raw.mastery)
        if (nightRecord(raw.night)) {
          medals[slot] = medals[slot].map((n, j) => n | raw.night[j])
          write('night:1:' + slot, JSON.stringify(medals[slot]))
        }
        write('exported:' + slot, milestone())
        write('slot', String(slot))
        message = 'Restored in ' + name() + '.'
      } catch {
        message = 'Could not open this career. Choose a Driver’s Edition save file.'
      }
      render('drivers')
    }
    picker.click()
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
        const target = profiles[originalSlot]
        // Another tab may have finished a race while the editor was open.
        // Only the identity is mine to replace.
        if (!temporary && read(originalSlot) !== snapshot) {
          Object.assign(target, readProfile(originalSlot))
          if (originalSlot === slot) round = p.round
        }
        target.identity = Club.identity(target, identity, originalSlot)
        write(originalSlot, JSON.stringify({ version: 1, profile: target }))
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
    const index = [0, 1, 2].find((i) => event.key === key + i)
    if (index === undefined || !event.newValue || temporary) return
    const latest = readProfile(index)
    const idle =
      stage.dataset.state === 'garage' && ['drivers', 'home'].includes(screen) && !$('license').open
    if (index !== slot || idle) Object.assign(profiles[index], latest)
    else if (latest.identity) profiles[index].identity = latest.identity
    if (idle) {
      round = p.round
      render(screen, true)
    }
  })
  const mastery = TrackMastery.create(read, write)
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
  const current = () => cars[choice]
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
    (screen === 'quick' ? btn('mastery', 'Track mastery ↗', 'masterLink') : '') +
    driver() +
    (!['quick', 'drivers', 'night', 'mill', 'mastery'].includes(screen) ? bank() : '') +
    '</div>'
  function main() {
    const running = p.starter
    return (
      licenseLink() +
      '<h1><span>Midnight</span><span>Motor Club</span></h1>' +
      '<p>' +
      (running
        ? cups[rank(p)].bay +
          ' &nbsp; · &nbsp; ' +
          getCar(p.selected).name +
          ' &nbsp; · &nbsp; ' +
          cash(p.money)
        : 'Five roads. Seven cars.<br>One invitation to the club.') +
      '</p>' +
      '<div class="buttons">' +
      btn('career', running ? 'Continue career' : 'Career', 'go') +
      btn('quick', 'Quick Play') +
      (connect
        ? btn(
            'live',
            window.Clubhouse || location.port === '4350' ? 'Race Night' : 'Live race',
            'liveLink'
          )
        : '') +
      '</div><div class="portals">' +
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
      btn(
        'night',
        '<span>Night shift<small>Neon Harbor · ★ ' +
          total() +
          ' / 21</small></span><strong>↗</strong>',
        'invite'
      ) +
      '</div>' +
      '<div class="homeLinks"><button id="start" data-action="start">▶ &nbsp;Start race</button><button id="help" data-action="help">How to drive</button>' +
      driver() +
      '</div>' +
      (reminder() ? btn('drivers', 'Back up your driver ↗', 'backupLink') : '') +
      (p.medal ? btn('credits', '★ &nbsp; Midnight Society · View your key', 'memberKey') : '')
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
  function quick() {
    const r = practice(),
      car = getCar(r.car.id),
      d = r.mode === 'daily'
    return (
      bar() +
      heading('Quick Play', 'Stock cars &nbsp; / &nbsp; All unlocked') +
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
  function millKey(id, build) {
    return 'mill:' + GhostTape.version(1) + ':' + slot + ':' + id + ':' + build
  }
  const millRecords = new Map()
  function record(id, build) {
    const k = millKey(id, build)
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
      heading('Dealership', 'Club collection') +
      '<p>Keep every car you buy. Switch between them here.</p>' +
      pair('car', car.body + ' &nbsp; · &nbsp; ' + (choice + 1) + ' / ' + cars.length, car.name) +
      '<p>' +
      car.note +
      '</p>' +
      summary(spec(car.id, owned)) +
      '<div class="contract">' +
      (owned ? 'In your garage' : cash(car.price) + ' &nbsp; / &nbsp; ' + cups[car.division].name) +
      '</div>' +
      price('buy', next, 'go', locked || (!owned && p.money < car.price) || p.selected === car.id)
    )
  }
  const nightUI = FirstNight({ btn, bar, heading })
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
    const backup = id !== p.starter ? p.starter : Object.keys(p.garage).find((c) => c !== id)
    if (!backup || !p.garage[backup]) return null
    const model = spec(backup, p.garage[backup])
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
      price(
        r.eligible ? 'race' : round === 14 ? 'lot' : 'shop',
        r.eligible
          ? rematch
            ? 'Race Astra'
            : r.final
              ? 'Race final'
              : 'Start heat'
          : round === 14
            ? 'Solstice required · Dealership'
            : 'Raise your rating'
      ) +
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
    return (
      heading('Drivers', 'Local profiles &nbsp; / &nbsp; ' + name()) +
      licenseLink() +
      (window.Clubhouse
        ? '<p>Moving your career? Choose Save to file in your old garage, then Load from file here. Keep the file private.</p>'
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
      btn('import', 'Load from file', '', !profiles.some(freeSlot)) +
      '</div><p class="fine" role="status">' +
      (message ||
        (!profiles.some(freeSlot)
          ? 'All three slots are in use.'
          : reminder()
            ? 'Save a backup before switching devices. Imports use a free slot.'
            : 'Imports use an empty slot. Ghosts stay on this device.')) +
      '</p>' +
      price('home', 'Back to title')
    )
  }

  function back() {
    if (screen === 'mastery') return 'quick'
    if (screen === 'standings') return 'events'
    if (first()) return 'career'
    if (['studio', 'collection'].includes(screen)) return 'shop'
    if (screen === 'test') return 'shop'
    return screen === 'shop' || screen === 'events' || (screen === 'lot' && p.starter)
      ? 'career'
      : 'home'
  }
  function render(target = screen, keep = false) {
    const focus = document.activeElement?.dataset.action
    const y = keep ? root.scrollTop : 0
    screen = target
    if (screen === 'career' && !p.starter) screen = 'lot'
    if (screen === 'lot' && !p.starter) choice = cycle(choice, 3)
    stage.dataset.deck = screen
    stage.style.setProperty('--driver-ink', p.identity?.color || '#9defff')
    stage.dataset.phase = firstNight().phase
    root.innerHTML =
      {
        home: main,
        quick,
        mastery: trackLedger,
        mill,
        lot,
        shop: () => nightUI.tuning(p, fit, message),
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
    $('turntable').hidden =
      screen === 'home' || screen === 'drivers' || screen === 'standings' || first()
    const r =
      screen === 'night'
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
    const id = first() ? p.starter : screen === 'lot' ? current().id : p.selected || 'tr33z'
    const model = r
      ? r.car
      : spec(id, screen === 'studio' ? { ...p.garage[id], ...draft } : p.garage[id])
    if (model.style) model.style.number = p.identity?.number
    preview(
      model,
      screen === 'home' ? 3 : (r?.track ?? rank(p)),
      screen,
      first() ? 0 : rank(p),
      first() ? 0 : Math.floor(p.round / 3),
      first() ? [] : p.contracts,
      first() ? null : spare(id)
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
        '.pineGrid button, .pineRoute button, .pineCompare button, [data-action^="bench-"], .raceSwitches button'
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
    root.scrollTop = y
  }
  function go(next) {
    message = ''
    challenge = null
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
      fit = Math.max(
        0,
        parts.findIndex((part) => !p.garage[p.selected].parts.includes(part.id))
      )
    }
    if (next === 'quick' && screen !== 'mastery') {
      grid = false
      traffic = preferredTraffic()
      choice = 0
      track = 0
      level = 1
      mode = 'race'
      daily = day()
    }
    if (next === 'lot' || (next === 'career' && !p.starter)) choice = Math.max(0, shopIndex())
    if (next === 'career') round = p.round
    rotation = 0
    render(next)
  }
  function run(fitted = false) {
    const race =
      screen === 'test'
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
  root.onclick = (e) => {
    const button = e.target.closest('button')
    if (!button || button.disabled) return
    const act = button.dataset.action
    message = ''
    if (act === 'import') return importDriver()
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
      if (!replay) {
        p.greeting = reply
        save()
      }
      nextPhase('gone')
      if (reply === 'rev') rev(false)
      return
    }
    if (act === 'install') {
      if (Club.install(p, parts[fit].id)) {
        sound('purchase')
        message = parts[fit].name + ' fitted · ' + cash(p.money) + ' left'
        save()
        render(screen, true)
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
        if (dialog.returnValue !== 'save') return
        if (field.value) item.plate = field.value.toUpperCase()
        else delete item.plate
        save()
        render(screen, true)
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
      if (p.garage[id]) p.selected = id
      else if (!Club.purchase(p, id)) return
      else if (!start) sound('purchase')
      save()
      if (start) return introduction(false)
      return go('career')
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
      draft.style[field] = Number(value)
    } else if (act === 'tonight') {
      shift = day() % shifts.length
    } else if (field === 'shift') {
      shift = +value
    } else if (field === 'mode') {
      mode = value
      daily = day()
    } else if (field === 'part') {
      fit = parts.findIndex((part) => part.id === value)
    } else if (field === 'paint' && screen === 'studio') {
      draft.paint = Club.palette(p)[+value]
    } else if (act.endsWith('+') || act.endsWith('-')) {
      const n = act.endsWith('+') ? 1 : -1
      if (act.startsWith('car'))
        choice = cycle(choice + n, screen === 'lot' && !p.starter ? 3 : cars.length)
      if (act.startsWith('track')) track = cycle(track + n, tracks.length)
      if (act.startsWith('tier')) level = cycle(level + n, levels.length)
      if (act.startsWith('fit')) fit = cycle(fit + n, parts.length)
    } else return go(act)
    render(screen, true)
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
  return {
    blackpine,
    daybreak,
    glass,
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
    get inspecting() {
      return inspecting
    },
    rotate,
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
    get slot() {
      return slot
    },
    // The race picker only needs the local driver and their eligible entries.
    raceEntries() {
      return profiles.flatMap((driver, i) =>
        i === slot || occupied(driver) ? [RaceEntry.source(driver, i, i === slot)] : []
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
      if (screen === 'mill') return blackpine(choice)
      go(back())
    },
  }
}
