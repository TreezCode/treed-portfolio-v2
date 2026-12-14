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
    if (!item || !club.getCar(id)) return null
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

  function car(id, kit, rule) {
    if (!kit) return club.spec(id)
    const parts = rule === 'tuned' && kit.id === id ? kit.parts : []
    const result = club.spec(id, { ...kit, parts })
    result.style.number = kit.number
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
