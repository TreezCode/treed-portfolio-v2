// A flight test pilot leads each turn by the time it takes to coast to rest.
// The simulation still takes only directional and dash inputs.
import assert from 'node:assert/strict'
import './game.js'
import './journey.js'
import './flight.js'
const story = Afterlight.blank()
const s = MorrowFlight.launch(story)
const path = []
for (let i = 0; i < 3600 && !s.arrived; i++) {
  const p = s.p,
    g = s.gates.find((g) => !g.passed)
  const distance = g ? g.x - s.dist : Infinity
  const dy = (g?.y || 270) - p.y - p.vy * 0.088
  const input = {
    held: dy < -3,
    dive: dy > 3,
    dash: !!(g && distance < 68 && distance >= 64),
    dir: 0,
  }
  path.push(input)
  MorrowFlight.step(s, input)
}

assert.equal(s.hits, 18)
assert.equal(s.bonus, 18)
assert.ok(s.arrived)
export default path
