import { clubhouse } from '@/lib/midnight'

export const chambers = {
  observatory: 'The Sleeping Observatory',
  glasshouse: 'The Curious Glasshouse',
  tide: 'The Tidal Engine',
  kiln: 'The Ember Kiln',
  orrery: 'The Violet Orrery',
  garden: 'The Quiet Sky Garden',
}
export type Chamber = keyof typeof chambers
const drivers = 'treehouse:midnight:drivers:v1:'
const starters = {
  tr33z: { name: 'TR33Z', engraving: 'TR33Z', paint: '#ff5827' },
  kestrel: { name: 'Kestrel', engraving: 'KESTREL', paint: '#bee948' },
  hammer: { name: 'Hammerhead', engraving: 'HAMMER', paint: '#dc3850' },
}
const inks = ['#ff794b', '#e0ff64', '#65edff', '#ffca68', '#bc9cff', '#ff83ae']
export type ClubKeys = {
  driver?: { name: string; color: string; number: string }
  starter?: { name: string; engraving: string; paint: string; medal: boolean; final: boolean }
}

// Only expose the public face of the active license and the original key.
// The game owns restoration, including the wallet and every car purchase.
function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}
function license(identity: unknown, index: number) {
  if (!record(identity) || typeof identity.name !== 'string') return
  const name = identity.name.normalize('NFC').trim().replace(/ +/g, ' ')
  if (name && (name.length > 16 || !/^[\p{L}\p{N}][\p{L}\p{M}\p{N} _-]*$/u.test(name))) return
  const slot = '0' + (index + 1)
  const { number, color } = identity
  return {
    name: name || 'Driver ' + slot,
    number: typeof number === 'string' && /^(?!00)\d{2}$/.test(number) ? number : slot,
    color: typeof color === 'string' && inks.includes(color) ? color : inks[index],
  }
}
function readKeys(read: (key: string) => unknown): ClubKeys {
  const active = read(drivers + 'slot')
  const index = active === 1 || active === 2 ? active : 0
  const save = read(drivers + index)
  if (!record(save) || !record(save.profile)) return {}
  const project = save.profile.second
  const journey = save.profile.journey
  const underground = save.profile.underground
  const legends = save.profile.legends
  const builds = save.profile.builds
  if (builds !== undefined || legends !== undefined) {
    if (builds !== undefined) {
      if (
        save.version !== 6 ||
        !record(builds) ||
        builds.version !== 1 ||
        !record(builds.levels) ||
        (builds.proven !== undefined && !Array.isArray(builds.proven))
      )
        return {}
    } else if (save.version !== 5) return {}
    if (legends !== undefined && (!record(legends) || legends.version !== 1)) return {}
    if (underground !== undefined && (!record(underground) || underground.version !== 1)) return {}
  } else if (underground !== undefined) {
    if (save.version !== 4 || !record(underground) || underground.version !== 1) return {}
  } else if (
    save.version !== 1 &&
    !(save.version === 2 && record(project) && project.version === 1) &&
    !(save.version === 3 && record(journey) && journey.version === 1)
  )
    return {}
  const { identity, starter, round, garage, medal } = save.profile
  const driver = license(identity, index)
  if (starter === null) return { driver }
  if (
    typeof starter !== 'string' ||
    !Object.hasOwn(starters, starter) ||
    !record(garage) ||
    typeof round !== 'number' ||
    !Number.isInteger(round) ||
    round < 0 ||
    round > 15
  )
    return {}
  const car = garage[starter]
  if (!record(car)) return {}
  const model = starters[starter as keyof typeof starters]
  return {
    driver,
    starter: {
      ...model,
      paint:
        typeof car.paint === 'string' && /^#[0-9a-f]{6}$/i.test(car.paint)
          ? car.paint
          : model.paint,
      final: round === 15,
      medal: round === 15 && medal === true,
    },
  }
}

export type Keepsakes = {
  morrow: boolean
  lights: boolean
  vista: Chamber | null
  blocked: boolean
  keys: ClubKeys
}
export const empty: Keepsakes = {
  morrow: false,
  lights: false,
  vista: null,
  blocked: false,
  keys: {},
}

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
  const keys = clubhouse ? readKeys(read) : {}
  return { morrow: story.done === true && story.phase === 3, lights, vista: last, blocked, keys }
}
