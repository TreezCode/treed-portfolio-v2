import { test } from 'node:test'
import assert from 'node:assert/strict'
import './club.js'
import './crew-kit.js'

function garage() {
  const p = Club.defaultProfile()
  Club.purchase(p, 'tr33z')
  p.round = 15
  p.money = 80000
  Club.purchase(p, 'solstice')
  p.garage.tr33z.plate = 'PRIVATE'
  p.garage.solstice = {
    paint: Club.monarchPaint,
    plate: 'MOON',
    style: { finish: 2, livery: 3, accent: 4, wheels: 3, rim: 4, aero: 2, glow: 5 },
    parts: ['brake', 'grip', 'engine', 'gears'],
  }
  p.identity = Club.identity(p, { name: 'Sol 1', number: '07', favorite: 'tr33z' })
  return p
}

test('Only the selected car and public license fields become a race entry', () => {
  const p = garage()
  const before = structuredClone(p)
  const kit = CrewKit.from(p, 0, 'solstice')
  assert.deepEqual(Object.keys(kit).sort(), [
    'id',
    'name',
    'number',
    'paint',
    'parts',
    'plate',
    'style',
  ])
  assert.ok(!JSON.stringify(kit).includes('PRIVATE'))
  assert.deepEqual(
    kit.parts,
    Club.parts.map((part) => part.id)
  )
  assert.equal(CrewKit.from(p, 0, 'vesper'), null)
  const look = CrewKit.driver(2, 'tr33z', kit, 'matched')
  assert.equal(look.name, 'Sol 1')
  assert.equal(look.number, '07')
  assert.equal(look.plate, 'MOON')
  assert.deepEqual(look.style, { ...p.garage.solstice.style, number: '07' })
  assert.deepEqual(look.tune, Club.spec('tr33z').tune)
  assert.deepEqual(CrewKit.car('solstice', kit, 'stock').tune, Club.spec('solstice').tune)
  assert.deepEqual(
    CrewKit.car('solstice', kit, 'tuned').tune,
    Club.spec('solstice', p.garage.solstice).tune
  )
  assert.deepEqual(CrewKit.car('tr33z', kit, 'tuned').tune, Club.spec('tr33z').tune)
  const loan = CrewKit.driver(2, 'vesper', null, 'tuned')
  assert.equal(loan.name, 'Luna')
  assert.deepEqual(loan.tune, Club.spec('vesper').tune)
  look.style.wheels = 0
  kit.parts.length = 0
  assert.deepEqual(p, before)
})

test('Catalog paints, legal combinations and normalized driver names survive transport', () => {
  const kit = CrewKit.from(garage(), 1, 'solstice')
  for (const { id, paint } of Club.cars) {
    for (const tint of [paint, ...Club.paints, Club.monarchPaint, Club.auroraPaint]) {
      const received = CrewKit.read({ ...kit, id, paint: tint, name: '  Rene\u0301  1 ' })
      assert.equal(received.paint, tint)
      assert.equal(received.name, 'René 1')
      assert.deepEqual(CrewKit.read(JSON.parse(JSON.stringify(received))), received)
    }
  }
  for (const patch of [
    { id: 'unknown' },
    { number: '00' },
    { number: 11 },
    { number: '123' },
    { name: 'Joe🚓' },
    { name: 'SomeoneAtTheWheel' },
    { name: '  ' },
    { name: 'Fake\u202ename' },
    { plate: 'FOR SALE' },
    { plate: 'toolong1' },
    { paint: '#123456' },
    { paint: 'url(image)' },
    { parts: ['brake', 'brake'] },
    { parts: [{}] },
    { parts: [null] },
    { parts: ['engine', 'nitro'] },
    { parts: {} },
    { style: { wheels: -1 } },
    { style: { livery: 4 } },
    { style: { number: '03' } },
    { style: { ['__proto__']: 0 } },
    { style: null },
    { style: { glow: '3' } },
    { tune: { top: 999 } },
    { money: 42 },
    { garage: {} },
  ])
    assert.equal(CrewKit.read({ ...kit, ...patch }), null, JSON.stringify(patch))
})
