// Use the same controller for every test. These are comparisons, not lap records.
import '../drive.js'
import '../club.js'
import { digitalDriver } from '../digital-driver.mjs'
import assert from 'node:assert/strict'

function run(id, stage, track, { short = false, drift = true, route = 1, build } = {}) {
  Pass.selectTrack(track)
  const car = build || Club.projectSpec(id, stage)
  const p = { ...Pass.spawn(), x: 0, tune: car.tune }
  const controller = digitalDriver(1.2, { route, drift })
  const length = short ? (track === 2 ? 1000 : 1460) : Pass.finish
  let peak = 0
  while (p.s < length && p.time < 180 && !p.done) {
    const before = p.s
    Pass.step(p, controller(p))
    peak = Math.max(peak, p.speed)
    if (p.s >= length) p.time -= (Pass.dt * (p.s - length)) / (p.s - before)
  }
  assert.ok(p.s >= length - 0.01)
  return {
    id,
    stage,
    track,
    time: +p.time.toFixed(3),
    hits: p.impacts,
    peak: Math.round(peak * 3.6),
    rating: car.rating,
  }
}

const rows = []
for (const { id } of Club.roster) {
  for (const track of [2, 1]) {
    const runs = [0, 1, 2, 3].map((stage) => run(id, stage, track, { short: true }))
    const target = Club.worksTarget(id, track)
    assert.ok(!runs[2].hits && runs[2].time < target, id + ' needs a reachable Works target')
    assert.ok(runs[0].time > target, id + ' clears Works stock')
    rows.push({ id, track, target, runs })
  }
}
// Compare a fixed total outlay. Start with a complete Stage II where possible,
// then choose either power or cornering first. No sponsor rebates or resale.
if (process.argv.includes('--budget')) {
  const results = []
  for (const { id } of [...Club.usedCars, Club.getCar('solstice'), Club.getCar('tr33z')]) {
    for (const plan of ['power', 'corners']) {
      const p = Club.defaultProfile()
      Club.purchase(p, 'tr33z')
      p.money = 48000
      p.round = 12
      if (id === 'tr33z') p.money -= Club.getCar(id).price
      else assert.ok(Club.purchase(p, id))
      const parts =
        plan === 'power'
          ? ['turbo', 'engine', 'gears', 'suspension', 'grip', 'brake']
          : ['grip', 'brake', 'suspension', 'gears', 'engine', 'turbo']
      for (let n = 1; n <= 2; n++) for (const part of parts) Club.fitUpgrade(p, part)
      if (!Club.buildCost(p, id, 2)) {
        const runTime = rows.find((row) => row.id === id && row.track === 2).runs[2]
        assert.ok(Club.certify(p, id, 2, runTime.time, runTime.hits))
        for (const part of parts) Club.fitUpgrade(p, part)
      }
      const build = Club.builtSpec(p)
      const laps = Club.tracks.map((_, track) => {
        const attempts = [0, 1].flatMap((route) =>
          [false, true].map((drift) => run(id, build.stage, track, { route, drift, build }))
        )
        return Math.min(...attempts.filter((a) => !a.hits).map((a) => a.time))
      })
      assert.ok(laps.every(Number.isFinite))
      results.push({
        id,
        plan,
        spent: 48000 - p.money,
        parts: Object.fromEntries(parts.map((part) => [part, Club.partLevel(p, id, part)])),
        laps,
      })
    }
  }
  console.log(JSON.stringify(results))
} else if (process.argv.includes('--full')) {
  const all = []
  for (const { id } of Club.roster) {
    for (let track = 0; track < 5; track++) {
      for (const stage of [0, 1, 2, 3]) {
        const attempts = [0, 1].flatMap((route) =>
          [true, false].map((drift) => ({
            ...run(id, stage, track, { route, drift }),
            route,
            drift,
          }))
        )
        const [best] = attempts.sort((a, b) => a.time - b.time)
        all.push(best)
      }
    }
  }
  console.log(JSON.stringify(all))
} else console.log(JSON.stringify(rows))
