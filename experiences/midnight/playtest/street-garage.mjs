// Isolated rehearsal data. Both garage builds spend the same starting allowance.
import assert from 'node:assert/strict'
import '../club.js'
export function velt(guest) {
  const p = Club.defaultProfile()
  assert.ok(Club.purchase(p, 'tr33z'))
  Object.assign(p, { money: 48000, round: 9, races: 9, wins: 9 })
  assert.ok(Club.purchase(p, 'velt'))
  for (let n = 1; n <= 2; n++)
    for (const { id } of Club.buildParts) assert.ok(Club.fitUpgrade(p, id))
  assert.ok(Club.certify(p, 'velt', 2, 16.3, 0))
  assert.ok(Club.fitUpgrade(p, 'brake'))
  assert.ok(Club.fitUpgrade(p, guest ? 'grip' : 'turbo'))
  Object.assign(p.garage.velt, {
    paint: guest ? '#ff5827' : '#1859d8',
    plate: guest ? 'APEX' : 'BOOST',
    style: Club.appearance({
      livery: guest ? 7 : 3,
      accent: guest ? 1 : 0,
      glow: guest ? 2 : 1,
      wheels: guest ? 2 : 1,
      aero: guest ? 2 : 1,
    }),
  })
  p.identity = Club.identity(
    p,
    guest ? { name: 'Ember', number: '82' } : { name: 'Cobalt', number: '27' }
  )
  return p
}
