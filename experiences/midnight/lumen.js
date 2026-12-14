// The express runs to a fixed timetable for each tune. The race clock
// locates the train even during a pause or a cut between replay cameras.
;(function (root) {
  const gate = 3000
  const target = (tune) => Math.ceil((gate / tune.top + 7.6) * 2) / 2
  const route = (lane) => (lane ? 'Arcade' : 'Skyway')
  function section(p) {
    const { s } = p,
      { commit, join } = root.Pass
    if (s >= commit && s < join) return route(p.lane)
    const zones = root.Club.tracks[3].zones
    return zones[s < 520 ? 0 : s < 1160 ? 1 : s < join ? 2 : s < 3100 ? 3 : s < 3780 ? 4 : 5]
  }
  // Each knot specifies the fraction of time, distance and cruise speed.
  const knots = [
    [0, 0, 0.12],
    [0.16, 0.104, 1.1],
    [0.61, 0.603, 1.15],
    [0.83, 0.845, 1.02],
    [1, 1, 0.72],
  ]
  function train(time, deadline) {
    const t = time / deadline
    const offset = 64
    const distance = gate - offset
    const slope = distance / deadline
    if (t > 1) {
      const since = time - deadline
      return {
        front: gate + slope * (since - 0.56 * (1 - Math.exp(-since / 2))),
        speed: slope * (1 - 0.28 * Math.exp(-since / 2)),
      }
    }
    // Hermite interpolation preserves speed through every timing marker.
    const i = t < 0.16 ? 0 : t < 0.61 ? 1 : t < 0.83 ? 2 : 3
    const [a, x, v] = knots[i],
      [b, y, w] = knots[i + 1]
    const dt = b - a,
      u = (t - a) / dt
    const m = (y - x) / dt,
      q = v + w - 2 * m,
      k = 3 * m - 2 * v - w
    return {
      front: offset + distance * (x + dt * u * (v + u * (k + q * u))),
      speed: slope * (v + u * (2 * k + 3 * q * u)),
    }
  }
  // Racing distance freezes at 4200 for finishers. Break ties by time.
  function standings(p, r, extra, primary) {
    const names = ['You', primary, 'Rook', 'Vale']
    return [p, r, ...extra]
      .map((state, i) => ({ state, name: names[i], index: i }))
      .sort(
        (a, b) =>
          b.state.s - a.state.s ||
          (a.state.done && b.state.done
            ? a.state.time - b.state.time || b.index - a.index
            : a.index - b.index)
      )
  }
  const places = ['First place', 'Second place', 'Third place', 'Fourth place']
  function board(order, clock) {
    return (
      '<span class="gridFinish">' +
      order
        .map(
          ({ state, name, index }, i) =>
            '<span class="' +
            (index === 0 ? 'me' : '') +
            '"><small>0' +
            (i + 1) +
            '</small> ' +
            name +
            '<b>' +
            (state.done ? clock(state.time) : Math.ceil(root.Pass.finish - state.s) + ' m left') +
            '</b></span>'
        )
        .join('') +
      '</span>'
    )
  }
  root.Lumen = { gate, target, train, route, section, standings, board, places }
})(typeof window === 'undefined' ? globalThis : window)
