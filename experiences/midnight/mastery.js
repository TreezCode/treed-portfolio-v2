// One row per stock car, in Club.tracks order. Times use the same hundredths
// shown on the finish clock. See mastery.test.mjs for clean keyboard runs
// proving every gold and a route to bronze without a single drift.
;(function (root) {
  'use strict'
  const targets = {
    tr33z: [
      [8300, 7400, 6875],
      [8900, 8200, 7675],
      [8900, 8000, 7475],
      [8300, 7500, 6975],
      [8300, 7500, 6950],
    ],
    kestrel: [
      [8800, 7800, 7150],
      [9100, 8300, 7700],
      [9200, 8200, 7575],
      [8900, 7900, 7250],
      [8800, 7800, 7175],
    ],
    hammer: [
      [8100, 7300, 6750],
      [8900, 8200, 7675],
      [8800, 7900, 7375],
      [8200, 7400, 6850],
      [8100, 7400, 6875],
    ],
    comet: [
      [8000, 7200, 6600],
      [8500, 7800, 7250],
      [8400, 7700, 7100],
      [8100, 7200, 6675],
      [8000, 7200, 6625],
    ],
    rookery: [
      [8000, 7040, 6600],
      [8800, 7930, 7500],
      [8500, 7570, 7150],
      [8000, 7110, 6675],
      [8000, 7200, 6700],
    ],
    vesper: [
      [7500, 6800, 6250],
      [8300, 7600, 7100],
      [8100, 7300, 6825],
      [7600, 6800, 6300],
      [7500, 6900, 6375],
    ],
    specter: [
      [7200, 6500, 5950],
      [8000, 7400, 6875],
      [7800, 7000, 6500],
      [7300, 6600, 6050],
      [7200, 6600, 6075],
    ],
    solstice: [
      [6900, 6300, 5775],
      [7800, 7200, 6725],
      [7500, 6800, 6275],
      [7000, 6400, 5875],
      [7000, 6400, 5900],
    ],
    tern: [
      [7700, 6900, 6300],
      [8200, 7500, 7025],
      [8100, 7400, 6800],
      [7800, 7000, 6375],
      [7700, 6900, 6375],
    ],
    relay: [
      [7200, 6500, 5950],
      [8100, 7400, 6975],
      [7900, 7100, 6500],
      [7300, 6600, 6050],
      [7300, 6600, 6125],
    ],
    meridian: [
      [7000, 6300, 5775],
      [7700, 7100, 6625],
      [7600, 6900, 6325],
      [7100, 6400, 5850],
      [7000, 6300, 5800],
    ],
  }
  const names = ['Bronze', 'Silver', 'Gold']
  const format = (n) =>
    Math.floor(n / 6000) +
    ':' +
    String(Math.floor(n / 100) % 60).padStart(2, '0') +
    '.' +
    String(n % 100).padStart(2, '0')
  const grade = (time, goals) => (time ? goals.filter((goal) => time <= goal).length : 0)
  const key = (id, track) => id + '/' + track + '/' + root.GhostTape.version(track)
  const valid = (time) => Number.isSafeInteger(time) && time >= 3500 && time < 360000
  function create(read, write, recordKey = (address) => address) {
    const cache = new Map()
    const prefix = 'mastery:1:'
    // Only bring over recognized stock cars and the current handling
    // revision. Recompute every medal from its time, never trust an award.
    function merge(records, data) {
      if (!data || typeof data !== 'object' || Array.isArray(data)) return
      for (const { id } of root.Club.cars)
        for (const track of root.Club.tracks.keys()) {
          const k = key(id, track)
          if (valid(data[k]) && (!records[k] || data[k] < records[k])) records[k] = data[k]
        }
    }
    function slotRecords(slot) {
      if (!cache.has(slot)) {
        const records = {}
        try {
          merge(records, JSON.parse(read(prefix + slot)))
        } catch {}
        cache.set(slot, records)
      }
      return cache.get(slot)
    }
    // Earlier editions kept only the ghost. Read that record lazily on
    // first use, including the distinct Blackpine and Glass key versions.
    const checked = new Set()
    function personal(slot, id, track) {
      const records = slotRecords(slot),
        k = key(id, track)
      if (!checked.has(slot + ':' + k)) {
        checked.add(slot + ':' + k)
        const version = root.GhostTape.recordVersion({ track })
        const address = [
          'treehouse:midnight:v' + version,
          slot,
          'trial',
          track,
          id,
          root.Club.getCar(id).rating,
          '',
          '',
        ].join(':')
        try {
          const run = JSON.parse(root.localStorage.getItem(recordKey(address, slot)))
          if (
            Number.isFinite(run?.time) &&
            Array.isArray(run.lap) &&
            // The recorder takes one sample every six ticks (20 Hz).
            Math.abs(run.lap.length - Math.min(7999, run.time * 20)) <= 1.01 &&
            run.lap.every(
              (frame) => Array.isArray(frame) && frame.length === 5 && frame.every(Number.isFinite)
            )
          ) {
            const time = Math.floor(run.time * 100)
            if (valid(time) && (!records[k] || records[k] > time)) records[k] = time
          }
        } catch {}
      }
      return records[k]
    }
    function save(slot) {
      const records = slotRecords(slot)
      try {
        merge(records, JSON.parse(read(prefix + slot)))
      } catch {}
      write(prefix + slot, JSON.stringify(records))
    }
    function importSlot(slot, data) {
      if (!data) return
      const records = slotRecords(slot)
      merge(records, data)
      if (Object.keys(records).length) save(slot)
    }
    function exportSlot(slot) {
      for (const { id } of root.Club.cars)
        for (const track of root.Club.tracks.keys()) personal(slot, id, track)
      const records = slotRecords(slot)
      return Object.keys(records).length ? { ...records } : undefined
    }
    function report(race, seconds) {
      const {
        slot,
        car: { id },
        track,
      } = race
      const elapsed = Math.floor(seconds * 100),
        goals = targets[id][track]
      const previous = personal(slot, id, track)
      if (valid(elapsed) && (!previous || previous > elapsed)) {
        slotRecords(slot)[key(id, track)] = elapsed
        save(slot)
      }
      const time = personal(slot, id, track) || elapsed
      const rank = grade(time, goals)
      const next =
        rank < 3
          ? ((time - goals[rank]) / 100).toFixed(2) + ' s to ' + names[rank]
          : 'All targets met'
      return (
        '<span class="masterResult" data-rank="' +
        rank +
        '">' +
        (rank ? names[rank - 1] + ' · ' : '') +
        (race.challenge ? 'Best ' + format(time) + ' · ' : '') +
        next +
        '</span>'
      )
    }
    function list(slot, id) {
      return root.Club.tracks.map((road, track) => {
        const time = personal(slot, id, track),
          goals = targets[id][track]
        return { name: road.name, track, goals, time, rank: grade(time, goals) }
      })
    }
    const mark = (rank) =>
      '<svg aria-hidden="true" viewBox="0 0 32 36" class="masterMark" data-rank="' +
      rank +
      '"><path d="M5 2h8l3 6 3-6h8L19 17h-6z" fill="currentColor" fill-opacity=".52"/><path d="M16 10 27 16v12L16 34 5 28V16Z" fill="currentColor" fill-opacity=".14" stroke="currentColor" stroke-width="2"/><path d="m16 15 2 4.3 4.8.6-3.5 3.5.9 4.8-4.2-2.3-4.2 2.3.9-4.8-3.5-3.5 4.8-.6z" fill="currentColor"/></svg>'
    function strip(row) {
      return (
        '<span class="masterStrip">' +
        row.goals
          .map(
            (goal, i) =>
              '<span data-rank="' +
              (i + 1) +
              '"><small>' +
              names[i] +
              '</small><b>' +
              format(goal) +
              '</b></span>'
          )
          .join('') +
        '<span><small>Best</small><b>' +
        (row.time ? format(row.time) : '—') +
        '</b></span></span>'
      )
    }
    function board(slot, id) {
      const rows = list(slot, id)
      const gold = rows.filter((row) => row.rank === 3).length
      return (
        '<div class="masterSummary"><b>' +
        gold +
        ' / 5 gold</b><span>Pick a road for Time Trial</span></div>' +
        rows
          .map(
            (row) =>
              '<button class="masterRoad" data-action="target-' +
              row.track +
              '">' +
              '<span class="masterHeading">' +
              mark(row.rank) +
              '<b>' +
              row.name +
              '</b><strong data-rank="' +
              row.rank +
              '">' +
              (names[row.rank - 1] || '') +
              '</strong><i aria-hidden="true">↗</i></span>' +
              strip(row) +
              '</button>'
          )
          .join('')
      )
    }
    function trial(slot, id, track) {
      const row = list(slot, id)[track]
      return '<div class="masterTimes" aria-label="Time trial targets">' + strip(row) + '</div>'
    }
    function validImport(data) {
      const records = {}
      merge(records, data)
      return Object.keys(records).length > 0
    }
    return {
      board,
      trial,
      report,
      importSlot,
      exportSlot,
      personal,
      validImport,
      reset(slot) {
        cache.delete(slot)
        for (const id of checked) if (id.startsWith(slot + ':')) checked.delete(id)
      },
      hasRecords(slot) {
        return !!exportSlot(slot)
      },
    }
  }
  root.TrackMastery = { create, grade, format, targets }
})(typeof window === 'undefined' ? globalThis : window)
