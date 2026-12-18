// The Underground · private invitations pinned to the current driver.
window.Underground = function ({ portrait, profile, slot, save, sound, go, run, writable, show }) {
  const { getCar, rep, access, stamps, vinyl } = Club
  let index = 0,
    carId,
    page = 'race',
    sponsor,
    award
  const brands = { apex: 'Apex Rubber', voltage: 'Voltage' }
  const styleId = (id) => (id === 'apex' ? 4 : 5)
  const entries = () => profile().underground?.runs || []
  const pick = (i) => entries()[i]
  const usable = (i) => access(profile(), i)
  const next = () => {
    const first = Club.gates.findIndex((_, i) => usable(i) && !pick(i)?.wins)
    return first < 0 ? 9 : first
  }
  const model = () => Club.spec(carId, profile().garage[carId])
  const config = () =>
    UndergroundRuns.config(index, model(), index % 2 ? pick(index - 1)?.lane : undefined, profile())
  function open() {
    if (!usable(0)) return go('career')
    index = next()
    carId = profile().selected
    page = 'race'
    award = null
    show()
  }
  function race() {
    if (!usable(index) || !writable() || page !== 'race' || !profile().garage[carId]) return null
    return { ...config(), partner: profile().underground?.sponsor ?? null }
  }
  function preview() {
    const race = config()
    if (page === 'sponsors') {
      race.car.style.livery = styleId(sponsor)
      race.car.style.accent = sponsor === 'apex' ? 3 : 2
    }
    return race
  }
  function action(id) {
    if (id === 'back') {
      if (page === 'race') return go('career')
      page = 'race'
      return show()
    }
    if (id === 'start') return run()
    if (id === 'sponsors') {
      sponsor = award || profile().underground?.sponsor || 'apex'
      page = 'sponsors'
      return show()
    }
    if (id === 'pass' && page === 'inbox' && count() === 10) return printPass()
    if (id === 'inbox') {
      page = 'inbox'
      return show()
    }
    if (id === 'apex' || id === 'voltage') {
      sponsor = id
      return show(true)
    }
    if (id === 'sign' && page === 'sponsors' && writable()) {
      if (Club.sign(profile(), sponsor)) {
        save()
        sound('purchase')
      }
      award = null
      page = 'race'
      return show()
    }
    if (id === 'fit' && page === 'sponsors' && writable() && vinyl(profile(), styleId(sponsor))) {
      const item = profile().garage[carId]
      item.style = {
        ...Club.appearance(item.style),
        livery: styleId(sponsor),
        accent: sponsor === 'apex' ? 3 : 2,
      }
      save()
      sound('lights')
      award = null
      page = 'race'
      return show()
    }
    const [cmd, raw] = id.split('-')
    if (cmd === 'invite' && usable(Number(raw))) {
      index = Number(raw)
      page = 'race'
      return show()
    }
    if (cmd === 'car') {
      const cars = Object.keys(profile().garage)
      carId = cars[(cars.indexOf(carId) + (raw === 'prev' ? -1 : 1) + cars.length) % cars.length]
      return show(true)
    }
  }
  function settle(race, data) {
    const receipt = race.slot === slot() && writable() ? Club.duel(profile(), race, data) : null
    race.settled = true
    race.advance = !!receipt?.first
    race.award = receipt?.unlocked ? race.partner : null
    // Race again reuses this invitation. A claimed stamp cannot pay twice.
    if (receipt?.earned && race.partner === 'voltage') race.links = 0
    if (receipt) save()
    return finish(race, data, receipt)
  }
  function afterRace(race) {
    if (race.slot !== slot() || !writable()) return go('drivers')
    carId = race.car.id
    index = race.advance ? next() : race.index
    award = race.award
    page = award ? 'sponsors' : !race.advance || count() === 10 ? 'inbox' : 'race'
    if (award) {
      sponsor = award
      sound('lights')
    }
    show()
  }
  // Each driver wears a different hand-cut graphic. Visor and tint use the same
  // moving reflection even when the car scene is running in low detail.
  function helmet(d) {
    const motifs = [
      '<path d="M20 37L99 4 54 33 128 12 42 66 12 70 80 28 18 54Z"/>',
      '<path d="M30 85 74 2 92 2 53 85ZM53 93 93 3 106 5 78 93ZM80 95 112 4 119 9 92 96Z"/>',
      '<path d="M10 40L50 5 151 39 89 24 36 63 82 49 13 87 54 40Z"/><path d="M38 82 17 117 72 116 61 105 36 106 55 82Z"/>',
      '<path d="M0 53 63 10 126 33 66 24 9 74ZM0 84 61 34 112 40 68 50 5 107Z"/>',
      '<path d="M12 64 63 50 83 2 93 41 146 28 98 58 112 85 79 62 52 87 60 60Z"/><circle cx="46" cy="30" r="3"/>',
    ]
    return `<svg class="ugHelmet" aria-hidden="true" viewBox="0 0 174 154">
      <defs>
       <path id="ugCap" d="M19 105C10 69 19 30 52 17 86 3 125 14 143 45L146 57 139 60 145 88 155 100 161 127 143 138 73 126 40 118Z"/>
       <clipPath id="ugCut"><use href="#ugCap"/></clipPath>
       <linearGradient id="ugShell" x2=".32" y2="1"><stop stop-color="#eae9ec"/><stop offset=".19" stop-color="#53576b"/><stop offset=".47" stop-color="#131429"/><stop offset="1" stop-color="#080815"/></linearGradient>
       <linearGradient id="ugGlass" x2="0" y2="1"><stop stop-color="#090a20"/><stop offset=".21" stop-color="#394463"/><stop offset=".42" stop-color="#181b3b"/><stop offset=".7" stop-color="currentColor"/><stop offset=".74" stop-color="#241837"/><stop offset="1" stop-color="#06091d"/></linearGradient>
      </defs>
      <ellipse cx="94" cy="138" rx="73" ry="7" fill="#080917" opacity=".6"/>
      <path fill="#0b0c1d" d="M40 111 40 124 142 143 156 134 88 109Z"/>
      <use href="#ugCap" fill="url(#ugShell)" stroke="#eeeffb" stroke-width="2"/>
      <g clip-path="url(#ugCut)"><g fill="currentColor">${motifs[d]}</g>
        <path d="M0 84Q60 119 164 108L168 116Q53 123 9 94M10 99 97 126 29 114Z" fill="currentColor"/>
        <path d="M32 12Q47 58 112 81L153 76V-3H47Z" fill="white" opacity=".13"/>
        <path d="M141 32Q111 31 83 37L106 16Z" fill="#101024"/><path d="M99 26 118 17 125 22Z" fill="currentColor"/>
        <path d="M77 46 153 35 169 97Q127 93 95 79L78 62Z" fill="#050614"/>
        <path d="M86 49Q120 46 151 39L161 93Q112 91 96 76Z" fill="url(#ugGlass)" stroke="#111636" stroke-width="2"/>
        <path d="M101 49 112 48 136 88 121 84ZM117 46 120 45 145 89 140 89Z" fill="white" opacity=".26"/>
        <path d="M89 49Q118 46 147 42" fill="none" stroke="white" stroke-width="2"/>
        <path d="M99 88 166 99 167 106 118 102Z" fill="#070718" stroke="currentColor"/>
        <path d="M141 100 144 108 M147 99 150 108 M153 101 156 108" stroke="#c7def1" stroke-width="2"/>
        <path d="M76 85 102 93 116 107 83 100Z" fill="#040718" stroke="#73758b"/>
        <circle cx="75" cy="61" r="14" fill="#0d0f21" stroke="currentColor" stroke-width="2"/>
        <circle cx="75" cy="61" r="8" fill="url(#ugShell)" stroke="#bfc7e2"/>
        <path d="M71 63 79 58" stroke="#0b0e26" stroke-width="3"/>
        <path d="M25 89Q24 25 85 17" stroke="#fff" stroke-width="3" opacity=".55" fill="none"/>
        <path d="M115 128 131 119 143 119 137 128Z" fill="currentColor"/>
      </g>
    </svg>`
  }
  const colors = ['#66efcd', '#e1fc59', '#ffc648', '#ff89c5', '#77cfff']
  const locations = ['Bay 01', 'The mill', 'Pier 06', 'Platform 03', 'The lighthouse']
  const hand = ['00:17', '01:06', '02:23', '03:11', '05:04']
  const routes = [
    ['Ridge', 'Service'],
    ['Ridge', 'Service'],
    ['Quay', 'Yard'],
    ['Skyway', 'Arcade'],
    ['Ridge', 'Service'],
  ]
  const clock = (t) =>
    Math.floor(t / 60) +
    ':' +
    String(Math.floor(t) % 60).padStart(2, '0') +
    '.' +
    String(Math.floor(t * 100) % 100).padStart(2, '0')
  const number = (v) => String(v).padStart(2, '0')
  const btn = (id, text, cls = '', props = '') =>
    '<button type="button" data-action="ug-' +
    id +
    '" class="' +
    cls +
    '" ' +
    props +
    '>' +
    text +
    '</button>'
  const arrow = '<span aria-hidden="true">↗</span>'
  const count = () => entries().filter((r) => r?.wins).length
  function note(race) {
    const p = profile(),
      d = race.driver
    const card = pick(index),
      prior = pick(index - 1)
    const carName = (r) => getCar(r.lastCar).name
    if (card && !card.lastWon) {
      if (card.wins)
        return 'I know you can do this. I still have your ' + clock(card.time) + ' on my dash.'
      if (card.lastImpacts)
        return [
          'I can see the paint you left on that rail. Give the Needle some room.',
          'Heard that one from the mill. Brake before the yellow boards.',
          'I know that sound. The first stack sticks out farther than you think.',
          'The train has rails. Your ' + carName(card) + ' doesn’t need them.',
          'You’re trying to win the whole coast in one bend. Lift a little.',
        ][d]
      return [
        'You almost had me fooled. Save a release for the Needle.',
        'That ' + carName(card) + ' has another gear in it. Be patient at the boards.',
        'I saw your lights in my mirror. I’m leaving the gate open.',
        'Lumen’s running late. You’ve got time for another go.',
        'The sun’s still out. So am I.',
      ][d]
    }
    if (card?.wins)
      return (
        (card.wins > 1 ? 'That’s ' + card.wins + ' you’ve taken off me. ' : 'I kept the slip. ') +
        getCar(card.car).name +
        ' on ' +
        routes[d][card.lane] +
        '. Think you can beat ' +
        clock(card.time) +
        '?'
      )
    if (index % 2)
      return [
        'That ' +
          getCar(prior.car).name +
          ' disappeared down ' +
          routes[d][prior.lane] +
          '. I’ll take that road this time. You take the other.',
        'I followed your ' +
          getCar(prior.car).name +
          ' all the way down. Now leave me a clean line through the mill.',
        'I owe the dock crew dinner after that ' +
          clock(prior.time) +
          '. Double or nothing at the pier?',
        'I gave the station clock your time. They still think it’s broken.',
        'Pip still has the envelope. Beat me past the lighthouse and you can write the next one.',
      ][d]
    return [
      'Found an envelope under the shutter. Your number on it. Funny thing is, I locked up myself.',
      'Pip says you can drive. I want to hear how late you get on the brakes.',
      p.garage.tern
        ? 'You bought my hatch. Now let’s see what you paid for.'
        : 'Lot 23 was supposed to leave on the ferry. Come see why I kept it here.',
      'I can see your headlights from the platform. When the carriage doors close, we go.',
      'I wrote your number on that envelope. I wanted to know who’d still be driving when the sun came up.',
    ][d]
  }
  function mast() {
    return (
      '<div class="ugMast">' +
      btn(
        'back',
        '‹ <span>' + (page === 'race' ? 'Career' : 'Back') + '</span>',
        '',
        'aria-label="Back to ' + (page === 'race' ? 'career' : 'invitation') + '"'
      ) +
      '<span>The Underground</span><b>' +
      rep(profile()) +
      ' REP</b></div>'
    )
  }
  function chooseCar() {
    const all = Object.keys(profile().garage)
    const skip = all.length < 2 ? ' disabled' : ''
    return (
      '<div class="ugCar">' +
      btn('car-prev', '‹', '', 'aria-label="Previous garage car"' + skip) +
      '<span><small>Balanced 171</small>' +
      getCar(carId).name +
      '</span>' +
      btn('car-next', '›', '', 'aria-label="Next garage car"' + skip) +
      '</div>'
    )
  }
  function contract(c) {
    const p = profile(),
      s = p.underground?.sponsor
    const active = s ? stamps(p, s) : 0
    const marked = !!(pick(index)?.marks & (s === 'apex' ? 1 : 2))
    const label = !s
      ? 'Sponsor offers'
      : active === 3
        ? 'Livery earned'
        : marked
          ? 'Stamped here'
          : s === 'apex'
            ? 'Win · No rail hits'
            : 'Win · ' + c.links + '× drift chain'
    return btn(
      'sponsors',
      '<span><small>' +
        (s ? brands[s] + ' &nbsp; ' + active + '/3' : '2 offers') +
        '</small>' +
        label +
        '</span>' +
        arrow,
      'ugContract'
    )
  }
  function invite() {
    const c = config(),
      d = c.driver,
      card = pick(index),
      rival = c.opponent.name
    const tag = card?.wins
      ? 'Best ' + clock(card.time)
      : index % 2
        ? 'Rolling rematch'
        : 'Private challenge'
    return (
      '<div class="ugHeading"><h2>' +
      c.title +
      '</h2>' +
      btn('inbox', '<b>' + count() + '/10</b> Invitations ' + arrow, 'ugCount') +
      '</div>' +
      '<article class="ugTicket"><div class="ugPost"><span>' +
      locations[d] +
      ' &nbsp; / &nbsp; ' +
      hand[d] +
      '</span><span>' +
      tag +
      '</span></div>' +
      '<div class="ugFace">' +
      helmet(d) +
      '<div><h3>' +
      rival +
      '</h3><p>“' +
      note(c) +
      '”</p></div></div>' +
      '<div class="ugRoute"><span>' +
      Club.tracks[d].name +
      ' &nbsp; / &nbsp; ' +
      getCar(c.rivalCar).name +
      '</span><b>' +
      c.objective +
      '</b></div></article>' +
      '<div class="ugSetup">' +
      chooseCar() +
      contract(c) +
      '</div>' +
      btn(
        'start',
        (card?.wins ? 'Race again' : 'Race ' + rival) +
          ' <span>' +
          (card?.wins ? '↗' : '+10 REP') +
          '</span>',
        'ugStart go',
        writable() ? '' : 'disabled'
      )
    )
  }
  function inbox() {
    return (
      '<div class="ugHeading"><h2>Invitations</h2><strong>' +
      count() +
      '/10 won</strong></div>' +
      '<p class="ugHelp">' +
      (count() === 10
        ? 'Astra · “You get to write the next envelope. Leave it under Pip’s shutter.”'
        : 'First wins earn 10 REP. Stamps add 5. Win a duel to open its rematch.') +
      '</p>' +
      '<div class="ugRows">' +
      Club.rivals
        .map(({ name }, d) => {
          const choices = [d * 2, d * 2 + 1]
            .map((i) => {
              const r = pick(i)
              const locked = !usable(i)
              const label = r?.wins
                ? '✓ ' + clock(r.time)
                : locked
                  ? i % 2 && !pick(i - 1)?.wins
                    ? 'Win duel'
                    : Club.gates[i] + ' REP'
                  : (r ? 'Retry' : 'Race now') + ' ↗'
              const marks = (r?.marks & 1 ? 'A' : '') + (r?.marks & 2 ? 'V' : '')
              return btn(
                'invite-' + i,
                '<b>' +
                  UndergroundRuns.names[i] +
                  '</b><small>' +
                  label +
                  (marks ? ' · ' + marks : '') +
                  '</small>',
                (i === index ? 'ugCurrent ' : '') + (r?.wins ? 'ugWon' : ''),
                locked ? 'disabled' : ''
              )
            })
            .join('')
          return (
            '<div style="--ink:' +
            colors[d] +
            '"><strong>' +
            name +
            '</strong>' +
            choices +
            '</div>'
          )
        })
        .join('') +
      '</div><div class="ugFoot">' +
      btn('sponsors', 'Sponsors ' + arrow, 'ugCount') +
      (count() === 10
        ? btn(
            'pass',
            'Save pass ↓',
            'ugCount',
            'aria-label="Save challenge pass as PNG with your name and car"'
          )
        : '') +
      '</div>'
    )
  }
  function offers() {
    const p = profile(),
      s = sponsor
    const signed = p.underground?.sponsor === s
    const done = stamps(p, s) === 3
    const fitted = model().style
    const active = fitted.livery === styleId(s) && fitted.accent === (s === 'apex' ? 3 : 2)
    const row = (id, title, symbol) => {
      const n = stamps(p, id)
      return btn(
        id,
        '<i>' +
          symbol +
          '</i><span><b>' +
          brands[id] +
          '</b><small>' +
          title +
          '</small></span><strong>' +
          n +
          '/3</strong>',
        'ugBid',
        'aria-pressed="' + (s === id) + '"'
      )
    }
    const text =
      s === 'apex'
        ? 'Win three different races without touching a rail.'
        : 'Win three different races. Alternate left and right drifts to hit each chain target.'
    return (
      '<div class="ugHeading"><h2>' +
      (award === s ? 'Livery earned' : 'Sponsor offers') +
      '</h2></div>' +
      '<div class="ugBids">' +
      row('apex', 'Clean driving', 'Λ') +
      row('voltage', 'Drift chains', 'ϟ') +
      '</div>' +
      '<div class="ugProof"><span class="ugPattern ' +
      s +
      '"></span><div><small>' +
      (done ? 'Unlocked for every car' : 'Livery preview') +
      '</small><h3>' +
      Club.options.livery[styleId(s)] +
      '</h3></div></div>' +
      '<p class="ugHelp">' +
      (done
        ? 'Fit this design to your ' + getCar(carId).name + ' or pick it later in the studio.'
        : text + ' Earn 5 REP per stamp. Switch anytime and keep your stamps.') +
      '</p>' +
      '<div class="ugSeals">' +
      Array.from(
        { length: 3 },
        (_, i) =>
          '<span class="' +
          (i < stamps(p, s) ? 'inked' : '') +
          '">' +
          (i < stamps(p, s)
            ? '✓'
            : s === 'voltage'
              ? Club.voltageTargets[i] + '×'
              : number(i + 1)) +
          '</span>'
      ).join('') +
      '<b>' +
      (signed
        ? 'Active sponsor'
        : p.underground?.sponsor
          ? 'Signed with ' + brands[p.underground.sponsor]
          : 'Unsigned') +
      '</b></div>' +
      btn(
        done && !active ? 'fit' : signed || done ? 'back' : 'sign',
        done
          ? active
            ? 'Already fitted · Back'
            : 'Fit to ' + getCar(carId).name
          : signed
            ? 'Back to invitation'
            : 'Sign with ' + brands[s],
        'ugStart go',
        writable() ? '' : 'disabled'
      )
    )
  }
  // A local keepsake, never a room credential or a driver file.
  function printPass() {
    const p = profile()
    const id = { ...Club.identity(p, p.identity || {}, slot()), favorite: carId }
    const image = portrait({ ...p, identity: id }, false, false)
    const card = document.createElement('canvas')
    card.width = 1080
    card.height = 1350
    const ctx = card.getContext('2d')
    const paper = '#fff4db',
      navy = '#090d1c',
      acid = '#deff63',
      flame = '#ff7747'
    function label(text, x, y, size, color = paper, width = 970, strong = false) {
      ctx.font = (strong ? 'italic 1000 ' : '800 ') + size + 'px Arial'
      ctx.fillStyle = color
      ctx.fillText(text, x, y, width)
    }
    ctx.fillStyle = navy
    ctx.fillRect(0, 0, 1080, 1350)
    ctx.drawImage(image, 0, 151, 1080, 608)
    const shade = ctx.createLinearGradient(0, 151, 0, 759)
    shade.addColorStop(0, navy)
    shade.addColorStop(0.4, '#08091600')
    shade.addColorStop(0.74, '#08091600')
    shade.addColorStop(1, navy)
    ctx.fillStyle = shade
    ctx.fillRect(0, 150, 1080, 610)
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = flame
      ctx.beginPath()
      const x = 50 + i * 28
      ctx.moveTo(x, 78)
      ctx.lineTo(x + 17, 45)
      ctx.lineTo(x + 38, 45)
      ctx.lineTo(x + 21, 78)
      ctx.fill()
    }
    label('MIDNIGHT MOTOR CLUB', 155, 75, 35, paper, 690, true)
    label('10 / 10', 894, 75, 36, acid, 146, true)
    label('THE UNDERGROUND', 45, 197, 108, paper, 984, true)
    label('NO. ' + id.number + '   /   ' + getCar(carId).name.toUpperCase(), 49, 718, 28, acid, 600)
    label(rep(p) + ' REP', 829, 718, 34, acid, 210, true)
    ctx.fillStyle = paper
    ctx.fillRect(0, 766, 1080, 412)
    label('PERSONAL CHALLENGE    /    SUNBREAK    /    ROLLING START', 53, 826, 28, navy, 973)
    label('THE LAST WORD', 50, 928, 94, navy, 980, true)
    label('BEAT MY TIME', 54, 998, 38, navy, 370, true)
    label('Link three after the tunnel.', 54, 1054, 29, navy, 395)
    label('Finish ahead of Astra.', 54, 1096, 29, navy, 395)
    label(clock(entries()[9].time), 481, 1096, 154, navy, 538, true)
    ctx.setLineDash([12, 12])
    ctx.strokeStyle = navy
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.moveTo(0, 1148)
    ctx.lineTo(1080, 1148)
    ctx.stroke()
    for (const x of [0, 1080]) {
      ctx.beginPath()
      ctx.arc(x, 1148, 23, 0, Math.PI * 2)
      ctx.fillStyle = navy
      ctx.fill()
    }
    label('FROM', 53, 1230, 24, flame)
    label(Club.driverName(p, slot()), 50, 1303, 64, paper, 740, true)
    for (let i = 0; i < 37; i++) {
      ctx.fillStyle = acid
      ctx.fillRect(821 + i * 5.6, 1220, 1 + ((i * 17 + Number(id.number)) % 4), 80)
    }
    const a = document.createElement('a')
    a.download = 'midnight-underground-' + id.number + '.png'
    a.href = card.toDataURL('image/png')
    a.click()
  }
  function view() {
    const tone =
      page === 'sponsors'
        ? sponsor === 'apex'
          ? '#6fe7ff'
          : '#ffbf48'
        : colors[Math.floor(index / 2)]
    return (
      '<section class="ugSheet" data-page="' +
      page +
      '" style="--ink:' +
      tone +
      '">' +
      mast() +
      (page === 'race' ? invite() : page === 'inbox' ? inbox() : offers()) +
      '</section>'
    )
  }
  function finish(race, data, receipt) {
    const s = race.partner
    const all = count() === 10
    const points = receipt?.points
    const message = !receipt
      ? 'This driver changed. Reopen Drivers to check your save.'
      : !data.won
        ? data.reason
        : receipt.unlocked
          ? brands[s] + ' · ' + Club.options.livery[styleId(s)].split(' · ')[1] + ' unlocked'
          : all
            ? 'All ten invitations won. Check the last envelope.'
            : receipt.first
              ? 'Next · ' + UndergroundRuns.names[next()]
              : receipt.best
                ? 'New personal best'
                : 'Win recorded'
    const n = stamps(profile(), s)
    let stamp = s ? brands[s] + ' ' + n + '/3' : 'Two offers waiting'
    if (receipt?.earned) {
      stamp += ' · Stamp earned'
      if (s === 'voltage' && n < 3) stamp += ' · Next ' + Club.voltageTargets[n] + '×'
    } else if (s === 'voltage' && race.links) {
      stamp +=
        data.links < race.links
          ? ' · Best ' + data.links + '× · Need ' + race.links + '×'
          : ' · Chain met · Win to stamp'
    } else if (data.won && s === 'apex' && n < 3 && !(pick(race.index)?.marks & 1)) {
      stamp += ' · ' + data.impacts + ' rail hits'
    }
    return {
      title: !receipt
        ? 'Check driver'
        : !data.won
          ? 'Run it back'
          : receipt.unlocked
            ? 'New colors'
            : all
              ? 'The inner circle'
              : receipt.first
                ? 'Duel won'
                : 'Race won',
      body:
        '<span class="finishTime"><strong>' +
        clock(data.time) +
        '</strong><span>' +
        data.stat +
        '</span></span><span class="receipt">' +
        message +
        '</span>' +
        (receipt
          ? '<span class="receipt ugStamp">' +
            (points ? '+' + points + ' REP' : 'REP ' + rep(profile())) +
            ' &nbsp; / &nbsp; ' +
            stamp +
            '</span>'
          : ''),
      next: race.award ? 'View livery' : race.advance && !all ? 'Next invitation' : 'Invitations',
    }
  }
  return { sheet: () => view(), open, preview, race, action, settle, afterRace }
}
