import { digitalDriver } from './digital-driver.mjs'
// The normal digital driver sees corners and forks. Let it also steer
// towards visible gates within 97 m, once per 100 ms. No state edits.
export function wayPilot(
  race,
  {
    late = 5,
    route = race.chapter === 'relay' ? 0 : 1,
    drift = true,
    releaseAt = 0.32,
    aim = true,
  } = {}
) {
  const normal = digitalDriver(late, { route, drift, releaseAt })
  let tick = 0,
    input
  return (p) => {
    const on = normal(p)
    if (tick++ % 12 && input) return input
    input = on
    const tag = aim && race.gates?.find(([s]) => s >= p.s && s < p.s + 97)
    if (!tag) return on
    const k = Pass.path(p.s + 0.22 * p.speed).k
    const force = Pass.clamp((k * p.speed ** 2 * 0.405) / p.tune.grip, -18, 18)
    const target = tag[1] + 0.9 * Math.sin(p.s * 0.11)
    const steer =
      force / (9 + p.speed * 0.09 + 6 * p.drift) + (target - p.x) * 0.33 - p.slide * 0.092
    input = { ...on, steering: Math.abs(steer) > 0.13 ? Math.sign(steer) : 0 }
    return input
  }
}
