// Career dealership and tuning desk. Project cars are loans. Only the
// confirmation callback in the desk can buy a car or fit a part.
window.Built = function ({ btn, header, icon }) {
  const { cash, buildParts, usedCars, getCar } = Club
  const stages = ['Stock', 'Stage I', 'Stage II', 'Stage III']
  const tab = (action, label, selected) =>
    '<button data-action="' + action + '" aria-pressed="' + selected + '">' + label + '</button>'
  function partName(id, part) {
    const electric = { engine: 'Motor', gears: 'Reduction', turbo: 'Inverter' }
    return id === 'specter' ? electric[part.id] || part.name : part.name
  }
  function stockTabs(used) {
    return (
      '<div class="bSwitch bStock" role="group" aria-label="Dealership">' +
      tab('dealer-used', 'Used cars', used) +
      tab('dealer-club', 'Club cars', !used) +
      '</div>'
    )
  }

  // A short dyno strip for the narrow bay. The white tick is the baseline.
  // Bars increase toward the better result even for braking distance and launch time.
  function readouts(a, b, before, after) {
    const old = Dyno.measure(a),
      preview = Dyno.measure(b)
    function row(title, key, unit, min, max, digits = 1) {
      const val = (x) => x[key].toFixed(digits)
      const from = val(old),
        to = val(preview)
      const delta = (Number(to) - Number(from)) * Math.sign(max - min)
      const score = (x) => Math.min(100, Math.max(0, (100 * (x - min)) / (max - min))) + '%'
      return (
        '<div class="bRow' +
        (delta > 0 ? ' bGain' : delta < 0 ? ' bLoss' : '') +
        '" title="' +
        title +
        ' · ' +
        from +
        ' → ' +
        to +
        ' ' +
        unit +
        '"><span>' +
        title +
        '<small aria-hidden="true">' +
        unit +
        '</small></span>' +
        '<i aria-hidden="true" style="--a:' +
        score(from) +
        ';--b:' +
        score(to) +
        '"></i>' +
        '<span>' +
        from +
        '</span><strong>' +
        to +
        '</strong><small>' +
        unit +
        '</small></div>'
      )
    }
    return (
      '<div class="bSheet" aria-live="polite">' +
      '<div class="bCompare"><span>Dyno</span><b>' +
      before +
      '</b> → <b>' +
      after +
      '</b></div>' +
      row('Rating', 'rating', '', 80, 360, 0) +
      row('0–100', 'launch', 's', 3.6, 1, 2) +
      row('Boost', 'boost', 'km/h', 175, 350) +
      row('Corner', 'corner', 'km/h', 75, 255) +
      row('100–0', 'stop', 'm', 19, 8, 2) +
      '</div>'
    )
  }
  function route(road) {
    return (
      '<div class="bSwitch bRoad" role="group" aria-label="Test route">' +
      tab('road-2', 'Neon Harbor <small>1 km</small>', road === 2) +
      tab('road-1', 'Blackpine <small>1.46 km</small>', road === 1) +
      '</div>'
    )
  }
  function dealer(p, choice, project, road) {
    const car = usedCars[choice],
      owned = !!p.garage[car.id],
      selected = p.selected === car.id
    const locked = Club.rank(p) < car.division
    const buy = owned
      ? selected
        ? 'Open tuning'
        : 'Drive this car'
      : locked
        ? 'Reach ' + Club.cups[car.division].name
        : p.money < car.price
          ? 'Need ' + cash(car.price - p.money)
          : 'Buy stock · ' + cash(car.price)
    const left = Club.builtSpec(p)
    const right = Club.projectSpec(car.id, project)
    const partsDue = Club.buildCost(p, car.id, project)
    const cost = !project
      ? 'Test drives are free'
      : !partsDue
        ? 'All parts fitted'
        : owned
          ? cash(partsDue) + ' to finish'
          : '+' + cash(partsDue) + ' in parts'
    return (
      '<div class="bBay bDealer">' +
      stockTabs(true) +
      '<div class="bLot"><button data-action="car-" aria-label="Previous used car">‹</button>' +
      '<div><div class="label">Lot 0' +
      (choice + 1) +
      ' / 0' +
      usedCars.length +
      ' &nbsp; · &nbsp; ' +
      car.body +
      '</div><h2>' +
      car.name +
      '</h2></div>' +
      '<button data-action="car+" aria-label="Next used car">›</button></div>' +
      '<div class="bOdo"><b>' +
      car.engine +
      '</b><span>' +
      car.mileage.toLocaleString('en-US') +
      ' km</span></div>' +
      '<p class="bStory">' +
      (project ? car.note : car.story) +
      '</p>' +
      '<div class="bSwitch bStage" role="group" aria-label="Preview a full build">' +
      stages.map((name, index) => tab('dyno-' + index, name, project === index)).join('') +
      '</div>' +
      readouts(left, right, getCar(p.selected).name, stages[project]) +
      '<div class="bHint' +
      (project || (!owned && (locked || p.money < car.price)) ? ' bCost' : '') +
      '">' +
      (owned ? 'In your garage' : cash(car.price) + ' stock') +
      ' · <span>' +
      cost +
      '</span>' +
      '</div>' +
      route(road) +
      '<div class="bActions">' +
      btn(selected ? 'shop' : 'buy', buy, 'go', !owned && (locked || p.money < car.price)) +
      btn('shakedown', project ? 'Try ' + stages[project] : 'Test drive') +
      '</div></div>'
    )
  }
  function workshop(p, fit, road) {
    const id = p.selected,
      part = buildParts[fit]
    const offer = Club.upgrade(p, id, part.id)
    const { current, preview, next, lock, price, canBuy, description } = offer
    const earned = Club.certified(p, id)
    const hint = earned
      ? (Club.rank(p) >= 3 ? 'Stage III unlocked' : 'Stage III opens at Elite') +
        (Club.isUsed(id) ? ' · Laureate in Style' : '')
      : Club.isUsed(id)
        ? 'Pass for Stage III at Elite'
        : 'Stage III at Elite · Signature Silver also counts'
    const cost = !next
      ? 'Fully fitted'
      : lock || (p.money < price ? 'Need ' + cash(price - p.money) : 'Fit for ' + cash(price))
    const target = Club.worksTarget(id, road).toFixed(1)
    const items = buildParts
      .map((key, index) => {
        const level = Club.partLevel(p, id, key.id)
        const label =
          key.id === 'grip' ? 'Tires' : key.id === 'brake' ? 'Brakes' : partName(id, key)
        const bars = [1, 2, 3]
          .map((n) => '<i' + (level >= n ? ' class="fitted"' : '') + '></i>')
          .join('')
        return tab(
          'part-' + key.id,
          icon(key.id) +
            '<span>' +
            label +
            '<small aria-hidden="true">' +
            bars +
            '</small></span><b>' +
            ['–', 'I', 'II', 'III'][level] +
            '</b>',
          index === fit
        )
      })
      .join('')
    return (
      header(p, 'shop') +
      '<div class="bBay bWorkshop"><div class="bParts" role="group" aria-label="Fitted stages">' +
      items +
      '</div>' +
      '<div class="bPart"><strong>' +
      partName(id, part) +
      ' · ' +
      stages[next || 3] +
      '</strong><b>' +
      (next ? cash(price) : '✓ Fitted') +
      '</b></div>' +
      '<div class="balance" role="status">' +
      description +
      '</div>' +
      (next
        ? readouts(current, preview, 'Fitted', stages[next])
        : readouts(Club.projectSpec(id, 0), current, 'Stock', 'Fitted')) +
      '<div class="bActions">' +
      btn('install', cost, 'go', !canBuy) +
      (next ? btn('try-fit', 'Try part') : '') +
      '</div>' +
      route(road) +
      '<button class="bWorks" data-action="shakedown"><b>' +
      (earned ? 'Works test · ✓ Certified' : 'Works test') +
      '<small>' +
      hint +
      '</small></b><span>Clean in ' +
      target +
      ' s</span> ↗</button></div>' +
      '<div class="shopLinks">' +
      btn('career', 'Career') +
      btn('rev', 'Rev engine') +
      btn('lot', 'Dealership') +
      '</div>'
    )
  }
  function confirmOrder(stage, title, name, amount, bank, commit) {
    const dialog = document.createElement('dialog')
    dialog.className = 'bOrder'
    dialog.setAttribute('aria-labelledby', 'bTitle')
    dialog.innerHTML =
      '<form method="dialog"><small>' +
      title +
      '</small><h2 id="bTitle">' +
      name +
      '</h2>' +
      '<div>Cost <strong>' +
      cash(amount) +
      '</strong></div><div>Balance after purchase <strong>' +
      cash(bank - amount) +
      '</strong></div>' +
      '<div class="bSubmit"><button value="back" autofocus>Cancel</button><button class="go" value="buy">Confirm · ' +
      cash(amount) +
      '</button></div></form>'
    stage.append(dialog)
    dialog.onclose = () => {
      dialog.remove()
      if (dialog.returnValue === 'buy') commit()
    }
    dialog.showModal()
  }
  return { dealer, stockTabs, workshop, confirmOrder, partName }
}
