// node experiences/midnight/playtest/race-balance.mjs
// Use the real starting grid and controls. Traffic is off to isolate car pace.
import { pathToFileURL } from 'node:url'
import { digitalDriver } from '../digital-driver.mjs'
import { referee } from '../referee.mjs'

const profiles = [
  { name: 'Grip', late: 1.5, drift: false },
  { name: 'Chain', late: 1.5, releaseAt: 0.32 },
  { name: 'Late brake', late: 10, releaseAt: 0.32 },
  { name: 'Long slide', late: 1.5, releaseAt: 0.6 },
]

function run(car, route, profile) {
  const drive = digitalDriver(profile.late, { route, ...profile })
  while (!car.done && car.time < 150) Pass.step(car, drive(car))
  if (!car.done || car.lane !== route) throw new Error('Driver missed the fork or finish')
  // Use the same hundredths as the referee. Keep every impact in the report.
  return { time: Math.floor(car.time * 100), impacts: car.impacts, links: car.bestLinks }
}

function measure({ id, paint }, track, rule, route, profile) {
  const kit = CrewKit.read({
    id,
    paint,
    plate: 'TEST',
    name: 'Pilot',
    number: '07',
    style: {},
    parts: Club.parts.map((part) => part.id),
  })
  if (!kit) throw new Error('Invalid garage entry for ' + id)
  const race = referee(2)
  race.ready(0, 0)
  race.ready(1, 0, { cars: [id, id], kits: [kit, kit], track, rule, traffic: false })
  // Non-contact cars advance independently. Running each model from each
  // slot gives both sides of every pairing without simulating it 10 times.
  const runs = race.snapshot(0).players.map(({ car }) => run(car, route, profile))
  return { id, runs, mean: (runs[0].time + runs[1].time) / 2 }
}

function compare(rule) {
  const rows = []
  for (const [track, road] of Club.tracks.entries()) {
    for (const route of [0, 1]) {
      for (const profile of profiles) {
        const field = Club.roster.map((car) => measure(car, track, rule, route, profile))
        field.sort((a, b) => a.mean - b.mean)
        const spread = field.at(-1).mean - field[0].mean
        const runs = field.flatMap((car) => car.runs)
        const times = runs.map((run) => run.time)
        rows.push({
          track: road.name,
          fork: route ? 'R' : 'L',
          style: profile.name,
          field,
          spread,
          single: Math.max(...times) - Math.min(...times),
          impacts: runs.reduce((sum, run) => sum + run.impacts, 0),
        })
      }
    }
  }
  return rows
}

export function benchmark(rule) {
  const previous = Pass.track
  try {
    return compare(rule)
  } finally {
    Pass.selectTrack(previous)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const balanced = benchmark('balanced')
  const stock = benchmark('stock')
  const tuned = benchmark('tuned')
  const seconds = (hundredths) => (hundredths / 100).toFixed(3)
  console.log('Fastest to slowest by two-seat mean, seconds. Tuned fits every part.')
  console.table(
    balanced.map(({ track, fork, style, spread, field }, i) => ({
      track,
      fork,
      style,
      stock: seconds(stock[i].spread),
      tuned: seconds(tuned[i].spread),
      balanced: seconds(spread),
      fastest: field[0].id,
      slowest: field.at(-1).id,
    }))
  )
  for (const [rule, rows] of Object.entries({ stock, tuned, balanced })) {
    const impacts = rows.reduce((sum, row) => sum + row.impacts, 0)
    const runs = rows.length * Club.roster.length * 2
    const gaps = rows.map((row) => row.spread).sort((a, b) => a - b)
    // The middle two seat averages can differ by half a hundredth.
    const median = (gaps[gaps.length / 2 - 1] + gaps[gaps.length / 2]) / 2
    const widest = Math.max(...rows.map((row) => row.single))
    console.log(
      rule,
      runs,
      'finishes,',
      impacts,
      'impacts, median gap',
      (median / 100).toFixed(4),
      's, max gap',
      seconds(gaps.at(-1)),
      's, max before swapping seats',
      seconds(widest),
      's'
    )
  }
}
