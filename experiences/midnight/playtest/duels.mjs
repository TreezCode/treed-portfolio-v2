// Controlled A/B test. Both drivers go through Pass.step at 120 Hz.
// node experiences/midnight/playtest/duels.mjs [--all] [--preview]
// --preview substitutes only the rival controller and the ten invitation setups.
import { pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import { execFileSync } from 'node:child_process'
import '../drive.js'
import '../club.js'
import '../crew-kit.js'
import '../lumen.js'
import '../racing.js'
import '../underground-runs.js'
import { digitalDriver } from '../digital-driver.mjs'

export function previewSource(file) {
  if (!['racing.js', 'underground-runs.js'].includes(file)) throw Error('Unknown driving module')
  return execFileSync(
    'git',
    ['show', '3ddca1bcd3c10e110d1d177b3269f19580e79800:experiences/midnight/' + file],
    { encoding: 'utf8' }
  )
}
function original() {
  const context = { Pass, Club, Lumen, CrewKit }
  for (const file of ['racing.js', 'underground-runs.js'])
    runInNewContext(previewSource(file), context)
  return context
}

export function duel(index, id, route, pattern = 'clean', releaseAt = 0.32, rules = globalThis) {
  const race = rules.UndergroundRuns.config(index, Club.spec(id), index === 1 ? 1 - route : route)
  const { track, level } = race
  Pass.selectTrack(track)
  const p = Pass.spawn(),
    r = Pass.spawn(true)
  const judge = rules.UndergroundRuns.begin(race, p, r)
  const keys = digitalDriver(1.5, { route, releaseAt })
  let point = 0,
    answered = 0,
    interrupted = 0,
    returnAt = 0,
    taps = 0,
    lastTouch = -Infinity,
    cleanPass = false,
    shoulder = 0,
    lostToWall = false,
    result
  for (let i = 0; i < 140 / Pass.dt && !(r.done && p.done); i++) {
    const pb = p.s,
      rb = r.s
    const k = keys(p)
    // Hold the gas but skip the next five seconds of drift after establishing
    // a clear lead beyond 600 m. All other control decisions use the same policy.
    if (!interrupted && p.s > 600 && p.s - r.s >= 6) interrupted = p.time
    const miss = pattern === 'miss' && interrupted && p.time - interrupted < 5
    const alternate = pattern === 'alternate' && p.time % 7 >= 4
    Pass.step(p, miss || alternate ? { ...k, drift: false } : k)
    Pass.step(r, rules.Racing.rival(p, r, level, track))
    const x = r.x,
      s = r.s,
      px = p.x,
      ps = p.s
    Pass.separate(p, r)
    if (s !== r.s || x !== r.x || px !== p.x || ps !== p.s) {
      taps++
      lastTouch = i
    }
    result ??= judge.step(p, r, pb, rb)
    const gap = p.s - r.s
    if (!point && gap >= 6) point = p.s
    if (point && !answered && gap <= -6) answered = 1
    if (interrupted && !returnAt) {
      if (p.scrape) lostToWall = true
      if (Math.abs(gap) < 4.55) shoulder++
      if (gap <= -6) {
        returnAt = p.time - interrupted
        cleanPass = i - lastTouch > 1 / Pass.dt && !lostToWall
      }
    }
  }
  if (!r.done || !p.done || !result) throw Error('No finish in ' + race.title)
  const n = (v) => +v.toFixed(3)
  return {
    index,
    id,
    route,
    pattern,
    player: n(p.time),
    rival: n(r.time),
    delta: n(r.time - p.time),
    first: +result.first,
    won: +result.won,
    earned: +!!point,
    answered,
    interrupted: +!!interrupted,
    repassed: +!!returnAt,
    secondsToReturn: returnAt ? n(returnAt) : null,
    cleanPass: +cleanPass,
    alongside: n(shoulder * Pass.dt),
    touchTicks: taps,
    impacts: r.impacts,
    playerHits: p.impacts,
    chain: p.bestLinks,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const list = []
  const rules = process.argv.includes('--preview') ? original() : globalThis
  const ids = process.argv.includes('--all')
    ? Club.cars.map((c) => c.id)
    : ['tern', 'tr33z', 'solstice']
  for (const pattern of ['clean', 'miss', 'alternate'])
    for (const id of ids)
      for (let i = 0; i < 10; i++)
        for (const route of [0, 1]) list.push(duel(i, id, route, pattern, 0.32, rules))
  console.log(JSON.stringify(list))
}
