// Club Legends · event selectors and local time slips. No room or clock service.
window.ClubLegends = function ({
  profile,
  slot,
  portrait,
  save,
  sound,
  go,
  run,
  mastery,
  writable,
  show,
  active,
}) {
  const { format, grade, targets } = TrackMastery
  const { week, weekly, signature } = LegendRuns
  const month = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  const colors = ['#c699ff', '#a7ebc4', '#66f6ed', '#ff8faf', '#ffd878']
  const types = ['Bronze', 'Silver', 'Gold']
  const stock = (id) => Club.getCar(id).name
  const road = (i) => Club.tracks[i].name
  const shortDate = (d) => month[d.getUTCMonth()] + ' ' + d.getUTCDate()
  const dates = (w) =>
    [0, 6].map((i) => shortDate(new Date((w * 7 + 4 + i) * 86400000))).join(' – ')
  const pad = (n) => String(n).padStart(2, '0')
  const btn = (id, label, cl = '', attrs = '') =>
    '<button type="button" data-action="lg-' +
    id +
    '" class="' +
    cl +
    '" ' +
    attrs +
    '>' +
    label +
    '</button>'
  const arrow =
    '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9h13m-6-6 6 6-6 6"/></svg>'
  const badge = (gold = false) =>
    '<svg class="lgBadge" aria-hidden="true" viewBox="0 0 64 64"><g fill="currentColor"><path d="M32 1 57 12v26L32 62 7 38V12Zm0 4L11 15v21l21 21 21-21V15Z" fill-rule="evenodd"/><path d="m17 32 15-17 15 17-7 8-8-10-9 11z"/><path d="m24 43 8-9 8 9-8 8Z" opacity=".6"/></g>' +
    (gold ? '<path fill="#fff" d="m48 1 2 8 8 2-8 2-2 8-2-8-8-2 8-2Z"/>' : '') +
    '</svg>'
  // One strip of scenery per road, cut from a common 240-point skyline.
  function landscape(track) {
    const stars = Array.from(
      { length: 21 },
      (_, i) =>
        '<circle cx="' +
        ((i * 83 + 6) % 240) +
        '" cy="' +
        (((i * i * 13) % 39) + 1) +
        '" r="' +
        (i % 4 ? 0.55 : 1.15) +
        '"/>'
    ).join('')
    const rows = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('')
    const art = [
      '<path d="M0 42 46 24 68 36 130 8 148 20 163 16 218 42 240 35V65H0Z"/><path fill="currentColor" opacity=".6" d="m90 26 40-18 18 12 15-4-11 11-23-11Z"/><path d="m0 36 87 20 43-14 16 3 94-20v42H0Z" fill="#101435"/>',
      '<path d="M0 25 62 42 108 26 160 42 240 14V66H0Z"/>' +
        rows(
          20,
          (i) =>
            '<path d="m0 0-9 16h4l-8 12h6l-9 12H16L7 28h6L5 16h4Z" transform="translate(' +
            i * 13 +
            ' ' +
            (5 + ((17 * i) % 23)) +
            ') scale(' +
            (1 - (i % 3) * 0.12) +
            ')" fill="#0d1a2c"/>'
        ),
      rows(
        3,
        (i) =>
          '<path transform="translate(' +
          (i * 76 - 7) +
          ' ' +
          i * 7 +
          ')" d="M8 12V9h23L66 0v3L46 9h31v3H51L39 19v18l11 18h-5L36 43l-8 12h-5l10-18V20L22 12H8Zm20 0 8 6 9-6Z" fill-rule="evenodd"/>'
      ) +
        '<path fill="#0f1230" d="M0 38h42v6h54V34h29v6h34v-6h31v6h50v24H0Z"/><path stroke="currentColor" stroke-width="1" d="M4 46h50m26 3h14m30-6h48m20 4h30"/>',
      rows(
        23,
        (i) =>
          '<path d="M0 56V' +
          (3 + ((i * 17) % 34)) +
          'h9V56" transform="translate(' +
          i * 11 +
          ')" opacity="' +
          (0.58 + (i % 3) * 0.17) +
          '"/>'
      ) +
        '<path d="M0 43Q150 26 240 38V62H0Z" fill="#0c1130"/><path d="M0 44Q150 26 240 38" stroke="currentColor" stroke-width="3"/>',
      '<path d="M0 44 28 40 57 45 86 38 121 45 175 30 240 39V60H0"/><path d="M184 34l3-20h6l3 20Zm1-22 5-6 5 6Z"/><path d="m188 13-109 6V6Zm5 0 70 8V4Z" fill="currentColor" opacity=".38"/>',
    ][track]
    return (
      '<svg class="lgScene" viewBox="0 0 240 64" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="currentColor">' +
      stars +
      '</g><circle cx="' +
      [170, 64, 169, 105, 116][track] +
      '" cy="27" r="22" fill="' +
      (track === 4 ? '#ffedd5' : 'currentColor') +
      '"/><g fill="#23264c">' +
      art +
      '</g><path d="M0 51h240v13H0" fill="#14162a"/><path d="m54 64 50-11h41l46 11m-80 0 4-6h14l4 6" fill="currentColor" opacity=".62" fill-rule="evenodd"/></svg>'
    )
  }
  let tab = 'circuit',
    edition,
    reference,
    leg = 0,
    id,
    focus = -1,
    opponent = null,
    note = '',
    reward = false,
    entered = 0
  const weeklyMode = () => tab === 'circuit'
  const record = () => profile().legends
  const entries = () => record()?.weeks[edition] || [null, null, null]
  const nextLeg = () =>
    Math.max(
      0,
      entries().findIndex((r) => !r?.met)
    )
  const earned = (i) => Club.vinyl(profile(), i, id)
  const wrap = () => (weeklyMode() ? 6 : 7)
  const trophy = () => (weeklyMode() ? 'Spectrum' : 'Laureate')
  const series = () => [0, 1, 2].map((n) => weekly(edition, n))
  const marks = () => entries().filter((r) => r?.met).length
  const stamps = () => Club.tracks.map((_, t) => mastery.personal(slot(), id, t))
  const stars = () => stamps().map((t, i) => grade(t, targets[id][i]))
  function selection() {
    if (weeklyMode()) return weekly(edition, leg)
    const s = signature(id)
    return focus < 0 || focus === s.track
      ? s
      : {
          kind: 'practice',
          id,
          track: focus,
          title: road(focus),
          objective: 'Beat your stock time on ' + road(focus) + '.',
        }
  }
  function redraw(keep = false) {
    opponent = null
    note = ''
    reward = false
    show(keep)
  }
  function open() {
    entered = slot()
    reference = edition = week()
    leg = nextLeg()
    id = weekly(edition, leg).id
    tab = 'circuit'
    focus = -1
    redraw()
  }
  function model(prize = false) {
    const item = profile().garage[id]
    const car = Club.spec(id, item && { ...item, parts: [] })
    const i = wrap()
    if (prize || (!item && earned(i))) {
      Object.assign(car.style, { livery: i, accent: i === 6 ? 3 : 2, rim: i === 6 ? 1 : 2 })
    }
    car.style.number = profile().identity?.number || pad(slot() + 1)
    return car
  }
  const preview = () => ({ car: model(reward), track: selection().track })
  const target = (s) =>
    targets[s.id][s.track][s.kind === 'weekly' ? 0 : s.kind === 'signature' ? 1 : 2]
  function race() {
    if (!active() || !writable() || slot() !== entered) return null
    if (weeklyMode() && week() !== reference) {
      open()
      return null
    }
    const event = selection()
    return {
      mode: 'trial',
      legend: event.kind === 'practice' ? null : event,
      solo: true,
      level: 1,
      car: model(),
      track: event.track,
      challenge: opponent,
      title: event.title,
      legendTarget: target(event),
    }
  }
  function loadGhost() {
    const picker = document.createElement('input')
    picker.type = 'file'
    picker.accept = '.json,application/json'
    const here = selection()
    picker.onchange = async () => {
      const file = picker.files[0]
      if (!file) return
      let ghost
      try {
        if (file.size > 32768) throw Error()
        ghost = GhostTape.read(JSON.parse(await file.text()))
      } catch {
        ghost = null
      }
      const s = selection()
      if (!active() || entered !== slot() || here.id !== s.id || here.track !== s.track) return
      opponent = ghost?.id === id && ghost.track === s.track ? ghost : null
      note = opponent ? '' : 'Choose a ' + stock(id) + ' ghost from ' + road(s.track) + '.'
      show(true)
    }
    picker.click()
  }
  function chooseCar(dir) {
    id =
      Club.cars[
        (Club.cars.findIndex((c) => c.id === id) + dir + Club.cars.length) % Club.cars.length
      ].id
    focus = -1
    redraw(true)
  }
  function action(code) {
    if (!active()) return
    if (entered !== slot()) return go('drivers')
    if (code === 'back') {
      if (reward) {
        reward = false
        note = ''
        return show()
      }
      return go(profile().starter ? 'career' : 'home')
    }
    if (code === 'circuit' || code === 'garage') {
      tab = code
      if (weeklyMode()) id = weekly(edition, leg).id
      focus = -1
      return redraw()
    }
    if (code === 'start') return run()
    if (code === 'prev' || code === 'next') {
      const dir = code === 'prev' ? -1 : 1
      if (!weeklyMode()) return chooseCar(dir)
      const w = edition + dir
      if (w > reference || w < reference - 11) return
      edition = w
      leg = nextLeg()
      id = weekly(w, leg).id
      return redraw(true)
    }
    if (code === 'prize') {
      reward = !reward
      note = ''
      return show()
    }
    if (code === 'fit' && reward && writable() && earned(wrap())) {
      const item = profile().garage[id]
      if (!item) return
      item.style = Club.appearance(model(true).style)
      save()
      note = trophy() + ' fitted to your ' + stock(id) + '.'
      sound('lights')
      return show(true)
    }
    if (code === 'pace') {
      opponent = opponent?.astra ? null : LegendPace.read(selection())
      note = ''
      return show(true)
    }
    if (code === 'ghost') {
      if (!opponent || opponent.astra) return loadGhost()
      opponent = null
      return show(true)
    }
    if (code === 'print' && reward && canPrint()) return printCard()
    if (code === 'home-run') {
      focus = -1
      return redraw(true)
    }
    const n = Number(code.slice(-1))
    if (weeklyMode() && /^leg-[012]$/.test(code)) leg = n
    else if (!weeklyMode() && /^track-[0-4]$/.test(code)) focus = n
    else return
    redraw(true)
  }
  const countGold = () => stars().filter((n) => n === 3).length
  function canPrint() {
    return weeklyMode() ? marks() === 3 : earned(7)
  }
  function afterRace(race) {
    if (race.slot !== slot() || !writable()) return go('drivers')
    if (race.advance) {
      if (race.next === 'prize') reward = true
      else if (race.next === 'leg') leg = nextLeg()
      else if (race.next === 'track') focus = stars().findIndex((n) => n < 3)
      opponent = null
      note = ''
    }
    show()
  }
  function finish(race, seconds, goal) {
    const s = race.legend
    const w = s?.kind === 'weekly'
    const time = Math.floor(seconds * 100)
    const timeOK = time <= race.legendTarget
    const met = !!goal?.met && timeOK
    if (entered !== slot() || race.slot !== slot() || !writable() || race.settled)
      return {
        title: 'Check driver',
        body: 'Open Drivers to check the save before racing again.',
        celebrate: false,
      }
    const was = mastery.personal(slot(), race.car.id, race.track)
    const wasGold = countGold()
    const result = s && Club.finishLegend(profile(), race, { time, met })
    if (s && !result)
      return {
        title: 'Time limit',
        body: 'Finish in under an hour to record a run.',
        celebrate: false,
      }
    mastery.report(race, seconds)
    race.settled = true
    if (result) save()
    const pb = result ? result.best : !was || time < was
    const prev = result ? result.previous : was
    const best = result ? result.record : Math.min(was ?? Infinity, time)
    const medal = grade(time, targets[race.car.id][race.track])
    const ghost = race.challenge && Math.floor(race.challenge.time * 100) - time
    const rival = race.challenge?.astra ? 'Astra' : 'Ghost'
    const delta =
      ghost != null
        ? ghost === 0
          ? rival + ' tied'
          : rival +
            (ghost > 0 ? ' beaten by ' : ' ahead by ') +
            (Math.abs(ghost) / 100).toFixed(2) +
            ' s'
        : pb && prev
          ? 'Faster by ' + ((prev - time) / 100).toFixed(2) + ' s'
          : pb
            ? 'Target ' + format(race.legendTarget)
            : 'Best ' + format(best)
    const full = !w && countGold() === 5 && earned(7)
    const crowned = full && (wasGold !== 5 || result?.fresh)
    const success = s ? met : medal === 3
    const complete = w && marks() === 3
    const title = crowned
      ? 'Club legend'
      : result?.award === 6
        ? 'Spectrum earned'
        : result?.award === 7
          ? 'Laureate earned'
          : result?.fresh
            ? complete
              ? 'Circuit complete'
              : 'Stage clear'
            : !success
              ? goal && !goal.met
                ? 'Missed the mark'
                : 'Chase the clock'
              : ghost > 0 && race.challenge?.astra
                ? 'Astra beaten'
                : pb
                  ? 'Personal best'
                  : s
                    ? 'Run cleared'
                    : 'Gold pace'
    const missing = timeOK
      ? ''
      : 'Cut ' +
        ((time - race.legendTarget) / 100).toFixed(2) +
        ' s for ' +
        (w ? 'Bronze' : s ? 'Silver' : 'Gold') +
        '.'
    const text = crowned
      ? 'Five golds and your signature. Save the gold edition.'
      : success
        ? w
          ? marks() + '/3 stages cleared' + (complete ? ' · Save your circuit card' : '')
          : earned(7)
            ? countGold() + '/5 golds · Laureate unlocked'
            : 'Try the Signature Run for Laureate.'
        : goal && !goal.met
          ? s.objective
          : missing
    race.next = success
      ? complete || result?.award || crowned
        ? 'prize'
        : w
          ? 'leg'
          : countGold() < 5
            ? 'track'
            : null
      : null
    return {
      celebrate: success || !!result?.fresh,
      title,
      next:
        race.next === 'prize'
          ? 'See reward'
          : race.next === 'leg'
            ? 'Next stage'
            : race.next === 'track'
              ? 'Next road'
              : null,
      body:
        '<span class="finishTime"><strong>' +
        format(time) +
        '</strong><span>' +
        delta +
        '</span></span>' +
        '<span class="receipt lgResult">' +
        (goal ? (goal.met ? '✓ ' : '') + goal.stat + ' · ' : '') +
        (types[medal - 1] || 'Unranked') +
        (pb ? ' · New best' : '') +
        '</span><span class="receipt">' +
        text +
        '</span>',
    }
  }
  function weeklyBoard() {
    return (
      '<div class="lgLegs">' +
      series()
        .map((s, i) => {
          const r = entries()[i]
          return btn(
            'leg-' + i,
            landscape(s.track) +
              '<span><strong>' +
              road(s.track) +
              '</strong><small>' +
              (r?.met ? '✓ ' : '') +
              (r ? format(r.time) : 'Stage 0' + (i + 1)) +
              '</small></span>',
            'lgRoute',
            'style="--hue:' + colors[s.track] + '" aria-pressed="' + (leg === i) + '"'
          )
        })
        .join('') +
      '</div>'
    )
  }
  function masteryBoard(s) {
    const times = stamps()
    return (
      '<div class="lgTracks">' +
      stars()
        .map((rank, t) =>
          btn(
            'track-' + t,
            '<svg aria-hidden="true" viewBox="0 0 22 22"><path d="m11 1 9 5v10l-9 5-9-5V6Z" stroke="currentColor" fill="' +
              (rank ? 'currentColor' : 'none') +
              '" stroke-width="1.6"/>' +
              (rank
                ? '<path d="m6 11 4 4 6-8" stroke="#0d1425" stroke-width="2.5" fill="none"/>'
                : '') +
              '</svg>' +
              '<b>' +
              ['Sable', 'Blackpine', 'Harbor', 'Glass', 'Sunbreak'][t] +
              '</b><small>' +
              (times[t] ? format(times[t]) : '—') +
              '</small>',
            'lgTrack',
            'data-tier="' +
              rank +
              '" aria-label="' +
              road(t) +
              ' · ' +
              (types[rank - 1] || 'Unranked') +
              '" aria-pressed="' +
              (s.track === t) +
              '"'
          )
        )
        .join('') +
      '</div>'
    )
  }
  function header() {
    return (
      '<div class="lgHeader">' +
      btn(
        'back',
        '‹ <span>' + (reward ? 'Back' : profile().starter ? 'Career' : 'Home') + '</span>',
        'lgBack',
        'aria-label="' +
          (reward ? 'Back' : profile().starter ? 'Back to career' : 'Back to home') +
          '"'
      ) +
      '<h2>Club Legends</h2>' +
      badge(!weeklyMode()) +
      '</div>' +
      '<div class="lgTabs">' +
      [
        ['circuit', 'Midnight Circuit'],
        ['garage', 'Car mastery'],
      ]
        .map(([k, name]) => btn(k, name, '', 'aria-pressed="' + (tab === k) + '"'))
        .join('') +
      '</div>'
    )
  }
  function chooser(w) {
    const help = w ? 'week' : 'car'
    return (
      '<div class="lgChooser">' +
      btn(
        'prev',
        '‹',
        '',
        'aria-label="Previous ' + help + '" ' + (w && edition <= reference - 11 ? 'disabled' : '')
      ) +
      '<div><small>' +
      (w
        ? (edition === reference ? 'This week' : 'Replay') + ' · ' + dates(edition)
        : 'Signature runs &nbsp; / &nbsp; ' +
          Club.legendsSummary(profile()).signatures +
          ' of 11') +
      '</small><strong>' +
      stock(id) +
      '</strong></div>' +
      btn(
        'next',
        '›',
        '',
        'aria-label="Next ' + help + '" ' + (w && edition >= reference ? 'disabled' : '')
      ) +
      '</div>'
    )
  }
  function sheet() {
    const w = weeklyMode()
    const s = selection()
    const r = w ? entries()[leg] : record()?.signatures[id]
    const trial = s.kind === 'practice'
    const stamp = trial ? stars()[s.track] === 3 : r?.met
    const goal = trial
      ? 'Earn gold on ' + road(s.track) + ' in the stock ' + stock(id) + '.'
      : s.objective
    const text = trial ? 'Gold' : w ? 'Bronze' : 'Silver'
    const primary = trial ? 'Race for gold' : w ? 'Start stage 0' + (leg + 1) : 'Signature run'
    const second = w
      ? marks() + '/3 Spectrum'
      : trial
        ? 'Signature'
        : earned(7)
          ? countGold() + '/5 gold'
          : 'Laureate'
    const hint = opponent
      ? (opponent.astra ? 'Astra' : 'Ghost') +
        ' · ' +
        format(Math.floor(opponent.time * 100)) +
        ' · ' +
        road(s.track)
      : w
        ? marks() === 3
          ? 'Best ' + total() + ' · Astra ' + format(benchmark())
          : 'Stock car · New circuit Mondays at 00:00 UTC'
        : trial
          ? 'Stock setup · Collect gold on all five roads'
          : road(s.track) + ' · ' + (r?.met ? 'Best ' + format(r.time) : 'Finish at Silver pace')
    return (
      '<section class="lgSheet ' +
      (w ? 'lgCircuit' : 'lgGarage') +
      (reward ? ' lgAward' : '') +
      '">' +
      header() +
      (reward
        ? prizePanel()
        : chooser(w) +
          (w ? weeklyBoard() : masteryBoard(s)) +
          '<div class="lgGoal"><div><small>' +
          (stamp ? '✓ Cleared' : w ? 'Stage 0' + (leg + 1) : trial ? 'Time trial' : 'Signature') +
          '</small><b>' +
          s.title +
          '</b><strong>' +
          text +
          ' ' +
          format(target(s)) +
          '</strong></div><p>' +
          goal +
          '</p></div>' +
          '<div class="lgTools lgRivals">' +
          btn(trial ? 'home-run' : 'prize', second + ' ↗', 'lgPrize') +
          btn(
            'pace',
            (opponent?.astra ? 'Astra ✓' : 'Race Astra') +
              '<small>' +
              format(Math.floor(LegendPace.time(s) * 100)) +
              '</small>',
            '',
            'aria-pressed="' + !!opponent?.astra + '"'
          ) +
          btn('ghost', opponent && !opponent.astra ? 'Remove ghost' : 'Load ghost ↑') +
          '</div>' +
          btn(
            'start',
            '<span>' + primary + '</span>' + arrow,
            'lgStart',
            writable() ? '' : 'disabled'
          ) +
          '<div class="lgFine" role="status">' +
          (note || hint) +
          '</div>') +
      '</section>'
    )
  }
  // Sum displayed hundredths so the week always adds up on the printed card.
  const circuitTime = () => entries().reduce((sum, r) => sum + (r?.time || 0), 0)
  const total = () => format(circuitTime())
  const benchmark = () => series().reduce((sum, s) => sum + Math.floor(LegendPace.time(s) * 100), 0)
  function standings() {
    const diff = circuitTime() - benchmark()
    return diff === 0
      ? 'Tied with Astra'
      : (diff < 0 ? 'Astra beaten by ' : 'Astra ahead by ') +
          (Math.abs(diff) / 100).toFixed(2) +
          ' s'
  }
  function prizePanel() {
    const w = weeklyMode(),
      unlocked = earned(wrap()),
      item = profile().garage[id]
    const equipped = item?.style?.livery === wrap()
    const desc = w
      ? 'Clear all three stages in one week. Meet the skill target and hit Bronze pace in each run.'
      : 'Meet the signature target and hit Silver pace in the same run to unlock this livery for the ' +
        stock(id) +
        '.'
    return (
      '<div class="lgCertificate"><div class="lgFoil">' +
      badge(true) +
      '<div><small>' +
      (unlocked ? 'Livery earned' : 'Livery preview') +
      '</small><h3>' +
      trophy() +
      '</h3></div></div>' +
      '<p>' +
      (unlocked
        ? w
          ? marks() === 3
            ? 'Circuit best ' + total() + ' · ' + standings() + '. Spectrum is yours on every car.'
            : 'Spectrum is yours. Clear these three stages to print this week’s card.'
          : stock(id) +
            (countGold() === 5
              ? ' · Five golds. Your gold edition is ready.'
              : ' mastered. Earn five golds for the gold edition print.')
        : desc) +
      '</p>' +
      '<div class="lgProgress">' +
      (w
        ? series()
            .map(
              (e, i) =>
                '<span class="' +
                (entries()[i]?.met ? 'lgYes' : '') +
                '">' +
                road(e.track) +
                '</span>'
            )
            .join('')
        : ['Signature', countGold() + '/5 golds']
            .map(
              (e, i) =>
                '<span class="' +
                ((i ? countGold() === 5 : unlocked) ? 'lgYes' : '') +
                '">' +
                e +
                '</span>'
            )
            .join('')) +
      '</div></div>' +
      (unlocked && item
        ? '<div class="lgTools">' +
          btn('back', '‹ Back to runs') +
          btn(
            'fit',
            equipped ? 'Fitted ✓' : 'Fit to ' + stock(id),
            '',
            equipped || !writable() ? 'disabled' : ''
          ) +
          '</div>'
        : '') +
      btn(
        canPrint() ? 'print' : 'back',
        canPrint() ? 'Save collector card ↓' : 'Return to challenge',
        'lgStart'
      ) +
      '<div class="lgFine" role="status">' +
      (note ||
        (!item
          ? 'Own the ' + stock(id) + ' in Career to fit its livery.'
          : equipped
            ? 'Fitted · ' + stock(id)
            : 'Your paint and parts stay with your car.')) +
      '</div>'
    )
  }
  // Capture the actual shell against the driver's workshop. A temporary
  // display model also lets a loaner driver keep the artwork before ownership.
  function printCard() {
    const p = profile(),
      car = model(true),
      w = weeklyMode(),
      gold = !w && countGold() === 5
    const identity = { ...Club.identity(p, p.identity || {}, slot()), favorite: id }
    const frame = portrait(
      { ...p, identity, garage: { ...p.garage, [id]: { ...car, parts: [] } } },
      true,
      false
    )
    const canvas = document.createElement('canvas')
    canvas.width = 1080
    canvas.height = 1350
    const ctx = canvas.getContext('2d')
    const ink = '#090e22',
      paper = '#fff7e7',
      tint = w ? '#6cfff4' : gold ? '#ffce69' : '#efe2bd'
    const foil = ctx.createLinearGradient(0, 0, 1080, 580)
    ;[tint, paper, w ? '#9683ff' : '#b68740', tint, paper].forEach((c, i) =>
      foil.addColorStop(i / 4, c)
    )
    function box(x, y, width, height, color) {
      ctx.fillStyle = color
      ctx.fillRect(x, y, width, height)
    }
    function text(str, x, y, size, color, max = 960, italic = false, right = false) {
      ctx.fillStyle = color
      ctx.textAlign = right ? 'right' : 'left'
      ctx.font = (italic ? 'italic 1000 ' : '800 ') + size + 'px Arial,sans-serif'
      ctx.fillText(str, x, y, max)
    }
    box(0, 0, 1080, 1350, foil)
    box(14, 14, 1052, 1322, ink)
    ctx.drawImage(frame, 14, 170, 1052, 592)
    const wash = ctx.createLinearGradient(0, 170, 0, 762)
    wash.addColorStop(0, ink)
    wash.addColorStop(0.36, '#090e2200')
    wash.addColorStop(0.73, '#090e2200')
    wash.addColorStop(1, ink)
    box(14, 170, 1052, 592, wash)
    text('///   MIDNIGHT MOTOR CLUB', 59, 87, 34, foil, 700, true)
    text('NO. ' + identity.number, 1015, 87, 42, paper, 180, true, true)
    text(stock(id).toUpperCase(), 50, 228, 144, foil, 960, true)
    text(
      trophy().toUpperCase() +
        '   /   ' +
        (w ? 'MIDNIGHT CIRCUIT' : gold ? 'GOLD EDITION' : 'SIGNATURE SERIES'),
      60,
      721,
      31,
      tint,
      700
    )
    text(
      w ? dates(edition).toUpperCase() : countGold() + ' / 5 GOLD',
      1017,
      721,
      26,
      paper,
      245,
      false,
      true
    )
    box(60, 766, 960, 2, foil)
    const rows = w ? series() : [signature(id)]
    rows.forEach((s, i) => {
      const y = 845 + 101 * i
      text(pad(i + 1), 60, y, 39, tint, 70, true)
      text(s.title.toUpperCase(), 161, y, 46, paper, 493, true)
      text(road(s.track).toUpperCase(), 161, y + 32, 21, tint, 493)
      text(
        format(w ? entries()[i].time : record().signatures[id].time),
        1015,
        y + 12,
        68,
        foil,
        327,
        true,
        true
      )
    })
    if (!w) {
      const labels = ['SABLE', 'BLACKPINE', 'HARBOR', 'GLASS', 'SUNBREAK']
      const times = stamps()
      stars().forEach((n, i) => {
        const x = 60 + i * 195
        box(x, 953, 177, 7, ['#424760', '#d39563', '#d0e0f6', '#ffd366'][n])
        text(labels[i], x, 1004, 23, tint, 172)
        text(times[i] ? format(times[i]) : '—', x, 1059, 39, paper, 178, true)
      })
    }
    box(60, 1131, 960, 2, foil)
    text(
      'CLUB LEGENDS     /     ' +
        (w ? 'BEST  ' + total() + '    /    ASTRA  ' + format(benchmark()) : 'PERSONAL BEST'),
      60,
      1192,
      25,
      tint
    )
    text(Club.driverName(p, slot()), 57, 1284, 78, paper, 747, true)
    for (let j = 0; j < 4; j++)
      for (let i = 0; i < 6; i++)
        if ((i + j) % 2 === 0) box(855 + 27 * i, 1181 + 27 * j, 27, 27, foil)
    const link = document.createElement('a')
    link.download =
      'club-legends-' + id + '-' + (w ? 'week-' + edition : gold ? 'gold' : 'signature') + '.png'
    link.href = canvas.toDataURL()
    link.click()
  }
  return { open, action, race, preview, sheet, finish, afterRace }
}
