// End-to-end Clubhouse proof. The referee and the two browsers share a
// controlled clock, but the game, HTTP tickets, WebSockets and inputs are real.
import test from 'node:test'
import assert from 'node:assert/strict'
import { setTimeout as wait } from 'node:timers/promises'
import { mkdir } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { loopback } from './room-service/loopback.mjs'
import { digitalDriver } from './digital-driver.mjs'
import { velt } from './playtest/street-garage.mjs'
import { bundleMidnight } from './bundle.mjs'

const key = 'treehouse:midnight:drivers:v1:0'
const evidence = process.env.STREET_PROOF
async function photo(page, name) {
  if (evidence) await page.screenshot({ path: join(evidence, name + '.jpg'), quality: 94 })
}

async function until(check, label) {
  const deadline = Date.now() + 15000
  while (!check()) {
    assert.ok(Date.now() < deadline, 'Timed out waiting for ' + label)
    await wait(20)
  }
}

async function session(browser, site, guest, errors) {
  const { game, body, origin } = site
  const profile = velt(guest)
  const save = JSON.stringify({ version: 6, profile })
  const page = await browser.newPage({
    ...(guest
      ? { viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true }
      : { viewport: { width: 1536, height: 768 } }),
    reducedMotion: 'reduce',
  })
  const peer = {
    profile,
    page,
    save,
    body,
    seats: [],
    launches: [],
    kits: [],
    tickets: [],
    act: (selector) => (guest ? page.tap(selector) : page.click(selector)),
  }
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => {
    const u = new URL(r.request().url())
    if (u.origin !== origin) return r.abort()
    if (u.origin + u.pathname === game) return r.continue()
    if (u.pathname === '/ticket') {
      const headers = r.request().headers()
      peer.tickets.push([headers['x-race-action'], headers['x-race-grid']])
      return r.continue({ url: origin + '/api/race-night/ticket' })
    }
    return r.abort()
  })
  page.on('websocket', (socket) => {
    let grid = false
    socket.on('framesent', ({ payload }) => {
      if (
        /"(profile|garage|identity|money|wins|season|homecoming|builds|proven|tune|rating)"/.test(
          payload
        )
      )
        errors.push('Unexpected private data or computed stats in a client packet')
      if (payload.startsWith('{')) {
        const m = JSON.parse(payload)
        if (m.kit) peer.kits.push(m.kit)
      }
    })
    socket.on('framereceived', ({ payload }) => {
      const m = JSON.parse(payload)
      if (m.type === 'seat') peer.seats.push(m.seat)
      if (m.type === 'error') errors.push(m.message)
      if (m.type !== 'state') return
      if (!grid && m.phase === 'running') {
        grid = true
        peer.launches.push(m)
      }
      peer.state = m
    })
  })
  await page.addInitScript(
    ({ key, save }) => {
      if (!localStorage.getItem(key)) localStorage.setItem(key, save)
      const raf = window.requestAnimationFrame.bind(window)
      window.time = 1000
      performance.now = () => window.time
      window.requestAnimationFrame = (cb) => {
        if (cb.name !== 'loop') return raf(cb)
        window.stepFrame = cb
      }
      // Drop the connection on demand, leaving the tab alive. Only the
      // built-in reconnect logic can redeem the previously reserved seat.
      window.WebSocket = class extends WebSocket {
        constructor(...args) {
          super(...args)
          window.drop = () => this.close()
        }
      }
    },
    { key, save }
  )
  return peer
}

async function enter(peer, url) {
  const { page } = peer
  // The adapter serves an inert page so the browser assigns a real
  // loopback origin before the bundled game opens its WebSocket.
  await page.goto(url)
  await page.setContent(peer.body)
  await page.addScriptTag({ content: digitalDriver.toString() })
  await page.evaluate(() => {
    const look = Pass.look
    Pass.look = (car, ...args) => {
      window.sample = car
      return look(car, ...args)
    }
    const drive = digitalDriver(1.2)
    window.run = (frames, render) => {
      const proto = WebGL2RenderingContext.prototype
      const restore = { drawArrays: proto.drawArrays, drawElements: proto.drawElements }
      const key = (code, down) =>
        window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
      try {
        // Render the frames inspected in the test. Omit intermediate GPU draws.
        if (!render) proto.drawArrays = proto.drawElements = () => {}
        for (let i = 0; i < frames; i++) {
          if (window.sample && document.getElementById('stage').dataset.state === 'race') {
            const input = drive(window.sample)
            for (let n = 1; n < 12; n++) drive(window.sample)
            key('ArrowUp', true)
            key('ArrowDown', input.brake)
            key('ArrowLeft', input.steering < 0)
            key('ArrowRight', input.steering > 0)
            key('Space', input.drift)
          }
          window.time += 100
          window.stepFrame(window.time)
        }
      } finally {
        Object.assign(proto, restore)
      }
    }
    window.stepFrame(window.time)
  })
}

test(
  'Street Proven races two personal Velt builds on Blackpine, including a guest reconnect and a shared result',
  { timeout: 120000 },
  async (t) => {
    if (evidence) await mkdir(evidence, { recursive: true })
    let clock = Date.now()
    const service = await loopback({ clock: () => clock })
    t.after(() => service.close())
    const { origin } = service
    const game = origin + '/play/midnight-motor-club'
    const body = await bundleMidnight({ rooms: origin, music: 'off' })
    const browser = await chromium.launch({ channel: 'chrome' })
    t.after(() => browser.close())
    const errors = []
    const peers = await Promise.all(
      [false, true].map((guest) => session(browser, { origin, game, body }, guest, errors))
    )
    const all = (fn) => Promise.all(peers.map(fn))
    const [a, b] = peers
    const host = a.page
    await enter(a, game + '#live')
    await a.act('#clubHost')
    await host.locator('#liveAddress').waitFor()
    const invite = await host.textContent('#liveAddress')
    assert.ok(invite.startsWith(game + '#join='))
    await a.act('[data-rule="tuned"]')
    await host.selectOption('#nightVote', '1')
    await a.act('[data-density="off"]')
    await enter(b, invite)
    await b.page.locator('#nightGarage').waitFor()
    await b.page.selectOption('#nightVote', '1')
    for (const peer of peers) {
      const { page, profile, act } = peer
      await act('#nightGarage')
      await page.locator('#kitName').waitFor()
      assert.deepEqual(errors, [])
      assert.equal(await page.inputValue('#kitCar'), 'velt')
      assert.equal(await page.inputValue('#kitPlate'), profile.garage.velt.plate)
      assert.equal(await page.inputValue('#kitName'), profile.identity.name)
      assert.equal(await page.inputValue('#kitNumber'), profile.identity.number)
      assert.ok(
        (await page.innerText('#kitRating')).includes(String(Club.builtSpec(profile).rating))
      )
      await photo(page, 'garage-' + profile.identity.name)
      assert.deepEqual(peer.kits, [])
      await act('#kitApply')
      await all(({ page: p }) =>
        p.locator('#liveGrid bdi').filter({ hasText: profile.identity.name }).waitFor()
      )
      assert.deepEqual(peer.kits, [CrewKit.from(profile, 0, 'velt', true)])
    }
    const kits = peers.map(({ kits }) => kits[0])
    const tunes = peers.map(({ profile }) => Club.builtSpec(profile).tune)
    assert.ok(tunes[0].top > tunes[1].top && tunes[0].grip < tunes[1].grip)
    await a.act('#nightLimit [data-limit="210"]')
    await until(() => peers.every((p) => p.state.limit === 210), '210 limit')
    await all(({ page }) => page.locator('#liveReady:disabled').waitFor())
    await host.evaluate(() => window.stepFrame(window.time))
    await photo(host, 'over-limit')
    // Both builds start above the cap. Lower the engine to stock on each,
    // plus one suspension level on Cobalt. Only Share sends either edit.
    const engine = '#kitParts select[data-part=engine]'
    for (const [i, peer] of peers.entries()) {
      const { page, act, profile } = peer
      await act('#nightGarage')
      await page.locator('#kitApply:disabled').waitFor()
      assert.deepEqual(
        await page.locator(engine + ' option').evaluateAll((opts) => opts.map((o) => o.value)),
        ['2', '1', '0']
      )
      await page.selectOption(engine, '0')
      if (i === 0) {
        assert.ok(await page.isDisabled('#kitApply'))
        await page.selectOption('#kitParts select[data-part=suspension]', '1')
      }
      await page.locator('#kitApply:enabled').waitFor()
      assert.equal(peer.kits.length, 1)
      await photo(page, 'trim-' + profile.identity.name)
      await act('#kitApply')
      await until(
        () => peers.every((p) => !p.state.over[i]),
        'rating accepted for ' + profile.identity.name
      )
      assert.equal(CrewKit.level(peer.kits[1], 'engine'), 0)
    }
    await all(async ({ page }) => {
      await page.locator('#liveReady:enabled').waitFor()
      assert.deepEqual(await page.locator('#liveGrid .nightScore').allTextContents(), [
        '207',
        '209',
      ])
    })
    await host.evaluate(() => window.stepFrame(window.time))
    await photo(host, 'under-limit')
    await b.act('#liveReady')
    await host.locator('#liveGrid .locked').waitFor()
    await a.act('#nightLimit [data-limit="260"]')
    await until(
      () => peers.every((p) => p.state.limit === 260 && !p.state.ready.some(Boolean)),
      'fresh vote for 260'
    )
    for (const [i, peer] of peers.entries()) {
      const { page, act } = peer
      await act('#nightGarage')
      assert.equal(await page.inputValue(engine), '0')
      await act('#kitRevert')
      assert.equal(await page.inputValue(engine), '2')
      assert.equal(peer.kits.length, 2)
      await act('#kitApply')
      await until(
        () => peers.every((p) => CrewKit.level(p.state.kits[i], 'engine') === 2),
        'restore stage'
      )
      assert.deepEqual(peer.kits[2], kits[i])
    }
    await all(async ({ page, profile }) => {
      await page.locator('#liveReady:enabled').waitFor()
      assert.deepEqual(
        await page
          .locator('#nightCar option')
          .evaluateAll((list) => list.map((o) => o.value).filter(Boolean)),
        Club.roster.map((c) => c.id)
      )
      assert.deepEqual(
        await page.locator('#liveGrid .nightScore').allTextContents(),
        peers.map((p) => String(Club.builtSpec(p.profile).rating))
      )
      const marks = await page.locator('#liveGrid .nightBuild dd').allTextContents()
      assert.deepEqual(
        marks,
        kits.flatMap((kit) =>
          Club.buildParts.map(({ id }) => 'Stage ' + 'I'.repeat(CrewKit.level(kit, id)))
        )
      )
      await page.evaluate(() => window.stepFrame(window.time))
      await photo(page, 'lobby-' + profile.identity.name)
    })
    await b.act('#liveReady')
    await host.locator('#liveGrid .locked').waitFor()
    await a.act('#liveReady')
    await all(({ page }) => page.locator('#hud').waitFor())
    await until(() => peers.every((p) => p.launches.length === 1), 'both starts')
    const start = a.launches[0].startAt
    const verify = (m) => {
      assert.equal(m.startAt, start)
      assert.equal(m.grid, 3)
      assert.equal(m.raceRule, 'tuned')
      assert.equal(m.raceTrack, 1)
      assert.deepEqual(m.raceKits, kits)
      assert.deepEqual(
        m.players.map((p) => p.car.tune),
        tunes
      )
    }
    for (const peer of peers) verify(peer.launches[0])
    await b.page.tap('#pedals .drift')
    await host.keyboard.down('ArrowUp')
    const step = async (frames) => {
      clock += frames * 100
      await all(({ page }) => page.evaluate((frames) => window.run(frames, false), frames))
    }
    const countdown = start - clock
    clock = start
    await all(({ page }) =>
      page.evaluate((elapsed) => {
        window.time += elapsed
        window.stepFrame(window.time)
      }, countdown)
    )
    await all(async ({ page, profile }, i) => {
      assert.equal(await page.isVisible('#pads'), Boolean(i))
      const paints = await page.evaluate(() =>
        ['you', 'bot'].map((id) => document.getElementById(id).style.backgroundColor)
      )
      const expected = kits.map(
        (k) =>
          'rgb(' +
          k.paint
            .slice(1)
            .match(/../g)
            .map((hex) => parseInt(hex, 16))
            .join(', ') +
          ')'
      )
      assert.deepEqual(paints, i ? expected.reverse() : expected)
      await photo(page, 'start-' + profile.identity.name)
    })
    // Synchronize against a new authoritative position packet before
    // rendering the pair. The referee normally broadcasts at 20 Hz.
    const frame = async () => {
      clock += 100
      await until(() => peers.every((p) => p.state.now === clock), 'aligned clocks')
      await all(({ page }) => page.evaluate(() => window.run(1, true)))
    }
    await step(12)
    await frame()
    for (const { page, profile } of peers) {
      const other = peers.find((p) => p.page !== page).profile
      await photo(page, 'grid-' + profile.identity.name)
      const gap = await page.textContent('#gap')
      assert.ok(gap.includes(other.identity.name), gap)
      assert.ok(Number(await page.textContent('#km')) > 0)
    }
    await b.page.evaluate(() => window.drop())
    await until(() => !a.state.online[1], 'disconnect')
    await until(() => b.launches.length === 2 && a.state.online[1], 'guest recovery')
    verify(b.launches[1])
    assert.deepEqual(b.seats, [1, 1])
    assert.deepEqual(a.tickets, [['host', '3']])
    assert.deepEqual(b.tickets, [
      ['join', '3'],
      ['resume', '3'],
    ])
    for (let n = 0; n < 100 && a.state.phase === 'running'; n++) {
      await step(10)
      if ([2, 9, 24, 36].includes(n)) {
        await frame()
        await all(({ page, profile }) => photo(page, 'lap-' + profile.identity.name + '-' + n))
      }
    }
    await until(() => peers.every((p) => p.state.phase === 'result'), 'result')
    assert.deepEqual(a.state.places, b.state.places)
    assert.deepEqual(a.state.players, b.state.players)
    assert.deepEqual([...a.state.places].sort(), [1, 2])
    assert.ok(a.state.players.every((p) => p.car.done && !p.dnf))
    console.log(
      'Blackpine · ' +
        a.state.players
          .map(
            (p, i) => kits[i].name + ' ' + (Math.floor(p.car.time * 100) / 100).toFixed(2) + ' s'
          )
          .join(' / ')
    )
    await host.mouse.move(8, 8)
    await all(async ({ page, save, profile }) => {
      await page.locator('#liveReady').waitFor()
      await page.evaluate(() => window.stepFrame(window.time))
      assert.equal(await page.evaluate((k) => localStorage.getItem(k), key), save)
      assert.deepEqual(
        await page.locator('#liveGrid .nightSlot bdi').allTextContents(),
        a.state.places.map((_, i) => kits[a.state.places.indexOf(i + 1)].name)
      )
      await photo(page, 'result-' + profile.identity.name)
    })
    assert.deepEqual(errors, [])
  }
)
