// Career rules are independent of the renderer. Prices are fictional club dollars.
;(function (root) {
  'use strict'
  const cars = [
    [
      'tr33z',
      'TR33Z',
      'Street coupe',
      3400,
      0,
      110,
      55,
      66,
      1,
      1,
      1,
      '#ff5827',
      'Balanced through a slide. A familiar first set of keys.',
    ],
    [
      'kestrel',
      'Kestrel',
      'Light hatch',
      3000,
      0,
      110,
      51,
      63,
      1.06,
      1.12,
      1.08,
      '#bee948',
      'Quick turn-in and short gearing. Loves a hairpin.',
    ],
    [
      'hammer',
      'Hammerhead',
      'Muscle',
      3900,
      0,
      114,
      56,
      68,
      1.07,
      0.94,
      0.94,
      '#dc3850',
      'Big torque. Give the rear tires room to move.',
    ],
    [
      'comet',
      'Comet',
      'Rally coupe',
      6500,
      1,
      139,
      57,
      69,
      1.09,
      1.15,
      1.1,
      '#36cbb2',
      'Grippy through the switchbacks above Blackpine.',
    ],
    [
      'vesper',
      'Vesper',
      'Grand tourer',
      13200,
      2,
      171,
      61,
      74,
      1.13,
      1.08,
      1.12,
      '#b798ff',
      'Long gears and a planted nose for the expressway.',
    ],
    [
      'specter',
      'Specter',
      'Performance GT',
      21800,
      3,
      201,
      64,
      78,
      1.2,
      1.11,
      1.13,
      '#62baff',
      'Launch hard and carry speed over the bridge.',
    ],
    [
      'solstice',
      'Solstice',
      'Exotic',
      35000,
      4,
      233,
      67,
      81,
      1.23,
      1.14,
      1.14,
      '#ffc139',
      'The club flagship. Save the last gear for sunrise.',
    ],
    [
      'rookery',
      'Rookery S',
      'Rear-drive fastback',
      4500,
      1,
      134,
      58,
      71,
      1.12,
      1.0,
      1.04,
      '#ed872e',
      'A light tail and a long second gear. Catch the slide early and fire out of the bend.',
    ],
    [
      'tern',
      'Tern',
      'Dock rally hatch',
      9400,
      2,
      163,
      59,
      72,
      1.18,
      1.19,
      1.12,
      '#23e8c2',
      'Short wheelbase and a quick rack. Flick it between the gates with short taps.',
    ],
    [
      'relay',
      'Relay GT',
      'Long-wheelbase GT',
      16500,
      3,
      195,
      64,
      79,
      1.16,
      1.08,
      1.08,
      '#9577ff',
      'Turn in early. Long gears carry the boost down the expressway.',
    ],
    [
      'meridian',
      'Meridian',
      'Lightweight exotic',
      28500,
      4,
      226,
      65,
      80,
      1.25,
      1.19,
      1.19,
      '#fff2cf',
      'Downforce builds with speed. Hold a steady line through the long sweeps.',
    ],
  ].map(
    ([
      id,
      name,
      body,
      price,
      division,
      rating,
      cruise,
      top,
      power,
      grip,
      braking,
      paint,
      note,
    ]) => ({
      id,
      name,
      body,
      price,
      division,
      rating,
      base: {
        cruise,
        top,
        power,
        grip,
        braking,
        ...(['rookery', 'tern', 'relay', 'meridian'].includes(id) ? { [id]: true } : {}),
      },
      paint,
      note,
    })
  )
  const parts = [
    {
      id: 'engine',
      name: 'Engine',
      price: 1100,
      rating: 14,
      mod: { power: 0.045, cruise: 2, top: 2 },
      spec: '+7 km/h · stronger launch',
    },
    {
      id: 'gears',
      name: 'Gearbox',
      price: 900,
      rating: 10,
      mod: { power: 0.025, cruise: 1, top: 1 },
      spec: 'Close ratios · earlier shifts',
    },
    {
      id: 'grip',
      name: 'Sport tires',
      price: 700,
      rating: 8,
      mod: { grip: 0.06 },
      spec: 'More steering grip',
    },
    {
      id: 'brake',
      name: 'Track brakes',
      price: 500,
      rating: 8,
      mod: { braking: 0.08 },
      spec: 'Shorter braking distance',
    },
  ]
  const tracks = [
    {
      name: 'Sable Pass',
      tag: 'Mountain descent',
      zones: ['Sable Peak', 'Ion Tunnel', 'Cinder Ridge', 'East Bridge', 'The Needle', 'Harbor'],
    },
    {
      name: 'Blackpine',
      tag: 'Four hairpins · Timber span',
      zones: ['Fire lookout', 'Switchbacks', 'Logging fork', 'Old mill', 'Timber span', 'Millpond'],
    },
    {
      name: 'Neon Harbor',
      tag: 'Dockside sprint',
      zones: [
        'Freight yard',
        'Container row',
        'Pier approach',
        'Aurora Pier',
        'Undercity',
        'Breakwater',
      ],
    },
    {
      name: 'Glass District',
      tag: 'Skyway · Arcade',
      zones: [
        'North tower',
        'Prism Row',
        'Interchange',
        'Meridian Bridge',
        'The exchange',
        'Observatory',
      ],
    },
    {
      name: 'Sunbreak',
      tag: 'Coastal high road',
      zones: [
        'Dawn ridge',
        'Coast tunnel',
        'Windward',
        'Sea bridge',
        'The lighthouse',
        'Sunrise quay',
      ],
    },
  ]
  const levels = ['Rookie', 'Street', 'Club', 'Elite', 'Astra', 'Apex']
  const monarchPaint = '#d4784a'
  const partnerParts = ['grip', 'gears', 'engine', 'brake']
  const discount = 25
  const streetChain = 3
  const cups = [
    [
      'Rookie',
      'Rented bay',
      'First light',
      110,
      1500,
      [0, 0, 0],
      'Apex Rubber',
      'Finish with no barrier hits.',
    ],
    [
      'Street',
      'Warehouse',
      'After dark',
      120,
      2900,
      [1, 0, 1],
      'Voltage',
      'Build a ' + streetChain + '× drift chain.',
    ],
    [
      'Club',
      'Tuning shop',
      'Dockside cup',
      146,
      4900,
      [2, 1, 2],
      'Kairo Works',
      'Win with a performance part fitted.',
    ],
    [
      'Elite',
      'Waterfront',
      'City circuit',
      177,
      8300,
      [3, 2, 3],
      'Helix Racing',
      'Win on the left route.',
    ],
    [
      'Midnight',
      'Collector’s loft',
      'Midnight run',
      211,
      12200,
      [4, 3, 0],
      'Monarch',
      'Win in a Solstice.',
    ],
  ].map(([name, bay, title, rating, purse, rounds, sponsor, goal], d) => ({
    name,
    bay,
    title,
    rating,
    purse,
    rounds,
    sponsor,
    goal,
    reward: partnerParts[d]
      ? discount + '% off ' + parts.find((part) => part.id === partnerParts[d]).name.toLowerCase()
      : 'Monarch copper paint',
  }))
  const rivals = [
    {
      name: 'Pip',
      paint: '#54d3bf',
      lines: [
        'Pip · “I left the shutters up. Stay close through the tunnel and I’ll show you where the road splits.”',
        'Pip · “The ridge is wide. That little gold rail? Follow it if you want the short way home.”',
        'Pip · “Beat me tonight and you can have the keys to my old warehouse.”',
      ],
    },
    {
      name: 'Vale',
      paint: '#d2f15a',
      lines: [
        'Vale · “Those yellow boards count down to the apex. You’ll want the brakes before the mill.”',
        'Vale · “Someone in a blue coupe was asking about you. Said she liked your line through the Needle.”',
        'Vale · “Everybody watches the wheel. I watch the left after it. That’s where I’ll get you.”',
      ],
    },
    {
      name: 'Rook',
      paint: '#ffcd4b',
      lines: [
        'Rook · “Hear that horn? That’s Aurora. Get to the pier before she blows again. Kairo pays for each route.”',
        'Rook · “You’ll want fresh tires for the forest. Bring that car back here in one piece.”',
        'Rook · “I’m taking the Quay. Cut through the Yard if you like. Brake before the first stack.”',
      ],
    },
    {
      name: 'Iris',
      paint: '#e065ca',
      lines: [
        'Iris · “Hear that train? Lumen 03. Let’s see who gets to Meridian first.”',
        'Iris · “Take the Quay. Helix has someone at the pier timing our exits.”',
        'Iris · “I’m taking the high road. Slip under me if you think you can beat me to the bridge.”',
      ],
    },
    {
      name: 'Astra',
      paint: '#198bff',
      lines: [
        'Astra · “I saw your first race. Pip still owes me twenty. Meet me on the coast.”',
        'Astra · “The city’s waking up. There’s time for one more run here before we head back.”',
        'Astra · “Midnight. Sable Pass. Bring your Solstice.”',
      ],
    },
  ]
  const cash = (n) => '$' + n.toLocaleString('en-US')
  const getCar = (id) => cars.find((c) => c.id === id)
  const paints = [
    '#ff5827',
    '#f6f4df',
    '#ffd046',
    '#b0fb48',
    '#1cc9bf',
    '#54a0ff',
    '#ad7bef',
    '#ef3867',
    '#414454',
    '#dc3850',
  ]
  const defaultProfile = () => ({
    identity: null,
    money: 5000,
    starter: null,
    selected: null,
    garage: {},
    round: 0,
    contracts: [],
    races: 0,
    wins: 0,
    medal: false,
    pro: false,
    seals: [],
    pier: [],
    greeting: null,
    // Each championship leg owns one best result and one sponsor mark.
    // First Keys is a personal race, outside the five points tables.
    season: Array(15).fill(null),
    homecoming: null,
  })
  const options = {
    finish: ['Gloss', 'Satin', 'Pearl'],
    livery: [
      'Plain',
      'Twin stripes',
      'Rally',
      'Number 33',
      'Apex · Contour',
      'Voltage · Pulse',
      'Circuit · Spectrum',
      'Legends · Laureate',
    ],
    accent: ['Ivory', 'Black', 'Gold', 'Cyan', 'Red'],
    wheels: ['Factory', 'Five spoke', 'Mesh', 'Aero disc'],
    rim: ['Factory', 'Ice', 'Gold', 'Black', 'Copper'],
    aero: ['Factory', 'Clean', 'GT wing'],
    glow: ['Off', 'Cyan', 'Amber', 'Violet', 'Red', 'Lime'],
  }
  // Ignore unknown cosmetic settings on import, including changes from a future version.
  function appearance(input) {
    const style = {}
    for (const [key, choices] of Object.entries(options)) {
      const value = input?.[key]
      style[key] = Number.isInteger(value) && value > 0 && value < choices.length ? value : 0
    }
    return style
  }
  // The slot remains the stable key for records. A driver may change their
  // name or race number without creating a new wallet or moving any ghosts.
  const inks = ['#ff794b', '#e0ff64', '#65edff', '#ffca68', '#bc9cff', '#ff83ae']
  const driverName = (p, slot = 0) => p.identity?.name || 'Driver 0' + (slot + 1)
  const driverTitle = (p) => (p.medal ? 'Midnight Society' : cups[rank(p)].name)
  const driverCar = (p) => p.identity?.favorite || p.selected || null
  function alias(value) {
    if (typeof value !== 'string') return null
    const name = value.normalize('NFC').trim().replace(/ +/g, ' ')
    if (!name) return ''
    return name.length <= 16 && /^[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]*$/u.test(name) ? name : null
  }
  function identity(p, input, slot = 0) {
    const number = input?.number
    const favorite = input?.favorite
    return {
      name: alias(input?.name) ?? '',
      number:
        typeof number === 'string' && /^(?:0[1-9]|[1-9]\d)$/.test(number)
          ? number
          : '0' + (slot + 1),
      color: inks.includes(input?.color) ? input.color : inks[slot],
      emblem:
        Number.isInteger(input?.emblem) && input.emblem >= 0 && input.emblem < 4 ? input.emblem : 0,
      favorite:
        typeof favorite === 'string' && getCar(favorite) && Object.hasOwn(p.garage, favorite)
          ? favorite
          : null,
      front: input?.front === true,
      bay: p.medal && input?.bay === true,
    }
  }
  const readIdentity = (p, v) =>
    v && typeof v === 'object' && !Array.isArray(v) && alias(v.name) !== null
      ? identity(p, v)
      : null
  // Progress lives on the driver, independent of cup positions and season length.
  // Only a successful road test can advance the build. Replays can improve the slip.
  // The Long Way Home is independent of the five championship tables.
  // Keys are stable even if we add a chapter between two existing stops.
  const trips = {
    tern: ['tags', 'yard', 'ferry'],
    relay: ['signal', 'voltage', 'express'],
    meridian: ['light', 'air', 'home'],
  }
  const isTrip = (id) => Object.hasOwn(trips, id)
  const raceNightCar = (id, extended = false) =>
    !!getCar(id) && (extended || (!isTrip(id) && id !== 'rookery'))
  const hasAccess = (p, id) => isTrip(id) && !!p.starter && rank(p) >= getCar(id).division
  const stops = (p, id) =>
    isTrip(id) ? trips[id].filter((k) => !!p.journey?.[id]?.times[k]).length : 0
  const validRun = (time) => Number.isFinite(time) && time > 0 && time < 3600
  function validPrice(id, price) {
    return id === 'tern'
      ? Number.isInteger(price) && price >= 7800 && price <= 9400 && price % 200 === 0
      : isTrip(id) && price === getCar(id).price
  }
  function readJourney(p, source) {
    if (!source || source.version !== 1) return
    const book = { version: 1 }
    for (const [id, keys] of Object.entries(trips)) {
      if (!source[id] || !hasAccess(p, id)) continue
      const times = {}
      for (const key of keys) {
        const best = source[id].times?.[key]
        if (!validRun(best)) break
        times[key] = best
      }
      book[id] = { times }
      const price = source[id].price
      if (Object.keys(times).length === keys.length && validPrice(id, price)) book[id].price = price
    }
    if (Object.keys(book).length > 1) p.journey = book
  }
  function openTrip(p, id) {
    if (!hasAccess(p, id)) return false
    p.journey ??= { version: 1 }
    p.journey[id] ??= { times: {} }
    return true
  }
  function recordTrip(p, race, result) {
    const { chapter: id, leg } = race
    if (
      race.mode !== 'way' ||
      !hasAccess(p, id) ||
      !p.journey?.[id] ||
      race.car?.id !== id ||
      !Number.isInteger(leg) ||
      !trips[id][leg] ||
      leg > stops(p, id) ||
      result.won !== true ||
      !validRun(result.time)
    )
      return null
    const key = trips[id][leg]
    const times = p.journey[id].times
    const previous = times[key]
    const best = !previous || result.time < previous
    if (best) times[key] = result.time
    return { first: !previous, best, previous, time: times[key] }
  }
  // The falling board reserves a price. Only the signed sale spends money.
  function buyTrip(p, id, price) {
    if (
      !hasAccess(p, id) ||
      stops(p, id) !== 3 ||
      p.garage[id] ||
      !validPrice(id, price) ||
      p.money < price
    )
      return false
    p.journey[id].price = price
    p.money -= price
    p.garage[id] = {
      paint: getCar(id).paint,
      parts: [],
      plate: { tern: 'LOT23', relay: 'LUMEN03', meridian: 'DAWN' }[id],
    }
    p.selected = id
    return true
  }
  const checks = ['cold', 'line', 'mill']
  function buildStage(p) {
    return checks.filter((id) => p.second?.[id]).length
  }
  const number = (v, max = 1e9) => (Number.isSafeInteger(v) && v >= 0 && v <= max ? v : 0)
  function readProject(input) {
    if (!input || typeof input !== 'object' || input.version !== 1) return null
    const project = { version: 1, part: input.part === 'grip' ? 'grip' : 'brake' }
    for (const id of checks) {
      const slip = input[id]
      if (!Number.isFinite(slip?.time) || slip.time <= 0 || slip.time >= 3600) break
      project[id] = {
        time: slip.time,
        clean: number(slip.clean, 4),
        exit: number(slip.exit, 500),
        brakeAt: slip.brakeAt == null ? null : number(slip.brakeAt, 1000),
        part: slip.part === 'grip' ? 'grip' : 'brake',
        starter: slip.starter === true,
      }
    }
    return project
  }
  function discover(p) {
    if (!p.starter || rank(p) < 1) return false
    p.second ??= { version: 1, part: 'brake' }
    return true
  }
  function recordProject(p, race, data) {
    const n = race.second
    if (
      race.mode !== 'second' ||
      race.settled ||
      !p.second ||
      !data.won ||
      !Number.isInteger(n) ||
      n < 0 ||
      n >= checks.length ||
      n > buildStage(p)
    )
      return null
    const id = checks[n]
    const old = p.second[id]
    const slip = {
      time: data.time,
      clean: data.clean,
      exit: data.exit,
      brakeAt: data.brakeAt,
      part: race.part,
      starter: race.car.id === p.starter,
    }
    const next = readProject({ ...p.second, [id]: slip })
    if (!next[id]) return null
    race.settled = true
    if (!old || slip.time < old.time) p.second = next
    if (!old && n === 0) p.second.part = next[id].part
    return { first: !old, best: !old || slip.time < old.time }
  }
  function takeKeys(p, part) {
    const c = getCar('rookery')
    if (
      !p.starter ||
      rank(p) < 1 ||
      buildStage(p) !== 3 ||
      p.garage.rookery ||
      !['brake', 'grip'].includes(part) ||
      p.money < c.price
    )
      return false
    p.money -= c.price
    p.second.part = part
    p.garage.rookery = { paint: c.paint, parts: [part] }
    p.selected = c.id
    return true
  }
  // Invitations are earned from completed results. There is no spendable
  // reputation balance, and a replay can never score the same seal twice.
  const gates = [0, 10, 10, 20, 20, 30, 35, 45, 60, 90]
  const seal = (name) => (name === 'apex' ? 1 : name === 'voltage' ? 2 : 0)
  const stamps = (p, name) => p.underground?.runs.filter((r) => r?.marks & seal(name)).length || 0
  // Each new Voltage stamp asks for a longer chain on a different invitation.
  // Previously awarded stamps stay earned, even after a shorter replay.
  const voltageTargets = Object.freeze([4, 5, 6])
  function voltageGoal(p = {}, i) {
    if (p.underground?.runs[i]?.marks & seal('voltage')) return 0
    return voltageTargets[stamps(p, 'voltage')] ?? 0
  }
  const rep = (p) =>
    (p.underground?.runs.filter((r) => r?.wins).length || 0) * 10 +
    5 * (stamps(p, 'apex') + stamps(p, 'voltage'))
  const access = (p, i) =>
    !!p.starter &&
    p.round >= 3 &&
    Number.isInteger(i) &&
    i >= 0 &&
    i < gates.length &&
    rep(p) >= gates[i] &&
    (!(i % 2) || !!p.underground?.runs[i - 1]?.wins)
  const vinyl = (p, n, id = p.selected) =>
    Number.isInteger(n) &&
    n >= 0 &&
    (n < 4 ||
      ((n === 4 || n === 5) && stamps(p, n === 4 ? 'apex' : 'voltage') === 3) ||
      (n === 6 && legendsSummary(p).weeks > 0) ||
      (n === 7 && !!p.legends?.signatures[id]?.met))
  const book = () => ({ version: 1, sponsor: null, runs: Array(gates.length).fill(null) })
  function sign(p, name) {
    if (!access(p, 0) || !seal(name) || p.underground?.sponsor === name) return false
    p.underground ??= book()
    p.underground.sponsor = name
    return true
  }
  function duel(p, race, data) {
    const i = race.index
    if (
      race.mode !== 'underground' ||
      race.settled ||
      !access(p, i) ||
      !p.garage[race.car?.id] ||
      !getCar(race.car.id) ||
      !validRun(data.time) ||
      ![0, 1].includes(data.lane) ||
      typeof data.won !== 'boolean' ||
      !Number.isSafeInteger(data.links) ||
      data.links < 0 ||
      !Number.isSafeInteger(data.impacts) ||
      data.impacts < 0 ||
      (p.underground?.sponsor ?? null) !== race.partner
    )
      return null
    race.settled = true
    const before = rep(p)
    const u = (p.underground ??= book())
    const prev = u.runs[i]
    const first = data.won && !prev?.wins
    const best = data.won && (!prev?.time || data.time < prev.time)
    const flag = seal(u.sponsor)
    const prior = stamps(p, u.sponsor)
    const earned = !!(
      data.won &&
      flag &&
      prior < 3 &&
      !(prev?.marks & flag) &&
      (flag === 1 ? data.impacts === 0 : data.links >= voltageTargets[prior])
    )
    u.runs[i] = {
      car: prev?.wins ? prev.car : race.car.id,
      attempts: (prev?.attempts || 0) + 1,
      wins: (prev?.wins || 0) + Number(data.won),
      marks: (prev?.marks || 0) | (earned ? flag : 0),
      time: best ? data.time : prev?.time || 0,
      lane: prev?.wins ? prev.lane : data.lane,
      lastWon: data.won,
      lastLane: data.lane,
      lastCar: race.car.id,
      lastLinks: data.links,
      lastImpacts: data.impacts,
    }
    return {
      first,
      best,
      earned,
      unlocked: earned && prior === 2,
      points: rep(p) - before,
      rep: rep(p),
    }
  }
  function readBook(p, src) {
    if (
      !src ||
      src.version !== 1 ||
      !access(p, 0) ||
      (!seal(src.sponsor) && src.sponsor !== null) ||
      !Array.isArray(src.runs) ||
      src.runs.length !== gates.length
    )
      return null
    const u = book()
    u.sponsor = src.sponsor
    const ids = []
    for (const [i, r] of src.runs.entries()) {
      if (r === null) continue
      if (
        !r ||
        !getCar(r.car) ||
        !p.garage[r.car] ||
        !getCar(r.lastCar) ||
        !p.garage[r.lastCar] ||
        ![0, 1].includes(r.lane) ||
        ![0, 1].includes(r.lastLane) ||
        typeof r.lastWon !== 'boolean' ||
        ![r.attempts, r.wins, r.lastLinks, r.lastImpacts].every((n) => number(n) === n) ||
        !r.attempts ||
        r.wins > r.attempts ||
        r.wins < Number(r.lastWon) ||
        (!r.lastWon && r.wins === r.attempts) ||
        ![0, 1, 2, 3].includes(r.marks) ||
        (r.marks && !u.sponsor) ||
        r.wins < Number(!!(r.marks & 1)) + Number(!!(r.marks & 2)) ||
        (r.wins ? !validRun(r.time) : r.time !== 0)
      )
        return null
      ids.push(i)
    }
    // A later invite cannot be used to justify its own unlock. Read reachable
    // results in order, even when the player left an earlier rematch for later.
    const copy = { ...p, underground: u }
    for (const i of ids) {
      if (!access(copy, i)) return null
      const {
        car,
        attempts,
        wins,
        marks,
        time,
        lane,
        lastWon,
        lastLane,
        lastCar,
        lastLinks,
        lastImpacts,
      } = src.runs[i]
      u.runs[i] = {
        car,
        attempts,
        wins,
        marks,
        time,
        lane,
        lastWon,
        lastLane,
        lastCar,
        lastLinks,
        lastImpacts,
      }
    }
    return stamps(copy, 'apex') <= 3 && stamps(copy, 'voltage') <= 3 && (ids.length || u.sponsor)
      ? u
      : null
  }
  // The book keeps one fastest time and one independent proof of a qualifying
  // run. A fast miss and a slow clear cannot combine into a qualifying run.
  const isClear = (row) => row.every((leg) => leg?.met)
  function legendsSummary(p) {
    const weeks = Object.values(p.legends?.weeks || {})
    return {
      weeks: weeks.filter(isClear).length,
      signatures: Object.values(p.legends?.signatures || {}).filter((r) => r.met).length,
      clears: weeks.flat().filter((r) => r?.met).length,
    }
  }
  const hasFields = (o, fields) =>
    o &&
    typeof o === 'object' &&
    !Array.isArray(o) &&
    Object.keys(o).length === fields.length &&
    fields.every((k) => Object.hasOwn(o, k))
  const validLap = (x) => Number.isSafeInteger(x) && x >= 3500 && x < 360000
  const validWeek = (x) => Number.isInteger(x) && x >= 0 && x <= 99999
  function readLegends(src) {
    if (!hasFields(src, ['version', 'weeks', 'signatures']) || src.version !== 1) return null
    const map = (x) => x && typeof x === 'object' && !Array.isArray(x)
    if (!map(src.weeks) || !map(src.signatures) || Object.keys(src.weeks).length > 12) return null
    const book = { version: 1, weeks: {}, signatures: {} }
    const valid = (r) =>
      hasFields(r, ['time', 'met']) && validLap(r.time) && typeof r.met === 'boolean'
    for (const [id, r] of Object.entries(src.signatures)) {
      if (!getCar(id) || !valid(r)) return null
      book.signatures[id] = { ...r }
    }
    for (const [k, row] of Object.entries(src.weeks)) {
      if (
        !validWeek(+k) ||
        String(+k) !== k ||
        !Array.isArray(row) ||
        row.length !== 3 ||
        !row.some(Boolean) ||
        !Array.from(row).every((r) => r === null || valid(r))
      )
        return null
      book.weeks[k] = row.map((r) => r && { ...r })
    }
    return Object.keys(book.weeks).length || Object.keys(book.signatures).length ? book : null
  }
  function finishLegend(p, race, data) {
    const spec = race.legend
    if (
      !spec ||
      race.mode !== 'trial' ||
      race.settled ||
      race.car?.id !== spec.id ||
      race.track !== spec.track ||
      !getCar(spec.id) ||
      !tracks[spec.track] ||
      typeof data.met !== 'boolean' ||
      !validLap(data.time)
    )
      return null
    const weekly = spec.kind === 'weekly'
    if (weekly ? !validWeek(spec.week) || ![0, 1, 2].includes(spec.leg) : spec.kind !== 'signature')
      return null
    const reward = weekly ? 6 : 7
    const had = vinyl(p, reward, spec.id)
    const book = (p.legends ??= { version: 1, weeks: {}, signatures: {} })
    const weeks = book.weeks
    if (weekly && !weeks[spec.week]) {
      const ids = Object.keys(weeks)
      // Preserve a completed edition so its paint never expires.
      if (ids.length >= 12) {
        const first = ids.find((k) => isClear(weeks[k]))
        delete weeks[ids.find((k) => k !== first)]
      }
      weeks[spec.week] = [null, null, null]
    }
    const records = weekly ? weeks[spec.week] : book.signatures
    const key = weekly ? spec.leg : spec.id
    const prev = records[key]
    const fresh = data.met && !prev?.met
    // A clearance replaces a faster failed attempt. Once earned, only another
    // qualifying run can lower the time on the collector card.
    const best = !prev || fresh || (prev.met === data.met && data.time < prev.time)
    records[key] = { time: best ? data.time : prev.time, met: !!(data.met || prev?.met) }
    race.settled = true
    return {
      best,
      fresh,
      previous: fresh ? undefined : prev?.time,
      record: records[key].time,
      award: !had && vinyl(p, reward, spec.id) ? reward : 0,
    }
  }
  function restore(data) {
    if (!data || data.version !== 1 || !data.profile) return defaultProfile()
    const src = data.profile,
      p = defaultProfile()
    const legends = readLegends(src.legends)
    if (legends) p.legends = legends
    if (!cars.slice(0, 3).some((c) => c.id === src.starter)) {
      if (src.starter === null) p.identity = readIdentity(p, src.identity)
      return p
    }
    p.round = number(src.round, 15)
    const project = p.round >= 3 && readProject(src.second)
    if (project) p.second = project
    p.starter = src.starter
    readJourney(p, src.journey)
    // Older saves already have their bays. Only resume an unfinished visit.
    if (p.round > 0 && p.round < 15 && src.handoff === p.round / 3 && p.round % 3 === 0)
      p.handoff = src.handoff
    p.money = number(src.money)
    p.races = number(src.races)
    p.wins = Math.min(p.races, number(src.wins))
    p.medal = p.round === 15 && src.medal === true
    if (['lights', 'rev'].includes(src.greeting)) p.greeting = src.greeting
    p.pro = src.pro === true
    p.seals = Array.from({ length: p.round + Number(p.medal) }, (_, i) => i).filter(
      (i) => Array.isArray(src.seals) && src.seals.includes(i)
    )
    if (p.round >= 6) p.pier = [0, 1].filter((i) => Array.isArray(src.pier) && src.pier.includes(i))
    p.contracts = cups
      .map((_, i) => i)
      .filter((i) => i <= rank(p) && Array.isArray(src.contracts) && src.contracts.includes(i))
    // Keep unplayed legs empty. An old signed contract proves its cash was
    // paid but does not tell us which of the three races earned it.
    if (Array.isArray(src.season)) {
      p.season = p.season.map((_, i) => {
        const leg = src.season[i]
        if (!leg || typeof leg.won !== 'boolean' || i > p.round || i >= p.races) return null
        if (i === p.round && leg.won) return null
        const d = Math.floor(i / 3)
        const won = leg.won || priorWin(p, i)
        const mark = leg.mark === true && p.contracts.includes(d) && (d < 2 || won)
        return { won, mark }
      })
    }
    for (const car of cars) {
      const item = src.garage?.[car.id]
      if (!item || car.division > rank(p)) continue
      if (car.id === 'rookery' && buildStage(p) !== 3) continue
      if (isTrip(car.id) && !p.journey?.[car.id]?.price) continue
      p.garage[car.id] = {
        paint: finishes(p).includes(item.paint) ? item.paint : car.paint,
        ...(item.style ? { style: appearance(item.style) } : {}),
        ...(typeof item.plate === 'string' && /^[A-Z0-9]{1,7}$/.test(item.plate)
          ? { plate: item.plate }
          : {}),
        parts: parts
          .map((x) => x.id)
          .filter((id) => Array.isArray(item.parts) && item.parts.includes(id)),
      }
    }
    if (!p.garage[src.starter]) return defaultProfile()
    p.selected = getCar(src.selected) && p.garage[src.selected] ? src.selected : p.starter
    const underground = readBook(p, src.underground)
    if (underground) p.underground = underground
    for (const [id, item] of Object.entries(p.garage))
      if (item.style && !vinyl(p, item.style.livery, id)) item.style.livery = 0
    p.identity = readIdentity(p, src.identity)
    if (root.Society) p.homecoming = root.Society.restore(p, src.homecoming)
    return p
  }
  const rank = (p) => Math.min(4, Math.floor(p.round / 3))
  const auroraPaint = '#3ad9ff'
  const finishes = (p) => [
    ...paints,
    ...(p.pier.length === 2 ? [auroraPaint] : []),
    ...(standings(p, 4).complete ? [monarchPaint] : []),
  ]
  const palette = (p) => [...new Set([getCar(p.selected).paint, ...finishes(p)])]
  function spec(id, item) {
    const car = getCar(id),
      tune = { ...car.base }
    let rating = car.rating
    for (const part of parts)
      if (item?.parts.includes(part.id)) {
        rating += part.rating
        if (part.id === 'gears') tune.gears = true
        if (part.id === 'brake') tune.trackPads = true
        if (part.id === 'grip') tune.sportTires = true
        for (const [name, v] of Object.entries(part.mod)) tune[name] += v
      }
    return {
      id,
      paint: item?.paint || car.paint,
      plate: item?.plate || id.slice(0, 7).toUpperCase(),
      style: appearance(item?.style),
      rating,
      tune,
    }
  }
  function purchase(p, id) {
    if (id === 'rookery' || isTrip(id)) return false
    const car = getCar(id)
    if (!car || p.garage[id] || p.money < car.price || rank(p) < car.division) return false
    p.money -= car.price
    p.garage[id] = { parts: [], paint: car.paint }
    p.starter ??= id
    p.selected = id
    return true
  }
  function partPrice(p, id) {
    const part = parts.find((x) => x.id === id)
    if (!part) return null
    const d = partnerParts.indexOf(id)
    return d >= 0 && standings(p, d).complete
      ? Math.round((part.price * (100 - discount)) / 100)
      : part.price
  }
  function install(p, id) {
    const price = partPrice(p, id)
    const item = p.garage[p.selected]
    if (price === null || !item || item.parts.includes(id) || p.money < price) return false
    p.money -= price
    item.parts.push(id)
    return true
  }
  // One position per event, including the stock rematch. Pro rivals borrow
  // the player's tune at the grid and never adjust their pace mid-race.
  const ladder = [0, 1, 1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 3, 4, 4, 4]
  const proLadder = [2, 2, 3, 2, 3, 3, 3, 3, 4, 3, 4, 4, 4, 4, 4, 4]
  const requiresWin = (i) => i % 3 === 2 || (i % 3 === 1 && i >= 3) || i >= 9
  const priorWin = (p, i) => i < p.round && (requiresWin(i) || p.seals.includes(i))

  // Heats pay 3/1. The 5/0 deciding race can overturn two second places
  // (7–6), so a driver can always win a cup from the existing final gate.
  // Pre-season saves did not record optional heat results. Share those
  // four points until replay and retain any wins proved by gates or seals.
  function standings(p, d) {
    if (!Number.isInteger(d) || !cups[d]) return null
    const legs = cups[d].rounds.map((_, leg) => {
      const i = d * 3 + leg
      const record = p.season[i]
      const played = !!record || i < p.round
      const won = !!record?.won || priorWin(p, i)
      const legacy = played && !record && !won
      const first = leg === 2 ? 5 : 3
      const second = leg === 2 ? 0 : 1
      const you = !played ? 0 : legacy ? 2 : won ? first : second
      const rival = played ? first + second - you : 0
      return { played, won, you, rival, mark: !!record?.mark, legacy }
    })
    const count = legs.filter((leg) => leg.mark).length
    return {
      you: legs.reduce((sum, leg) => sum + leg.you, 0),
      rival: legs.reduce((sum, leg) => sum + leg.rival, 0),
      legs,
      signed: p.contracts.includes(d),
      count,
      complete: count === legs.length,
      reward: cups[d].reward,
    }
  }
  function career(p, round = p.round) {
    if (!p.starter || !Number.isInteger(round) || round < 0 || round > p.round || round > 15)
      return null
    const d = Math.min(4, Math.floor(round / 3)),
      cup = cups[d],
      leg = round % 3
    const rematch = round === 15,
      id = rematch ? p.starter : p.selected
    const car = spec(id, rematch ? { ...p.garage[id], parts: [] } : p.garage[id])
    const target = rematch ? 0 : cup.rating
    return {
      mode: 'career',
      round,
      cup,
      opponent: rivals[d],
      d,
      leg,
      rematch,
      car,
      target,
      eligible: car.rating >= target && (round !== 14 || id === 'solstice'),
      track: rematch ? 0 : cup.rounds[leg],
      level: (p.pro ? proLadder : ladder)[round],
      pro: p.pro,
      mustWin: p.pro || requiresWin(round),
      final: leg === 2 || rematch,
      title: rematch ? 'First keys' : cup.name + ' · ' + ['Heat 1', 'Heat 2', 'Final'][leg],
    }
  }
  function finish(p, race, result) {
    if (!race || race.mode !== 'career' || race.settled || !result.done) return null
    const current = career(p, race.round)
    if (!current?.eligible || race.car.id !== current.car.id || race.pro !== current.pro)
      return null
    race.settled = true
    const { cup, d, rematch, round, final } = current
    const { won, impacts, links, lane } = result
    const first = round === p.round && (!current.mustWin || won) && (!rematch || !p.medal)
    const trophy = first && final && !rematch
    const payout = Math.round(cup.purse * (won ? 1 : 0.55))
    const bonus = trophy ? cup.purse : 0
    const seal = current.pro && won && !p.seals.includes(round)
    if (seal) {
      p.seals.push(round)
      p.seals.sort((a, b) => a - b)
    }
    const proBonus = seal ? Math.round(cup.purse / 2) : 0
    const dockBonus =
      current.track === 2 &&
      [0, 1].includes(lane) &&
      result.pierTime > 0 &&
      result.pierTime <= hornTarget(current.car) &&
      !p.pier.includes(lane)
        ? 1200
        : 0
    if (dockBonus) {
      p.pier.push(lane)
      p.pier.sort()
    }
    const qualifies =
      !rematch &&
      [
        impacts === 0,
        Number.isSafeInteger(links) && links >= streetChain,
        won && p.garage[p.selected].parts.length > 0,
        won && lane === 0,
        won && p.selected === 'solstice',
      ][d]
    const previous = p.season[round]
    const mark = qualifies && !previous?.mark
    const contract = mark && !p.contracts.includes(d)
    const sponsor = contract ? Math.round(cup.purse * 0.6) : 0
    if (contract) {
      p.contracts.push(d)
      p.contracts.sort()
    }
    if (!rematch) {
      p.season[round] = {
        won: !!(won || previous?.won || priorWin(p, round)),
        mark: !!(mark || previous?.mark),
      }
    }
    if (first && !rematch) p.round++
    if (trophy && d < cups.length - 1) p.handoff = d + 1
    else if (first) delete p.handoff
    if (rematch && won) p.medal = true
    p.races++
    if (won) p.wins++
    const amount = payout + bonus + sponsor + proBonus + dockBonus
    p.money += amount
    const table = standings(p, d)
    return {
      standings: table,
      mark,
      perk: mark && table.complete,
      amount,
      payout,
      sponsor,
      proBonus,
      dockBonus,
      paintUnlocked: !!dockBonus && p.pier.length === 2,
      bonus,
      trophy,
      advanced: first,
      contract,
      money: p.money,
      round,
    }
  }
  // Each invitation is a stock loaner. Targets stay fixed for a given model,
  // including in career where a faster build can actually buy time.
  const shifts = [
    ['tr33z', 'First call', 55, 80, 'Release three boosts', (r) => r.releases >= 3],
    [
      'kestrel',
      'Needle gap',
      54,
      79,
      'Take the Yard and finish clean',
      (r) => r.lane === 1 && !r.impacts,
    ],
    [
      'hammer',
      'Long haul',
      52,
      77,
      'Reach 235 km/h on the Quay',
      (r) => r.lane === 0 && r.branchPeak >= 235,
    ],
    [
      'comet',
      'Switchback',
      51,
      74,
      'Take the Yard and earn a 3× link',
      (r) => r.lane === 1 && r.links >= 3,
    ],
    [
      'vesper',
      'White gloves',
      48,
      70,
      'Take the Quay and finish clean',
      (r) => r.lane === 0 && !r.impacts,
    ],
    ['specter', 'Dock master', 45, 67, 'Beat Rook to the line', (r) => r.won, 2],
    ['solstice', 'Last light', 43, 64, 'Beat Astra to the line', (r) => r.won, 4],
  ].map(([id, title, horn, gold, goal, test, driver]) => ({
    id,
    title,
    horn,
    gold,
    goal,
    test,
    driver,
  }))
  const hornTarget = (car) =>
    shifts.find((s) => s.id === car.id)?.horn ??
    { rookery: 51, tern: 48, relay: 45, meridian: 43 }[car.id]
  function evaluateShift(invite, result) {
    if (!result.done) return 0
    return (
      Number(result.pierTime > 0 && result.pierTime <= invite.horn) |
      (invite.test(result) ? 2 : 0) |
      (result.time > 0 && result.time <= invite.gold ? 4 : 0)
    )
  }
  root.Club = {
    gates,
    legendsSummary,
    finishLegend,
    stamps,
    voltageGoal,
    voltageTargets,
    rep,
    access,
    vinyl,
    sign,
    duel,
    inks,
    identity,
    alias,
    driverName,
    driverTitle,
    driverCar,
    options,
    appearance,
    cars,
    rivals,
    parts,
    paints,
    finishes,
    palette,
    monarchPaint,
    auroraPaint,
    standings,
    partPrice,
    hornTarget,
    shifts,
    evaluateShift,
    pierStation: 2650,
    tracks,
    levels,
    cups,
    cash,
    getCar,
    defaultProfile,
    restore,
    rank,
    spec,
    purchase,
    buildStage,
    discover,
    recordProject,
    takeKeys,
    trips,
    isTrip,
    raceNightCar,
    hasAccess,
    stops,
    openTrip,
    recordTrip,
    buyTrip,
    install,
    career,
    finish,
  }
})(typeof window === 'undefined' ? globalThis : window)
