// A HUD observer only. The traffic simulation owns contacts and clean passes.
;(function (root) {
  'use strict'
  const P = root.Pass
  const deck = P.line(P.rejoin, 1)
  const across = (car) => car.x + (P.divided(car.s) ? (car.lane ? deck : -deck) : 0)

  function create() {
    // Commuters retain their slot for the entire race, even during live rewinds.
    const closest = []
    const retired = new Set()
    let lastTick = -1,
      passes = 0,
      hits = 0

    function observe(p, field, tick) {
      if (!field?.cars?.length || p.done || tick <= lastTick) return null
      // A reconnect can skip the entire encounter. Never reward a stale sample.
      if (tick - lastTick > 0.2 / P.dt) closest.length = 0
      lastTick = tick
      const live = p.liveSeen != null
      const clean = live && p.livePasses > passes && p.liveHits === hits
      if (live) {
        passes = p.livePasses
        hits = p.liveHits
      }
      let result = null
      for (let i = 0; i < field.cars.length; i++) {
        const car = field.cars[i]
        const gap = p.s - car.s
        const best = closest[i]
        if ((!best && Math.abs(gap) > 6) || retired.has(i)) continue
        if (car.done || (p.lane !== car.lane && P.divided(p.s) && P.divided(car.s))) {
          closest[i] = null
          continue
        }
        // Race Night's 53-bit mask covers hits AND passes. Only the clean
        // counter distinguishes a pass, and JS bitwise operators lose high slots.
        const resolved = live ? Math.floor(p.liveSeen / 2 ** i) % 2 : car.hit || car.passed
        if (resolved) {
          retired.add(i)
          closest[i] = null
          if (
            best &&
            (live ? clean : car.passed && !car.hit) &&
            gap >= 4.7 &&
            (!result || best.clearance < result.clearance)
          )
            result = best
          continue
        }
        if (Math.abs(gap) > 6) {
          closest[i] = null
          continue
        }
        // Match traffic.js contact dimensions during the actual overlap.
        // Looking only at the exit would count a late cut across the bumper.
        if (Math.abs(gap) * P.path(p.s, p.lane).scale >= 4.7) continue
        const dx = across(car) - across(p)
        const clearance = Math.abs(dx) - (2.35 + 0.3 * p.drift)
        if (clearance <= 0 || p.speed <= car.speed) {
          closest[i] = null
        } else if (clearance <= 0.65 && (!best || clearance < best.clearance)) {
          closest[i] = { clearance, drift: p.drift > 0.38, side: Math.sign(dx) }
        }
      }
      return result
    }
    return { observe }
  }
  root.ClosePass = { create }
})(typeof window === 'undefined' ? globalThis : window)
