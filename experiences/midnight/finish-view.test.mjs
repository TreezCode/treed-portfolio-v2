import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { referee } from './referee.mjs'

// Two-seat replay of the camera handoff. The test owns a synthetic clock and
// snapshots, including the late result packets sent during the winner's shot.
test('two drivers see the flag, live chase, then the official podium in reduced motion', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const html = await bundleMidnight()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  const judge = referee(2)
  judge.ready(0, 0)
  judge.ready(1, 0)
  const snapshot = judge.snapshot(3500)
  const state = {
    ...snapshot,
    type: 'state',
    size: 2,
    track: 3,
    byo: false,
    cars: snapshot.raceCars,
    now: 103500,
    deadline: 138500,
    online: [true, true],
    occupied: [true, true],
    votes: [3, 3],
    wins: [0, 0],
    traffic: false,
    rule: 'stock',
    revision: 1,
  }
  const [you, other] = state.players
  Object.assign(you.car, { s: 4200, speed: 65, time: 100, done: true })
  Object.assign(other.car, { s: 3850, speed: 47, time: 100 })
  you.tick = other.tick = 12000
  let send
  await page.routeWebSocket('ws://127.0.0.1:4351/live', (ws) => {
    send = () => ws.send(JSON.stringify(state))
    ws.onMessage((payload) => {
      const data = JSON.parse(payload)
      if (data.type === 'create') {
        ws.send(
          JSON.stringify({
            type: 'seat',
            seat: 0,
            code: 'ABCD',
            token: 'local',
            url: 'http://localhost/ABCD',
          })
        )
        send()
      }
    })
  })
  await page.goto('http://127.0.0.1:4350/test#live')
  await page.locator('#stage[data-camera-cut="flag"]').waitFor()
  assert.equal(await page.locator('#pads').isVisible(), false)
  await page.locator('#stage[data-camera-cut="spectate"]').waitFor()
  assert.equal(await page.textContent('#castTitle'), 'Nova')
  assert.equal(await page.isVisible('#castNext'), false)
  state.online[1] = false
  send()
  await page.locator('#stage[data-camera-cut="waiting"]').waitFor()
  state.online[1] = true
  other.car.s = 3950
  send()
  await page.locator('#stage[data-camera-cut="spectate"]').waitFor()
  Object.assign(other.car, { s: 4200, time: 107.17, done: true })
  Object.assign(state, { phase: 'result', places: [1, 2], winner: 0, wins: [1, 0] })
  send()
  send()
  await page.locator('#liveReady').waitFor()
  assert.equal(await page.textContent('#liveTitle'), 'You won')
  assert.equal(await page.isVisible('#cast'), false)
  assert.equal(await page.locator('#stage').getAttribute('data-camera-cut'), null)
  assert.deepEqual(errors, [])
})
