import assert from 'node:assert/strict'
import './game.js'
import './journey.js'
import { test } from 'node:test'
import routes from './routes.mjs'
test('The four routes reach each gate and complete the adventure without a rescue', () => {
  const { blank, enter, step, near } = globalThis.Afterlight

  const story = blank()
  for (const [land, mail, target] of [
    ['grotto', 2, 'town'],
    ['town', 3, 'orchard'],
    ['orchard', 7, 'crown'],
    ['crown', 7],
  ]) {
    const s = enter(story, land, land === 'town' ? 'lift' : 'start')
    const route = routes[land]
    const chimes = []
    const letters = []
    for (const [tick, input] of route.entries()) {
      step(s, input)
      assert.ok(!s.freeze && !s.rescues, land + ' failed on tick ' + tick)
      for (const event of s.events) {
        if (event.k === 'chime') chimes.push(tick)
        if (event.k === 'letter') letters.push(tick)
      }
      s.events.length = 0
    }
    assert.equal(story.mail, mail, land + ' lost mail')
    assert.ok(story.feather, land + ' feather')
    assert.ok(s.p.ground, land + ' final landing')
    if (land === 'crown') {
      assert.deepEqual(chimes, [207, 438, 656])
      assert.equal(story.phase, 3)
      assert.deepEqual(letters, [1069])

      continue
    }
    if (land !== 'town') assert.ok(s.p.x > s.width - 230, land + ' far gate')
    assert.equal(near(s)?.to, target, land + ' gate')
  }
})
