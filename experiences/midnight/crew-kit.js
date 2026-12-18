// The only part of a local garage that can cross the race connection.
// Both the browser and referee build the vehicle from the same catalog.
;(function (root) {
  'use strict'
  const club = root.Club
  const seats = [
    { name: 'Ion', paint: '#42e0ff' },
    { name: 'Nova', paint: '#ff663d' },
    { name: 'Luna', paint: '#d995ff' },
    { name: 'Volt', paint: '#dcff5e' },
  ]
  const limits = Object.freeze([0, 160, 210, 260])
  const level = (kit, key) => kit?.levels?.[key] ?? (kit?.parts?.includes(key) ? 1 : 0)
  const keys = ['id', 'name', 'number', 'paint', 'plate', 'style', 'parts']
  const object = (x) => !!x && typeof x === 'object' && !Array.isArray(x)
  function read(input) {
    if (
      !object(input) ||
      Object.keys(input).length !== keys.length + Number(Object.hasOwn(input, 'levels')) ||
      !keys.every((key) => Object.hasOwn(input, key))
    )
      return null
    const { id, number, paint, plate, style, parts } = input
    const model = club.getCar(id)
    const name = club.alias(input.name)
    if (
      !model ||
      !name ||
      typeof number !== 'string' ||
      !/^(?:0[1-9]|[1-9]\d)$/.test(number) ||
      typeof plate !== 'string' ||
      !/^[A-Z0-9]{1,7}$/.test(plate) ||
      ![model.paint, ...club.paints, club.auroraPaint, club.monarchPaint].includes(paint) ||
      !object(style) ||
      !Array.isArray(parts) ||
      parts.length > club.parts.length
    )
      return null
    const colors = club.appearance(style)
    if (Object.keys(style).some((k) => !Object.hasOwn(colors, k) || style[k] !== colors[k]))
      return null
    const fitted = club.parts.map((part) => part.id).filter((part) => parts.includes(part))
    if (fitted.length !== parts.length) return null
    const kit = { id, name, number, paint, plate, style: colors, parts: fitted }
    // The garage is local. A room verifies a possible build, not ownership.
    // Only the six part IDs cross the wire. Derive stats and ratings here.
    if (Object.hasOwn(input, 'levels')) {
      const levels = input.levels
      if (!object(levels) || !Object.keys(levels).length) return null
      const allowed = {}
      for (const part of club.buildParts) {
        const key = part.id
        if (!Object.hasOwn(levels, key)) continue
        const n = levels[key]
        if (!Number.isInteger(n) || n < 1 || n > 3) return null
        if (club.parts.includes(part) && (n === 1 || !fitted.includes(key))) return null
        allowed[key] = n
      }
      if (Object.keys(allowed).length !== Object.keys(levels).length) return null
      kit.levels = allowed
    }
    return kit
  }

  // Curate fields at the source, even for an imported save. No profile,
  // wallet, other car, career result or recording is attached to an entry.
  function from(profile, slot, id, street = false) {
    const item = profile.garage[id]
    if (!item || !club.raceNightCar(id, true, street)) return null
    const levels = street && profile.builds?.levels?.[id]
    const { paint, plate, style } = club.spec(id, item)
    return read({
      id,
      paint,
      plate,
      style: club.appearance(style),
      parts: item.parts,
      ...(levels ? { levels } : {}),
      name: club.driverName(profile, slot),
      number: profile.identity?.number || '0' + (slot + 1),
    })
  }

  // Fixed Race Night setups at Vesper pace. Keep each chassis' steering,
  // gearbox, rear slip and aero. The Meridian's floor adds grip at speed,
  // while the Tern trades some top end for its quick changes of direction.
  // Compare full runs in both grid slots with playtest/race-balance.mjs.
  // Entries are cruise and boost limits (m/s), power, grip and brake force.
  const balanced = {
    tr33z: [61, 74, 1.13, 1.08, 1.12],
    kestrel: [60.8, 73.6, 1.13, 1.1, 1.14],
    hammer: [61.1, 74.1, 1.16, 1.055, 1.1],
    comet: [61, 73.8, 1.12, 1.095, 1.13],
    vesper: [61.1, 74.1, 1.125, 1.08, 1.12],
    specter: [61, 74, 1.145, 1.075, 1.12],
    solstice: [61, 74.5, 1.115, 1.08, 1.11],
    rookery: [61, 74.2, 1.145, 1.075, 1.12],
    tern: [60.9, 73.5, 1.13, 1.1, 1.12],
    relay: [61.1, 74, 1.125, 1.08, 1.12],
    meridian: [61.1, 73.6, 1.135, 1.03, 1.13],
    // The five used cars share these normalized setups with Underground.
    velt: [60.9, 74, 1.135, 1.085, 1.115],
    pax: [60.8, 73.7, 1.125, 1.093, 1.1],
    strata: [61, 74, 1.13, 1.08, 1.11],
    caldera: [61.1, 74.05, 1.125, 1.082, 1.125],
    kite: [60.85, 73.65, 1.125, 1.097, 1.14],
  }
  function car(id, kit, rule) {
    const personal = kit?.id === id
    // A matched race can assign a different model. Keep its driver colors,
    // but never transfer power, gearing, aero or a custom stage to a loaner.
    const result =
      rule === 'tuned' && personal && kit.levels
        ? club.builtSpec({
            selected: id,
            garage: { [id]: kit },
            builds: { levels: { [id]: kit.levels } },
          })
        : club.spec(id, kit && { ...kit, parts: rule === 'tuned' && personal ? kit.parts : [] })
    if (kit) {
      result.style.number = kit.number
      if (personal && club.isUsed(id)) {
        const stage = Math.max(...club.buildParts.map((part) => level(kit, part.id)))
        if (stage) result.style.stage = stage
      }
    }
    if (rule === 'balanced') {
      const [cruise, top, power, grip, braking] = balanced[id]
      Object.assign(result.tune, { cruise, top, power, grip, braking })
      result.rating = 171
    }
    return result
  }
  function driver(index, id, kit, rule) {
    const model = car(id, kit, rule)
    const seat = seats[index]
    return {
      ...model,
      index,
      name: kit?.name || seat.name,
      number: kit?.number || null,
      paint: kit?.paint || seat.paint,
      plate: kit?.plate || seat.name.toUpperCase(),
    }
  }
  root.CrewKit = { seats, limits, level, read, from, car, driver }
})(typeof window === 'undefined' ? globalThis : window)
