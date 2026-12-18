import { test } from 'node:test'
import assert from 'node:assert/strict'
import './club.js'
import './legend-runs.js'

function run(p, event, time, met) {
  const race = { mode: 'trial', legend: event, car: { id: event.id }, track: event.track }
  const receipt = Club.finishLegend(p, race, { time, met })
  assert.ok(receipt)
  assert.equal(Club.finishLegend(p, race, { time, met }), null)
  return receipt
}
const restore = (p) => Club.restore({ version: 1, profile: p })

test('A faster failed objective never displaces a qualifying personal best', () => {
  const p = Club.defaultProfile(),
    s = LegendRuns.weekly(2971, 0)
  assert.equal(run(p, s, 6650, false).record, 6650)
  assert.equal(run(p, s, 6810, true).record, 6810)
  assert.equal(run(p, s, 6300, false).record, 6810)
  assert.equal(run(p, s, 7120, true).record, 6810)
  assert.equal(run(p, s, 6576, true).record, 6576)
  assert.equal(Club.legendsSummary(p).clears, 1)
  assert.deepEqual(restore(p).legends, p.legends)
})
test('Clear one whole circuit to earn Spectrum. One completed edition is retained as weeks roll over.', () => {
  const p = Club.defaultProfile()
  for (let i = 0; i < 3; i++) run(p, LegendRuns.weekly(2971 + i, i), 6300, true)
  assert.equal(Club.vinyl(p, 6), false)
  run(p, LegendRuns.weekly(2971, 1), 6100, true)
  assert.equal(run(p, LegendRuns.weekly(2971, 2), 6240, true).award, 6)
  assert.equal(run(p, LegendRuns.weekly(2971, 2), 6000, true).award, 0)
  for (let w = 2974; w < 3001; w++) run(p, LegendRuns.weekly(w, 1), 6767, false)
  assert.equal(Object.keys(p.legends.weeks).length, 12)
  assert.ok(p.legends.weeks[2971] && p.legends.weeks[3000])
  assert.ok(Club.vinyl(restore(p), 6))
  assert.equal(p.starter, null)
})
test('Laureate belongs to the mastered model and travels with it, including after the first purchase', () => {
  const p = Club.defaultProfile(),
    sig = LegendRuns.signature('kestrel')
  assert.equal(run(p, sig, 7200, false).award, 0)
  assert.equal(run(p, sig, 7250, true).award, 7)
  assert.equal(Club.vinyl(p, 7, 'tr33z'), false)
  assert.ok(Club.purchase(p, 'kestrel'))
  assert.equal(Club.vinyl(p, 7), true)
  p.garage.kestrel.style = { livery: 7 }
  p.money = 20000
  assert.ok(Club.purchase(p, 'tr33z'))
  p.garage.tr33z.style = { livery: 7 }
  const loaded = restore(p)
  assert.equal(loaded.garage.tr33z.style.livery, 0)
  assert.equal(loaded.garage.kestrel.style.livery, 7)
  assert.deepEqual(Club.legendsSummary(loaded), { weeks: 0, signatures: 1, clears: 0 })
})
test('Mismatched car, road, clock and malformed results cannot create a stamp', () => {
  const p = Club.defaultProfile()
  const legend = LegendRuns.weekly(2971, 1)
  const race = { mode: 'trial', track: legend.track, car: { id: legend.id }, legend }
  for (const wrong of [
    { car: { id: 'tr33z' } },
    { track: 0 },
    { mode: 'race' },
    { legend: { ...legend, week: -1 } },
    { legend: { ...legend, leg: 3 } },
  ])
    assert.equal(Club.finishLegend(p, { ...race, ...wrong }, { time: 6350, met: true }), null)
  for (const time of [NaN, 1, 360000, 6012.4])
    assert.equal(Club.finishLegend(p, race, { time, met: true }), null)
  assert.equal(p.legends, undefined)
})
