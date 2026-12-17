// The controller is limited to keyboard controls and changes its decision
// every 100 ms. It never reads the other car or writes a driving property.
export function digitalDriver(late, { route = 1, drift = true, releaseAt = 0.32 } = {}) {
  let ticks = 0
  let input = { throttle: true }
  return (p) => {
    if (ticks++ % 12 || p.time === 0) return input
    const { s, speed: v } = p
    const lane = s < Pass.commit ? route : p.lane
    const turn = Pass.path(s + v * 0.22, lane)
    const next = Pass.path(s + v * 0.73, lane)
    const fork =
      (s >= Pass.split - 210 && s <= Pass.commit + 60) ||
      (s >= Pass.rejoin - 58 && s < Pass.join + 36)
    const arc = Pass.clamp(turn.k * 130, -1.6, 1.6) - Pass.clamp(next.k * 60, -1, 1)
    const swing = drift ? 2 * Math.sin(s * 0.11) : 0
    const target = fork
      ? Pass.target(p, lane)
      : Pass.clamp(arc + swing, -turn.w + 2.2, turn.w - 2.2)
    const force = Pass.clamp((turn.k * v * v * 0.405) / p.tune.grip, -18, 18)
    const steer = force / (9 + v * 0.09 + 6 * p.drift) + (target - p.x) * 0.34 - p.slide * 0.092
    const brake = v > Pass.braking(p, lane) + late
    input = {
      throttle: true,
      brake,
      steering: Math.abs(steer) > (fork ? 0.23 : 0.17) ? Math.sign(steer) : 0,
      drift: drift && !(Pass.track === 1 && brake) && !fork && p.heat < releaseAt,
    }
    return input
  }
}
