import assert from 'node:assert/strict'
import test from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import './club.js'
import './drive.js'
import './long-runs.js'

function qualify(rank = 2) {
  const p = Club.defaultProfile()
  Club.purchase(p, 'hammer')
  p.round = p.wins = p.races = rank * 3
  p.money = 55000
  p.garage.hammer.plate = 'NIGHT'
  return p
}

function complete(p, id) {
  assert.equal(Club.openTrip(p, id), true)
  for (let leg = 0; leg < 3; leg++) {
    const race = LongRuns.config(id, leg)
    assert.equal(race.id, Club.trips[id][leg])
    assert.ok(Club.recordTrip(p, race, { won: true, time: 15 + leg }).first)
  }
}
test('Each invitation depends only on its cup. Rival, dealer, record and wallet gates cannot skip a leg', () => {
  assert.equal(Club.cars.length, 11)
  for (const id of Object.keys(Club.trips)) {
    const car = Club.getCar(id)
    const p = qualify(car.division - 1)
    assert.equal(Club.openTrip(p, id), false)
    assert.equal(Club.purchase(p, id), false)
    p.round += 3
    const original = structuredClone(p)
    assert.equal(Club.purchase(p, id), false)
    assert.equal(Club.raceNightCar(id), false)
    assert.equal(Club.buyTrip(p, id, car.price), false)
    const race = LongRuns.config(id, 0)
    assert.equal(Club.recordTrip(p, race, { won: true, time: 15 }), null)
    assert.ok(Club.openTrip(p, id))
    assert.equal(Club.recordTrip(p, LongRuns.config(id, 1), { won: true, time: 15 }), null)
    assert.equal(Club.recordTrip(p, race, { won: false, time: 15 }), null)
    assert.equal(Club.recordTrip(p, race, { won: true, time: NaN }), null)
    complete(p, id)
    assert.equal(Club.recordTrip(p, race, { won: true, time: 16 }).best, false)
    assert.equal(Club.recordTrip(p, race, { won: true, time: 14 }).best, true)
    assert.equal(Club.stops(p, id), 3)
    assert.equal(Club.buyTrip(p, id, car.price - 123), false)
    assert.equal(Club.buyTrip({ ...p, money: 100 }, id, car.price), false)
    assert.equal(p.money, original.money)
    assert.ok(Club.buyTrip(p, id, car.price))
    assert.equal(Club.buyTrip(p, id, car.price), false)
    assert.equal(p.money, original.money - car.price)
    assert.equal(Club.career(p).eligible, true)
    assert.equal(p.round, original.round)
    assert.deepEqual(p.season, original.season)
    assert.deepEqual(p.garage.hammer, original.garage.hammer)
    const checked = Club.restore({ version: 1, profile: p })
    assert.deepEqual(checked.journey, p.journey)
    assert.deepEqual(checked.garage, p.garage)
    assert.equal(checked.selected, id)
  }
})
test('The championship finale and original First Keys are independent of a completed road book', () => {
  const p = qualify(5)
  p.medal = true
  for (const id of Object.keys(Club.trips)) {
    complete(p, id)
    assert.ok(Club.buyTrip(p, id, Club.getCar(id).price))
  }
  const recovered = Club.restore({ version: 1, profile: p })
  assert.equal(recovered.medal, true)
  assert.equal(recovered.round, 15)
  assert.equal(Club.career(recovered).car.id, 'hammer')
  assert.equal(Club.career(recovered).rematch, true)
  assert.equal(recovered.selected, 'meridian')
  assert.equal(Club.career(recovered, 14).eligible, false)
  assert.deepEqual(recovered.journey, p.journey)
  assert.equal(Club.cars.filter((c) => Club.raceNightCar(c.id)).length, 7)
})
test('Touch auction, exact bid and a full three-slot driver import with an untouched neighbor', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(12000)
  const body = await bundleMidnight({ music: 'off' })
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body }))
  const seed = qualify()
  complete(seed, 'tern')
  seed.money = 7800
  const key = 'treehouse:midnight:drivers:v1:'
  const url = 'http://127.0.0.1:4488/'
  await page.addInitScript(
    ({ key, seed, other }) => {
      if (!localStorage.getItem(key + '0')) {
        localStorage.setItem(key + '0', JSON.stringify({ version: 3, profile: seed }))
        for (let i = 1; i <= 2; i++)
          localStorage.setItem(key + i, JSON.stringify({ version: 1, profile: other }))
      }
      let now = 0
      const queue = []
      window.requestAnimationFrame = (f) => queue.push(f)
      window.stepClock = (n = 1) => {
        for (let i = 0; i < n; i++) {
          now += 100
          for (const f of queue.splice(0)) f(now)
        }
      }
    },
    { key, seed, other: qualify(0) }
  )
  await page.goto(url + '#tern')
  const act = async (id) =>
    page.evaluate((id) => {
      const button = document.querySelector('[data-action=way-' + id + ']')
      if (!button || button.disabled) throw Error('Unavailable ' + id)
      button.click()
      stepClock()
    }, id)
  await page.evaluate(() => stepClock(2))
  const safe = await page.evaluate((k) => localStorage.getItem(k + '1'), key)
  await act('relay')
  assert.match(await page.locator('.lwBody').innerText(), /Reach Elite/i)
  assert.equal(await page.locator('[data-action=way-reveal]').count(), 0)
  await act('meridian')
  assert.match(await page.locator('.lwBody').innerText(), /Reach Midnight/i)
  assert.equal(await page.locator('[data-action=way-start]').count(), 0)
  await act('tern')
  await act('begin')
  await page.evaluate(() => {
    for (let n = 0; n < 200 && document.querySelector('#lwCall')?.innerText !== '$7,800'; n++)
      stepClock()
  })
  assert.equal(await page.locator('#lwCall').innerText(), '$7,800')
  await act('paddle')
  assert.equal(await page.evaluate(() => DriverFiles.snapshot().profile.money), 7800)
  await act('buy')
  await page.evaluate(() => stepClock(26))
  const saved = await page.evaluate(() => DriverFiles.snapshot())
  assert.equal(saved.profile.money, 0)
  assert.equal(saved.profile.journey.tern.price, 7800)
  assert.equal(saved.profile.garage.tern.plate, 'LOT23')
  assert.equal(saved.version, 4)
  await page.reload()
  assert.deepEqual(await page.evaluate(() => DriverFiles.snapshot()), saved)
  await page.evaluate(() => stepClock())
  const invalid = await page.evaluate((data) => {
    const attempt = (f) => {
      const d = structuredClone(data)
      f(d)
      try {
        DriverFiles.validate(d)
        return false
      } catch {
        return true
      }
    }
    return [
      attempt((d) => (d.version = 3)),
      attempt((d) => (d.profile.journey.tern.price = 0)),
      attempt((d) => delete d.profile.journey.tern.times.yard),
      attempt((d) => (d.profile.journey.version = 2)),
    ]
  }, saved)
  assert.deepEqual(invalid, [true, true, true, true])
  await page.evaluate((data) => {
    window.installFile = DriverFiles.preview(data, undefined, null, 'file')
  }, saved)
  await page.locator('#restoreSlot').waitFor({ state: 'attached' })
  assert.equal(await page.locator('#restoreSlot').inputValue(), '')
  await page.evaluate(() => {
    const select = document.getElementById('restoreSlot')
    select.value = '2'
    select.dispatchEvent(new Event('change'))
    if (!document.getElementById('confirmRestore').disabled) throw Error('No confirmation required')
    document.getElementById('replaceCheck').click()
    document.getElementById('confirmRestore').click()
  })
  assert.equal(await page.evaluate(() => window.installFile), 2)
  assert.deepEqual(await page.evaluate(() => DriverFiles.snapshot(2)), saved)
  assert.equal(await page.evaluate((k) => localStorage.getItem(k + '1'), key), safe)
  assert.deepEqual(errors, [])
})
