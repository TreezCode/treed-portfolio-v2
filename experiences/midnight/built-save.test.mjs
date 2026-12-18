import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { test } from 'node:test'
import { createKeeper } from './keeper-service/local.mjs'
import {
  action,
  file,
  garage,
  origin,
  rehearsal,
  replace,
  setLocal,
  slot,
  snapshot,
  stored,
  wait,
} from './driver-rehearsal.mjs'

function workshop() {
  const { profile } = garage()
  profile.money = 90000
  profile.round = 9
  profile.selected = profile.starter
  assert.ok(Club.fitUpgrade(profile, 'engine'))
  const earlier = structuredClone(profile)
  assert.ok(Club.fitUpgrade(profile, 'engine'))
  assert.ok(Club.fitUpgrade(profile, 'engine')) // Existing Legends signature
  assert.ok(Club.purchase(profile, 'velt'))
  assert.ok(Club.fitUpgrade(profile, 'engine'))
  assert.ok(Club.fitUpgrade(profile, 'engine'))
  assert.ok(Club.certify(profile, 'velt', 2, 15.75, 0))
  assert.ok(Club.fitUpgrade(profile, 'engine'))
  assert.ok(Club.fitUpgrade(profile, 'suspension'))
  return { earlier, profile }
}

test('A new chassis, Works result or higher stage opts into v7 and keeps both older books', () => {
  const { earlier, profile } = workshop()
  assert.equal(file(earlier).version, 6)
  const saved = PortableDriver.validate(file(profile))
  assert.equal(saved.version, 7)
  assert.deepEqual(saved.profile.builds, profile.builds)
  assert.deepEqual(saved.profile.legends, earlier.legends)
  assert.deepEqual(saved.profile.underground, earlier.underground)
  assert.deepEqual(PortableDriver.validate(saved), saved)
  assert.deepEqual(Club.builtSpec(saved.profile), Club.builtSpec(profile))
  assert.equal(CrewKit.from(saved.profile, 0, 'velt'), null)
  assert.deepEqual(CrewKit.from(saved.profile, 0, 'tr33z'), CrewKit.from(earlier, 0, 'tr33z'))
  const first = Club.defaultProfile()
  assert.ok(Club.purchase(first, 'hammer'))
  first.round = 12
  first.money = 90000
  assert.equal(PortableDriver.validate(file(first)).version, 2)
  assert.ok(Club.certify(first, 'hammer', 2, 15.75, 0))
  assert.equal(PortableDriver.validate(file(first)).version, 7)
  for (const car of Club.roster.filter((c) => Club.isUsed(c.id))) {
    assert.ok(Club.purchase(first, car.id))
    const result = PortableDriver.validate(file(first))
    assert.deepEqual(result.profile.garage, first.garage)
    assert.equal(result.profile.selected, car.id)
  }
  for (const corrupt of [
    (d) => (d.version = 6),
    (d) => delete d.profile.builds,
    (d) => (d.profile.builds.proven = ['velt', 'velt']),
    (d) => (d.profile.builds.levels.velt.engine = 4),
    (d) => (d.profile.builds.levels.pax = { turbo: 1 }),
    (d) => (d.profile.garage.velt.parts = []),
    (d) => (d.profile.legends.signatures.tr33z.met = false),
    (d) => (d.profile.underground.version = 8),
    (d) => (d.profile.round = 8),
    (d) => (d.lumen.velt = 1),
  ]) {
    const bad = structuredClone(saved)
    corrupt(bad)
    assert.throws(() => PortableDriver.validate(bad))
  }
})

test('The full catalogue at Stage III fits in a backup and round-trips through Safe Keeping', async (t) => {
  const { profile } = workshop()
  profile.round = 15
  profile.second = { version: 1, cold: { time: 20 }, line: { time: 21 }, mill: { time: 23 } }
  profile.journey = { version: 1 }
  for (const [id, events] of Object.entries(Club.trips)) {
    profile.journey[id] = {
      price: Club.getCar(id).price,
      times: Object.fromEntries(events.map((key) => [key, 32])),
    }
  }
  profile.builds.proven = Club.roster.map((car) => car.id)
  for (const car of Club.roster) {
    const item = (profile.garage[car.id] ??= { paint: car.paint })
    item.parts = Club.parts.map(({ id }) => id)
    profile.builds.levels[car.id] = Object.fromEntries(Club.buildParts.map(({ id }) => [id, 3]))
  }
  profile.identity = Club.identity(profile, { name: 'Vega', favorite: 'velt' })
  const snapshot = PortableDriver.validate(file(profile))
  assert.ok(Buffer.byteLength(JSON.stringify(snapshot)) < PortableDriver.limit)
  const service = createKeeper({ origin })
  t.after(() => service.close())
  const headers = {
    Origin: origin,
    Authorization: 'Bearer ' + randomBytes(32).toString('base64url'),
    'Content-Type': 'application/json',
  }
  const upload = await service.fetch(
    new Request(origin + '/v1/driver', {
      headers,
      method: 'PUT',
      body: JSON.stringify({ base: 0, mutation: crypto.randomUUID(), snapshot }),
    })
  )
  assert.equal(upload.status, 200)
  const response = await service.fetch(new Request(origin + '/v1/driver', { headers }))
  const restored = PortableDriver.validate((await response.json()).snapshot)
  assert.deepEqual(restored, snapshot)
  assert.deepEqual(restored.profile.garage, profile.garage)
  assert.deepEqual(restored.profile.builds, profile.builds)
  assert.equal(restored.profile.identity.favorite, 'velt')
})

test('A built garage survives reload, another tab buying a car, and fallback from a damaged save', async (t) => {
  const { open } = await rehearsal(t)
  const p = await open(true)
  const { profile } = workshop()
  await p.goto(origin + '/#drivers')
  const ready = p.evaluate((data) => DriverFiles.preview(data), file(profile))
  await p.click('#confirmRestore')
  assert.equal(await ready, 0)
  assert.equal((await stored(p)).version, 6)
  await p.reload()
  assert.deepEqual(await snapshot(p), PortableDriver.validate(file(profile)))
  await p.click('[data-action=home]')
  await p.click('[data-action=quick]')
  await p.waitForSelector('[data-action=race]')
  const second = await p.context().newPage()
  await second.goto(origin + '/#drivers')
  assert.ok(Club.purchase(profile, 'pax'))
  await setLocal(second, profile, 6)
  assert.equal(await snapshot(p), null)
  assert.ok(await p.evaluate(() => DriverFiles.slots[0].protected))
  await p.reload()
  assert.deepEqual((await snapshot(p)).profile.garage, profile.garage)
  await p.evaluate((key) => {
    const raw = localStorage.getItem(key)
    localStorage.setItem(key.replace(/0$/, 'previous:0'), raw)
    const damaged = JSON.parse(raw)
    damaged.profile.builds.levels.velt.engine = 5
    localStorage.setItem(key, JSON.stringify(damaged))
  }, slot)
  await p.reload()
  assert.deepEqual((await snapshot(p)).profile.builds, profile.builds)
  assert.equal((await stored(p)).profile.builds.levels.velt.engine, 5)
  await assert.rejects(
    p.evaluate(() => DriverFiles.committed(0)),
    /Unreadable driver/
  )
  await setLocal(p, profile, 7)
  await p.reload()
  assert.equal(await snapshot(p), null)
  assert.equal((await stored(p)).version, 7)
})

test('Two devices compare builds, race only the four standard parts and explicitly restore the v6 backup', async (t) => {
  const { open, writes } = await rehearsal(t)
  const [pc, phone] = await Promise.all([open(), open(true)])
  const { earlier, profile } = workshop()
  await Promise.all([pc, phone].map((p) => p.goto(origin + '/#account')))
  await setLocal(pc, earlier)
  await pc.reload()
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
  await setLocal(pc, profile, 6)
  await pc.reload()
  await wait(pc, 2)
  await action(phone, 'home')
  const lines = phone.locator('#keeper .versionLine')
  await lines.nth(1).waitFor()
  assert.match(await lines.first().innerText(), /TR33Z · Engine I/)
  await lines.nth(1).locator('summary').click()
  assert.match(await lines.nth(1).innerText(), /Velt S4 · Owned · Engine III/)
  assert.match(await lines.nth(1).innerText(), /Works test passed/)
  assert.ok(await phone.locator('#keeper').evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
  await action(phone, 'pull')
  await phone.locator('#confirmRestore').waitFor()
  assert.match(await phone.innerText('#restoreRace'), /Velt S4 · Rating/)
  await phone.setViewportSize({ width: 568, height: 320 })
  assert.ok(
    await phone
      .locator('#restoreDriver')
      .evaluate((d) => d.scrollWidth <= d.clientWidth + 1 && d.scrollHeight <= d.clientHeight + 1)
  )
  await replace(phone)
  await phone.setViewportSize({ width: 390, height: 844 })
  await wait(phone, 2)
  await phone.reload()
  await wait(phone, 2)
  assert.equal((await stored(phone)).version, 6)
  assert.deepEqual(await snapshot(phone), await snapshot(pc))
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
      { byo: true, grid: 2, rule: 'tuned', cars: ['vesper'], kits: [null], picks: ['vesper'] },
      0
    )
  })
  await pc.setInputFiles('#kitFile', {
    name: 'driver.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(await snapshot(phone))),
  })
  await pc.waitForFunction(() => document.getElementById('kitCar').value === 'tr33z')
  assert.equal(await pc.locator('#kitCar option[value=velt]').count(), 0)
  assert.match(await pc.innerText('#kitRule'), /Stage I/)
  await pc.click('#kitApply')
  assert.deepEqual(await pc.evaluate(() => window.sentKit), CrewKit.from(earlier, 0, 'tr33z'))
  await action(phone, 'revision-1')
  await phone.locator('#confirmRestore').waitFor()
  await replace(phone)
  await wait(phone, 3)
  assert.equal((await stored(phone)).version, 5)
  assert.equal((await snapshot(phone)).version, 6)
  assert.deepEqual((await snapshot(phone)).profile.garage, earlier.garage)
  assert.deepEqual(writes, [
    [6, false],
    [7, false],
    [6, true],
  ])
})
