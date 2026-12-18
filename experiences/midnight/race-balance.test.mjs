import { test } from 'node:test'
import assert from 'node:assert/strict'
import { benchmark } from './playtest/race-balance.mjs'

test('Balanced keeps the driver and chassis. Every allowed parts combination races at loaner pace', () => {
  const catalog = structuredClone(Club.cars)
  const setups = new Set()
  for (const { id } of Club.cars) {
    const stock = Club.spec(id)
    const loan = CrewKit.car(id, null, 'balanced')
    assert.equal(loan.rating, 171)
    setups.add(JSON.stringify(loan.tune))
    for (const flag of ['tern', 'rookery', 'relay', 'meridian'])
      assert.equal(loan.tune[flag], id === flag ? true : undefined)
    for (let mask = 0; mask < 2 ** Club.parts.length; mask++) {
      const kit = CrewKit.read({
        id,
        paint: Club.paints[4],
        name: 'Pilot',
        number: '07',
        plate: 'NIGHT',
        style: { finish: 2, livery: 3, accent: 4, wheels: 3, rim: 4, aero: 2, glow: 5 },
        parts: Club.parts.filter((_, i) => mask & (1 << i)).map((part) => part.id),
      })
      assert.ok(kit)
      const before = structuredClone(kit)
      const driver = CrewKit.driver(1, id, kit, 'balanced')
      assert.deepEqual(driver.tune, loan.tune)
      assert.equal(driver.rating, loan.rating)
      for (const key of ['id', 'name', 'number', 'plate', 'paint'])
        assert.equal(driver[key], kit[key])
      assert.deepEqual(driver.style, { ...kit.style, number: kit.number })
      for (const rule of ['stock', 'matched'])
        assert.deepEqual(CrewKit.car(id, kit, rule).tune, stock.tune)
      const upgraded = Club.spec(id, before)
      const tuned = CrewKit.car(id, kit, 'tuned')
      assert.deepEqual(tuned.tune, upgraded.tune)
      assert.equal(tuned.rating, upgraded.rating)
      assert.deepEqual(kit, before)
    }
    assert.deepEqual(Club.spec(id), stock)
  }
  assert.equal(setups.size, Club.cars.length)
  assert.deepEqual(Club.cars, catalog)
})

test('Balanced stays within one second across each fork and driving style after swapping lanes', () => {
  const rows = benchmark('balanced')
  assert.equal(rows.length, Club.tracks.length * 2 * 4)
  for (const { track, fork, style, field, spread, single, impacts } of rows) {
    const race = [track, fork, style, field[0].id, field.at(-1).id].join(' ')
    assert.equal(field.length, Club.roster.length)
    assert.equal(impacts, 0, race)
    assert.ok(spread <= 100, race + ' paired gap ' + spread / 100 + 's')
    assert.ok(single <= 125, race + ' single gap ' + single / 100 + 's')
    for (const car of field) {
      assert.equal(car.runs.length, 2)
      for (const { links } of car.runs)
        assert.ok(style === 'Grip' ? links === 0 : links >= 2, race + ' ' + car.id)
    }
  }
  // A small advantage on one road should not decide a five-track series.
  const means = Club.roster.map(
    ({ id }) =>
      rows.reduce((sum, row) => sum + row.field.find((car) => car.id === id).mean, 0) / rows.length
  )
  assert.ok(Math.max(...means) - Math.min(...means) <= 20)
})
