// Only completed, rail-free passes can supply the reference traces. The
// record book stores times, never inferred brake points from another run.
;(function (root) {
  const runs = new Map()
  const km = (speed) => Math.round(speed * 3.6)
  const time = (seconds) => seconds.toFixed(2)
  const setup = (i) => root.PineRun.builds[i][0]
  function baseline(race, stats) {
    const id = race.mode + ':' + race.slot + ':' + race.car.id
    const builds = runs.get(id) || new Map()
    const choices = [...builds.keys()].reverse()
    const index =
      race.build && builds.has(0) ? 0 : (choices.find((i) => i !== race.build) ?? race.build)
    const other = builds.get(index)
    const prior = builds.get(race.build)
    if (!stats.impacts && (!prior || stats.time < prior.time)) {
      builds.delete(race.build)
      builds.set(race.build, stats)
      runs.set(id, builds)
    }
    return { other, label: index === race.build ? 'Prior' : setup(index) }
  }
  function difference(seconds, reference, against) {
    if (!reference) return ''
    const delta = Number(time(seconds)) - Number(time(reference))
    const color = delta < 0 ? 'ahead' : delta > 0 ? 'behind' : ''
    return (
      '<span class="millGap ' +
      color +
      '">' +
      (delta === 0
        ? 'Matched '
        : '<b>' +
          time(Math.abs(delta)) +
          ' s ' +
          (delta < 0 ? 'faster' : 'slower') +
          '</b> than ') +
      against +
      '</span>'
    )
  }
  function marker(brakeAt, style) {
    if (brakeAt == null) return ''
    const x = 100 - Math.min(100, brakeAt / 2.5)
    return '<i class="' + style + '" style="left:' + x + '%"></i>'
  }
  function row(c, label, style) {
    return (
      '<span class="millRow ' +
      style +
      '"><span>' +
      label +
      '</span><b>' +
      (c.brakeAt == null ? 'No brake' : c.brakeAt + ' m') +
      '</b><b>' +
      km(c.speed) +
      ' km/h</b></span>'
    )
  }
  function bend(c, other, label, current) {
    const move = c.brakeAt == null || other?.brakeAt == null ? null : other.brakeAt - c.brakeAt
    const delta = other ? km(c.speed) - km(other.speed) : 0
    const status = c.clean ? 'Clean' : c.hit ? 'Contact' : c.scrub >= 0.16 ? 'Scrub' : 'Below pace'
    const action =
      move == null
        ? ''
        : move === 0
          ? 'Same point'
          : Math.abs(move) + ' m ' + (move > 0 ? 'later' : 'earlier')
    return (
      '<span class="millCorner"><span class="millName"><svg aria-hidden="true" viewBox="0 0 32 24"' +
      (c.dir < 0 ? ' class="millLeft"' : '') +
      '><path d="M6 22V10a8 8 0 0 1 16 0v6M16 11l6 6 6-6"/></svg>' +
      c.name +
      '<small class="' +
      (c.clean ? 'clean' : '') +
      '">' +
      status +
      '</small></span>' +
      '<span class="millLine" aria-hidden="true">' +
      marker(other?.brakeAt, 'oldPoint') +
      marker(c.brakeAt, 'newPoint') +
      '</span>' +
      row(c, current, 'thisRun') +
      (other
        ? row(other, label, 'thatRun') +
          '<span class="millRow moveBy"><span>Change</span><span>' +
          action +
          '</span><span>' +
          (delta === 0 ? 'Same speed' : (delta > 0 ? '+' : '−') + Math.abs(delta) + ' km/h') +
          '</span></span>'
        : '<span class="millRow moveBy"><span>Target</span><span></span><span>' +
          km(c.limit) +
          ' km/h</span></span>') +
      '</span>'
    )
  }
  function report(race, stats, record, comparison, temporary) {
    const test = race.mode === 'test'
    const full = race.mode === 'descent'
    const { other, label } = test
      ? { other: comparison, label: race.fitted ? 'Without' : 'With' }
      : baseline(race, stats)
    const current = test ? (race.fitted ? 'With' : 'Without') : setup(race.build)
    // Keep persisted bests separate from the full traces of this visit.
    const stock = !test && race.build !== 0 && record?.stock
    const reference = other?.time || stock || record?.previous
    const against = test
      ? 'the other setup'
      : stock && stock === reference
        ? 'your stock best'
        : !other || label === 'Prior'
          ? 'your previous best'
          : label
    const missed = stats.corners.find((c) => !c.clean)
    const tip =
      !test && race.build === 0 && !stats.impacts && !other
        ? 'Switch setups to chase your stock ghost.'
        : stats.impacts
          ? 'Stay off the rails to record a time.'
          : missed?.scrub >= 0.16
            ? 'Brake earlier at ' + missed.name + ' to hold your line.'
            : missed
              ? 'Carry more speed through ' + missed.name + '.'
              : !other
                ? 'Try another setup to compare.'
                : stats.bestLinks > 1
                  ? 'Clean turns. Keep that drift chain.'
                  : 'Link a drift on the way out.'
    const note = test
      ? 'Free test · Your car is unchanged.'
      : full
        ? 'Full descent · Session only.'
        : temporary
          ? 'Session only.'
          : ''
    const run = stats.impacts
      ? stats.impacts + (stats.impacts === 1 ? ' hit' : ' hits')
      : stats.clean + '/' + stats.corners.length + ' clean'
    const link = stats.bestLinks > 1 ? ' · ' + stats.bestLinks + '× chain' : ''
    const head =
      '<span class="millRow millHead"><span>Setup</span><span>Brake point</span><span>Apex speed</span></span>'
    return (
      '<span class="millSummary">' +
      '<span class="millOutcome">' +
      (record?.best ? '<b>New best</b> ' : '') +
      run +
      ' · ' +
      stats.exit +
      (full ? ' km/h at finish' : ' km/h at bridge') +
      link +
      '</span>' +
      difference(stats.time, reference, against) +
      '<span class="millTip">' +
      tip +
      '</span>' +
      (note ? '<span class="millNote">' + note + '</span>' : '') +
      '</span>' +
      (full
        ? '<span class="millReport descentReport">' + head + head
        : '<span class="millReport">' + head) +
      stats.corners.map((c, i) => bend(c, other?.corners[i], label, current)).join('') +
      (other
        ? '<span class="millRef">' +
          label +
          ' · ' +
          time(other.time) +
          ' s · ' +
          (test ? (other.impacts ? 'With contact' : 'No hits') : 'This session') +
          '</span>'
        : '') +
      '</span>'
    )
  }
  // The HUD, roadside boards and comparison table all use the same lap.
  const run = (mode, slot, car, build) => runs.get(mode + ':' + slot + ':' + car)?.get(build)
  function reset(slot) {
    for (const id of runs.keys()) if (id.split(':')[1] === String(slot)) runs.delete(id)
  }
  root.MillReport = { report, run, reset }
})(typeof window === 'undefined' ? globalThis : window)
