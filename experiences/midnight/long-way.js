// Three journeys through the last hours of the night. The bill of sale
// is separate from the road results. A missed call never charges the driver.
window.LongWay = function ({
  root,
  stage,
  profile,
  slot,
  show,
  go,
  run,
  writable,
  save,
  sound,
  printBay,
}) {
  const { cash, getCar, hasAccess, stops, buildStage } = Club
  const ids = Object.keys(Club.trips)
  const ink = {
    tern: {
      station: 'Neon Harbor',
      tag: 'Container auction',
      num: '23',
      time: '01:17',
      title: 'Lot <i>23</i>',
      seal: 'NH',
      call: 'Break the seal',
      event: 'Start dock run',
      note: '“Manifest says spare parts. I found a set of keys taped underneath.”',
      author: 'Pip',
      label: 'Freight manifest',
      serial: 'NHXU 023 408',
      source: 'Pier 6  /  Unclaimed',
      verb: 'Call the auction',
      final: 'Sold.',
      plate: 'LOT23',
      epilogue: '“I was going to put it on the ferry. Then I saw what you did between the stacks.”',
      from: 'Rook',
    },
    relay: {
      station: 'Glass District',
      tag: 'Platform 03',
      num: '03',
      time: '03:08',
      title: 'Last <i>train</i>',
      seal: 'GD',
      call: 'Watch the train leave',
      event: 'Take the rolling start',
      note: '“Look past the last carriage. The car that set the bridge record is still parked there.”',
      author: 'Iris',
      label: 'Night service',
      serial: 'LUMEN 03',
      source: 'Platform 03  /  Meridian',
      verb: 'Collect the title',
      final: 'Off the rails.',
      plate: 'LUMEN03',
      epilogue: '“The conductor asked who was driving. I told him to check his mirrors tomorrow.”',
      from: 'Iris',
    },
    meridian: {
      station: 'Sunbreak',
      tag: 'Last light',
      num: '01',
      time: '05:46',
      title: 'Before <i>dawn</i>',
      seal: 'SB',
      call: 'Follow the light',
      event: 'Run the coast',
      note: '“Remember that first night, when I pulled out of your way? This time you’ll have to pass me.”',
      author: 'Astra',
      label: 'Coastal permit',
      serial: 'EAST 001',
      source: 'Lighthouse  /  First light',
      verb: 'Meet Astra',
      final: 'Daylight.',
      plate: 'DAWN',
      epilogue: '“Pip bet you’d sell the first car. I bet you’d keep it. He still owes me twenty.”',
      from: 'Astra',
    },
  }
  const glyphs = {
    tern: 'M2 10h11l6 5 7-8h13l-9 5-10 11-4-6z M5 25h31v2H5z',
    relay: 'M8 5h27l-4 13H12l-5 6h25l3 4H4l5-11z M13 8l-2 7h16l3-7z',
    meridian:
      'M2 19h9a9 9 0 1 1 18 0h9v3H2z M7 25h26v2H7z M19 0h2v6h-2z M5 6l2-2 4 5-2 2z M30 9l4-5 2 2-4 5z',
  }
  const mark = (code) =>
    `<svg viewBox="0 0 40 30" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="${glyphs[code]}"/></svg>`
  const button = (act, text, cls = '', disabled = false, attrs = '') =>
    `<button type="button" data-action="way-${act}" class="${cls}" ${disabled ? 'disabled' : ''} ${attrs}>${text}</button>`
  const primary = (act, label, off = false) =>
    button(act, label + '<span aria-hidden="true">↗</span>', 'lwGo', off)
  const small = (act, label) => button(act, label, 'lwSmall')
  const title = (sub, name) =>
    `<div class="lwTag">${mark(id)}${sub}</div><h2 tabindex="-1">${name}</h2>`
  const clock = (t) => {
    const cs = Math.floor(t * 100)
    return cs >= 6000
      ? Math.floor(cs / 6000) + ':' + ((cs % 6000) / 100).toFixed(2).padStart(5, '0')
      : (cs / 100).toFixed(2) + ' s'
  }
  let id = 'tern',
    page = 'sealed',
    shot = 'closed',
    leg = 0,
    duration = 0,
    elapsed = 0,
    bid = 0,
    missed = false
  const owned = () => profile().garage[id]
  const count = () => stops(profile(), id)
  const stamp = (p, key) => (key === 'rookery' ? buildStage(p) : stops(p, key))
  const total = (p) => ['rookery', ...ids].reduce((sum, k) => sum + stamp(p, k), 0)
  function destination() {
    const p = profile()
    const unlocked = ids.filter((k) => hasAccess(p, k))
    return (
      unlocked.find((k) => !p.journey?.[k]) ||
      unlocked.find((k) => stops(p, k) < 3) ||
      unlocked.at(-1) ||
      'tern'
    )
  }
  function invitation() {
    const p = profile(),
      code = destination()
    const upcoming = ink[code]
    const label = !p.journey?.[code]
      ? code === 'tern'
        ? 'Lot 23 · Neon Harbor'
        : getCar(code).name + ' · ' + upcoming.station
      : total(p) + ' / 12 runs'
    return (
      '<div class="lwPair">' +
      SecondKeys.invitation(p) +
      button(
        code,
        mark(code) + '<span><b>The Long Way Home</b><small>' + label + '</small></span><i>↗</i>',
        'skInvite lwInvite'
      ) +
      '</div>'
    )
  }
  function change(
    next,
    view = owned() ? 'owned' : profile().journey?.[id] ? 'open' : 'closed',
    keep = false
  ) {
    page = next
    shot = view
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
    duration = calm ? 0 : view === 'reveal' ? 2.55 : view === 'claim' ? 2.15 : 0
    if (calm && ['reveal', 'claim'].includes(view)) shot = owned() ? 'owned' : 'open'
    elapsed = 0
    show(keep)
  }
  function open(code) {
    if (!profile().starter || profile().round < 6) return go('career')
    id = Club.isTrip(code) ? code : destination()
    leg = Math.min(2, count())
    missed = false
    bid = getCar(id).price
    if (!hasAccess(profile(), id)) return change('locked')
    if (owned()) return change('owned')
    if (!profile().journey?.[id]) return change('sealed')
    change(count() === 3 ? 'sale' : 'run')
  }
  function stub() {
    const s = ink[id]
    return `<div class="lwStub"><div><strong>${s.label}</strong><div>${s.source}</div><b>${s.serial}</b></div>
    <div class="lwTear"><div aria-hidden="true"></div>${s.seal} · ${s.num}</div></div>`
  }
  function opening() {
    const s = ink[id]
    return (
      title(s.station + ' &nbsp; / &nbsp; ' + s.time, s.title) +
      stub() +
      '<p class="lwLine">' +
      s.note +
      ' <b>' +
      s.author +
      '</b></p>' +
      primary('reveal', s.call) +
      '<small class="lwInfo">Inspect and test for free. Purchase optional.</small>'
    )
  }
  function raceCard() {
    const events = LongRuns.events[id],
      e = events[leg],
      p = profile()
    const book = p.journey[id]
    const best = book.times[e.id]
    const caption = best
      ? 'Best · ' + clock(best)
      : Math.round(e.to - e.from).toLocaleString('en-US') + ' m'
    const tab = events
      .map(({ id: key, title }, i) =>
        button(
          'leg' + i,
          '<strong>' +
            (book.times[key] ? '✓ ' : '') +
            '0' +
            (i + 1) +
            '</strong><small>' +
            (book.times[key] ? clock(book.times[key]) : i > count() ? 'Locked' : 'Go') +
            '</small>',
          leg === i ? 'lwCurrent' : '',
          i > count(),
          `aria-label="${title}" aria-pressed="${i === leg}"`
        )
      )
      .join('')
    return (
      title(ink[id].station + ' &nbsp; / &nbsp; ' + getCar(id).name, e.title) +
      '<div class="lwTabs">' +
      tab +
      '</div>' +
      '<div class="lwBrief"><div><b>' +
      caption +
      '</b><span>' +
      (leg === 2 ? 'vs ' + Club.rivals[getCar(id).division].name : 'Stock loaner') +
      '</span></div><p>' +
      e.objective +
      '</p></div>' +
      primary('start', ink[id].event) +
      (count() === 3
        ? small('sale', owned() ? 'Back to my car' : ink[id].verb)
        : '<small class="lwInfo">' +
          [
            'Three runs earn a paddle. Bid up to $9,400.',
            'Three stamps unlock the $16,500 transfer.',
            'Three runs unlock the $28,500 offer.',
          ][ids.indexOf(id)] +
          '</small>')
    )
  }
  function auction() {
    return (
      title(
        'Neon Harbor &nbsp; / &nbsp; Lot 23',
        missed ? 'Rook <i>called it</i>' : 'Going <i>once</i>'
      ) +
      '<p>' +
      (missed
        ? 'You kept your money. Rook will give you another round.'
        : 'The price falls by $200 each call. Raise your paddle before Rook does at $7,600.') +
      '</p>' +
      '<div class="lwBidRow"><span>Opening call</span><strong>$9,400</strong></div>' +
      primary('begin', missed ? 'Try the auction again' : 'Start the auction') +
      '<div class="lwActions">' +
      small('direct', 'Fixed price · $9,400') +
      small('again', 'Replay runs') +
      '</div>'
    )
  }
  function calling() {
    return (
      title('Falling price &nbsp; / &nbsp; Lot 23', 'Last <i>call</i>') +
      '<div class="lwBoard"><small>Asking price</small><b id="lwCall" role="status">$9,400</b><div class="lwTicks"><i></i></div><span>Rook bids at $7,600</span></div>' +
      primary('paddle', 'Raise paddle') +
      '<small class="lwInfo">Confirm the price before you pay.</small>'
    )
  }
  function invoice() {
    const p = profile(),
      car = getCar(id),
      left = p.money - bid,
      can = left >= 0
    const warn = id === 'meridian' && !p.garage.solstice && p.round < 15 && left < 35000
    return (
      title(ink[id].label + ' &nbsp; / &nbsp; ' + ink[id].num, car.name) +
      '<div class="lwInvoice"><div><span>Plate</span><b>' +
      ink[id].plate +
      '</b></div>' +
      (bid < car.price
        ? '<div><span>Below opening price</span><b>' + cash(car.price - bid) + '</b></div>'
        : '') +
      '<div><span>Purchase price</span><b>' +
      cash(bid) +
      '</b></div><div><span>' +
      (can ? 'Wallet after sale' : 'Still needed') +
      '</span><b>' +
      cash(Math.abs(left)) +
      '</b></div></div>' +
      '<p class="lwLine">' +
      (id === 'meridian'
        ? '“You kept the ' +
          getCar(p.starter).name +
          '. Good. I was hoping for one more race in that car.” <b>Astra</b>'
        : id === 'relay'
          ? '“The last train’s gone. You’ll need a ride home.” <b>Iris</b>'
          : '“I’ll have to find something else to put on that ferry.” <b>Rook</b>') +
      '</p>' +
      '<div class="lwPriceNote">' +
      (warn
        ? 'The championship still requires a $35,000 Solstice. You can come back later.'
        : 'Your ' +
          getCar(p.starter).name +
          ' stays in the garage. The price covers the stock car.') +
      '</div>' +
      primary('buy', 'Buy ' + car.name + ' · ' + cash(bid), !can || !writable()) +
      '<div class="lwActions">' +
      small('leave', 'Keep racing') +
      small(id === 'tern' ? 'sale' : 'again', id === 'tern' ? 'Back to auction' : 'Replay runs') +
      '</div>'
    )
  }
  function ownedCar() {
    const s = ink[id],
      p = profile()
    return (
      title(s.station + ' &nbsp; / &nbsp; ' + getCar(id).name, s.final) +
      '<p class="lwLine">' +
      s.epilogue +
      ' <b>' +
      s.from +
      '</b></p>' +
      '<div class="lwBidRow"><span>' +
      owned().plate +
      ' · In your garage</span><strong>' +
      cash(p.journey[id].price) +
      '</strong></div>' +
      primary('drive', 'Take to workshop') +
      '<div class="lwActions">' +
      small('again', 'Replay runs') +
      small('replay', 'Watch reveal') +
      '</div>'
    )
  }
  function book() {
    const p = profile()
    return (
      title('The Long Way Home &nbsp; / &nbsp; ' + total(p) + ' of 12', 'Road <i>book</i>') +
      '<div class="lwStops">' +
      ['rookery', ...ids]
        .map((k, i) => {
          const count = stamp(p, k),
            can = Club.rank(p) > i
          return button(
            k,
            '<b>' +
              ['BP', 'NH', 'GD', 'SB'][i] +
              '</b><span>' +
              Club.tracks[i + 1].name +
              '<small>' +
              getCar(k).name +
              '</small></span><strong>' +
              (can ? (count === 3 ? '✓' : count + ' / 3') : Club.cups[i + 1].name) +
              '</strong>',
            '',
            !can
          )
        })
        .join('') +
      '</div>' +
      primary('print', 'Preview road book') +
      '<small class="lwInfo">PNG includes your driver name and times.</small>'
    )
  }
  function sheet() {
    const p = profile()
    const contents =
      page === 'sealed'
        ? opening()
        : page === 'run'
          ? raceCard()
          : page === 'book'
            ? book()
            : page === 'calling'
              ? calling()
              : page === 'owned'
                ? ownedCar()
                : page === 'locked'
                  ? title(ink[id].station, 'Next <i>stop</i>') +
                    stub() +
                    '<p>Reach ' +
                    Club.cups[getCar(id).division].name +
                    ' to open this chapter.</p>' +
                    primary('leave', 'Continue career')
                  : page === 'sale' && id === 'tern'
                    ? auction()
                    : invoice()
    return `<div class="lwShell" data-id="${id}" data-page="${page}">
     <div class="lwBar">${small('back', '‹ Back')}${small('book', 'Road book · ' + total(p) + '/12')}<b>${cash(p.money)}</b></div>
     <div class="lwBody">${contents}</div>
     <nav aria-label="Chapters">${ids.map((k, i) => button(k, `<i>${hasAccess(p, k) ? (stops(p, k) === 3 ? '✓' : '0' + (i + 1)) : '◇'}</i>${getCar(k).name}`, k === id ? 'lwCurrent' : '', false, `aria-pressed="${k === id}"`)).join('')}</nav></div>`
  }
  function mount() {
    if (duration) {
      stage.dataset.wayCut = shot
      root.querySelector('.lwShell').inert = true
      root.insertAdjacentHTML('afterbegin', button('skip', 'Skip »', 'lwSkip'))
      root.querySelector('.lwSkip').focus({ preventScroll: true })
    } else if (page === 'calling')
      root.querySelector('[data-action=way-paddle]').focus({ preventScroll: true })
  }
  function tick(dt, calm) {
    if (document.hidden) return
    if (duration) {
      elapsed += dt
      if (calm || elapsed >= duration) {
        duration = 0
        delete stage.dataset.wayCut
        root.querySelector('.lwShell').inert = false
        const skip = root.querySelector('.lwSkip')
        if (document.activeElement === skip) root.querySelector('h2').focus({ preventScroll: true })
        skip.remove()
      }
      return
    }
    if (page !== 'calling') return
    elapsed += dt
    const turn = Math.floor(elapsed / (calm ? 1.35 : 0.85))
    const price = 9400 - 200 * turn
    if (price <= 7600) {
      missed = true
      return change('sale')
    }
    if (bid !== price) {
      bid = price
      root.querySelector('#lwCall').textContent = cash(bid)
      root.querySelector('.lwTicks i').style.width = ((9 - turn) * 100) / 9 + '%'
      sound('stamp')
    }
  }
  function escape() {
    if (duration) return change(page)
    if (page === 'calling' || page === 'invoice') return change('sale')
    if (page === 'book') return open(id)
    go('career')
  }
  function action(act, screen) {
    if (screen === 'way' && duration) {
      if (act === 'skip') change(page)
      return
    }
    if (Club.isTrip(act)) return open(act)
    if (screen !== 'way') return
    const p = profile()
    if (act === 'back') return escape()
    if (act === 'book') return change('book')
    if (act === 'print' && page === 'book') return printBay(profile(), slot())
    if (act === 'rookery') return go('second')
    if (act === 'leave') return go('career')
    if (!hasAccess(p, id)) return
    if (act === 'reveal' && page === 'sealed') {
      if (!writable() || !Club.openTrip(p, id)) return
      save()
      sound('shutter')
      return change('run', 'reveal')
    }
    if (act.startsWith('leg') && page === 'run') {
      const i = Number(act.slice(3))
      if (!Number.isInteger(i) || !LongRuns.events[id][i] || i > count()) return
      leg = i
      return change('run', 'open', true)
    }
    if (act === 'start') return run()
    if (count() !== 3) return
    if (act === 'replay' && page === 'owned') return change('owned', 'reveal')
    if (act === 'again') {
      leg = 0
      return change('run', 'open')
    }
    if (act === 'sale') return change(owned() ? 'owned' : 'sale')
    if (owned()) {
      if (act === 'drive' && writable()) {
        p.selected = id
        save()
        go('shop')
      }
      return
    }
    if (id === 'tern') {
      if (act === 'begin' && page === 'sale') {
        bid = 9400
        missed = false
        return change('calling')
      }
      if (act === 'direct' && page === 'sale') {
        bid = 9400
        return change('invoice')
      }
      if (act === 'paddle' && page === 'calling') {
        sound('stamp')
        return change('invoice')
      }
      if (page !== 'invoice') return
    } else if (page !== 'sale') return
    if (act === 'buy' && writable() && Club.buyTrip(p, id, bid)) {
      save()
      sound('purchase')
      change('owned', 'claim')
    }
  }
  function race() {
    if (duration || page !== 'run' || !hasAccess(profile(), id) || leg > count()) return null
    return LongRuns.config(id, leg)
  }
  function settle(race, data) {
    const active = !race.settled && race.slot === slot() && race.chapter === id && writable()
    const receipt = active ? Club.recordTrip(profile(), race, data) : null
    race.settled = true
    race.passed = !!receipt
    if (receipt?.best) save()
    const next = race.leg < 2 ? 'Next run' : owned() ? 'View car' : ink[id].verb
    const first = [
      'Gate pass',
      'Yard pass',
      'Paddle earned',
      'Signal clear',
      'Line open',
      'Title earned',
      'Daybreak',
      'Clear run',
      'Home at last',
    ]
    const label = !active
      ? 'Check driver'
      : !data.won
        ? 'Run it back'
        : receipt?.first
          ? first[ids.indexOf(id) * 3 + race.leg]
          : receipt?.best
            ? 'Personal best'
            : 'Run complete'
    return {
      title: label,
      next,
      body:
        '<span class="finishTime"><strong>' +
        clock(data.time) +
        '</strong><span>' +
        data.stat +
        '</span></span>' +
        '<span class="receipt">' +
        (!active ? 'Your driver changed. Reload the garage.' : data.reason) +
        '</span>' +
        (receipt?.previous
          ? '<span class="receipt">Previous best · ' + clock(receipt.previous) + '</span>'
          : ''),
    }
  }
  function afterRace(race) {
    if (race.slot !== slot() || !writable()) return go('drivers')
    id = race.chapter
    leg = race.leg
    if (race.passed && leg === 2) return change(owned() ? 'owned' : 'sale')
    if (race.passed) leg++
    change('run', 'open')
  }
  return {
    mount,
    open,
    escape,
    action,
    sheet,
    invitation,
    race,
    tick,
    settle,
    afterRace,
    get id() {
      return id
    },
    get shot() {
      return shot
    },
  }
}
