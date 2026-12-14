// Both the game and referee use the same points and countback rules.
// Only the referee records finishes. No entrant can submit a time or points.
;(function (root) {
  const roads = Object.freeze([3, 1, 2, 0, 4])
  const points = Object.freeze([10, 6, 3, 1])

  function create(size) {
    return { history: [], points: Array(size).fill(0), complete: false, interrupted: false }
  }

  function record(cup, result) {
    const leg = cup.history.length
    if (
      cup.complete ||
      result.phase !== 'result' ||
      result.round !== leg + 1 ||
      result.raceTrack !== roads[leg] ||
      result.places.length !== cup.points.length
    )
      return cup
    const places = [...result.places]
    const times = result.players.map(({ car }, i) => (places[i] ? car.time : null))
    const complete = leg + 1 === roads.length
    return {
      history: [...cup.history, { track: result.raceTrack, places, times }],
      points: cup.points.map((total, i) => total + (points[places[i] - 1] || 0)),
      complete,
      interrupted: !complete && cup.interrupted,
    }
  }

  // Scores tied on points compare firsts, then seconds and so on. A tie
  // after the last count shares the rank. Seat order is for display only.
  function standings(cup) {
    const finishes = cup.points.map(() => points.map(() => 0))
    for (const { places } of cup.history) {
      places.forEach((place, seat) => {
        if (place) finishes[seat][place - 1]++
      })
    }
    const rows = cup.points.map((score, seat) => ({ seat, points: score, wins: finishes[seat][0] }))
    function compare(a, b) {
      if (a.points !== b.points) return b.points - a.points
      for (let i = 0; i < points.length; i++) {
        const diff = finishes[b.seat][i] - finishes[a.seat][i]
        if (diff) return diff
      }
      return 0
    }
    rows.sort(compare)
    rows.forEach((row, i) => {
      row.rank = i && !compare(rows[i - 1], row) ? rows[i - 1].rank : i + 1
    })
    return rows
  }

  root.Invitational = Object.freeze({ roads, points, create, record, standings })
})(typeof window === 'undefined' ? globalThis : window)
