export const chambers = {
  observatory: 'The Sleeping Observatory',
  glasshouse: 'The Curious Glasshouse',
  tide: 'The Tidal Engine',
  kiln: 'The Ember Kiln',
  orrery: 'The Violet Orrery',
  garden: 'The Quiet Sky Garden',
}
export type Chamber = keyof typeof chambers
export type Keepsakes = {
  morrow: boolean
  lights: boolean
  vista: Chamber | null
  blocked: boolean
}
export const empty: Keepsakes = { morrow: false, lights: false, vista: null, blocked: false }

// Read only the achievements the room paints. Never open or overwrite a save here.
export function readShelf(): Keepsakes {
  let blocked = false
  function read(key: string) {
    let raw
    try {
      raw = window.localStorage.getItem(key)
    } catch {
      blocked = true
    }
    if (!raw || raw.length > 200000) return {}
    try {
      return JSON.parse(raw) ?? {}
    } catch {
      return {}
    }
  }
  const story = read('rooftail:afterlight:v1')
  const jar = read('wickwing:records:v1')
  const daily = read('wickwing:daily:v1')
  const journey = read('portal-keeper:journey:v1')
  const old = read('portal-keeper:observatory:v1')
  const rooms = (Object.keys(chambers) as Chamber[]).filter((id) => {
    if (id === 'observatory')
      return journey.observatoryComplete === true || old.state?.entered === true
    const best = journey.rooms?.[id]?.best
    return Number.isInteger(best) && best > 0
  })
  const lights =
    Object.keys(jar).some((key) => Number.isInteger(jar[key]?.stars) && jar[key].stars > 0) ||
    Object.keys(daily).some((key) => Number.isInteger(daily[key]?.lit) && daily[key].lit > 0)
  const last =
    rooms.find((id) => id === journey.last) ||
    rooms.find((id) => id === journey.active) ||
    rooms.at(-1) ||
    null
  return { morrow: story.done === true && story.phase === 3, lights, vista: last, blocked }
}
