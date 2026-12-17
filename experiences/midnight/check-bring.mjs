// Run from the project root with Chrome installed. Pass --finish to follow the
// tuned heat to its podium on the real race clock. Both addresses are loopback.
// The fixed preview ports, actual drivers, internet pilot and audio stay untouched.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { hostRaces } from './live-server.mjs'

const dir = 'output/playwright/bring/check'
const finish = process.argv.includes('--finish')
const key = 'treehouse:midnight:drivers:v1:'
const [html] = await Promise.all([
  bundleMidnight({ offline: true, online: true }),
  mkdir(dir, { recursive: true }),
])
const errors = []
const report = []
const shot = (p, id) => p.screenshot({ path: dir + '/' + id + '.jpg', quality: 92 })
const careers = [
  career('Night Shift', '16', 'comet', 'OWL16', '#1cc9bf', ['grip', 'brake'], 3),
  career('Red Fox', '82', 'hammer', 'CUB82', '#ef3867', ['engine', 'gears'], 5),
]
// Allocate a test port before embedding the client address. A browser receiving
// a mocked navigation can deny the WebSocket even when both are loopback.
const probe = createServer()
await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve))
const { port } = probe.address()
await new Promise((resolve) => probe.close(resolve))
const server = await hostRaces({
  html: html
    .replaceAll("'4351'", "'" + port + "'")
    .replaceAll('127.0.0.1:4351', '127.0.0.1:' + port),
  network: { address: '127.0.0.2', cidr: '127.0.0.2/8' },
  port,
})
const base = 'http://127.0.0.1:' + port

function career(name, number, car, plate, paint, parts, glow) {
  const p = { ...Club.defaultProfile(), money: 53281, round: 3, wins: 3, races: 4 }
  assert.ok(Club.purchase(p, 'tr33z'))
  p.garage.tr33z.plate = 'PRIVATE'
  assert.ok(Club.purchase(p, car))
  for (const id of parts) assert.ok(Club.install(p, id))
  Object.assign(p.garage[car], {
    plate,
    paint,
    style: Club.appearance({ livery: 3, glow, wheels: 2, accent: 2, finish: 1, aero: 2 }),
  })
  p.identity = Club.identity(p, { name, number })
  return { game: 'Midnight Motor Club', version: 1, profile: p }
}

async function player(browser, seat) {
  const page = await browser.newPage(
    seat
      ? { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }
      : { viewport: { width: 1366, height: 768 } }
  )
  const peer = { page, shared: [], starts: [], seats: [] }
  page.setDefaultTimeout(20000)
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('websocket', (socket) => {
    const run = peer.starts.length
    socket.on('framesent', ({ payload }) => {
      // A second car with a distinctive plate and the profile fields above
      // must never leave either browser. Keep seat credentials out of logs.
      if (
        /"(profile|garage|identity|money|wins|races|contracts|season|homecoming|tune|rating)"|PRIVATE/.test(
          payload
        )
      )
        errors.push('Private or derived data sent by seat ' + seat)
      const m = JSON.parse(payload)
      if (m.kit) peer.shared.push(m.kit)
    })
    socket.on('framereceived', ({ payload }) => {
      const m = JSON.parse(payload)
      if (m.type === 'seat') peer.seats.push(m.seat)
      if (m.type === 'state' && m.phase === 'running' && peer.starts.length === run)
        peer.starts.push(m)
      if (m.type === 'state' && m.phase === 'result' && !peer.result) peer.result = m
    })
  })
  if (!seat) {
    await page.addInitScript(
      ({ key, save }) => {
        if (!localStorage.getItem(key + '1')) {
          localStorage.setItem(key + 'slot', '1')
          localStorage.setItem(key + '1', save)
        }
      },
      { key, save: JSON.stringify(careers[0]) }
    )
  }
  return peer
}

function checkRace(start, rule, ids, kits) {
  assert.equal(start.raceRule, rule)
  assert.deepEqual(start.raceCars, ids)
  assert.deepEqual(start.raceKits, kits)
  assert.equal(start.raceTrack, 1)
  assert.equal(start.raceTraffic, 'busy')
  for (const [seat, id] of ids.entries()) {
    const item = rule === 'tuned' ? kits[seat] : null
    assert.deepEqual(start.players[seat].car.tune, Club.spec(id, item).tune)
  }
}

async function race(browser, rule) {
  const peers = await Promise.all([0, 1, 2].map((seat) => player(browser, seat)))
  const all = (fn) => Promise.all(peers.map(({ page }, i) => fn(page, i)))
  const [{ page: host }, { page: guest }, { page: friend }] = peers
  const tuned = rule === 'tuned'
  const ids = rule === 'matched' ? Array(3).fill('comet') : ['comet', 'hammer', 'kestrel']
  await host.goto(base + '/')
  await host.click('[data-action="live"]')
  await host.click('[data-size="3"]')
  await host.click('[data-density="busy"]')
  await host.selectOption('#nightVote', '1')
  await host.locator('#liveAddress').waitFor()
  const invite = 'http://' + (await host.innerText('#liveAddress'))
  assert.equal(new URL(invite).origin, server.base)
  for (const p of [guest, friend]) {
    await p.goto(invite)
    await p.locator('#nightGarage').waitFor()
  }
  await friend.selectOption('#nightCar', 'kestrel')
  await all((p) => p.selectOption('#nightVote', '1'))
  for (const [i, p] of [host, guest].entries()) {
    const { profile } = careers[i]
    await p.click('#nightGarage')
    if (i) {
      await p.setInputFiles('#kitFile', {
        name: 'midnight-driver-01.json',
        mimeType: 'application/json',
        buffer: Buffer.from(JSON.stringify(careers[i])),
      })
    }
    await p.waitForFunction(
      (n) => document.getElementById('kitName').value === n,
      profile.identity.name
    )
    await p.selectOption('#kitCar', profile.selected)
    assert.equal(await p.inputValue('#kitPlate'), profile.garage[profile.selected].plate)
    assert.equal(await p.inputValue('#kitNumber'), profile.identity.number)
    if (tuned) await shot(p, i ? 'import' : 'career')
    assert.equal(peers[i].shared.length, 0)
    await p.click('#kitApply')
    await all((q) =>
      q.locator('#liveGrid').getByText(profile.identity.name, { exact: false }).first().waitFor()
    )
  }
  const kits = peers.map(({ shared }, i) => {
    assert.equal(shared.length, i === 2 ? 0 : 1)
    if (i === 2) return null
    const { profile } = careers[i]
    const item = profile.garage[profile.selected]
    const [kit] = shared
    assert.equal(kit.name, profile.identity.name)
    assert.equal(kit.number, profile.identity.number)
    assert.equal(kit.id, profile.selected)
    assert.equal(kit.paint, item.paint)
    assert.equal(kit.plate, item.plate)
    assert.deepEqual(kit.style, item.style)
    assert.deepEqual(kit.parts, item.parts)
    return kit
  })
  await host.click('[data-rule="' + rule + '"]')
  await all((p) =>
    p.locator('[data-rule="' + rule + '"][aria-pressed="true"]').waitFor({ state: 'attached' })
  )
  if (tuned) await all((p, i) => shot(p, 'lobby-' + i))
  await all((p) => p.click('#liveReady'))
  await all((p) => p.locator('#hud').waitFor())
  const start = peers[0].starts[0]
  checkRace(start, rule, ids, kits)
  for (const [seat, peer] of peers.entries()) {
    assert.deepEqual(peer.seats, [seat])
    assert.equal(peer.starts[0].startAt, start.startAt)
    checkRace(peer.starts[0], rule, ids, kits)
  }
  await all(async (p, i) => {
    assert.equal(await p.isVisible('#pads'), !!i)
    const paint = await p.evaluate(() =>
      ['you', 'bot', 'rook'].map((id) => document.getElementById(id).style.backgroundColor)
    )
    const colors = ['rgb(28, 201, 191)', 'rgb(239, 56, 103)', 'rgb(217, 149, 255)']
    assert.deepEqual(paint, [colors[i], ...colors.filter((_, j) => i !== j)])
  })
  const speed = (p) =>
    p.waitForFunction(() => Number(document.getElementById('km').textContent) > 32)
  // Run the long heat on keyboard. For the shorter launches drive the guest
  // via a touch on the actual gas pad to verify it remains unobstructed.
  if (tuned) await all((p) => p.keyboard.down('ArrowUp'))
  else {
    const session = await guest.context().newCDPSession(guest)
    const gas = await guest.locator('#pedals .drift').boundingBox()
    await Promise.all([
      host.keyboard.down('ArrowUp'),
      session.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x: gas.x + gas.width / 2, y: gas.y + gas.height / 2, id: 1 }],
      }),
      friend.keyboard.down('ArrowUp'),
    ])
  }
  await all(speed)
  const gap = await friend.textContent('#gap')
  assert.match(gap, /Night Shift|Red Fox/)
  if (tuned) {
    await all((p, i) => shot(p, 'race-' + i))
    await guest.keyboard.up('ArrowUp')
    await guest.reload()
    await guest.locator('#hud').waitFor()
    assert.deepEqual(peers[1].seats, [1, 1])
    const rejoin = peers[1].starts[1]
    assert.equal(rejoin.startAt, start.startAt)
    checkRace(rejoin, rule, ids, kits)
    await guest.keyboard.down('ArrowUp')
    await speed(guest)
    await shot(guest, 'rejoin')
  } else {
    assert.ok(await guest.isVisible('#pads'))
    await shot(guest, rule + '-touch')
  }
  let places
  if (finish && tuned) {
    // Holding the accelerator without steering exercises the transition from
    // a real race to its standings. Use a separate test to measure race pace.
    await all((p) => p.locator('#liveReady').waitFor({ timeout: 250000 }))
    await all((p) => p.keyboard.up('ArrowUp'))
    places = peers[0].result.places
    assert.deepEqual([...places].sort(), [1, 2, 3])
    for (const peer of peers) {
      assert.deepEqual(peer.result.places, places)
      assert.deepEqual(
        peer.result.wins,
        places.map((place) => Number(place === 1))
      )
      checkRace(peer.result, rule, ids, kits)
      assert.ok(peer.result.players.every((driver) => driver.car.done && !driver.dnf))
    }
    const podiums = await all((p) => p.locator('#liveGrid bdi').allTextContents())
    assert.deepEqual(podiums[0], podiums[1])
    assert.deepEqual(podiums[0], podiums[2])
    const names = [kits[0].name, kits[1].name, 'Luna']
    assert.deepEqual(
      podiums[0],
      [1, 2, 3].map((n) => names[places.indexOf(n)])
    )
    await all((p, i) => shot(p, 'finish-' + i))
    await host.click('#liveBack')
  } else {
    await host.keyboard.press('Escape')
    await host.click('#liveQuit')
  }
  await host.locator('[data-action="live"]').waitFor()
  await all(async (p, i) => {
    const store = await p.evaluate(
      (prefix) =>
        Object.keys(localStorage)
          .filter((k) => k.startsWith(prefix))
          .sort()
          .map((k) => [k, localStorage[k]]),
      key
    )
    assert.deepEqual(
      store,
      i
        ? []
        : [
            [key + '1', JSON.stringify(careers[0])],
            [key + 'slot', '1'],
          ]
    )
  })
  assert.deepEqual(errors, [])
  await all((p) => p.context().close())
  const result = {
    rule,
    ids,
    gap,
    seats: peers.map((p) => p.seats),
    traffic: start.raceTraffic,
    places,
  }
  console.log(result)
  report.push(result)
}

let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--no-proxy-server'] })
  for (const rule of ['tuned', 'matched', 'stock']) await race(browser, rule)
  await writeFile(
    dir + (finish ? '/finish.json' : '/results.json'),
    JSON.stringify(report, null, 2)
  )
} finally {
  await browser?.close()
  server.close()
}
