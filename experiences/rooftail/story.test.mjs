import assert from 'node:assert/strict'
import { test } from 'node:test'
import './game.js'
import './journey.js'
import './flight.js'
import routes from './routes.mjs'
import inputs from './slalom.mjs'

const { dt, retry } = globalThis.RooftailGame
const { blank, read, enter, step } = globalThis.Afterlight
const flight = globalThis.MorrowFlight
const idle = { dir: 0, jump: false, held: false, dive: false, dash: false }

function advanceUntil(s, condition, description, input = idle) {
  for (let i = 0; i < 6 / dt && !condition(); i++) step(s, input)
  assert.ok(condition(), 'Timed out waiting for ' + description)
}

function reload(story) {
  const saved = read(JSON.stringify(story))
  return enter(saved, saved.land)
}

function belfry() {
  return enter({ ...blank(), feather: true }, 'crown')
}

function count(s, kind) {
  return s.events.filter((event) => event.k === kind).length
}

test('Checkpoints survive a chapter change, a reload and a rescue with mail and feather intact', () => {
  let story = blank()
  for (const land of ['grotto', 'orchard']) {
    const s = enter(story, land)
    for (const input of routes[land]) step(s, input)
    assert.equal(s.rescues, 0)
    assert.equal(count(s, 'mail'), 1)
    assert.ok(s.cp >= 0)
    assert.equal(story.stops[land], s.cp)

    const restored = reload(story)
    assert.equal(restored.land, land)
    assert.equal(restored.cp, s.cp)
    assert.ok(restored.story.feather && restored.p.feather)
    assert.equal(restored.story.mail, land === 'grotto' ? 2 : 6)
    const post = s.posts[s.cp]
    const position = () => [restored.p.x, restored.p.y]
    assert.deepEqual(position(), [post.x, post.y])

    step(restored, { ...idle, jump: true })
    assert.ok(!restored.p.ground)
    retry(restored)
    advanceUntil(restored, () => restored.p.ground && !restored.freeze, 'checkpoint return')
    assert.deepEqual(position(), [post.x, post.y])
    assert.ok(restored.p.feather)
    assert.equal(restored.story.mail, story.mail)
    story = restored.story
  }
  const back = enter(story, 'grotto')
  assert.ok(back.cp >= 0)
  assert.deepEqual([back.p.x, back.p.y], [back.posts[back.cp].x, back.posts[back.cp].y])
})

test('A feather grants one extra jump each time the fox leaves solid ground', () => {
  for (const feather of [false, true]) {
    const s = enter({ ...blank(), feather }, 'town', 'home')
    for (let leap = 1; leap <= 2; leap++) {
      for (let press = 0; press < 3; press++) {
        if (press) assert.ok(!s.p.ground)
        const before = s.p.vy
        step(s, { ...idle, jump: true, held: true })
        if (press === 0 || (press === 1 && feather)) assert.ok(s.p.vy < before)
        else assert.ok(s.p.vy >= before, 'No additional upward impulse')
        for (let i = 0; i < 22; i++) step(s, { ...idle, held: true })
        step(s, idle)
      }
      advanceUntil(s, () => s.p.ground, 'landing')
      assert.equal(count(s, 'jump'), leap)
      assert.equal(count(s, 'wing'), feather ? leap : 0)
    }
  }
})

test('Lightning warns before it strikes and moving out of the marked area avoids rescue', () => {
  for (const escape of [false, true]) {
    const s = belfry()
    advanceUntil(s, () => s.strikes.length > 0, 'lightning warning')
    assert.equal(s.rescues, 0)
    const markedX = s.strikes[0].x
    assert.ok(Math.abs(markedX - s.p.x) < 1)
    const warningAt = s.time
    if (escape) {
      advanceUntil(s, () => s.strikes.length === 0, 'strike to pass', {
        ...idle,
        dir: 1,
      })
      assert.ok(s.p.x > markedX)
      assert.equal(s.rescues, 0)
    } else {
      advanceUntil(s, () => s.rescues > 0, 'strike on the stationary fox')
      assert.ok(s.time - warningAt > 0.4, 'The fox must have time to react')
      assert.equal(s.rescues, 1)
      assert.ok(s.freeze)
    }
  }
})

test('A lightning rescue and a reload preserve the bells already rung', () => {
  const s = belfry()
  for (const input of routes.crown) {
    step(s, input)
    if (s.story.phase === 2) break
  }
  assert.equal(s.story.phase, 2)
  assert.equal(count(s, 'chime'), 2)
  assert.equal(s.rescues, 0)
  advanceUntil(s, () => s.freeze, 'lightning rescue')
  advanceUntil(s, () => !s.freeze, 'bell tower respawn')
  assert.equal(s.story.phase, 2)
  assert.equal(s.strikes.length, 0)
  assert.equal(reload(s.story).story.phase, 2)
})

test('The slalom inputs guide Morrow through every gate with a boost', () => {
  const s = flight.launch(blank())
  for (const input of inputs) flight.step(s, input)
  assert.ok(s.arrived)
  assert.equal(s.hits, s.gates.length)
  assert.equal(s.bonus, s.gates.length)
  assert.equal(s.chain, s.gates.length)
  assert.equal(count(s, 'glide'), s.gates.length)
  assert.equal(count(s, 'home'), 1)
})

test('Morrow gets home without any player input and arrives only once', () => {
  const s = flight.launch(blank())
  for (let i = 0; i < 60 / dt && !s.arrived; i++) flight.step(s, idle)
  assert.ok(s.arrived)
  assert.ok(s.gates.every((g) => g.passed))
  assert.equal(s.bonus, 0)
  const distance = s.dist
  for (let i = 0; i < 10; i++) flight.step(s, idle)
  assert.equal(s.dist, distance)
  assert.equal(count(s, 'home'), 1)
})
