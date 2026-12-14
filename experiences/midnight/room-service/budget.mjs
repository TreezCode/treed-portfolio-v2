// Amounts in memory use one incoming frame = 1/20 of an estimated DO request.
// One coordinator, one UTC counter row. No driver, address, invitation or room IDs.
const dayMs = 86400000
const perUnit = 20
const publicLimit = 2
const publicBudget = 40000
const roomCeiling = 70000 // leave room for other services, owner hosting and recovery
const openingHold = 12500
const block = 100 * perUnit
const freshDay = (day) => ({
  day,
  total: 0,
  used: 0,
  frames: 0,
  activeMs: 0,
  opened: 0,
  denied: 0,
})

export function raceBudget({ sql, clock = Date.now, enabled = true } = {}) {
  sql?.exec(
    'CREATE TABLE IF NOT EXISTS clubhouse_meter (id INTEGER PRIMARY KEY, summary TEXT NOT NULL)'
  )
  const saved = sql?.exec('SELECT summary FROM clubhouse_meter WHERE id = 1').toArray()[0]
  const initial = saved && JSON.parse(saved.summary)
  let paused = initial?.paused ?? false
  let usage = initial?.usage ?? freshDay(Math.floor(clock() / dayMs))
  let last = clock(),
    lastWrite = last
  let prepaid = usage.total,
    prepaidPublic = usage.used
  const holds = new Map()
  const units = (frames) => Math.ceil(frames / perUnit)
  function held(except) {
    let result = 0
    for (const [room, amount] of holds) if (room !== except) result += amount
    return result
  }
  // Prepay a small block in SQLite. An isolated restart can conservatively
  // overcount the last block, but never gives a host a fresh daily allowance.
  function save(exact = false) {
    if (!sql) return
    const up = (n) => (exact ? n : Math.ceil(n / block) * block)
    prepaid = up(usage.total)
    prepaidPublic = up(usage.used)
    const summary = JSON.stringify({
      paused,
      usage: { ...usage, total: prepaid, used: prepaidPublic },
    })
    sql.exec('INSERT OR REPLACE INTO clubhouse_meter (id, summary) VALUES (1, ?)', summary)
    lastWrite = last
  }
  function advance(active = false) {
    const now = clock()
    const day = Math.floor(now / dayMs)
    if (day > usage.day) {
      usage = freshDay(day)
      last = day * dayMs
      save(true)
    }
    if (active) usage.activeMs += Math.max(0, now - last)
    last = now
    if (active && now - lastWrite >= 30000) save()
  }
  function creditRoom(amount, room) {
    if (room?.isPublic) {
      usage.used += amount
      if (holds.has(room)) holds.set(room, Math.max(0, holds.get(room) - amount))
    }
  }
  function charge(amount, room) {
    usage.total += amount
    if (amount === 1) usage.frames++
    creditRoom(amount, room)
    if (usage.total > prepaid || usage.used > prepaidPublic) save()
  }
  function fits(cost, room) {
    const other = held(room)
    return (
      usage.used + other + cost <= publicBudget * perUnit &&
      usage.total + other + cost <= roomCeiling * perUnit
    )
  }
  function admit(room) {
    const reason =
      !enabled || paused
        ? 'paused'
        : holds.size >= publicLimit
          ? 'capacity'
          : !fits(openingHold * perUnit)
            ? 'budget'
            : ''
    if (reason) {
      usage.denied++
      return reason
    }
    holds.set(room, openingHold * perUnit)
    return ''
  }
  function reserve(room, drivers, rounds) {
    // Four minutes plus countdown per race, 40 messages/s and burst
    // allowance per seat, with margin for lobby votes and reconnections.
    const required = drivers * rounds * 12000 + 2000
    if (!holds.has(room)) return false
    if (holds.get(room) < required && !fits(required, room)) return false
    holds.set(room, required)
    return true
  }
  return {
    advance,
    charge,
    admit,
    reserve,
    attribute(room, requests) {
      creditRoom(requests * perUnit + 1, room)
      if (usage.used > prepaidPublic) save()
    },
    started() {
      usage.opened++
      save()
    },
    release(room) {
      holds.delete(room)
    },
    finished(room) {
      if (holds.has(room)) holds.set(room, Math.min(holds.get(room), 300 * perUnit))
    },
    exhausted(room) {
      return !holds.get(room) && !fits(perUnit, room)
    },
    flush() {
      save(true)
    },
    control(action, counts) {
      if (action === 'pause' || action === 'resume') {
        paused = action === 'pause'
      }
      // A quiet dashboard may wake a new isolate on every refresh. Persist
      // the actual count so each read costs one unit, never a full block.
      save(true)
      return {
        ...counts,
        now: last,
        resetsAt: (usage.day + 1) * dayMs,
        enabled,
        paused,
        budgetBlocked: !fits(openingHold * perUnit),
        openingHold,
        roomCeiling,
        publicLimit,
        limit: publicBudget,
        used: units(usage.used),
        reserved: units(held()),
        total: units(usage.total),
        frames: usage.frames,
        opened: usage.opened,
        denied: usage.denied,
        activeSeconds: Math.floor(usage.activeMs / 1000),
      }
    },
  }
}
