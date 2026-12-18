// Race Night uses the same controls in the home room and the private beta.
// Only user choices send messages. The referee supplies the roster and vote.
window.NightLobby = function ({ choose, ready, back, seats, time, online, edit }) {
  const $ = (id) => document.getElementById(id)
  const room = $('liveRoom')
  const { tracks, getCar } = Club
  const catalog = (grid) =>
    Club.roster.filter((c) => Club.raceNightCar(c.id, grid >= 2, grid === 3))
  let gridVersion = 1
  let models = catalog(gridVersion)
  const density = { off: false, light: true, busy: 'busy', rush: 'rush' }
  const road = (track, lane) =>
    track === 3
      ? lane
        ? 'Arcade'
        : 'Skyway'
      : track === 2
        ? lane
          ? 'Yard'
          : 'Quay'
        : lane
          ? 'Service'
          : 'Ridge'
  const titleCase = (s) => s[0].toUpperCase() + s.slice(1)
  const put = (el, value) => {
    if (el.textContent !== value) el.textContent = value
  }

  function picker(id, label, options) {
    const arrow = (suffix, name, points) =>
      `<button type="button" id="${id + suffix}" aria-label="${name} ${label.toLowerCase()}"><svg viewBox="0 0 20 20" aria-hidden="true"><polyline points="${points}"/></svg></button>`
    return `<div class="nightPick">
      ${arrow('Prev', 'Previous', '13 3 6 10 13 17')}
      <label><small>${label}</small>
      <select id="${id}" aria-label="${label}">${options.map(([key, text]) => `<option value="${key}">${text}</option>`).join('')}</select>
      </label>
      ${arrow('Next', 'Next', '7 3 14 10 7 17')}
    </div>`
  }
  function group(label, attr, values, format = (v) => (typeof v === 'string' ? titleCase(v) : v)) {
    return `<div role="group" aria-label="${label}" class="nightSet"><small>${label}</small>
        <div>${values.map((v) => `<button type="button" data-${attr}="${v}">${format(v)}</button>`).join('')}</div></div>`
  }
  // Bind to fixed nodes so a periodic state update never steals input focus
  // or closes a native picker on a phone.
  room.classList.add('nightLobby')
  room.innerHTML = `
  <div class="nightBoard">
    <div class="nightMeta">
      <div class="small" id="liveLabel">Race Night</div>
      <button id="cupToggle" type="button" aria-haspopup="dialog" hidden>
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M7 3h10v5q0 6-5 7-5-1-5-7ZM7 5H3q0 7 6 7m8-7h4q0 7-6 7m-3 3v5m-5 1h10"/></svg>
        <span>The Invitational</span>
      </button>
    </div>
    <div class="nightHead">
      <h2 id="liveTitle">Private race</h2>
      <button type="button" id="nightGarage" aria-haspopup="dialog" hidden>
        <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 21V8l10-5 10 5v13h-4V10H6v11H2Zm4-7h12M6 17h12"/></svg>
        My garage
      </button>
    </div>
    <div id="nightSetup" hidden>
      <div id="nightRules">
        ${group('Drivers', 'size', [2, 3, 4])}
        ${group('Traffic', 'density', Object.keys(density))}
      </div>
      <div id="nightClass" hidden>
        ${group('Cars', 'rule', ['balanced', 'stock', 'matched', 'tuned'])}
        <div id="nightLimit" hidden>${group('Rating limit', 'limit', CrewKit.limits, (v) => v || 'Open')}</div>
        <p id="nightHint"></p>
      </div>
      <div class="nightSelect">
        ${picker(
          'nightCar',
          'Stock car',
          models.map((c) => [c.id, c.name])
        )}
        ${picker(
          'nightVote',
          'Track vote',
          tracks.map((t, i) => [i, t.name])
        )}
        <button type="button" id="cupTrack" aria-haspopup="dialog" hidden><small></small><strong></strong><span aria-hidden="true"></span></button>
      </div>
      <div class="nightPole">
        <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 2v16M3 3h14v10H3"/><path fill="currentColor" stroke="none" d="M3 3h5v5H3zm9 0h5v5h-5zM8 8h4v5H8z"/></svg>
        <strong id="nightLead"></strong>
        <span id="nightBallot"></span>
      </div>
    </div>
    <div id="cupReturn" hidden>
      <button type="button" id="cupReview">View podium</button>
      <button type="button" id="cupAgain">New championship</button>
    </div>
    <div id="liveGrid" role="list" aria-label="Drivers" hidden></div>
    <div class="nightFinish">
      <p id="liveStatus" role="status">Connecting…</p>
      <div class="buttons">
        <button type="button" id="liveReady" class="go" hidden>Ready</button>
        <button type="button" id="liveBack">Leave room</button>
      </div>
    </div>
  </div>
  <div id="liveInvite" hidden>
    <canvas id="liveQR" aria-label="Scan to join the private race"></canvas>
    <div><strong>${online ? 'Invite drivers' : 'Join on the same network'}</strong>
      <p>${online ? 'Send this private link to the other drivers.' : 'Scan the code or open this address on each device.'}</p>
      <span id="liveAddress"></span>
      <span id="clubExpiry"></span>
      <button type="button" id="liveCopy">Copy link</button>
      <button type="button" id="liveRenew" hidden>New link</button>
    </div>
  </div>`
  $('liveInvite').classList.toggle('remote', !!online)
  $('liveReady').onclick = ready
  $('liveBack').onclick = back
  $('nightGarage').onclick = () => edit()
  const tour = CupTour({ room, choose, time })
  // A garage entry has its own option. Selecting a loaner of the same
  // model still counts as an explicit switch back to a stock car.
  const loaner = $('nightCar')
  const shared = new Option('', '')
  shared.disabled = true
  for (const [id, change] of [
    ['nightCar', (car) => choose({ car })],
    ['nightVote', (track) => choose({ vote: Number(track) })],
  ]) {
    const select = $(id)
    select.onchange = () => change(select.value)
    for (const step of [-1, 1]) {
      $(id + (step === 1 ? 'Next' : 'Prev')).onclick = () => {
        const offset = Number(select === loaner && shared.isConnected)
        const count = select.options.length - offset
        const index = offset
          ? models.findIndex((car) => car.id === shared.dataset.model)
          : select.selectedIndex
        select.selectedIndex = offset + ((index + step + count) % count)
        change(select.value)
      }
    }
  }
  const sizes = room.querySelectorAll('[data-size]')
  const densities = room.querySelectorAll('[data-density]')
  const rules = room.querySelectorAll('[data-rule]')
  const limits = room.querySelectorAll('[data-limit]')
  for (const button of limits)
    button.onclick = () => choose({ limit: Number(button.dataset.limit) })
  for (const button of sizes) button.onclick = () => choose({ size: Number(button.dataset.size) })
  for (const button of densities)
    button.onclick = () => choose({ traffic: density[button.dataset.density] })
  for (const button of rules) button.onclick = () => choose({ rule: button.dataset.rule })

  const handling = {
    tr33z: 'Steady slides',
    kestrel: 'Late braking',
    hammer: 'Strong launch',
    comet: 'Corner grip',
    vesper: 'Long straights',
    specter: 'Quick exits',
    solstice: 'High top speed',
    rookery: 'Loose rear end',
    tern: 'Quick turn-in',
    relay: 'Long gears',
    meridian: 'High-speed grip',
    velt: 'Short gears',
    pax: 'Quick launch',
    strata: 'Steady exits',
    caldera: 'Loose on boost',
    kite: 'Sharp steering',
  }
  function garage(state, seat) {
    const { byo, rule, kits, cars } = state
    // Only rebuild the native picker on a grid change, never on a heartbeat.
    if (gridVersion !== state.grid) {
      gridVersion = state.grid
      models = catalog(gridVersion)
      loaner.replaceChildren(...models.map((car) => new Option(car.name, car.id)))
    }
    room.classList.toggle('nightClub', !!byo)
    room.classList.toggle('nightTuned', gridVersion === 3 && rule === 'tuned')
    room.classList.toggle('nightPack', state.size > 2)
    $('nightGarage').hidden = $('nightClass').hidden = !byo
    if (byo) {
      $('nightClass').firstElementChild.hidden = seat !== 0
      for (const b of rules) {
        b.hidden = b.dataset.rule === 'balanced' && gridVersion < 2
        b.setAttribute('aria-pressed', String(b.dataset.rule === rule))
      }
      const tuned = rule === 'tuned'
      const street = gridVersion === 3
      $('nightLimit').hidden = !street || !tuned || seat !== 0
      for (const b of limits)
        b.setAttribute('aria-pressed', String(Number(b.dataset.limit) === state.limit))
      const text = {
        balanced: 'Even pace · Upgrades off · ' + handling[cars[seat]],
        stock: 'Any car, stock performance. Keep your look.',
        matched: 'Same stock ' + getCar(cars[0]).name + ', your own colors.',
        tuned: street
          ? (seat ? (state.limit ? 'Rating limit ' + state.limit + ' · ' : 'Open · ') : '') +
            'Garage upgrades count. Loaners stay stock.'
          : 'Older room · Original cars and Stage I parts only.',
      }
      put($('nightHint'), (seat ? titleCase(rule) + ' · ' : '') + text[rule])
    }
    const entry = byo && kits[seat]
    const matched = byo && rule === 'matched' && seat !== 0
    const label = !byo ? 'Stock car' : matched ? 'Host’s car' : entry ? 'Your car' : 'Loaner'
    put(loaner.previousElementSibling, label)
    loaner.disabled = $('nightCarPrev').disabled = $('nightCarNext').disabled = matched
    loaner.setAttribute('aria-label', entry && !matched ? 'Switch to a loaner' : label)
    if (entry && !matched) {
      shared.dataset.model = entry.id
      put(shared, getCar(entry.id).name)
      if (!shared.isConnected) {
        const group = document.createElement('optgroup')
        group.label = 'Switch to a loaner'
        group.append(...loaner.options)
        loaner.replaceChildren(shared, group)
      }
    } else if (shared.isConnected) {
      shared.remove()
      loaner.replaceChildren(...loaner.options)
    }
    const selected = matched ? cars[seat] : entry ? '' : (state.picks || cars)[seat]
    if (loaner.value !== selected) loaner.value = selected
  }

  function roster(state, result) {
    if (!state.byo) return seats
    const rule = result ? state.raceRule : state.rule
    const kits = result ? state.raceKits : state.kits
    return (result ? state.raceCars : state.cars).map((id, i) => {
      const kit = kits[i]
      const driver = CrewKit.driver(i, id, kit, rule)
      const upgrades = rule === 'tuned' ? kit?.parts.length : 0
      const setup =
        rule === 'balanced'
          ? 'Balanced'
          : upgrades
            ? upgrades + (upgrades === 1 ? ' part' : ' parts')
            : 'Stock'
      const build = state.grid === 3 && rule === 'tuned' ? RaceEntry.parts(id, kit) : null
      return { ...driver, build, setup: getCar(id).name + (build ? '' : ' · ' + setup) }
    })
  }
  const duplicate = (drivers, index) =>
    drivers.some((d, i) => i !== index && d.name === drivers[index].name)
  const driverLabel = (drivers, index) =>
    duplicate(drivers, index) ? 'Seat ' + (index + 1) : drivers[index].name
  function node(tag, text) {
    const element = document.createElement(tag)
    if (text) element.textContent = text
    return element
  }
  function rating(value) {
    const score = node('sup', String(value))
    score.className = 'nightScore'
    score.setAttribute('aria-label', 'Rating ' + value)
    score.title = 'Rating ' + value
    return score
  }
  function gauges(driver) {
    const line = node('dl')
    line.className = 'nightBuild'
    for (const { name, short, level, stage } of driver.build) {
      const item = node('dt', short)
      const mark = node('dd', level ? 'Stage ' + stage : 'Stock')
      mark.style.setProperty('--stage', level)
      item.title = mark.title = name + ' · ' + mark.textContent
      item.setAttribute('aria-label', name)
      line.append(item, mark)
    }
    return line
  }
  function grid(state, seat, result, drivers, next) {
    const { size, occupied, online: here, ready: confirmed, votes, wins } = state
    const order = Array.from({ length: size }, (_, i) => i)
    if (result) order.sort((a, b) => (state.places[a] || 99) - (state.places[b] || 99))
    const rows = order.map((i) => {
      const me = seat === i
      const c = getCar((result ? state.raceCars : state.cars)[i])
      const raced = result || occupied[i]
      const driver = drivers[i]
      const color = raced ? driver.paint : '#93a6cd'
      const over = !!state.over?.[i] && occupied[i]
      const n = result ? state.places[i] : i + 1
      const number = n ? String(n).padStart(2, '0') : '×'
      const label = raced ? driver.name : 'Open seat'
      const status = !occupied[i]
        ? result
          ? 'Left'
          : 'Waiting'
        : !here[i]
          ? 'Rejoining'
          : over
            ? 'Over limit'
            : confirmed[i]
              ? 'Ready'
              : result
                ? ''
                : 'Joined'
      const win = state.cup
        ? state.cup.points[i] + ' pts'
        : wins[i] === 1
          ? '1 win'
          : wins[i] + ' wins'
      const place = result && state.players[i]
      const choice = place
        ? place.dnf
          ? 'DNF'
          : time(place.car.time) + ' · ' + road(state.raceTrack, place.car.lane)
        : state.cup
          ? here[i]
            ? 'Race 1'
            : ''
          : tracks[votes[i]]?.name || ''
      const row = node('div')
      row.setAttribute('role', 'listitem')
      row.className = 'nightSlot' + (!raced ? ' vacant' : me ? ' personal' : '')
      row.classList.toggle('nightOver', over)
      row.style.setProperty('--paint', color)
      const name = node('strong')
      name.append(node('bdi', label))
      if (raced) {
        if (driver.number) name.append(node('sup', ' #' + driver.number))
        if (result && duplicate(drivers, i)) name.append(' · Seat ' + (i + 1))
        if (me) name.append(' · You')
        const model = node('small', driver.setup || c?.name)
        if (driver.build) model.append(rating(driver.rating))
        name.append(model)
      }
      const flag = node('i', status)
      if (confirmed[i] && here[i]) flag.className = 'locked'
      row.append(node('b', number), name, node('span', raced ? choice : ''), flag)
      if (result) row.append(node('em', win))
      if (raced && driver.build) row.append(gauges(driver))
      if (result) {
        // A new choice belongs to the rematch. Never relabel a finish
        // with a driver's new name or a different car.
        if (
          state.byo &&
          occupied[i] &&
          (state.rule !== state.raceRule ||
            next[i].id !== driver.id ||
            JSON.stringify(state.kits[i]) !== JSON.stringify(state.raceKits[i]))
        ) {
          const d = next[i]
          const detail = node(
            'small',
            'Next · ' + d.name + (d.number ? ' #' + d.number : '') + ' · ' + d.setup
          )
          if (d.build) detail.append(rating(d.rating))
          detail.className = 'nightNext'
          row.append(detail)
        }
      }
      return row
    })
    const list = $('liveGrid')
    list.classList.toggle('nightScores', result)
    if (
      list.childElementCount !== rows.length ||
      rows.some((row, i) => !row.isEqualNode(list.children[i]))
    )
      list.replaceChildren(...rows)
  }

  function render({ state, seat, info, lost, incompatible }) {
    const {
      phase,
      size,
      votes,
      track,
      traffic,
      occupied,
      online: here,
      ready: confirmed,
      round,
      winner,
    } = state
    const result = phase === 'result'
    const next = roster(state, false)
    const drivers = result ? roster(state, true) : next
    const host = seat === 0
    const filled = occupied.filter(Boolean).length
    const count = here.filter(Boolean).length
    const missing = size - filled
    const full = count === size
    const canShare =
      host && info.lan && missing > 0 && !state.cup?.interrupted && !state.cup?.complete
    const level = Object.keys(density).find((k) => density[k] === traffic)
    const name =
      winner === 'tie'
        ? 'Dead heat'
        : winner === 'none'
          ? 'No finish'
          : winner === seat
            ? 'You won'
            : result
              ? driverLabel(drivers, winner) + ' won'
              : ''
    put(
      $('liveLabel'),
      result
        ? 'Race ' + round + '   /   ' + tracks[state.raceTrack].name
        : count + ' of ' + size + ' drivers   /   ' + (host ? 'Host' : 'Traffic ' + level)
    )
    const title = $('liveTitle')
    title.classList.toggle('driverWin', result && name.length > 11)
    if (result) put(title, name)
    else if (!state.cup && !title.firstElementChild) title.innerHTML = 'Race <i>night</i>'
    $('liveGrid').hidden = $('nightSetup').hidden = $('liveReady').hidden = false
    $('nightRules').hidden = !host
    $('liveInvite').hidden = !canShare
    for (const b of sizes) {
      const n = Number(b.dataset.size)
      b.disabled = !!(state.cup && round > 0) || occupied.slice(n).some(Boolean)
      b.setAttribute('aria-pressed', String(n === size))
    }
    for (const b of densities)
      b.setAttribute('aria-pressed', String(density[b.dataset.density] === traffic))
    garage(state, seat)
    $('nightGarage').disabled = !!lost
    if ($('nightVote').value !== String(votes[seat])) $('nightVote').value = String(votes[seat])
    const votesForWinner = votes.filter((v, i) => v === track && occupied[i]).length
    put($('nightLead'), tracks[track].name)
    put(
      $('nightBallot'),
      votesForWinner +
        (votesForWinner === 1 ? ' vote' : ' votes') +
        (result && !host ? ' · Traffic ' + level : ' · Host breaks ties')
    )
    grid(state, seat, result, drivers, next)
    const pending = here.findIndex((active, i) => active && !confirmed[i])
    const status = lost
      ? 'Reconnecting…'
      : !host && !here[0]
        ? 'Waiting for the host to reconnect…'
        : host && !info.lan
          ? 'No home network. Connect to Wi-Fi, then restart the host.'
          : filled > count
            ? 'Holding a seat for a disconnected driver.'
            : missing
              ? host
                ? 'Invite ' + missing + ' more ' + (missing === 1 ? 'driver.' : 'drivers.')
                : 'Waiting for the grid to fill.'
              : confirmed[seat]
                ? pending >= 0
                  ? 'Waiting for ' + driverLabel(next, pending) + '…'
                  : 'Starting…'
                : result
                  ? 'Rematch or choose a new car and track.'
                  : 'Changes reset Ready for everyone.'
    put(
      $('liveStatus'),
      !lost && incompatible
        ? 'Blackpine needs the same update for everyone. Vote for another road or update the room.'
        : status
    )
    const start = $('liveReady')
    start.disabled = !!lost || !full || incompatible
    put(start, confirmed[seat] ? 'Cancel ready' : result ? 'Rematch' : 'Ready')
    put($('liveBack'), host ? 'Close room' : 'Leave room')
    tour.sync({ state, seat, drivers, lost, status, full })
    // Cap changes also apply between championship heats. Give the next
    // grid priority over the cup's ordinary ready prompt, never the podium.
    const above = state.over?.findIndex(Boolean) ?? -1
    const blocked = !lost && !incompatible && !start.hidden && above >= 0
    $('liveStatus').classList.toggle('nightAlert', blocked)
    if (blocked) {
      start.disabled = true
      const who = state.over[seat] ? seat : above
      const diff = next[who].rating - state.limit
      const canTrim = Club.getCar(next[who].id).rating <= state.limit
      put(
        $('liveStatus'),
        who === seat
          ? 'You’re ' +
              diff +
              ' over. ' +
              (canTrim
                ? 'Lower a stage in My garage.'
                : 'Choose a car rated ' + state.limit + ' or less.')
          : driverLabel(next, who) +
              ' is ' +
              diff +
              ' over the ' +
              state.limit +
              ' limit.' +
              (host ? ' Raise the limit or wait for a change.' : '')
      )
    }
  }
  render.close = tour.close
  return render
}
