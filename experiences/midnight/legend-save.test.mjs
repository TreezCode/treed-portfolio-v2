import assert from 'node:assert/strict'
import { test } from 'node:test'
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

const slot = 'treehouse:midnight:drivers:v1:0'
const origin = 'http://127.0.0.1:4516'
const endpoint = 'http://127.0.0.1:4517'
const lap = (time, met = true) => ({ time, met })
const file = (profile) => ({
  game: PortableDriver.game,
  version: PortableDriver.format({ profile }),
  profile,
  night: {},
  afterburn: {},
  lumen: {},
  mastery: {},
  mill: {},
})
function garage() {
  const profile = { ...Club.defaultProfile(), round: 3, money: 12000 }
  assert.ok(Club.purchase(profile, 'tr33z'))
  assert.ok(Club.purchase(profile, 'kestrel'))
  assert.ok(Club.sign(profile, 'apex'))
  const earlier = structuredClone(profile)
  profile.legends = {
    version: 1,
    weeks: { 2971: [lap(6543), lap(6313), lap(7134)] },
    signatures: { tr33z: lap(6545), kestrel: lap(8240, false) },
  }
  profile.garage.tr33z.style = Club.appearance({ livery: 7 })
  profile.garage.kestrel.style = Club.appearance({ livery: 6 })
  return { earlier, profile }
}
test('Club Legends exports v6 before buying a car, validates both books and checks each signature wrap against its own car', () => {
  const p = Club.defaultProfile()
  assert.equal(PortableDriver.hasData(file(p)), false)
  p.legends = { version: 1, weeks: { 1: [null, lap(8500, false), null] }, signatures: {} }
  const first = PortableDriver.validate(file(p))
  assert.equal(first.version, 6)
  assert.deepEqual(first.profile.legends, p.legends)
  assert.equal(first.profile.starter, null)
  const { earlier, profile } = garage()
  assert.equal(file(earlier).version, 5)
  const data = PortableDriver.validate(file(profile))
  assert.equal(data.version, 6)
  assert.deepEqual(PortableDriver.describe(data).legends, { weeks: 1, signatures: 1, clears: 3 })
  assert.deepEqual(data.profile.underground, earlier.underground)
  assert.deepEqual(data.profile.legends, profile.legends)
  assert.equal(data.profile.garage.tr33z.style.livery, 7)
  assert.equal(data.profile.garage.kestrel.style.livery, 6)
  assert.deepEqual(PortableDriver.validate(data), data)
  const kit = CrewKit.from(data.profile, 0, 'tr33z')
  assert.equal(kit.style.livery, 7)
  assert.ok(!('legends' in kit))
  for (const corrupt of [
    (raw) => (raw.version = 5),
    (raw) => (raw.version = 7),
    (raw) => delete raw.profile.legends,
    (raw) => (raw.profile.legends.version = 2),
    (raw) => raw.profile.underground.runs.pop(),
    (raw) => (raw.profile.legends.signatures.unknown = lap(5800)),
    (raw) => (raw.profile.legends.weeks[2971][2].met = false),
    (raw) => raw.profile.legends.weeks[2971].pop(),
    (raw) => (raw.profile.legends.signatures.tr33z.time = 1),
    (raw) => (raw.profile.garage.kestrel.style.livery = 7),
  ]) {
    const bad = structuredClone(data)
    corrupt(bad)
    assert.throws(() => PortableDriver.validate(bad))
  }
})

async function rehearsal(t) {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  const html = await bundleMidnight({
    music: 'off',
    keeper: { origin: endpoint, sitekey: 'local' },
  })
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const errors = [],
    writes = []
  t.after(() => assert.deepEqual(errors, []))
  async function open(phone = false) {
    const context = await browser.newContext(
      phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {}
    )
    const p = await context.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.context().route('**/*', async (route) => {
      const req = route.request()
      if (req.url().split('#')[0] === origin + '/')
        return route.fulfill({ contentType: 'text/html', body: html })
      if (!req.url().startsWith(endpoint + '/v1/driver')) return route.abort()
      if (req.method() === 'PUT') {
        const { snapshot, replaceProject } = req.postDataJSON()
        writes.push([snapshot.version, !!replaceProject])
      }
      const res = await service.fetch(
        new Request(req.url(), {
          method: req.method(),
          headers: req.headers(),
          body: req.postDataBuffer(),
        })
      )
      await route.fulfill({
        status: res.status,
        headers: Object.fromEntries(res.headers),
        body: Buffer.from(await res.arrayBuffer()),
      })
    })
    return p
  }
  return { open, writes }
}
const stored = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), slot)
const snapshot = (p) => p.evaluate(() => DriverFiles.snapshot())
const setLocal = (p, profile, version = 5) =>
  p.evaluate(
    ({ slot, profile, version }) =>
      localStorage.setItem(slot, JSON.stringify({ version, profile })),
    { slot, profile, version }
  )

test('A loaner clock restores without a license, survives reload and protects later records from an older active tab', async (t) => {
  const { open } = await rehearsal(t)
  const p = await open(true)
  await p.goto(origin + '/#drivers')
  const profile = Club.defaultProfile()
  profile.legends = { version: 1, weeks: { 2971: [lap(7135), null, null] }, signatures: {} }
  const driver = PortableDriver.validate(file(profile))
  const ready = p.evaluate((data) => DriverFiles.preview(data), driver)
  await p.locator('#confirmRestore').waitFor()
  assert.match(await p.innerText('#restoreRace'), /1 weekly clear/)
  await p.click('#confirmRestore')
  assert.equal(await ready, 0)
  assert.equal((await stored(p)).version, 5)
  assert.deepEqual(await snapshot(p), driver)
  await p.reload()
  assert.deepEqual(await snapshot(p), driver)
  assert.equal(await p.evaluate(() => DriverFiles.slots[0].occupied), true)
  await p.click('[data-action=home]')
  await p.click('[data-action=quick]')
  await p.waitForSelector('[data-action=race]')
  const second = await p.context().newPage()
  await second.goto(origin + '/#drivers')
  profile.legends.weeks[2971][0] = lap(6953)
  await setLocal(second, profile)
  assert.equal(await snapshot(p), null)
  assert.ok(await p.evaluate(() => DriverFiles.slots[0].protected))
  await p.reload()
  assert.deepEqual((await snapshot(p)).profile.legends, profile.legends)
  await p.evaluate((k) => {
    localStorage.setItem(k.replace(/0$/, 'previous:0'), localStorage.getItem(k))
    localStorage.setItem(k, '{broken')
  }, slot)
  await p.reload()
  assert.deepEqual((await snapshot(p)).profile.legends, profile.legends)
  await setLocal(p, profile, 6)
  await p.reload()
  assert.equal(await snapshot(p), null)
  assert.equal((await stored(p)).version, 6)
})

test('Safe Keeping compares two devices, retains the older sponsor book and restores v5 only with confirmation', async (t) => {
  const { open, writes } = await rehearsal(t)
  const [pc, phone] = await Promise.all([open(), open(true)])
  const { profile, earlier } = garage()
  await pc.addInitScript(
    ({ slot, earlier }) => {
      if (!localStorage.getItem(slot))
        localStorage.setItem(slot, JSON.stringify({ version: 4, profile: earlier }))
    },
    { slot, earlier }
  )
  const action = (p, key) =>
    p
      .locator('#keeper [data-do="' + key + '"]')
      .first()
      .click()
  const wait = (p, n) =>
    p
      .locator('.safeStamp')
      .filter({ hasText: 'Backup ' + n + ' ·' })
      .waitFor()
  const replace = async (p) => {
    assert.equal(await p.isDisabled('#confirmRestore'), true)
    await p.check('#replaceCheck')
    await p.click('#confirmRestore')
  }
  await Promise.all([pc, phone].map((p) => p.goto(origin + '/#account')))
  await action(pc, 'new')
  const key = await pc.inputValue('#keeperNew')
  await pc.check('#keeperSaved')
  await action(pc, 'create')
  await wait(pc, 1)
  await action(phone, 'join')
  await phone.fill('#keeperInput', key)
  await action(phone, 'find')
  await phone.click('#confirmRestore')
  await wait(phone, 1)
  await setLocal(pc, profile)
  await pc.reload()
  await wait(pc, 2)
  await action(phone, 'home')
  const lines = phone.locator('#keeper .versionLine')
  await lines.nth(1).waitFor()
  assert.match(await lines.first().innerText(), /Club Legends · No runs/)
  assert.match(await lines.nth(1).innerText(), /3 weekly clears · 1\/11 signatures/)
  await lines.nth(1).locator('summary').click()
  assert.match(await lines.nth(1).innerText(), /1:05.43/)
  assert.match(await lines.nth(1).innerText(), /TR33Z signature · 1:05.45/)
  assert.ok(await phone.locator('#keeper').evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
  await action(phone, 'pull')
  await phone.locator('#confirmRestore').waitFor()
  assert.match(await phone.innerText('#restoreRace'), /Club Legends/)
  await phone.setViewportSize({ width: 568, height: 320 })
  await phone.waitForFunction(() => {
    const dialog = document.getElementById('restoreDriver')
    return (
      dialog.scrollHeight <= dialog.clientHeight + 1 && dialog.scrollWidth <= dialog.clientWidth + 1
    )
  })
  await replace(phone)
  await phone.setViewportSize({ width: 390, height: 844 })
  await wait(phone, 2)
  await phone.reload()
  await wait(phone, 2)
  assert.equal((await stored(phone)).version, 5)
  assert.equal((await snapshot(phone)).version, 6)
  assert.deepEqual(await snapshot(phone), await snapshot(pc))
  // Race Night needs the livery and selected car. The entry carries no
  // weekly progress, invitation book or balance from the portable file.
  await action(pc, 'exit')
  await pc.evaluate(() => {
    const editor = RaceEntry.editor({
      entries: () => [RaceEntry.source(Club.defaultProfile(), 0, true, true)],
      portrait: () => document.createElement('canvas'),
      choose: ({ kit }) => {
        window.sentKit = kit
        return true
      },
    })
    editor.open(
      { byo: true, grid: 2, rule: 'balanced', cars: ['vesper'], kits: [null], picks: ['vesper'] },
      0
    )
  })
  await pc.setInputFiles('#kitFile', {
    name: 'driver.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(await snapshot(phone))),
  })
  await pc.waitForFunction(() => document.getElementById('kitCar').value === 'kestrel')
  await pc.selectOption('#kitCar', 'tr33z')
  await pc.click('#kitApply')
  assert.deepEqual(await pc.evaluate(() => window.sentKit), CrewKit.from(profile, 0, 'tr33z'))
  await action(phone, 'revision-1')
  await phone.locator('#confirmRestore').waitFor()
  await replace(phone)
  await wait(phone, 3)
  assert.equal((await stored(phone)).version, 4)
  assert.equal((await snapshot(phone)).version, 5)
  assert.deepEqual((await snapshot(phone)).profile.underground, earlier.underground)
  assert.deepEqual(writes, [
    [5, false],
    [6, false],
    [5, true],
  ])
})
