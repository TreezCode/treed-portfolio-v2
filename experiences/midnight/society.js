// A small, immutable record of the first completed Sable run. Store the path,
// not inputs: Pip can touch the car, and later versions can change his line.
;(function (root) {
  const C = root.Club
  const valid = (x, high = 2400) => Number.isFinite(x) && x > 0 && x <= high
  const signal = (x) => (x === 'lights' || x === 'rev' ? x : null)
  const route = (x) => (x === 1 ? 'Service road' : 'Ridge')
  const clock = (t) => {
    const v = Math.floor(100 * t)
    return (
      Math.floor(v / 6000) +
      ':' +
      String(Math.floor(v / 100) % 60).padStart(2, '0') +
      '.' +
      String(v % 100).padStart(2, '0')
    )
  }
  function trace(lap) {
    let bytes = ''
    for (const [s, x, lane, slide, speed] of lap) {
      const pos = Math.round(s * 10)
      const offset = Math.round(x * 800) + 16384
      bytes += String.fromCharCode(
        pos >> 8,
        pos & 255,
        (lane << 7) | (offset >> 8),
        offset & 255,
        Math.max(0, Math.min(255, Math.round(slide * 3) + 128)),
        Math.min(255, Math.round(speed * 2))
      )
    }
    return btoa(bytes)
  }
  function unpack(first) {
    if (
      !first ||
      !valid(first.time, 400) ||
      typeof first.path !== 'string' ||
      first.path.length > 64000 ||
      first.path.length % 8 !== 0 ||
      Math.abs(first.path.length / 8 - first.time * 20) > 1.01
    )
      return null
    let bytes
    try {
      bytes = atob(first.path)
    } catch {
      return null
    }
    if (bytes.length % 6 || bytes.length < 6 || bytes.length * 4 !== first.path.length * 3)
      return null
    const at = (i) => bytes.charCodeAt(i)
    const lap = []
    let previous = 0
    for (let i = 0; i < bytes.length; i += 6) {
      const s = ((at(i) << 8) + at(i + 1)) / 10
      const x = (((at(i + 2) & 127) << 8) + at(i + 3) - 16384) / 800
      const lane = at(i + 2) >> 7
      if (s < previous || s > 4200 || s - previous > 6 || Math.abs(x) > 16 || at(i + 5) > 205)
        return null
      lap.push([s, x, lane, (at(i + 4) - 128) / 3, at(i + 5) / 2])
      previous = s
    }
    if (previous < 4194) return null
    return { time: first.time, lap, memory: true }
  }
  function restore(p, h) {
    if (!h || !p.starter) return null
    const next = {}
    if (
      p.races > 0 &&
      typeof h.first?.id === 'string' &&
      p.garage[h.first.id] &&
      C.getCar(h.first.id) &&
      unpack(h.first)
    ) {
      const { id, time, path } = h.first
      next.first = { id, time, path }
    }
    if (p.round === 15) {
      if (h.finalCar !== 'solstice' && C.getCar(h.finalCar) && C.finalCar(p, h.finalCar))
        next.finalCar = h.finalCar
      if (valid(h.merge) && [0, 1].includes(h.lane))
        Object.assign(next, { merge: h.merge, lane: h.lane })
      if (next.merge && valid(h.rivalMerge)) next.rivalMerge = h.rivalMerge
      if (signal(h.answer)) next.answer = h.answer
      if (p.medal) {
        if (valid(h.finish)) next.finish = h.finish
        if (signal(h.welcome)) next.welcome = h.welcome
      }
    }
    return Object.keys(next).length ? next : null
  }
  function record(p, race, data, receipt) {
    const h = p.homecoming || {}
    if (p.races === 1 && race.round === 0 && valid(data.time, 400) && data.lap?.length) {
      const first = { id: race.car.id, time: data.time, path: trace(data.lap) }
      if (unpack(first)) h.first = first
    }
    if (
      receipt.advanced &&
      race.round === 14 &&
      race.car?.id &&
      race.car.id !== 'solstice' &&
      C.finalCar(p, race.car.id)
    )
      h.finalCar = race.car.id
    if (receipt.advanced && race.round === 14 && valid(data.merge)) {
      h.merge = data.merge
      h.lane = data.lane
      if (valid(data.rivalMerge)) h.rivalMerge = data.rivalMerge
    }
    if (receipt.advanced && race.rematch && valid(data.time)) h.finish = data.time
    if (Object.keys(h).length) p.homecoming = h
  }
  function greeting(p) {
    return p.greeting === 'lights'
      ? 'Two flashes. I promised I’d remember.'
      : p.greeting === 'rev'
        ? 'I’d know that engine anywhere.'
        : 'I kept my end of the deal.'
  }
  function line(p, race) {
    const id = C.getCar(p.starter).name
    if (race.rematch) {
      if (p.medal)
        return 'Astra · “Pip says you’re still taking the ' + id + ' out at night. Good.”'
      return 'Astra · “' + greeting(p) + ' Bring the ' + id + ' back to Sable. Factory power.”'
    }
    const beats = {
      0: 'Pip · “I’ll lead you to the tunnel. After that, see if you can make me work for it.”',
      1:
        p.greeting === 'lights'
          ? 'Pip · “The blue car flashed twice on her way back. I think you made a friend.”'
          : p.greeting === 'rev'
            ? 'Pip · “She called to ask who was revving that ' + id + ' in my shop.”'
            : 'Pip · “That blue car stayed outside till we got back. She always does that.”',
      2: 'Pip · “Beat me and the warehouse is yours. Leave a little room for the ' + id + '.”',
      4: 'Vale · “Astra asked me how you handled the mill. Didn’t ask who won.”',
      7: 'Rook · “That little bay at Pip’s? We all started there. Even her.”',
      10: 'Iris · “There’s an old photo above Pip’s workbench. Blue car, learner plates. Ask her about it.”',
      12: 'Astra · “Pip and I have twenty riding on tonight. Meet me on the coast.”',
      13: 'Astra · “Heard you were asking about that photo. I’ll tell you at the top of Sable.”',
      14:
        p.selected === 'solstice'
          ? 'Astra · “Bring the Solstice. I want to see how far you’ve come since Bay 01.”'
          : C.finalCar(p, p.selected)
            ? 'Astra · “Pip says you built that ' +
              C.getCar(p.selected).name +
              ' yourself. Let’s see what you did.”'
            : 'Astra · “Borrow my line if you like. Bring your own build.”',
    }
    return beats[race.round] || race.opponent.lines[race.leg]
  }
  function report(p, race, receipt) {
    const s = receipt.standings
    if (race.rematch)
      return receipt.advanced
        ? 'Astra · “Pull over at the lights. I’ve got something for you.”'
        : p.medal
          ? 'The overlook is open in your race book.'
          : 'Astra · “Keep the keys. I’ll wait at the top.”'
    const points = 'Cup · You ' + s.you + ' / ' + race.opponent.name + ' ' + s.rival
    const stamp = receipt.perk
      ? 'Unlocked · ' + s.reward
      : receipt.mark
        ? race.cup.sponsor + ' · ' + s.count + '/3'
        : ''
    return points + (stamp ? '<br>' + stamp : '')
  }
  function board(p, d, btn) {
    const cup = C.cups[d],
      s = C.standings(p, d)
    const opponent = C.rivals[d]
    return (
      '<div class="seasonBoard" style="--clubTint:' +
      opponent.paint +
      '">' +
      '<div class="seasonTop"><span>You <b>' +
      s.you +
      '</b></span><span>' +
      opponent.name +
      ' <b>' +
      s.rival +
      '</b></span></div>' +
      s.legs
        .map((r, i) => {
          const index = d * 3 + i
          const label = r.legacy ? 'Shared' : r.played ? r.you + ' / ' + r.rival : '—'
          return btn(
            'event-' + index,
            '<span>' +
              (i === 2 ? 'Final' : 'Heat ' + (i + 1)) +
              '</span><strong>' +
              C.tracks[cup.rounds[i]].name +
              '</strong><b>' +
              label +
              '</b><i aria-label="' +
              (r.mark ? 'Sponsor goal met' : 'Goal outstanding') +
              '">' +
              (r.mark ? '✓' : '·') +
              '</i>',
            'leg',
            index > p.round
          )
        })
        .join('') +
      '<p>Best result per race. Heats pay 3 points for first and 1 for second. The final pays 5 to the winner.' +
      (s.legs.some((l) => l.legacy)
        ? ' Older heats with no record share 2 each until replayed.'
        : '') +
      '</p>' +
      '<div class="seasonPerk"><b>' +
      cup.sponsor +
      ' &nbsp; ' +
      s.count +
      '/3</b><span>' +
      cup.goal +
      '</span><strong>' +
      (s.complete ? 'Unlocked · ' : 'All three · ') +
      s.reward +
      '</strong></div></div>'
    )
  }
  function invitation(h) {
    if (h.finalCar && C.getCar(h.finalCar))
      return (
        (h.merge ? route(h.lane) + '. ' + clock(h.merge) + ' at the merge. ' : '') +
        'In a ' +
        C.getCar(h.finalCar).name +
        '. Pip is going to want a picture.'
      )
    if (!h.merge) return 'You came back to Sable in a Solstice. I was hoping you would.'
    const opening = route(h.lane) + '. ' + clock(h.merge) + ' at the merge. '
    if (!h.rivalMerge) return opening + 'Pip wrote it on the back of an old photo.'
    const gap = Math.floor(h.rivalMerge * 100) - Math.floor(h.merge * 100)
    if (Math.abs(gap) < 12) return opening + 'We were door to door. Pip thought it was a dead heat.'
    const seconds = (Math.abs(gap) / 100).toFixed(2) + ' seconds'
    return (
      opening +
      (gap < 0
        ? 'I still had ' + seconds + ' on you. Where’d you find that last bit of speed?'
        : 'I was ' + seconds + ' behind. I watched your lights all the way up.')
    )
  }
  root.Society = {
    restore,
    record,
    unpack,
    clock,
    route,
    greeting,
    line,
    report,
    board,
    invitation,
  }
})(typeof window === 'undefined' ? globalThis : window)
