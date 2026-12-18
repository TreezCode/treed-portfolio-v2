// From the repo root, run with --finish to follow both Balanced races to the
// flag and rematch. No stored Chrome profile, live host or user files are used.
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
import { createServer } from 'node:net'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { hostRaces } from './live-server.mjs'

const dir = 'output/playwright/race-night/browser'
const finish = process.argv.includes('--finish')
const key = 'treehouse:midnight:drivers:v1:'
const report = { finish, runs: [], errors: [] }
const capture = (page, name) => page.screenshot({ path: dir + '/' + name + '.jpg', quality: 92 })
const ids = Club.roster.map((car) => car.id)
assert.equal(ids.length, 16)

// Unlock the same four cars in both test garages. Use the actual sale and
// workshop rules so the imported file must pass the v4 journey checks.
function garage(selected, guest) {
  const p = { ...Club.defaultProfile(), money: 99000, round: 12, wins: 12, races: 13 }
  assert.ok(Club.purchase(p, 'tr33z'))
  p.garage.tr33z.plate = 'PRIVATE'
  assert.ok(Club.discover(p))
  for (let second = 0; second < 3; second++)
    assert.ok(
      Club.recordProject(
        p,
        { mode: 'second', second, car: { id: 'rookery' }, part: 'grip' },
        { won: true, time: [16.47, 34.26, 73.04][second], clean: 3, exit: 195, brakeAt: 130 }
      )
    )
  assert.ok(Club.takeKeys(p, 'grip'))
  for (const chapter of ['tern', 'relay', 'meridian']) {
    assert.ok(Club.openTrip(p, chapter))
    for (let leg = 0; leg < 3; leg++)
      assert.ok(
        Club.recordTrip(
          p,
          { mode: 'way', chapter, leg, car: { id: chapter } },
          { won: true, time: [14.93, 29.56, 45.78][leg] }
        )
      )
    assert.ok(Club.buyTrip(p, chapter, Club.getCar(chapter).price))
  }
  p.selected = selected
  const item = p.garage[selected]
  for (const part of guest ? ['grip', 'brake'] : Club.parts.map((v) => v.id))
    if (!item.parts.includes(part)) assert.ok(Club.install(p, part))
  Object.assign(item, {
    paint: guest ? '#ef3867' : '#1cc9bf',
    plate: guest ? 'SPARK' : 'JETTY',
    style: Club.appearance({ finish: 1, livery: 2, accent: 2, wheels: 2, glow: guest ? 3 : 1 }),
  })
  p.identity = Club.identity(
    p,
    guest ? { name: 'Sparks', number: '82' } : { name: 'Jetty', number: '23' }
  )
  return {
    game: 'Midnight Motor Club',
    version: 4,
    profile: p,
    night: {},
    mastery: {},
    mill: {},
    lumen: {},
    afterburn: {},
  }
}

// Give guests a distinct loopback origin, without binding the LAN preview.
const probe = createServer()
await new Promise((resolve, reject) => probe.once('error', reject).listen(0, '127.0.0.1', resolve))
const { port } = probe.address()
await new Promise((resolve) => probe.close(resolve))
const [html] = await Promise.all([
  bundleMidnight({ offline: true, music: 'off' }),
  mkdir(dir, { recursive: true }),
])
const server = await hostRaces({
  html: html
    .replaceAll("'4351'", "'" + port + "'")
    .replaceAll('127.0.0.1:4351', '127.0.0.1:' + port),
  network: { address: '127.0.0.2', cidr: '127.0.0.2/8' },
  port,
})
const base = 'http://127.0.0.1:' + port

async function player(browser, seat, phoneHost) {
  const touch = seat === 1 || (!seat && phoneHost)
  const page = await browser.newPage(
    touch
      ? {
          viewport: seat ? { width: 844, height: 390 } : { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
        }
      : { viewport: { width: 1366, height: 768 } }
  )
  const peer = { page, touch, seats: [], kits: [], launches: [] }
  page.setDefaultTimeout(15000)
  page.on('pageerror', (e) => report.errors.push(e.message))
  page.on('websocket', (ws) => {
    let round = 0
    ws.on('framesent', ({ payload }) => {
      // Never retain invitations or session tokens. Only the chosen kit can leave.
      if (
        /"(profile|garage|identity|money|wins|races|journey|second|contracts|season|homecoming|tune|rating)"|PRIVATE/.test(
          payload
        )
      )
        report.errors.push('Unexpected private fields from seat ' + seat)
      const m = JSON.parse(payload)
      if (['create', 'join'].includes(m.type) && (m.grid !== 3 || m.byo !== 1))
        report.errors.push('Missing grid capabilities')
      if (m.kit) peer.kits.push(m.kit)
    })
    ws.on('framereceived', ({ payload }) => {
      const m = JSON.parse(payload)
      if (m.type === 'seat') peer.seats.push(m.seat)
      if (m.type !== 'state') return
      if (m.phase === 'running' && m.round !== round) {
        peer.launches.push(m)
        round = m.round
      }
      if (m.phase === 'result') peer.result ??= m
    })
  })
  return peer
}

async function share(peer, save, fromFile, prefix) {
  const { page } = peer
  const { profile } = save
  await page.click('#nightGarage')
  if (fromFile)
    await page.setInputFiles('#kitFile', {
      name: 'test-driver-v4.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(save)),
    })
  await page.waitForFunction(
    (name) => document.getElementById('kitName').value === name,
    profile.identity.name
  )
  assert.equal(await page.inputValue('#kitCar'), profile.selected)
  assert.deepEqual(
    await page.locator('#kitCar option').evaluateAll((items) => items.map((v) => v.value)),
    ids.filter((id) => profile.garage[id])
  )
  assert.equal(await page.inputValue('#kitPlate'), profile.garage[profile.selected].plate)
  assert.equal(await page.textContent('#kitRating'), 'Rating 171')
  assert.equal(
    await page.locator('#kitParts .parked').count(),
    profile.garage[profile.selected].parts.length
  )
  assert.equal(peer.kits.length, 0)
  await capture(page, prefix + '-' + profile.selected + '-entry')
  await page.click('#kitApply')
  await page.locator('#liveGrid bdi').filter({ hasText: profile.identity.name }).waitFor()
  assert.deepEqual(peer.kits, [CrewKit.from(profile, 0, profile.selected)])
}

function verify(packet, rule, picks, kits, track) {
  const cars = rule === 'matched' ? picks.map(() => picks[0]) : picks
  assert.equal(packet.grid, 3)
  assert.equal(packet.raceRule, rule)
  assert.equal(packet.raceTrack, track)
  assert.deepEqual(packet.raceCars, cars)
  assert.deepEqual(packet.raceKits, kits)
  for (const [i, id] of cars.entries()) {
    const tune = packet.players[i].car.tune
    assert.deepEqual(tune, CrewKit.car(id, kits[i], rule).tune)
    if (rule === 'balanced') assert.deepEqual(tune, CrewKit.car(id, null, rule).tune)
    else assert.deepEqual(tune, Club.spec(id, rule === 'tuned' ? kits[i] : null).tune)
  }
}

const storage = (page) =>
  page.evaluate(
    (base) =>
      Object.entries(localStorage)
        .filter(([k]) => k.startsWith(base))
        .sort(),
    key
  )
const chooseRule = async (host, rule) => {
  const button = host.locator('[data-rule="' + rule + '"]')
  if ((await button.getAttribute('aria-pressed')) !== 'true') await button.click()
  await host.locator('[data-rule="' + rule + '"][aria-pressed=true]').waitFor()
}
async function run(browser, picks, track, rules) {
  const size = picks.length
  const phoneHost = rules[0] === 'matched'
  const peers = await Promise.all(picks.map((_, i) => player(browser, i, phoneHost)))
  const [{ page: host }, { page: guest }] = peers
  const all = (fn) => Promise.all(peers.map(({ page }, i) => fn(page, i)))
  const saved = [garage(picks[0], false), garage(picks[1], true)]
  const prefix = size + 'p-' + rules[0]
  await host.addInitScript(
    ({ key, profile }) => {
      localStorage.setItem(key + '0', JSON.stringify({ version: 1, profile }))
    },
    { key, profile: saved[0].profile }
  )
  await host.goto(base + '/')
  await host.click('[data-action="live"]')
  await host.locator('[data-rule="balanced"][aria-pressed=true]').waitFor()
  await host.click('[data-size="' + size + '"]')
  await host.click(phoneHost ? '[data-density="busy"]' : '[data-density="off"]')
  await host.selectOption('#nightVote', String(track))
  await host.locator('#liveAddress').waitFor()
  const invite = 'http://' + (await host.innerText('#liveAddress'))
  assert.equal(new URL(invite).origin, server.base)
  for (const { page } of peers.slice(1)) {
    await page.goto(invite)
    await page.locator('#nightGarage').waitFor()
  }
  const before = await all(storage)
  await all(async (page, i) => {
    assert.deepEqual(
      await page.locator('#nightCar option').evaluateAll((items) => items.map((v) => v.value)),
      ids
    )
    await page.selectOption('#nightVote', String(track))
    if (i === 2) await page.selectOption('#nightCar', picks[i])
  })
  // Every car must survive a real room ballot, including the four additions.
  if (!report.runs.length) {
    const hints = new Set()
    for (const id of ids) {
      await guest.selectOption('#nightCar', id)
      await host
        .locator('#liveGrid .nightSlot')
        .nth(1)
        .getByText(Club.getCar(id).name, { exact: false })
        .first()
        .waitFor()
      const hint = await guest.textContent('#nightHint')
      assert.ok(hint && !hint.includes('undefined'))
      hints.add(hint)
    }
    assert.equal(hints.size, ids.length)
  }
  for (const [i, save] of saved.entries()) await share(peers[i], save, !!i, prefix)
  const kits = peers.map((p) => p.kits[0] ?? null)
  const names = kits.map((k, i) => k?.name || CrewKit.seats[i].name)
  await guest.locator('#liveReady').tap()
  await host.locator('#liveGrid .locked').waitFor()
  await chooseRule(host, 'matched')
  await guest.locator('#nightCar:disabled').waitFor()
  await host.locator('#liveGrid .locked').waitFor({ state: 'detached' })
  for (const [round, rule] of rules.entries()) {
    const label = prefix + (round ? '-rematch-' + rule : '')
    await chooseRule(host, rule)
    await all((p) =>
      p.locator('[data-rule="' + rule + '"][aria-pressed=true]').waitFor({ state: 'attached' })
    )
    await all(async (p, i) => {
      const model = rule === 'matched' ? picks[0] : picks[i]
      assert.equal(await p.textContent('#nightCar option:checked'), Club.getCar(model).name)
    })
    if (round) {
      assert.equal(await guest.textContent('#liveReady'), 'Rematch')
      await host.locator('#liveGrid .nightNext').first().waitFor()
    }
    await all((p, i) => capture(p, label + '-grid-' + i))
    if (phoneHost) {
      await host.setViewportSize({ width: 667, height: 375 })
      await capture(host, label + '-compact-host')
    }
    await all((p, i) => (peers[i].touch ? p.tap('#liveReady') : p.click('#liveReady')))
    await all((p) => p.locator('#hud').waitFor())
    const start = peers[0].launches.at(-1)
    for (const [i, peer] of peers.entries()) {
      const packet = peer.launches.at(-1)
      assert.equal(peer.seats.at(-1), i)
      assert.equal(packet.round, round + 1)
      assert.equal(packet.raceTraffic, phoneHost ? 'busy' : false)
      assert.equal(packet.startAt, start.startAt)
      verify(packet, rule, picks, kits, track)
    }
    const colors = ['rgb(28, 201, 191)', 'rgb(239, 56, 103)', 'rgb(217, 149, 255)'].slice(0, size)
    await all(async (page, i) => {
      assert.equal(await page.isVisible('#pads'), peers[i].touch)
      const paint = await page.evaluate(
        (size) =>
          ['you', 'bot', 'rook']
            .slice(0, size)
            .map((id) => document.getElementById(id).style.backgroundColor),
        size
      )
      assert.deepEqual(paint, [colors[i], ...colors.filter((_, j) => j !== i)])
      if (peers[i].touch) await page.tap('#pedals .drift')
      else await page.keyboard.down('ArrowUp')
    })
    const speed = (p) =>
      p.waitForFunction(() => Number(document.getElementById('km').textContent) > 50)
    await all(speed)
    await all((p, i) => capture(p, label + '-race-' + i))
    const hud = await all(async (p, i) => {
      const [gap, time] = await Promise.all([p.textContent('#gap'), p.textContent('#timer')])
      assert.ok(
        names.some((name, j) => j !== i && gap.includes(name)),
        gap
      )
      assert.notEqual(time, '0:00.00')
      return { gap, time }
    })
    const run = {
      rule,
      cars: start.raceCars,
      track: Club.tracks[track].name,
      traffic: start.raceTraffic,
      hud,
    }
    report.runs.push(run)
    console.log('Started', rule, run.track, run.cars, hud)
    if (rule === 'balanced') {
      await guest.reload()
      await guest.locator('#hud').waitFor()
      await guest.tap('#pedals .drift')
      await speed(guest)
      assert.deepEqual(peers[1].seats, [1, 1])
      assert.equal(peers[1].launches.at(-1).startAt, start.startAt)
      verify(peers[1].launches.at(-1), rule, picks, kits, track)
      await capture(guest, label + '-rejoined')
    }
    if (round + 1 < rules.length) {
      // Real time and normal physics. No steering, so these measure completion
      // and scoring only. Use the separate driving benchmark for pace.
      await all((p) => p.locator('#liveReady').waitFor({ timeout: 250000 }))
      await all((p) => p.keyboard.up('ArrowUp'))
      const { places, players } = peers[0].result
      assert.ok(players.every(({ car, dnf }) => car.done && !dnf))
      const order = picks.map((_, i) => i).sort((a, b) => places[a] - places[b])
      const podiums = await all((p) =>
        p
          .locator('#liveGrid .nightSlot')
          .evaluateAll((items) =>
            items.map((node) => [
              node.querySelector('bdi').textContent,
              node.querySelector('span').textContent,
            ])
          )
      )
      for (const [i, peer] of peers.entries()) {
        verify(peer.result, rule, picks, kits, track)
        assert.deepEqual(peer.result.places, places)
        assert.deepEqual(podiums[i], podiums[0])
      }
      for (const [position, i] of order.entries()) {
        const cs = Math.floor(players[i].car.time * 100)
        const stamp =
          Math.floor(cs / 6000) +
          ':' +
          String(Math.floor(cs / 100) % 60).padStart(2, '0') +
          '.' +
          String(cs % 100).padStart(2, '0')
        assert.equal(podiums[0][position][0], names[i])
        assert.ok(podiums[0][position][1].startsWith(stamp))
      }
      run.podium = podiums[0]
      console.log('Finished', run.podium)
      await all((p, i) => capture(p, label + '-finish-' + i))
    }
  }
  if (phoneHost) await host.tap('#pause')
  else await host.keyboard.press('Escape')
  await host.click('#liveQuit')
  await host.locator('[data-action="live"]').waitFor()
  assert.deepEqual(await all(storage), before)
  assert.deepEqual(report.errors, [])
  await all((p) => p.context().close())
}

let browser
try {
  browser = await chromium.launch({ channel: 'chrome', args: ['--no-proxy-server'] })
  const pair = ['tern', 'rookery']
  const trio = ['relay', 'meridian', 'tern']
  await run(browser, pair, 3, finish ? ['balanced', 'stock'] : ['balanced'])
  await run(browser, trio, 2, finish ? ['balanced', 'tuned'] : ['balanced'])
  if (!finish) {
    await run(browser, pair, 3, ['stock'])
    await run(browser, trio, 2, ['tuned'])
  }
  await run(browser, trio, 1, ['matched'])
} catch (err) {
  report.errors.push(err.message)
  throw err
} finally {
  await browser?.close()
  server.close()
  await writeFile(dir + (finish ? '/finish.json' : '/smoke.json'), JSON.stringify(report, null, 2))
}
