// Offline coach for the Glass District Time Trial. No search runs in the game.
// node experiences/midnight/apex-glass.mjs [--write]
import { writeFile } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import './drive.js'
import './club.js'
import './ghost-tape.js'

const { abs, min, max, round } = Math
const { path, clamp } = Pass
const track = 3
const id = 'vesper'
const arcade = 1
const interval = 12 // One new keyboard decision per 100 ms.
const beamWidth = 120
const controls = [-1, 0, 1].flatMap((steering) => [
  { steering, throttle: true },
  { steering, throttle: true, drift: true },
  { steering, brake: true },
])

// Move inside the bend and set up the right-hand branch in advance.
function target(s) {
  if (s >= Pass.commit - 81 && s < Pass.commit) return 3 + 4.5 * clamp(1 - (Pass.commit - s) / 43)
  if (s >= Pass.rejoin && s < Pass.join + 16) return Pass.line(s, arcade)
  const road = path(s, arcade)
  return (road.w - 2.9) * clamp(road.k * 230, -1, 1)
}

// Rank partial runs. Favor momentum and stored boost, while penalizing a
// slide toward a wall about a third of a second ahead. This projection is
// only for ranking. Every actual position and time comes from Pass.step.
function score(p) {
  const { s, x, slide, speed, boost, heat, steer, scrub, tune } = p
  const next = s + speed * 0.33
  const turn = clamp((0.405 * path(s, arcade).k * speed * speed) / tune.grip, -18, 18)
  let offset = x + slide * 0.22 + ((9 + speed * 0.09) * steer - turn) * 0.09
  const branch = Pass.line(Pass.rejoin, arcade)
  if (s < Pass.commit && next >= Pass.commit) offset -= branch
  if (s < Pass.rejoin && next >= Pass.rejoin) offset += branch
  const clearance = path(next, arcade).w - abs(offset)
  const risk = max(0, 2.3 - clearance)
  const energy = min(boost, 0.68) * 2.1 + min(heat, 0.24) * 5
  const loss = tune.top - speed
  const drive = -loss * (0.23 + loss * 0.013) - 44 * scrub
  return s + drive + energy - 0.23 * abs(offset - target(next)) - risk * risk * 3
}

// Keep several lines open even when one steering direction leads for a few
// frames. Collapse similar candidates before retaining the best 120.
function bucket(p) {
  return (
    round(p.x) +
    32 * round(p.slide * 0.3) +
    512 * round(p.heat * 4) +
    4096 * (p.boost > 0.2) +
    8192 * round(p.steer * 1.3)
  )
}

function advance(previous, input) {
  const p = { ...previous.p }
  if ((p.speed < 40 && input.brake) || (p.speed < 16 && input.drift)) return
  let ticks = 0
  while (ticks < interval && !p.done) {
    Pass.step(p, input)
    ticks++
    if (p.s > Pass.commit - 10 && p.s < Pass.commit && abs(p.x) < 1.4) return
    if (p.s >= Pass.commit && p.lane !== arcade) return
    // Leave at least 20 cm beyond the 1.19 m collision radius.
    if (p.impacts || abs(p.x) > path(p.s, p.lane).w - 1.39) return
  }
  return { p, previous, input, ticks, score: score(p) }
}

function record(finish) {
  const tape = GhostTape.record(track, id)
  const decisions = []
  for (let node = finish; node.previous; node = node.previous) decisions.push(node)
  for (const { ticks, input } of decisions.reverse()) {
    for (let i = 0; i < ticks; i++) tape.push(input)
  }
  return tape.finish()
}

export function generateApex() {
  const before = Pass.track
  try {
    Pass.selectTrack(track)
    const start = Pass.spawn()
    start.tune = Club.spec(id).tune
    let frontier = [{ p: start }]
    while (frontier.length && frontier[0].p.time < 70) {
      let finish
      const next = new Map()
      for (const prev of frontier) {
        for (const input of controls) {
          const candidate = advance(prev, input)
          if (!candidate) continue
          if (candidate.p.done) {
            if (!finish || candidate.ticks < finish.ticks) finish = candidate
            continue
          }
          const key = bucket(candidate.p)
          const current = next.get(key)
          if (!current || candidate.score > current.score) next.set(key, candidate)
        }
      }
      if (finish) return record(finish)
      frontier = [...next.values()].sort((a, b) => b.score - a.score).slice(0, beamWidth)
    }
    throw Error('No clean Arcade line inside 70 seconds')
  } finally {
    Pass.selectTrack(before)
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const file = generateApex()
  const { time } = GhostTape.read(file)
  console.log(`Arcade · ${file.inputs.length} ticks · ${Math.floor(time * 100) / 100} s`)
  if (process.argv.includes('--write'))
    await writeFile(new URL('./apex-glass.json', import.meta.url), JSON.stringify(file) + '\n')
}
