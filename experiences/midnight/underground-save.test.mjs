import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import './drive.js'
import './club.js'
import './ghost-tape.js'
import './pine-run.js'
import './afterburn.js'
import './crew-kit.js'
import './portable.js'
import { createKeeper } from './keeper-service/local.mjs'
import { bundleMidnight } from './bundle.mjs'

function drivers() {
  const profile = { ...Club.defaultProfile(), money: 23000, round: 6 }
  assert.ok(Club.purchase(profile, 'tr33z'))
  assert.ok(Club.openTrip(profile, 'tern'))
  for (const leg of [0, 1, 2]) {
    const race = { mode: 'way', chapter: 'tern', car: { id: 'tern' }, leg }
    assert.ok(Club.recordTrip(profile, race, { won: true, time: 25 + leg }))
  }
  assert.ok(Club.buyTrip(profile, 'tern', 8400))
  const earlier = structuredClone(profile)
  assert.ok(Club.sign(profile, 'apex'))
  for (const index of [0, 1, 2]) {
    const race = { mode: 'underground', car: { id: 'tern' }, partner: 'apex', index }
    const result = { time: 36 + index, won: true, lane: index % 2, links: 4, impacts: 0 }
    assert.ok(Club.duel(profile, race, result).earned)
  }
  profile.garage.tern.style = Club.appearance({ livery: 4, glow: 3 })
  return { earlier, profile }
}

test('Underground v5 keeps a Tern and earned vinyl, rejecting a hidden, absent or invalid history', () => {
  const { earlier, profile } = drivers()
  const raw = {
    game: PortableDriver.game,
    version: 5,
    profile,
    night: {},
    mill: {},
    mastery: {},
    lumen: { tern: 1 },
    afterburn: {},
  }
  assert.equal(PortableDriver.format({ ...raw, profile: earlier }), 4)
  assert.equal(PortableDriver.format(raw), 5)
  const locked = structuredClone(raw)
  locked.profile.garage.tern.style.livery = 5
  assert.throws(() => PortableDriver.validate(locked))
  const file = PortableDriver.validate(raw)
  assert.equal(file.version, 5)
  assert.equal(Club.rep(file.profile), 45)
  assert.deepEqual(file.profile.underground, profile.underground)
  assert.deepEqual(file.profile.journey, earlier.journey)
  const kit = CrewKit.from(file.profile, 0, 'tern')
  assert.equal(kit.style.livery, 4)
  assert.ok(!('underground' in kit))
  assert.deepEqual(PortableDriver.validate(file), file)
  assert.throws(() => PortableDriver.validate({ ...raw, profile: earlier }))
  assert.throws(() => PortableDriver.validate({ ...raw, version: 4 }))
  for (const corrupt of [
    (u) => u.version++,
    (u) => u.runs.pop(),
    (u) => u.runs[0].wins++,
    (u) => (u.runs[0].marks = 3),
    (u) => (u.sponsor = 'unknown'),
    (u) => (u.sponsor = null),
  ]) {
    const bad = structuredClone(raw)
    corrupt(bad.profile.underground)
    assert.throws(() => PortableDriver.validate(bad))
  }
})

test('An earlier v5 file keeps Pulse when all three original stamps were earned at 2×', () => {
  const { profile } = drivers()
  profile.underground.sponsor = 'voltage'
  for (const run of profile.underground.runs.slice(0, 3)) {
    run.marks = 2
    run.lastLinks = 2
  }
  profile.garage.tern.style.livery = 5
  const file = PortableDriver.validate({
    game: PortableDriver.game,
    version: 5,
    profile,
    night: {},
    mill: {},
    mastery: {},
    lumen: {},
    afterburn: {},
  })
  assert.equal(Club.rep(file.profile), 45)
  assert.equal(Club.stamps(file.profile, 'voltage'), 3)
  assert.equal(Club.voltageGoal(file.profile, 3), 0)
  assert.equal(CrewKit.from(file.profile, 0, 'tern').style.livery, 5)
  assert.deepEqual(file.profile.underground, profile.underground)
})

test('Two browsers compare Underground progress, recover a prior trip and reject an invalid queued update', async (t) => {
  const origin = 'http://127.0.0.1:4487'
  const endpoint = 'http://127.0.0.1:4488'
  const slot = 'treehouse:midnight:drivers:v1:0'
  const service = createKeeper({ origin })
  t.after(() => service.close())
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const html = await bundleMidnight({
    music: 'off',
    keeper: { origin: endpoint, sitekey: 'local' },
  })
  const errors = [],
    writes = []
  const pages = await Promise.all([
    browser.newPage({ viewport: { width: 1280, height: 720 } }),
    browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }),
  ])
  const [host, phone] = pages
  const { earlier, profile } = drivers()
  for (const page of pages) {
    page.setDefaultTimeout(18000)
    page.on('pageerror', (err) => errors.push(err.name))
    await page.route('**/*', async (route) => {
      const req = route.request()
      if (req.url().split('#')[0] === origin + '/')
        return route.fulfill({ contentType: 'text/html', body: html })
      if (!req.url().startsWith(endpoint + '/v1/driver')) return route.abort()
      if (req.method() === 'PUT') {
        const body = req.postDataJSON()
        writes.push([body.snapshot.version, body.replaceProject === true])
      }
      const response = await service.fetch(
        new Request(req.url(), {
          method: req.method(),
          headers: req.headers(),
          body: req.postDataBuffer(),
        })
      )
      return route.fulfill({
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: Buffer.from(await response.arrayBuffer()),
      })
    })
  }
  const click = (p, action) =>
    p
      .locator('#keeper [data-do="' + action + '"]')
      .first()
      .click()
  const saved = (p, n) =>
    p
      .locator('.safeStamp')
      .filter({ hasText: 'Backup ' + n + ' ·' })
      .waitFor()
  const replace = async (p) => {
    await p.check('#replaceCheck')
    await p.click('#confirmRestore')
  }
  await host.addInitScript(
    ({ slot, earlier }) => {
      if (!localStorage.getItem(slot))
        localStorage.setItem(slot, JSON.stringify({ version: 3, profile: earlier }))
    },
    { slot, earlier }
  )
  await Promise.all(pages.map((p) => p.goto(origin + '/#account')))
  await click(host, 'new')
  const key = await host.inputValue('#keeperNew')
  await host.check('#keeperSaved')
  await click(host, 'create')
  await saved(host, 1)
  await click(phone, 'join')
  await phone.fill('#keeperInput', key)
  await click(phone, 'find')
  await phone.click('#confirmRestore')
  await saved(phone, 1)
  await host.evaluate(
    ({ slot, profile }) => localStorage.setItem(slot, JSON.stringify({ version: 4, profile })),
    { slot, profile }
  )
  await host.reload()
  await saved(host, 2)
  await click(phone, 'home')
  const comparison = phone.locator('#keeper .versionLine')
  await comparison.nth(1).waitFor()
  assert.match(await comparison.nth(0).textContent(), /Underground · Unopened/)
  assert.match(await comparison.nth(1).textContent(), /45 REP · Apex Rubber/)
  await comparison.nth(1).locator('summary').click()
  assert.match(await comparison.nth(1).innerText(), /0:36.00/)
  assert.ok(await phone.locator('#keeper').evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
  await click(phone, 'pull')
  await phone.locator('#restoreDriver').waitFor()
  assert.match(await phone.innerText('#restoreRace'), /45 REP/)
  await replace(phone)
  await saved(phone, 2)
  await phone.reload()
  await saved(phone, 2)
  assert.deepEqual(
    await phone.evaluate(() => DriverFiles.snapshot()),
    await host.evaluate(() => DriverFiles.snapshot())
  )
  assert.equal(await phone.evaluate((k) => JSON.parse(localStorage.getItem(k)).version, slot), 4)
  // Loading the same v5 file from another device shares only the selected
  // car and its earned look. No race server or account endpoint is required.
  const file = await phone.evaluate(() => DriverFiles.snapshot())
  await click(host, 'exit')
  await host.evaluate(() => {
    const editor = RaceEntry.editor({
      entries: () => [RaceEntry.source(Club.defaultProfile(), 0, true, true)],
      portrait: () => document.createElement('canvas'),
      choose: ({ kit }) => {
        window.entry = kit
        return true
      },
    })
    editor.open(
      { byo: true, grid: 2, rule: 'balanced', cars: ['vesper'], kits: [null], picks: ['vesper'] },
      0
    )
  })
  await host.setInputFiles('#kitFile', {
    name: 'driver.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(file)),
  })
  await host.waitForFunction(() => document.getElementById('kitCar').value === 'tern')
  await host.click('#kitApply')
  assert.deepEqual(await host.evaluate(() => window.entry), CrewKit.from(file.profile, 0, 'tern'))
  await click(phone, 'revision-1')
  await replace(phone)
  await saved(phone, 3)
  assert.equal(await phone.evaluate(() => DriverFiles.snapshot().version), 4)
  assert.deepEqual(
    await phone.evaluate(() => DriverFiles.snapshot().profile.journey),
    earlier.journey
  )
  assert.deepEqual(writes, [
    [4, false],
    [5, false],
    [4, true],
  ])
  // Simulate an interrupted write with an impossible v5 header. Queued
  // snapshots must be checked before a retry reaches the backup service.
  const status = await phone.evaluate(async (origin) => {
    const entry = await GarageSync.read(0)
    const snapshot = DriverFiles.snapshot()
    entry.pending = {
      base: 3,
      mutation: crypto.randomUUID(),
      snapshot: { ...snapshot, version: 5 },
    }
    await new Promise((resolve, reject) => {
      const req = indexedDB.open('treehouse:garage:' + origin)
      req.onerror = reject
      req.onsuccess = () => {
        const tx = req.result.transaction('accounts', 'readwrite')
        tx.objectStore('accounts').put(entry)
        tx.oncomplete = () => {
          req.result.close()
          resolve()
        }
        tx.onabort = reject
      }
    })
    return GarageSync.check(0).then(
      () => null,
      (err) => err.code
    )
  }, endpoint)
  assert.equal(status, 'invalid')
  assert.equal(writes.length, 3)
  assert.deepEqual(errors, [])
})
