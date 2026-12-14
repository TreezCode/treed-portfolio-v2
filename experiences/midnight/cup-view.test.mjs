import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { raceRooms } from './race-rooms.mjs'
import { digitalDriver } from './digital-driver.mjs'

// Run the real room, referee and browser in one process. Race controls are
// keyboard tapes on a synthetic server clock. Only the camera handoff runs
// in real time. The last race and the championship have different winners.
function controls(player, wait) {
  const car = structuredClone(player.car)
  const steer = digitalDriver(1.5)
  let codes = ''
  while (!car.done && codes.length < 120 * 240) {
    const input = codes.length < wait ? { throttle: false, steering: 0 } : steer(car)
    codes += GhostTape.encode(input)
    Pass.step(car, input)
  }
  return codes
}

async function routeRoom(page) {
  let now = 100,
    state,
    guest,
    id = 0
  const rooms = raceRooms({
    clock: () => now,
    invite: () => 'ABCD2345',
    token: () => String(++id),
    address: () => 'http://127.0.0.1:4351/ABCD2345',
    qr: () => null,
    share: true,
    send(peer, data) {
      if (!peer?.send) return
      if (data.type === 'state') state = data
      peer.send(JSON.stringify(data))
    },
  })
  function join() {
    guest = rooms.attach({ close() {} }, false)
    guest.message(
      JSON.stringify({ type: 'join', code: 'ABCD2345', blackpine: GhostTape.version(1), byo: 1 }),
      false
    )
    guest.message(JSON.stringify({ type: 'capabilities', cup: 1 }), false)
  }
  function advance() {
    now += 1000
    rooms.tick()
  }
  await page.routeWebSocket('ws://127.0.0.1:4351/live', (socket) => {
    const host = rooms.attach(socket, true)
    socket.onMessage((raw) => {
      const { type } = JSON.parse(raw)
      host.message(raw, false)
      if (type === 'create') join()
      if (type !== 'ready' || !state.ready[0]) return
      guest.message(
        JSON.stringify({ type: 'ready', round: state.round, revision: state.revision }),
        false
      )
      if (state.phase !== 'running') return
      const { round, startAt, players } = state
      const winner = round === 5 ? 1 : 0
      const tapes = players.map((p, i) => controls(p, i === winner ? 0 : 6 * 120))
      const duration = Math.max(...tapes.map((t) => t.length))
      for (let start = 0; start < duration; start += 360) {
        now = startAt + ((start + 360) * 1000) / 120
        ;[host, guest].forEach((link, i) =>
          link.message(
            JSON.stringify({
              type: 'input',
              round,
              start,
              codes: tapes[i].slice(start, start + 360),
            }),
            false
          )
        )
      }
      // A room repeats results both during and after the cinematic finish.
      rooms.tick()
      advance()
    })
  })
  return { join, advance, leave: () => guest.message(JSON.stringify({ type: 'leave' }), false) }
}

test('The Invitational shows each grid, one championship podium and a clean rematch after a departure', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(12000)
  const html = await bundleMidnight({ music: 'off' })
  await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  const room = await routeRoom(page)
  await page.goto('http://127.0.0.1:4350/test#live')
  await page.click('#cupToggle')
  const openings = await page.evaluateHandle(() => {
    const visits = { count: 0 }
    new MutationObserver((changes) => {
      for (const change of changes) {
        if (change.target.id === 'cupPodium' && change.oldValue === null) visits.count++
      }
    }).observe(document.body, { subtree: true, attributeFilter: ['open'], attributeOldValue: true })
    return visits
  })
  const roads = ['Glass District', 'Blackpine', 'Neon Harbor', 'Sable Pass', 'Sunbreak']
  assert.deepEqual(await page.locator('#cupRoads b').allTextContents(), roads)
  await page.click('#tourSelect')
  for (const [index, name] of roads.entries()) {
    const ready = page.locator('#liveReady').filter({ hasText: index + 1 + '/5' })
    await ready.waitFor()
    assert.equal(await page.textContent('#cupTrack strong'), name)
    assert.equal(await page.isVisible('#nightVote'), false)
    assert.equal(await page.isVisible('#cupPodium'), false)
    if (index === 1) {
      // The standings sit in the transparent part of the tools bar when
      // a short landscape display forces the lobby toward the top edge.
      await page.setViewportSize({ width: 844, height: 390 })
      await page.click('#cupToggle')
      await page.click('#tourClose')
      await page.setViewportSize({ width: 1366, height: 768 })
      await page.click('#cupTrack')
      assert.deepEqual(await page.locator('#tourTable strong').allTextContents(), [
        '10 pts',
        '6 pts',
      ])
      assert.match(await page.textContent('#cupRoads li:first-child em'), /P1.*\+10/)
      await page.click('#tourClose')
    }
    await ready.click()
  }
  await page.locator('#cupPodium[open]').waitFor()
  assert.equal(await page.textContent('#podiumTitle'), 'Ion')
  const scores = () => page.locator('#cupPodium tbody td:last-child').allTextContents()
  assert.deepEqual(await scores(), ['46', '34'])
  await page.getByRole('button', { name: 'Race 5 · Sunbreak' }).click()
  room.advance()
  await page.click('#cupDone')
  // A departure forces a fresh result render after dismissal. It must not
  // reopen the podium, clear the trophy or make a replacement eligible.
  room.leave()
  await page.locator('.nightSlot i').filter({ hasText: 'Left' }).waitFor()
  assert.equal(await page.isVisible('#cupPodium'), false)
  assert.equal(await page.isVisible('#liveReady'), false)
  assert.equal(await page.isVisible('#liveInvite'), false)
  assert.equal(await page.textContent('#liveTitle'), 'Nova won')
  assert.equal(await openings.evaluate((visits) => visits.count), 1)
  await page.click('#cupReview')
  assert.deepEqual(await scores(), ['46', '34'])
  assert.equal(await openings.evaluate((visits) => visits.count), 2)
  await page.click('#cupDone')
  await page.click('#cupAgain')
  await page.click('#tourSingle')
  await page.locator('#liveInvite').waitFor()
  assert.equal(await page.textContent('#cupTrack strong'), roads[0])
  room.join()
  await page.click('#liveReady')
  await page.locator('#liveReady').filter({ hasText: '2/5' }).waitFor()
  room.leave()
  await page.locator('#cupAgain').waitFor()
  assert.equal(await page.isVisible('#cupReview'), false)
  assert.equal(await page.isVisible('#liveInvite'), false)
  await page.click('#cupToggle')
  await page.click('#tourSingle')
  await page.click('#tourSingle')
  await page.locator('#nightVote').waitFor()
  assert.equal(await page.isVisible('#liveInvite'), true)
  assert.deepEqual(errors, [])
})
