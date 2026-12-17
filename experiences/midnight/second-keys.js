// Pip's work order. All prices and eligibility come from this driver's actual garage.
window.SecondKeys = (() => {
  const { cash, spec, getCar, buildStage } = Club
  const { events } = SecondRuns
  const ids = ['cold', 'line', 'mill']
  const parts = ['brake', 'grip']
  const partName = (id) => (id === 'brake' ? 'Track brakes' : 'Sport tires')
  const bird = `<svg aria-hidden="true" viewBox="0 0 78 40" fill="currentColor"><path d="M1 3L31 12L38 19L37 11L45 7L52 10L46 12L43 19L53 11L77 1L64 17L50 21L64 20L51 25L43 24L50 38L38 31L26 39L33 24L23 25L12 19L27 21L14 17Z"/></svg>`
  const btn = (id, text, c = '', extra = '') =>
    '<button type="button" data-action="bay-' +
    id +
    '" class="' +
    c +
    '" ' +
    extra +
    '>' +
    text +
    '</button>'
  const go = (id, text, off = false) =>
    btn(id, text + ' <span>↗</span>', 'skGo', off ? 'disabled' : '')
  const intro = (eyebrow, title) =>
    '<div class="skTag">' + bird + eyebrow + '</div><h2>' + title + '</h2>'
  const cost = (p, price) =>
    p.money >= price ? cash(p.money - price) + ' left' : cash(price - p.money) + ' short'
  function invitation(p) {
    const done = buildStage(p)
    return btn(
      'visit',
      bird +
        '<span><b>Second Keys</b><small>' +
        (p.garage.rookery
          ? 'Your two cars'
          : done === 3
            ? 'Pick up your car'
            : p.second
              ? 'Blackpine · ' + done + '/3 tests'
              : 'Pip left a note') +
        '</small></span><i>↗</i>',
      'skInvite'
    )
  }
  function tabs(p, bay) {
    const done = buildStage(p)
    return (
      '<div class="skSteps" aria-label="Blackpine road tests">' +
      events
        .map(({ title }, i) =>
          btn(
            'event-' + i,
            '<i>' + (done > i ? '✓' : '0' + (i + 1)) + '</i> ' + ['Start', 'Service', 'Mill'][i],
            '',
            'aria-label="' +
              title +
              '" aria-pressed="' +
              (i === bay.index && bay.page === 'road') +
              '" ' +
              (i > done ? 'disabled' : '')
          )
        )
        .join('') +
      '</div>'
    )
  }
  function switches(labels, current) {
    return (
      '<div class="skChoice">' +
      labels
        .map(([key, text]) => btn(key, text, '', 'aria-pressed="' + (current === key) + '"'))
        .join('') +
      '</div>'
    )
  }
  const setups = (part) =>
    switches(
      parts.map((id) => [id, partName(id)]),
      part
    )
  function discovery(p) {
    return (
      intro('Second Keys &nbsp; / &nbsp; Blackpine', 'Under the<br><em>cover.</em>') +
      `<div class="pipSlip"><div>BLACKPINE &nbsp; / &nbsp; MOTOR WORKS <b>№ 022</b></div>
    <p>Found something you might like.<br>Engine turns over. Mostly.<br>Don’t tell Astra.</p>
    <svg viewBox="0 0 88 36" aria-label="Signed by Pip" role="img" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round"><path d="M16 10Q-3 49 26 6M10 14C23 -5 58 0 20 17M34 14Q25 30 48 12L37 33Q37 15 58 11Q67 12 48 21M37 9L38 7M11 29Q33 22 81 21"/></svg></div>` +
      go('reveal', 'Pull the cover') +
      '<p class="skFoot">Your ' +
      getCar(p.starter).name +
      ' stays with you.</p>'
    )
  }
  function offer(p) {
    const first = getCar(p.starter),
      rating = spec(first.id, p.garage[first.id]).rating
    const target = Club.cups[1].rating
    const remaining = Club.parts.filter((x) => !p.garage[first.id].parts.includes(x.id))
    const quote = remaining.reduce((v, x) => v + Club.partPrice(p, x.id), 0)
    const option = (action, name, detail, amount, cls = '') =>
      btn(
        action,
        '<span><b>' +
          name +
          '</b><small>' +
          detail +
          '</small></span><strong>' +
          amount +
          '</strong>',
        'skOption ' + cls
      )
    return (
      intro('Second Keys &nbsp; / &nbsp; 01', 'Rookery <em>S</em>') +
      '<p class="skLead">Borrow the fastback for three tests. Pay only if you keep it.</p>' +
      '<div class="skRoutes">' +
      option(
        'project',
        'Test the Rookery',
        'Free to try · ' + cost(p, 4500) + ' if kept',
        '$4,500',
        'skGold'
      ) +
      option(
        'starter',
        'Keep the ' + first.name,
        'Rating ' +
          rating +
          ' / ' +
          target +
          ' for Street · ' +
          (quote ? 'Full tune ' + cash(quote) : 'Fully tuned'),
        'Owned'
      ) +
      option(
        'comet',
        p.garage.comet ? 'Drive the Comet' : 'See the Comet',
        p.garage.comet ? 'In your garage' : 'Dealer · ' + cost(p, 6500),
        p.garage.comet ? 'Owned' : '$6,500'
      ) +
      '</div><p class="skFoot">You can come back to this project anytime.</p>'
    )
  }
  function road(p, bay) {
    const { index, part } = bay
    const event = events[index],
      slip = p.second[ids[index]]
    const note = [
      'One clean turn. Hold the marked speed, avoid the rail and stay out of the red.',
      'Take Service on the right. Vale has the ridge. Beat her to the timber bridge in either car.',
      'Beat Vale and clear three of the four hairpins in the rain. Both cars lose 5% grip.',
    ][index]
    const choice =
      index === 0
        ? setups(part)
        : index === 1
          ? switches(
              [
                ['loan', 'Rookery S'],
                ['own', getCar(p.starter).name],
              ],
              bay.own ? 'own' : 'loan'
            )
          : ''
    const details =
      index === 0
        ? part === 'brake'
          ? 'Brake later into the turn.'
          : 'Hold a higher apex speed.'
        : index === 1
          ? 'Right fork · 1,670 m'
          : 'Brakes + tires fitted · 4,200 m'
    const complete = buildStage(p) === 3
    return (
      intro(
        'Blackpine &nbsp; / &nbsp; ' +
          (index === 2 ? 'Wet road' : (event.to - event.from).toLocaleString('en-US') + ' m'),
        event.title
      ) +
      tabs(p, bay) +
      '<p>' +
      note +
      '</p>' +
      choice +
      '<div class="skInfo">' +
      details +
      (slip ? ' <b>Best ' + slip.time.toFixed(2) + ' s</b>' : '') +
      '</div>' +
      go(
        'start',
        slip
          ? 'Run again'
          : index === 0
            ? 'Test the fastback'
            : index === 1
              ? 'Race to the bridge'
              : 'Race Vale'
      ) +
      (complete
        ? btn('finish', p.garage.rookery ? 'View both cars' : 'Collect the keys', 'skLink')
        : '')
    )
  }
  function claim(p, bay) {
    const enough = p.money >= 4500
    return (
      intro('Blackpine &nbsp; / &nbsp; 03 of 03', 'Signed by <em>Pip.</em>') +
      '<p class="skLead">“See that bird on the door? My dad drew it on the back of a fuel receipt. He’d be glad it’s flying again.”</p>' +
      '<div class="skInfo">Choose one part to keep with the car</div>' +
      setups(bay.part) +
      '<div class="skBill"><span>Restoration &nbsp; · &nbsp; ' +
      partName(bay.part) +
      ' included</span><b>' +
      cost(p, 4500) +
      '</b></div>' +
      go(
        'claim',
        enough ? 'Buy Rookery S · $4,500' : 'Need ' + cash(4500 - p.money) + ' more',
        !enough
      ) +
      btn('career', 'Keep racing · Save the car for later', 'skLink') +
      btn('project', 'Replay road tests', 'skLink')
    )
  }
  function home(p, bay) {
    const item = p.garage.rookery,
      s = getCar(p.starter)
    return (
      intro(
        'Second Keys &nbsp; / &nbsp; ' + (bay.shot === 'handover' ? 'Paid in full' : 'Blackpine'),
        'Both <em>yours.</em>'
      ) +
      '<p>“I could’ve moved the ' +
      s.name +
      '. But I thought you’d want to see where you started.” <span>— Pip</span></p>' +
      '<div class="skPair"><div><small>01 &nbsp; First keys</small><b>' +
      s.name +
      '</b><small>Rating ' +
      spec(s.id, p.garage[s.id]).rating +
      '</small></div><div><small>02 &nbsp; Restored</small><b>Rookery S</b><small>Rating ' +
      spec('rookery', item).rating +
      '</small></div></div>' +
      (bay.shot === 'handover'
        ? '<div class="skInfo" role="status">$4,500 paid · ' +
          partName(p.second.part) +
          ' fitted</div>'
        : '') +
      go('drive', 'Drive the Rookery') +
      btn('starter', 'Drive the ' + s.name, 'skLink') +
      btn('project', 'Replay the tests', 'skLink')
    )
  }
  function sheet(p, bay) {
    const body = { covered: discovery, offer, road, claim, home }[bay.page](p, bay)
    return (
      '<div class="skWrap" data-page="' +
      bay.page +
      '" data-shot="' +
      bay.shot +
      '"><div class="skBar">' +
      btn('back', '‹ &nbsp; Back') +
      (p.garage.rookery ? btn('print', 'Garage print ↗', 'skPrint') : '') +
      '<span>' +
      cash(p.money) +
      '</span></div>' +
      body +
      '</div>'
    )
  }
  function result(race, d, receipt, other) {
    const stat = (val, tag) => '<span><b>' + val + '</b><small>' + tag + '</small></span>'
    const n = race.second
    const verdict = d.won
      ? receipt?.first
        ? ['Engine ready', 'First to the span', 'Flight livery earned'][n]
        : 'Test passed'
      : ['Try again', 'Run it back', 'One more run'][n]
    const notes = [
      'Pip · “A clean line. I’ll get the panels off the rack.”',
      'Vale · “You beat me there. Let’s get those headlights wired.”',
      'Pip · “Saw your lights from the mill. Come see what I left on the door.”',
    ]
    const compare =
      other && n === 0
        ? '<span class="receipt">' +
          partName(race.part === 'grip' ? 'brake' : 'grip') +
          ' · ' +
          other.time.toFixed(2) +
          ' s · ' +
          (other.brakeAt == null ? 'No braking' : other.brakeAt + ' m') +
          ' · ' +
          other.exit +
          ' km/h exit</span>'
        : ''
    return {
      title: verdict,
      body:
        '<span class="finishTime"><strong>' +
        d.time.toFixed(2) +
        ' s</strong><span>' +
        (n === 0 ? partName(race.part) : 'vs Vale · ' + getCar(race.car.id).name) +
        '</span></span>' +
        '<span class="finishStats">' +
        stat(d.clean + '/' + d.corners.length, 'Clean turns') +
        (n === 0
          ? stat(d.brakeAt == null ? '—' : d.brakeAt + ' m', 'Brake to apex')
          : stat(Math.abs(d.margin) + ' m', d.won ? 'Gap' : 'At the line')) +
        stat(d.exit + ' km/h', 'Spillway exit') +
        '</span>' +
        '<span class="receipt">' +
        (d.won && receipt?.first ? notes[n] : d.reason) +
        '</span>' +
        compare,
    }
  }
  return { invitation, sheet, result }
})()
