// Per-tab navigation memory. Never write to a game's save or copy its contents.
import type { Keepsakes } from '@/app/arcade/keepsakes'

const originKey = 'treehouse:origin'
const gameKey = 'treehouse:cabinet'
const flashKey = 'treehouse:two-flashes'
const exitKey = 'treehouse:exit'

export type Arrival = { game: number; earned: boolean; headlights: boolean }
export const freshVisit: Arrival = { game: -1, earned: false, headlights: false }

export function rememberEntrance() {
  try {
    sessionStorage.removeItem(gameKey)
    sessionStorage.removeItem(flashKey)
    sessionStorage.setItem(originKey, JSON.stringify({ path: location.pathname, y: scrollY }))
  } catch {
    /* Navigation also works with storage disabled. */
  }
}
export function entrance() {
  try {
    const value = JSON.parse(sessionStorage.getItem(originKey) || 'null')
    if (value && Number.isFinite(value.y) && (value.path === '/' || value.path === '/playground')) {
      return { path: value.path as string, y: value.y as number }
    }
  } catch {
    /* Use the ordinary portfolio link. */
  }
  return { path: '/', y: 0 }
}
export function leaveArcade() {
  try {
    sessionStorage.setItem(exitKey, JSON.stringify(entrance()))
    sessionStorage.removeItem(originKey)
    sessionStorage.removeItem(gameKey)
  } catch {
    /* Optional scroll restoration. */
  }
}
export function restoreEntrance() {
  try {
    const exit = sessionStorage.getItem(exitKey)
    if (!exit) return
    sessionStorage.removeItem(exitKey)
    const { path, y } = JSON.parse(exit)
    if (path !== location.pathname || !Number.isFinite(y) || y < 1) return
    window.scrollTo({ top: y, behavior: 'instant' })
    const candidates = document.querySelectorAll<HTMLAnchorElement>('a[href="/arcade"]')
    for (const link of candidates) {
      const rect = link.getBoundingClientRect()
      if (rect.top > 0 && rect.bottom < innerHeight) {
        link.focus({ preventScroll: true })
        break
      }
    }
  } catch {
    /* An ordinary link remains usable. */
  }
}

function souvenir(shelf: Keepsakes, i: number) {
  return [
    shelf.morrow,
    shelf.lights,
    shelf.vista,
    shelf.keys.starter && shelf.keys.starter.name + (shelf.keys.starter.medal ? '+' : ''),
  ][i]
}
export function rememberCabinet(game: number, shelf: Keepsakes) {
  try {
    sessionStorage.setItem(gameKey, JSON.stringify({ game, before: souvenir(shelf, game) }))
    sessionStorage.removeItem(flashKey)
  } catch {
    /* Never gate a game on storage. */
  }
}
export function comeHome(shelf: Keepsakes, count: number): Arrival {
  try {
    const trip = JSON.parse(sessionStorage.getItem(gameKey) || 'null')
    const flash = sessionStorage.getItem(flashKey) === '1'
    sessionStorage.removeItem(gameKey)
    sessionStorage.removeItem(flashKey)
    const game = trip?.game ?? (flash ? 3 : -1)
    if (Number.isInteger(game) && game >= 0 && game < count) {
      const after = souvenir(shelf, game)
      return { game, earned: !!after && after !== trip?.before, headlights: game === 3 && flash }
    }
  } catch {
    /* A fresh arrival has no saved viewpoint. */
  }
  return freshVisit
}
