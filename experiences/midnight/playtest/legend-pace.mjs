// Run from the repository root. Without --write this checks the embedded tapes.
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import '../drive.js'
import '../club.js'
import '../lumen.js'
import '../mastery.js'
import '../ghost-tape.js'
import '../legend-runs.js'
import { digitalDriver } from '../digital-driver.mjs'

const target = new URL('../legend-pace.js', import.meta.url)
const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_'
const keys = 'DEFJKLPQR'
function pack(inputs) {
  let data = alphabet[((inputs.length - 1) % 12) + 1]
  for (let i = 0; i < inputs.length; ) {
    const k = keys.indexOf(inputs[i])
    assert.ok(k !== -1)
    let blocks = 1
    while (blocks < 7 && inputs[i + blocks * 12] === inputs[i]) blocks++
    const end = i + blocks * 12
    assert.equal(inputs.slice(i, end), inputs[i].repeat(Math.min(end, inputs.length) - i))
    data += alphabet[k + keys.length * (blocks - 1)]
    i = end
  }
  return data
}

// Score every distinct objective for this car and track in the *same*
// drive. A fast route that skips a fork or misses a trap is ineligible.
function line(id, track, goals, route, late, releaseAt, best) {
  const judges = goals.map((spec) => LegendRuns.begin(spec))
  const p = { ...Pass.spawn(), tune: Club.spec(id).tune }
  const drive = digitalDriver(late, { route, releaseAt })
  const tape = GhostTape.record(track, id)
  while (!p.done && p.time < best) {
    const u = drive(p)
    const input = { ...u, drift: u.drift && !u.brake }
    tape.push(input)
    const before = p.s
    Pass.step(p, input)
    if (p.impacts) return
    for (const judge of judges) judge.step(p, before)
  }
  if (p.done && p.time < best && judges.every((judge) => judge.result(p).met))
    return { time: p.time, tape: tape.finish() }
}

const goals = new Map()
for (const car of Club.cars) {
  const spec = LegendRuns.signature(car.id)
  goals.set(spec.title, spec)
}
for (let w = 0; w < 110; w++)
  for (let leg = 0; leg < 3; leg++) {
    const spec = LegendRuns.weekly(w, leg)
    goals.set(spec.id + '/' + spec.title, spec)
  }
const tapes = {}
for (const { id } of Club.cars) {
  tapes[id] = []
  for (const track of Club.tracks.keys()) {
    Pass.selectTrack(track)
    const tasks = [...goals.values()].filter((spec) => spec.id === id && spec.track === track)
    assert.ok([2, 3].includes(tasks.length))
    const forced = tasks.find((spec) => spec.rule.lane != null)
    const routes = forced ? [forced.rule.lane] : [1, 0]
    let best = { time: (TrackMastery.targets[id][track][2] + 1) / 100 }
    for (const route of routes)
      for (const late of [10, 13, 16])
        for (const releaseAt of [0.32, 0.3, 0.27, 0.37]) {
          best = line(id, track, tasks, route, late, releaseAt, best.time) ?? best
        }
    assert.ok(best.tape, id + ' / ' + track)
    assert.equal(GhostTape.read(best.tape).time, best.time)
    tapes[id].push(pack(best.tape.inputs))
  }
}
const versions = Club.tracks.map((_, t) => GhostTape.version(t))
const source = await readFile(target, 'utf8')
const nl = source.includes('\r\n') ? '\r\n' : '\n'
const block = [
  '  // BEGIN generated',
  '  const versions = [' + versions.join(', ') + ']',
  '  const tapes = {',
  ...Object.entries(tapes).map(
    ([id, traces]) =>
      '    ' +
      id +
      ': [' +
      nl +
      traces.map((str) => "      '" + str + "',").join(nl) +
      nl +
      '    ],'
  ),
  '  }',
  '  // END generated',
].join(nl)
const output = source.replace(/  \/\/ BEGIN generated[\s\S]*?  \/\/ END generated/, () => block)
if (process.argv.includes('--write')) await writeFile(target, output)
else assert.ok(output === source, 'Rebuild Club Legends tapes with --write')
console.log(
  Object.values(tapes).flat().length +
    ' stock ghosts · ' +
    goals.size +
    ' objectives · ' +
    Buffer.byteLength(output) +
    ' bytes'
)
