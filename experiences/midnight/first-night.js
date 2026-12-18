// UI for the rented bay. All model data flows from the active local profile.
window.FirstNight = function ({ btn, bar, heading }) {
  const { spec, getCar, cash, parts, options } = Club
  const history = [
    [
      '92,814',
      'Pip · “That was my night courier car. Passenger window sticks. Handbrake’s perfect.”',
      'Balanced slides',
    ],
    [
      '118,067',
      'Pip · “The old owner delivered flowers. You should’ve seen her take the mill road.”',
      'Fast turn-in',
    ],
    [
      '76,442',
      'Pip · “It woke the neighbors every morning. You’re renting the bay, so that’s your problem now.”',
      'Straight-line power',
    ],
  ]
  const metal = ['#ffc195', '#ddf897', '#f9959c']
  const icons = {
    key: '<circle cx="8" cy="8" r="5"/><circle cx="7" cy="7" r="1"/><path d="m12 11 9 9v2h-4l-1-3-3-1v-3l-3-2"/>',
    engine:
      '<path d="M4 9h3l2-3h7l2 4h3v8h-4l-2 2H8l-2-3H4zM10 3h5m-3 0v3M1 10v7m0-4h3m9-4-3 4h4l-3 4"/>',
    gears:
      '<path d="M5 6v12m7-12v12m7-12v6H5"/><circle cx="5" cy="4" r="2"/><circle cx="12" cy="4" r="2"/><circle cx="19" cy="4" r="2"/><circle cx="5" cy="20" r="2"/><circle cx="12" cy="20" r="2"/>',
    grip: '<rect x="5" y="2" width="14" height="20" rx="4"/><path d="m5 6 5 3m-5 2 5 3m-5 2 5 3m9-13-5 3m5 2-5 3m5 2-5 3M12 2v20"/>',
    turbo:
      '<path d="M4 14a8 8 0 1 1 15 3h3v5h-10a8 8 0 0 1-8-8Zm13-7V2h-5v4"/><circle cx="12" cy="14" r="4"/><path d="m10 11 4 6m1-5-6 4"/>',
    suspension:
      '<path d="m8 4 8 1m-8 4 8 1m-8 4 8 1m-8 4 8 1M6 7l12-2M6 12l12-2M6 17l12-2M12 2v2m0 16v2"/>',
    brake:
      '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M5 12h1m6-7v1m0 12v1M16 4l-2 3 3 4 3-1M7 7l1 1m0 8-1 1"/>',
  }
  const icon = (k) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + icons[k] + '</svg>'
  function keys(choice, p) {
    const car = Club.cars[choice],
      value = Dyno.measure(spec(car.id))
    const [miles, note, trait] = history[choice]
    return (
      bar() +
      heading('First night', '00:03 &nbsp; / &nbsp; Pip’s rented bay') +
      '<div class="keyRack" role="group" aria-label="Choose your first car">' +
      Club.cars
        .slice(0, 3)
        .map(
          (c, i) =>
            '<button data-action="key-' +
            i +
            '" aria-pressed="' +
            (i === choice) +
            '" style="--tag:' +
            metal[i] +
            '">' +
            icon('key') +
            '<em>0' +
            (i + 1) +
            '</em><b>' +
            c.name +
            '</b><span>' +
            cash(c.price) +
            '</span></button>'
        )
        .join('') +
      '</div>' +
      '<div class="logHead"><b>' +
      car.name +
      '</b><span>' +
      miles +
      ' mi &nbsp; / &nbsp; ' +
      car.body +
      '</span></div>' +
      '<p class="pip">' +
      note +
      '</p><div class="fnFlag">' +
      trait +
      '</div>' +
      '<div class="keyNumbers"><span>0–100 km/h<b>' +
      value.launch.toFixed(2) +
      ' s</b></span><span>Boost<b>' +
      Math.round(value.boost) +
      ' km/h</b></span><span>After purchase<b>' +
      cash(p.money - car.price) +
      '</b></span></div>' +
      '<div class="buttons">' +
      btn('buy', 'Buy for ' + cash(car.price), 'go') +
      btn('rev', 'Rev engine') +
      '</div>'
    )
  }
  function story(phase, id, reply, replay) {
    const car = getCar(id).name
    const still = phase === 'arrival',
      waiting = phase === 'astra',
      leaving = phase === 'gone'
    const line = still
      ? 'Hold on. I know that engine.'
      : waiting
        ? {
            tr33z: 'I know that coupe. Pip never let anybody else drive it.',
            kestrel: 'You picked the little one. Good. Nobody sees it coming.',
            hammer: 'I heard that thing two streets over. You’ll fit in.',
          }[id]
        : leaving
          ? reply === 'lights'
            ? 'Two flashes. I’ll remember that.'
            : 'I’ll know that engine next time.'
          : 'Keep those keys. Someday I’ll ask you to bring that car back.'
    return (
      '<div class="letterbox" aria-hidden="true"></div>' +
      '<span class="take">' +
      (replay ? 'Replay &nbsp; / &nbsp; ' : '') +
      'First night &nbsp; · &nbsp; ' +
      car +
      '</span>' +
      (phase === 'invite' ? '' : btn('skip', 'Skip ›', 'skip')) +
      '<div class="storyCaption" role="status"><div class="voice">' +
      (still ? 'Pip' : phase === 'invite' ? 'Astra &nbsp; / &nbsp; Channel 01' : 'Astra') +
      '</div>' +
      '<p>' +
      line +
      '</p>' +
      (waiting
        ? '<div class="buttons">' +
          btn('answer-lights', 'Flash headlights', 'go') +
          btn('answer-rev', 'Rev back') +
          '</div>'
        : phase === 'invite'
          ? '<div class="buttons">' +
            btn('skip', replay ? 'Return to career' : 'Meet Pip at Sable Pass', 'go') +
            (replay ? '' : btn('shop', 'Visit workshop')) +
            '</div>'
          : '') +
      '</div>'
    )
  }
  // Keep the baseline and preview on the same physical scale. Favor the
  // measured delta when a range is too small to see the gain in the bar.
  function compare(label, unit, from, to, digits, low, high, lower = false) {
    const position = (x) =>
      Math.min(100, Math.max(0, (100 * (lower ? high - x : x - low)) / (high - low)))
    const before = position(from),
      after = position(to)
    const a = from.toFixed(digits),
      b = to.toFixed(digits),
      delta = Number(b) - Number(a)
    const changed = delta !== 0
    return (
      '<div class="readout' +
      (changed ? ' changed' : '') +
      '"><div><span>' +
      label +
      '</span><strong>' +
      (changed ? '<s>' + a + '</s> → ' : '') +
      b +
      ' <small>' +
      unit +
      '</small></strong>' +
      '<em>' +
      (changed ? (delta > 0 ? '+' : '−') + Math.abs(delta).toFixed(digits) : '') +
      '</em></div>' +
      '<div class="rail"><i style="width:' +
      before +
      '%"></i><i style="left:' +
      Math.min(before, after) +
      '%;width:' +
      Math.abs(after - before) +
      '%"></i></div></div>'
    )
  }
  function header(p, tab) {
    return (
      bar() +
      '<div class="workTitle">' +
      heading(
        getCar(p.selected).name,
        Club.cups[Club.rank(p)].bay + ' &nbsp; / &nbsp; ' + p.wins + ' wins'
      ) +
      '</div>' +
      '<div class="fnNav">' +
      [
        ['shop', 'Tuning'],
        ['studio', 'Style'],
        ['collection', 'Garage'],
      ]
        .map(([id, name]) => btn(id, name, id === tab ? 'active' : ''))
        .join('') +
      '</div>'
    )
  }
  function tuning(p, index, notice) {
    const item = p.garage[p.selected],
      part = parts[index]
    const installed = item.parts.includes(part.id)
    const base = item.parts.filter((x) => x !== part.id)
    const test = (ids) => Dyno.measure(spec(p.selected, { ...item, parts: ids }))
    const from = test(base),
      to = test([...base, part.id])
    const price = Club.partPrice(p, part.id)
    const short = price - p.money
    const note = [
      'Pull harder out of each turn.',
      'Shift earlier and pull harder out of tight turns.',
      'Carry more speed through Blackpine’s wet hairpins.',
      'Brake closer to the apex on Blackpine’s descent.',
    ][index]
    const steps = (shift) =>
      shift.map((n) => '<i style="left:' + Math.min(100, (100 * n) / 320) + '%"></i>').join('')
    const shifts =
      part.id === 'gears'
        ? '<div class="shifts" aria-label="Upshift speeds in kilometers per hour"><span>Shift points · km/h</span><div>Stock <b>' +
          steps(from.shifts) +
          '</b>' +
          from.shifts.map(Math.round).join(' · ') +
          '</div><div>Short <b>' +
          steps(to.shifts) +
          '</b>' +
          to.shifts.map(Math.round).join(' · ') +
          '</div></div>'
        : ''
    return (
      header(p, 'shop') +
      '<div class="componentList" role="group" aria-label="Compare parts">' +
      parts
        .map(
          (x, i) =>
            '<button data-action="part-' +
            x.id +
            '" aria-pressed="' +
            (i === index) +
            '">' +
            icon(x.id) +
            '<span>' +
            ['Engine', 'Gearbox', 'Tires', 'Brakes'][i] +
            '</span><small>' +
            (item.parts.includes(x.id) ? '✓ Fitted' : cash(Club.partPrice(p, x.id))) +
            '</small></button>'
        )
        .join('') +
      '</div>' +
      '<div class="tuneInfo" aria-live="polite"><div class="tuneCaption"><span>' +
      part.name +
      '</span><strong>Rating &nbsp; ' +
      from.rating +
      ' → ' +
      to.rating +
      '</strong></div>' +
      '<div class="tuneNote">' +
      (installed
        ? 'Fitted · Compared with this part removed.'
        : (price < part.price ? 'Sponsor price · Save ' + cash(part.price - price) + '. ' : '') +
          note) +
      '</div>' +
      '<div class="readouts">' +
      compare('0–100 km/h', 's', from.launch, to.launch, 2, 1, 3.5, true) +
      compare('Cruise', 'km/h', from.cruise, to.cruise, 1, 140, 270) +
      compare('Boost', 'km/h', from.boost, to.boost, 1, 180, 320) +
      compare('Corner grip', 'km/h', from.corner, to.corner, 1, 50, 260) +
      compare('100–0 km/h', 'm', from.stop, to.stop, 2, 8, 19, true) +
      '</div>' +
      shifts +
      '<div class="finePrint">Sable Pass estimates · Grip at the Needle. Shorter times and stops are better.</div></div>' +
      '<div class="tuneFoot">' +
      '<div class="buttons">' +
      btn(
        'install',
        installed ? 'Fitted' : short > 0 ? 'Need ' + cash(short) : 'Fit for ' + cash(price),
        'go',
        installed || short > 0
      ) +
      btn('test', 'Test drive') +
      '</div>' +
      '<span class="balance" role="status">' +
      (notice ||
        (installed
          ? 'Try both setups for free.'
          : short > 0
            ? 'Try this part for free.'
            : cash(-short) + ' left after fitting')) +
      '</span></div>' +
      '<div class="shopLinks">' +
      btn('career', 'Career') +
      btn('rev', 'Rev engine') +
      btn('lot', 'Dealership') +
      '</div>'
    )
  }

  const schemes = [
    ['Courier', '#f6f4df', [1, 2, 4, 2, 3, 1, 0]],
    ['Volt', '#414454', [2, 1, 3, 3, 1, 2, 1]],
    ['Works', '#dc3850', [0, 3, 0, 1, 2, 2, 2]],
    ['Orchid', '#ad7bef', [2, 1, 1, 2, 4, 0, 3]],
  ]
  function recipe(n) {
    const [, paint, values] = schemes[n]
    return { paint, style: Object.fromEntries(Object.keys(options).map((k, i) => [k, values[i]])) }
  }
  const colors = {
    accent: ['#fff8df', '#151523', '#ffb447', '#5ff6ff', '#f3414c'],
    rim: ['linear-gradient(135deg,#222634,#cee)', 'white', '#edb74c', '#10101a', '#e38263'],
    glow: ['#282534', '#00ffff', '#ffa331', '#935aff', '#ff2746', '#cdff44'],
  }
  const spokes = [0, 5, 10, 14]
  function wheel(index) {
    const n = spokes[index]
    return (
      '<svg aria-hidden="true" viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="4"/>' +
      (n
        ? Array.from(
            { length: n },
            (_, j) =>
              '<path d="M20 16L' +
              (n === 10 ? '15' : '20') +
              ' 3' +
              (n === 10 ? 'M20 16L25 3' : '') +
              '" stroke-width="' +
              (index === 1 ? 3.7 : index === 3 ? 3 : 1.2) +
              '" transform="rotate(' +
              (j * 360) / n +
              ' 20 20)"/>'
          ).join('')
        : '<circle cx="20" cy="20" r="11"/>') +
      '</svg>'
    )
  }
  function studio(p, draft, category) {
    const item = p.garage[p.selected]
    const paints = Club.palette(p)
    function chips(key, label) {
      const names =
          key === 'livery' && p.identity
            ? [
                ...options.livery.slice(0, 3),
                'Number ' + p.identity.number,
                ...options.livery.slice(4),
              ]
            : [...options[key]],
        color = colors[key]
      if (key === 'livery' && Club.isUsed(p.selected)) names[7] = 'Works · Laureate'
      if (key === 'livery' && p.selected === 'rookery') names[0] = 'Flight · Pip'
      if (key === 'livery' && p.selected === 'tern') names[0] = 'Breakwater'
      if (key === 'livery' && p.selected === 'relay') names[0] = 'Express'
      if (key === 'livery' && p.selected === 'meridian') names[0] = 'Sunrise'
      return (
        '<fieldset class="chips ' +
        key +
        '"><legend>' +
        label +
        ' <span>' +
        names[draft.style[key]] +
        '</span></legend><div>' +
        names
          .map((name, i) =>
            key === 'livery' && !Club.vinyl(p, i)
              ? ''
              : '<button aria-label="' +
                label +
                ' ' +
                name +
                '" title="' +
                name +
                '" data-action="' +
                key +
                '-' +
                i +
                '" aria-pressed="' +
                (i === draft.style[key]) +
                '">' +
                (color
                  ? '<i style="background:' + color[i] + '"></i>'
                  : key === 'wheels'
                    ? wheel(i) + name
                    : key === 'livery'
                      ? '<i class="graphic g' + i + '"></i>' + name
                      : key === 'aero'
                        ? '<i class="foil f' + i + '"></i>' + name
                        : name) +
                '</button>'
          )
          .join('') +
        '</div></fieldset>'
      )
    }
    const palette =
      '<fieldset class="chips paint"><legend>Paint <span>' +
      (draft.paint === Club.monarchPaint ? 'Monarch copper' : draft.paint.toUpperCase()) +
      '</span></legend><div>' +
      paints
        .map(
          (paint, i) =>
            '<button data-action="paint-' +
            i +
            '" aria-label="' +
            (i === 0
              ? 'Factory paint'
              : paint === '#3ad9ff'
                ? 'Aurora paint'
                : paint === Club.monarchPaint
                  ? 'Monarch copper paint'
                  : 'Paint ' + paint) +
            '" aria-pressed="' +
            (draft.paint === paint) +
            '"><i style="background:' +
            paint +
            '"></i></button>'
        )
        .join('') +
      '</div></fieldset>'
    const groups = [
      ['Paint', () => palette + chips('finish', 'Finish')],
      ['Graphics', () => chips('livery', 'Livery') + chips('accent', 'Accent')],
      ['Wheels', () => chips('wheels', 'Wheel design') + chips('rim', 'Rim finish')],
      ['Body', () => chips('aero', 'Rear wing') + chips('glow', 'Underglow')],
    ]
    const dirty =
      draft.paint !== item.paint ||
      JSON.stringify(Club.appearance(item.style)) !== JSON.stringify(draft.style)
    return (
      header(p, 'studio') +
      '<div class="kits"><span>Looks</span>' +
      schemes
        .map(
          ([name, col], i) =>
            '<button data-action="look-' + i + '" style="--color:' + col + '">' + name + '</button>'
        )
        .join('') +
      '</div>' +
      '<div class="categories">' +
      groups
        .map(([name], i) => btn('category-' + i, name, category === i ? 'active' : ''))
        .join('') +
      '</div>' +
      '<div class="swatchGroup">' +
      groups[category][1]() +
      '</div>' +
      '<div class="buttons">' +
      btn('apply', 'Save look', 'go', !dirty) +
      btn('undo', 'Undo', '', !dirty) +
      btn('factory', 'Factory') +
      '</div>' +
      '<span class="balance" aria-live="polite">' +
      (dirty
        ? 'Preview · Save to keep this look. Free on every car.'
        : 'Saved to this car · Performance stays the same.') +
      '</span>' +
      '<div class="shopLinks">' +
      btn('plate', 'Plate · ' + spec(p.selected, item).plate) +
      btn('rev', 'Rev engine') +
      btn('career', 'Career') +
      '</div>'
    )
  }
  function collection(p) {
    const count = Object.keys(p.garage).length
    return (
      header(p, 'collection') +
      '<div class="tuneCaption">Collection <small>' +
      count +
      ' / ' +
      Club.roster.length +
      '</small></div><div class="fleet">' +
      Club.roster
        .filter((c) => p.garage[c.id])
        .map(
          (c) =>
            '<button data-action="drive-' +
            c.id +
            '" aria-pressed="' +
            (c.id === p.selected) +
            '"><i style="background:' +
            p.garage[c.id].paint +
            '"></i><span>' +
            c.name +
            '<small>' +
            (p.starter === c.id ? 'First car · ' : '') +
            (p.round < 3
              ? p.garage[c.id].parts.length + ' / 4 parts'
              : Club.buildParts.filter((part) => Club.partLevel(p, c.id, part.id)).length +
                ' / 6 parts' +
                (Club.certified(p, c.id) ? ' · Certified' : '')) +
            '</small></span><b>' +
            Club.builtSpec(p, c.id).rating +
            '</b></button>'
        )
        .join('') +
      '</div><div class="buttons">' +
      btn('career', 'Career', 'go') +
      btn('lot', 'Dealership') +
      '</div><div class="shopLinks">' +
      btn('replay', 'Replay First Night') +
      btn('rev', 'Rev engine') +
      '</div>'
    )
  }
  return { keys, story, tuning, studio, recipe, collection, header, icon }
}
