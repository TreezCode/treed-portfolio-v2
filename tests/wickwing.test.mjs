import assert from 'node:assert/strict'
import test from 'node:test'
import { Flight, capacity, flights, height, pulseDelay } from '../src/components/wickwing/flight.ts'

const fps = 60
const idle = { x: 0, y: 0 }
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)

function advanceUntil(game, ready, seconds, target = null) {
  for (let i = 0; i < seconds * fps && !ready(); i++) game.step(1 / fps, target, idle)
  assert.ok(ready(), `Flight ${game.id} missed its checkpoint at ${game.clock.toFixed(2)} s`)
}

// Steer toward visible objects only. Hold each input between decisions, including
// the last known position of a moving firefly. Never set the hero or rewards.
function pilot(game, keyboard = false) {
  const nearest = (items) =>
    items.reduce((a, b) => (distance(a, game.hero) < distance(b, game.hero) ? a : b))
  const key = (delta) => (Math.abs(delta) > 19 ? Math.sign(delta) : 0)
  const interval = keyboard ? fps / 5 : fps / 2
  const round = game.round
  let target = null
  let axis = idle

  for (let frame = 0; frame < 60 * fps; frame++) {
    if (frame % interval === 0) {
      const danger = game.shadows.some(
        (s) => distance(s, game.hero) < game.scale * (s.dive ? 155 : 115)
      )
      if (danger && !game.cooldown) game.pulse()
      const lamp = nearest(game.lanterns.filter((l) => l.light < capacity))
      const { x, y } = lamp.light + game.carrying >= capacity ? lamp : nearest(game.motes)
      if (keyboard) axis = { x: key(x - game.hero.x), y: key(y - game.hero.y) }
      else target = { x, y }
    }

    const hp = game.hp
    game.step(1 / fps, target, axis)
    if (game.round !== round || game.phase !== 'flying') return hp
  }
  assert.fail(`No outcome in 60 seconds on flight ${game.id}`)
}

test('partial deliveries persist and the last firefly lights a lantern just once', () => {
  const game = new Flight(0, 840)
  const lamp = game.lanterns[0]
  advanceUntil(game, () => lamp.light > 0, 2, lamp)
  assert.ok(lamp.light < capacity)
  assert.equal(game.carrying, 0)
  assert.equal(game.lit, 0)
  assert.equal(game.points, lamp.light * (10 + 40))
  assert.ok(game.pulse())
  advanceUntil(game, () => game.lit === 1, 1, lamp)
  assert.equal(lamp.light, capacity)
  assert.equal(game.points, capacity * 50 + 200 + game.carrying * 10)
  const score = game.points
  const litAt = lamp.litAt
  for (let i = 0; i < fps; i++) game.step(1 / fps, lamp, idle)
  assert.equal(game.points, score)
  assert.equal(lamp.litAt, litAt)
})

test('a pulse respects capacity, cooldown and protection, and repelling alone earns no points', () => {
  const game = new Flight(0, 840)
  const count = game.motes.length
  assert.ok(game.pulse())
  assert.equal(game.carrying, capacity)
  assert.equal(game.motes.length, count - capacity)
  assert.equal(game.cooldown, pulseDelay)
  assert.ok(game.protectedUntil > game.clock)
  assert.equal(game.pulse(), false)
  advanceUntil(game, () => game.cooldown === 0, pulseDelay + 1)
  advanceUntil(game, () => game.shadows.some((s) => distance(s, game.hero) < 110), 15)
  const points = game.points
  assert.ok(game.pulse())
  assert.equal(game.points, points)
  assert.equal(game.hp, 3)
  assert.ok(game.shadows.every((s) => distance(s, game.hero) >= 110))
})

test('a pulse voices each collected firefly once and stays silent during cooldown', () => {
  const game = new Flight(0, 840)
  const events = []
  game.onCue = (name, position) => {
    assert.ok(position >= 0 && position <= 1)
    events.push(name)
  }
  game.pulse()
  game.pulse()
  assert.deepEqual(events, ['pulse', 'mote1', 'mote2', 'mote3', 'mote4', 'mote5'])
  advanceUntil(game, () => game.lit === 1, 2, game.lanterns[0])
  assert.equal(events.at(-1), 'lit')
  assert.equal(events.length, 7)
})

test('a collision costs a heart and two fireflies, with a recovery window before defeat', () => {
  const game = new Flight(2, 840)
  game.pulse()
  const before = game.carrying
  advanceUntil(game, () => game.hp < 3, 12)
  assert.equal(game.hp, 2)
  assert.equal(game.carrying, before - 2)
  assert.ok(game.protectedUntil > game.clock)
  advanceUntil(game, () => game.clock >= game.protectedUntil - 1 / fps, 3)
  assert.equal(game.hp, 2)
  advanceUntil(game, () => game.phase === 'lost', 30)
  assert.equal(game.hp, 0)
  assert.equal(game.stars, 0)
  const ended = game.clock
  game.step(1 / fps, game.lanterns[0], idle)
  assert.equal(game.clock, ended)
  assert.equal(game.pulse(), false)
})

test('calm slows danger, and later routes introduce diving shadows and paired warnings', () => {
  const losses = []
  for (const id of [0, 1, 2]) {
    const game = new Flight(id, 840)
    const calm = new Flight(id, 840, true)
    let warnings = 0
    while (game.phase === 'flying' && game.clock < 45) {
      game.step(1 / fps, null, idle)
      calm.step(1 / fps, null, idle)
      warnings = Math.max(warnings, game.shadows.filter((s) => s.dive && s.age < s.delay).length)
    }
    assert.equal(game.phase, 'lost')
    assert.ok(calm.hp > 0)
    assert.equal(warnings, id)
    losses.push(game.clock)
  }
  assert.ok(losses[0] > losses[1] && losses[1] > losses[2])
})

test('resizing preserves a telegraphed dive, firefly homes and the player’s path', () => {
  const game = new Flight(1, 840)
  advanceUntil(game, () => game.shadows.some((s) => s.dive), 12)
  const dive = game.shadows.find((s) => s.dive)
  const velocity = dive.vx
  const objects = [game.hero, dive, game.motes[0].home, game.trail[0], game.lanterns[0]]
  const positions = objects.map(({ x, y }) => [x / 2, y])
  game.resize(420)
  assert.deepEqual(
    objects.map(({ x, y }) => [x, y]),
    positions
  )
  assert.equal(dive.vx, velocity / 2)
  assert.equal(game.width, 420)
})

for (const id of [0, 1, 2]) {
  test(`${flights[id].name} is winnable on narrow and wide screens and supports a perfect keyboard run`, () => {
    for (const width of [430, 1160]) {
      for (const calm of [false, true]) {
        const game = new Flight(id, width, calm)
        pilot(game)
        assert.equal(game.phase, 'complete')
        assert.equal(game.lit, flights[id].lanterns.length)
        assert.ok(game.clock <= flights[id].target)
        assert.equal(game.stars, game.hp === 3 ? 3 : 2)
      }
    }

    const game = new Flight(id, 840)
    pilot(game, true)
    assert.equal(game.stars, 3)
    const points = game.points
    assert.equal(game.pulse(), false)
    game.step(1 / fps, null, { x: 1, y: 1 })
    assert.equal(game.points, points)
  })
}

test('a late finish still wins the flight without earning the speed star', () => {
  const game = new Flight(0, 1160, true)
  advanceUntil(game, () => game.clock > flights[0].target, flights[0].target + 1)
  pilot(game)
  assert.equal(game.phase, 'complete')
  assert.equal(game.stars, game.hp === 3 ? 2 : 1)
})

test('endless waves restore one heart, rotate empty lanterns and retain the cumulative total', () => {
  const game = new Flight(3, 840)
  const positions = game.lanterns.map(({ x, y }) => [game.width - x, height - y])
  advanceUntil(game, () => game.hp === 2, 15)
  for (let wave = 1; wave <= 2; wave++) {
    const points = game.points
    const hp = pilot(game)
    assert.equal(game.round, wave + 1)
    assert.equal(game.phase, 'flying')
    assert.equal(game.stars, 0)
    assert.equal(game.lit, 0)
    assert.equal(game.total, wave * 4)
    assert.ok(game.lanterns.every((lamp) => lamp.light === 0))
    assert.equal(game.shadows.length, 0)
    assert.equal(game.hp, Math.min(3, hp + 1))
    assert.ok(game.points > points)
    if (wave === 1)
      assert.deepEqual(
        game.lanterns.map(({ x, y }) => [x, y]),
        positions
      )
  }
})
