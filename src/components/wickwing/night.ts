import type { Point } from './flight'

// The date selects the scenery and the layout. Versioned URLs keep an old
// challenge playable on a later day, even if a new generator ships.
export const nightLength = 60
export const nightWidth = 960
export const nightStorage = 'wickwing:daily:v1'
export type NightMark = { score: number; lit: number }
export type NightRecords = Record<string, NightMark>
export type Challenge = { key: string; score: number | null }
type Group = { time: number; positions: Point[] }
export type NightCourse = {
  key: string
  duration: number
  width: number
  art: number
  seed: number
  lamps: Point[]
  bonus: number
  groups: Group[]
}

export function todayKey(now = new Date()) {
  return 'v1-' + now.toISOString().slice(0, 10)
}
export function nightDate(key: string) {
  const date = new Date(key.slice(3) + 'T00:00:00Z')
  return date.toLocaleDateString('en-US', {
    timeZone: 'UTC',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}
function isKey(key: string | null): key is string {
  if (!key || !/^v1-\d{4}-\d{2}-\d{2}$/.test(key)) return false
  const d = new Date(key.slice(3) + 'T00:00:00Z')
  return Number.isFinite(+d) && todayKey(d) === key
}
function validScore(n: number) {
  return Number.isInteger(n) && n >= 0 && n <= 30000 && n % 50 === 0
}
export function parseChallenge(query: string): Challenge | null {
  const params = new URLSearchParams(query)
  const key = params.get('flight')
  if (!isKey(key)) return null
  const raw = params.get('score')
  const score = raw && /^\d{1,5}$/.test(raw) && validScore(+raw) ? +raw : null
  return { key, score }
}
export function challengePath(key: string, score: number) {
  return '/play/wickwing?flight=' + key + '&score=' + score
}
export function nightRecords(raw: string | null): NightRecords {
  const result: NightRecords = {}
  try {
    for (const [key, m] of Object.entries<NightMark>(JSON.parse(raw || '{}'))) {
      if (
        isKey(key) &&
        m &&
        validScore(m.score) &&
        Number.isInteger(m.lit) &&
        m.lit >= 0 &&
        m.lit * 450 <= m.score
      )
        result[key] = { lit: m.lit, score: m.score }
    }
  } catch {
    /* A new flight is always available. */
  }
  return result
}
export function saveBest(records: NightRecords, key: string, mark: NightMark): NightRecords {
  const old = records[key]
  return old && (old.score > mark.score || (old.score === mark.score && old.lit >= mark.lit))
    ? records
    : { ...records, [key]: mark }
}

export function nightCourse(key: string): NightCourse {
  if (!isKey(key)) throw new Error('Invalid Night Flight date')
  let seed = 2166136261
  for (const ch of key) seed = Math.imul(seed ^ ch.charCodeAt(0), 16777619) >>> 0
  const random = () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const art = Math.floor(random() * 3)
  const lamps = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ].map(([right, bottom]) => {
    const x = 141 + random() * 146,
      y = 121 + random() * 82
    return { x: right ? nightWidth - x : x, y: bottom ? 640 - y : y }
  })
  const bonus = Math.floor(random() * 4)
  const groups: Group[] = []
  // The opening arc leads to the double lantern. The other clusters arrive on
  // a schedule independent of who collected what and how quickly.
  const lamp = lamps[bonus]
  const first = Array.from({ length: 5 }, (_, i) => {
    const f = 0.18 + 0.14 * i
    return {
      x: 450 + (lamp.x - 450) * f,
      y: 332 + (lamp.y - 332) * f + Math.sin(i * 0.77) * (lamp.y < 320 ? 34 : -34),
    }
  })
  groups.push({ time: 0, positions: first })
  for (let i = -2; i <= 42; i++) {
    const time = Math.max(0, 1.4 * i)
    let x = 0,
      y = 0
    for (let attempt = 0; attempt < 36; attempt++) {
      x = 100 + random() * 760
      y = 100 + random() * 440
      if (
        lamps.every((p) => Math.hypot(p.x - x, p.y - y) > 127) &&
        groups.slice(-5).every((g) => g.positions.every((p) => Math.hypot(p.x - x, p.y - y) > 104))
      )
        break
    }
    const angle = random() * 2 * Math.PI
    groups.push({
      time,
      positions: [-1, 0, 1].map((i) => ({
        x: x + i * Math.cos(angle + 0.4 * i) * 40,
        y: y + i * Math.sin(angle + 0.4 * i) * 40,
      })),
    })
  }
  return { key, art, seed, lamps, groups, bonus, duration: nightLength, width: nightWidth }
}
