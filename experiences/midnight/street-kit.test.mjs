import { test } from 'node:test'
import assert from 'node:assert/strict'
import { velt } from './playtest/street-garage.mjs'
import './crew-kit.js'

test('Street Proven submits only curated fields and derives each Velt from its garage', () => {
  const kits = [false, true].map((guest) => {
    const p = Club.restore({ version: 1, profile: velt(guest) })
    const kit = CrewKit.from(p, 0, 'velt', true)
    assert.deepEqual(Object.keys(kit).sort(), [
      'id',
      'levels',
      'name',
      'number',
      'paint',
      'parts',
      'plate',
      'style',
    ])
    assert.ok(!Object.hasOwn(kit.style, 'stage'))
    assert.deepEqual(CrewKit.read(JSON.parse(JSON.stringify(kit))), kit)
    const driver = CrewKit.driver(+guest, 'velt', kit, 'tuned')
    assert.equal(driver.style.number, kit.number)
    assert.equal(driver.style.stage, 3)
    assert.deepEqual(driver.tune, Club.builtSpec(p).tune)
    assert.equal(CrewKit.car('velt', kit, 'balanced').style.stage, 3)
    assert.equal(CrewKit.car('tr33z', kit, 'matched').style.stage, undefined)
    assert.equal(CrewKit.from(p, 0, 'velt'), null)
    return kit
  })
  const [boost, grip] = kits.map((k) => CrewKit.car('velt', k, 'tuned'))
  assert.deepEqual([boost.rating, grip.rating], [235, 233])
  assert.ok(boost.tune.top > grip.tune.top)
  assert.ok(boost.tune.grip < grip.tune.grip)
  for (const rule of ['stock', 'matched', 'balanced']) {
    const [left, right] = kits.map((k) => CrewKit.car('velt', k, rule))
    assert.deepEqual(left.tune, right.tune)
    assert.notEqual(left.paint, right.paint)
  }
})

test('Street entries never accept raw stats, invalid stages or unrelated profile fields', () => {
  const kit = CrewKit.from(velt(false), 0, 'velt', true)
  for (const levels of [
    null,
    {},
    [],
    { gears: 0 },
    { gears: 1 },
    { engine: 4 },
    { brake: 2.1 },
    { turbo: '2' },
    { suspension: true },
    { speed: 3 },
    { gears: 3, top: 100 },
    JSON.parse('{"__proto__":3}'),
  ]) {
    assert.equal(CrewKit.read({ ...kit, levels }), null)
  }
  for (const input of [
    { power: 1 },
    { rating: 0 },
    { money: 0 },
    { garage: {} },
    { tune: {} },
    { builds: {} },
    { parts: [] },
    { style: { ...kit.style, stage: 3 } },
  ])
    assert.equal(CrewKit.read({ ...kit, ...input }), null)
  const p = velt(false)
  p.selected = 'tr33z'
  for (const part of Club.buildParts) {
    p.money = 50000
    assert.ok(Club.fitUpgrade(p, part.id))
    assert.ok(Club.fitUpgrade(p, part.id))
  }
  const old = CrewKit.from(p, 0, 'tr33z')
  const current = CrewKit.from(p, 0, 'tr33z', true)
  assert.equal(old.levels, undefined)
  assert.deepEqual(old.parts, current.parts)
  assert.deepEqual(CrewKit.car('tr33z', old, 'tuned').tune, Club.spec('tr33z', p.garage.tr33z).tune)
  assert.deepEqual(CrewKit.car('tr33z', current, 'tuned').tune, Club.builtSpec(p).tune)
})

test('Every legal parts combination across all 16 cars reconstructs from the compact room entry', () => {
  const legacy = new Set(Club.parts.map((part) => part.id))
  const builds = 4 ** Club.buildParts.length
  for (const { id, paint } of Club.roster) {
    assert.ok(Club.raceNightCar(id, true, true))
    const loan = CrewKit.car(id, null, 'balanced')
    for (let mask = 0; mask < builds; mask++) {
      const parts = [],
        levels = {}
      let n = mask
      for (const part of Club.buildParts) {
        const stage = n % 4
        n = Math.floor(n / 4)
        if (!stage) continue
        if (legacy.has(part.id)) parts.push(part.id)
        if (!legacy.has(part.id) || stage > 1) levels[part.id] = stage
      }
      const item = { parts, paint }
      const profile = {
        selected: id,
        garage: { [id]: item },
        ...(Object.keys(levels).length ? { builds: { levels: { [id]: levels } } } : {}),
      }
      const kit = CrewKit.from(profile, 0, id, true)
      assert.ok(kit)
      const garage = Club.builtSpec(profile)
      const tuned = CrewKit.car(id, kit, 'tuned')
      assert.equal(tuned.rating, garage.rating)
      assert.deepEqual(tuned.tune, garage.tune)
      assert.deepEqual(CrewKit.car(id, kit, 'balanced').tune, loan.tune)
    }
  }
})
