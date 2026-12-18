// Deterministic controls compare all builds on the same test roads.
import '../../drive.js'
import { digitalDriver } from '../../digital-driver.mjs'
import { cars, courses, driver, stageNames } from './setups.mjs'
import assert from 'node:assert/strict'
const scores = []
for (const road of courses) {
  Pass.selectTrack(road.id)
  for (const drift of [true, false]) {
    for (const [id, car] of cars.entries())
      for (let stage = 0; stage < 4; stage++) {
        const p = driver(id, stage)
        const steer = digitalDriver(1.2, { drift })
        let vMax = 0
        while (p.s < road.length && p.time < 100) {
          const z = p.s
          Pass.step(p, steer(p))
          vMax = Math.max(vMax, p.speed)
          if (p.s >= road.length) p.time -= (Pass.dt * (p.s - road.length)) / (p.s - z)
        }
        assert.ok(p.s >= road.length)
        scores.push({
          road: road.name,
          style: drift ? 'Chain' : 'Grip',
          car: car.label,
          build: stageNames[stage],
          time: +p.time.toFixed(2),
          peak: Math.round(vMax * 3.6),
          impacts: p.impacts,
        })
      }
  }
}
console.log(JSON.stringify(scores, null, 2))
