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
  const keys = ['id', 'name', 'number', 'paint', 'plate', 'style', 'parts']
  const object = (x) => !!x && typeof x === 'object' && !Array.isArray(x)
  function read(input) {
    if (
      !object(input) ||
      Object.keys(input).length !== keys.length ||
      !keys.every((key) => Object.hasOwn(input, key))
    )
      return null
    const { id, number, paint, plate, style, parts } = input
    const model = club.getCar(id)
    const name = club.alias(input.name)
    if (
      !model ||
      club.isUsed(id) ||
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
    return { id, name, number, paint, plate, style: colors, parts: fitted }
  }

  // Curate fields at the source, even for an imported save. No profile,
  // wallet, other car, career result or recording is attached to an entry.
  function from(profile, slot, id) {
    const item = profile.garage[id]
    if (!item || !club.raceNightCar(id, true)) return null
    const { paint, plate, style } = club.spec(id, item)
    return read({
      id,
      paint,
      plate,
      style,
      parts: item.parts,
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
    // Offline Underground duels only. Online admission uses raceNightCar.
    velt: [60.9, 74, 1.13, 1.1, 1.12],
    pax: [60.8, 73.9, 1.14, 1.12, 1.1],
    strata: [61, 74, 1.13, 1.08, 1.11],
    caldera: [61.1, 74.2, 1.125, 1.07, 1.09],
    kite: [60.8, 73.6, 1.12, 1.15, 1.14],
  }
  function car(id, kit, rule) {
    const parts = rule === 'tuned' && kit?.id === id ? kit.parts : []
    const result = club.spec(id, kit && { ...kit, parts })
    if (kit) result.style.number = kit.number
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
  root.CrewKit = { seats, read, from, car, driver }
})(typeof window === 'undefined' ? globalThis : window)
