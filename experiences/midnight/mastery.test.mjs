import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import './drive.js'
import './club.js'
import './ghost-tape.js'
import './mastery.js'
import { digitalDriver } from './digital-driver.mjs'

function finish(id, track, drift, route) {
  Pass.selectTrack(track)
  const player = { ...Pass.spawn(), tune: Club.spec(id).tune }
  const drive = digitalDriver(drift ? 10 : 1.5, { route, drift })
  while (!player.done && player.time < 120) {
    const input = drive(player)
    Pass.step(player, { ...input, drift: input.drift && !input.brake })
  }
  assert.ok(player.done)
  assert.equal(player.impacts, 0, id + ' on ' + Club.tracks[track].name)
  assert.equal(player.lane, route)
  return Math.floor(player.time * 100)
}

test('Every stock car / road pair has a clean no-drift bronze and a reachable linked gold', () => {
  const { targets, grade } = TrackMastery
  for (const { id } of Club.cars) {
    for (const track of Club.tracks.keys()) {
      const goals = targets[id][track]
      assert.ok(goals[0] > goals[1] && goals[1] > goals[2])
      const left =
        (track === 2 &&
          ['vesper', 'hammer', 'specter', 'solstice', 'relay', 'meridian'].includes(id)) ||
        (track === 4 && id === 'relay')
      assert.equal(grade(finish(id, track, false, 1), goals), 1, id + ' bronze on ' + track)
      assert.equal(grade(finish(id, track, true, left ? 0 : 1), goals), 3, id + ' gold on ' + track)
    }
  }
})

test('The displayed hundredth counts, a slower lap never downgrades a medal, and drivers retain separate times', () => {
  const { targets, grade, format } = TrackMastery
  assert.equal(format(6346), '1:03.46')
  assert.equal(grade(6346, targets.vesper[3]), 2)
  assert.equal(grade(6300, targets.vesper[3]), 3)
  assert.equal(grade(6301, targets.vesper[3]), 2)
  const store = new Map()
  const open = () =>
    TrackMastery.create(
      (key) => store.get(key),
      (key, value) => store.set(key, value)
    )
  const a = open()
  const race = { slot: 0, track: 3, car: Club.spec('vesper') }
  assert.match(a.report(race, 63.461), /Silver · 0.46 s to Gold/)
  assert.match(a.report(race, 63.009), /Gold · All targets met/)
  assert.match(a.report(race, 76.23), /Gold · All targets met/)
  const b = open()
  assert.equal(b.personal(0, 'vesper', 3), 6300)
  assert.equal(b.personal(0, 'vesper', 4), undefined)
  assert.equal(b.personal(0, 'tr33z', 3), undefined)
  assert.equal(b.personal(1, 'vesper', 3), undefined)
  assert.equal(b.hasRecords(1), false)
  assert.equal(store.size, 1)
  b.importSlot(1, a.exportSlot(0))
  assert.deepEqual(b.exportSlot(1), { 'vesper/3/1': 6300 })
  b.importSlot(1, { 'vesper/3/1': 7300 })
  assert.equal(b.personal(1, 'vesper', 3), 6300)
  b.importSlot(1, { 'vesper/3/1': 6254 })
  assert.equal(b.personal(1, 'vesper', 3), 6254)
  assert.equal(a.personal(0, 'vesper', 3), 6300)
  assert.equal(b.hasRecords(1), true)
  assert.equal(a.validImport(b.exportSlot(1)), true)
})

test('Old Blackpine handling and invented or malformed targets never earn medals', () => {
  const m = TrackMastery.create(
    () => null,
    () => {}
  )
  const stale = {
    'vesper/1/1': 7000,
    'vesper/4/1': '5000',
    'vesper/2/1': -1,
    'tr33z/2/1': 1,
    'other/3/1': 4500,
  }
  assert.equal(m.validImport(stale), false)
  assert.equal(m.validImport(undefined), false)
  m.importSlot(0, stale)
  assert.equal(m.hasRecords(0), false)
  m.importSlot(0, { ...stale, 'vesper/1/2': 7050 })
  assert.deepEqual(m.exportSlot(0), { 'vesper/1/2': 7050 })
})

test('A legacy Vesper ghost earns silver, exports its clock alone and survives a clean transfer', async (t) => {
  const html = await bundleMidnight({ music: 'off' })
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  const prefix = 'treehouse:midnight:drivers:v1:'
  const click = (action) => page.locator('[data-action="' + action + '"]').click()
  await page.goto('http://127.0.0.1:4460/game')
  await page.evaluate(() => {
    const run = GhostTape.read(window.astraGlass)
    localStorage.setItem('treehouse:midnight:v5:0:trial:3:vesper:171::', JSON.stringify(run))
  })
  await page.goto('http://127.0.0.1:4460/play/midnight-motor-club#drivers')
  const [file] = await Promise.all([page.waitForEvent('download'), click('export')])
  const source = await readFile(await file.path())
  const backup = JSON.parse(source)
  assert.deepEqual(backup.mastery, { 'vesper/3/1': 6427 })
  assert.equal(backup.profile.starter, null)
  assert.equal(backup.profile.mastery, undefined)
  assert.equal(backup.lap, undefined)
  assert.equal(await page.evaluate((k) => localStorage.getItem(k + '0'), prefix), null)
  await page.goto('http://127.0.0.1:4461/play/midnight-motor-club#drivers')
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), click('import')])
  await picker.setFiles({ name: 'driver.json', mimeType: 'application/json', buffer: source })
  await page.click('#confirmRestore')
  await page.getByText(/Restored in/).waitFor()
  const data = await page.evaluate(() => ({ ...localStorage }))
  assert.equal(data[prefix + '0'], undefined)
  assert.deepEqual(JSON.parse(data[prefix + 'mastery:1:0']), backup.mastery)
  assert.ok(!Object.keys(data).some((k) => k.includes(':trial:')))
  await page.goto('http://127.0.0.1:4461/play/midnight-motor-club#challenge')
  await page.reload()
  await click('mastery')
  assert.equal(await page.locator('.masterRoad').count(), 5)
  const glass = page.locator('[data-action="target-3"]')
  assert.match(await glass.textContent(), /Glass DistrictSilver/)
  assert.match(await glass.textContent(), /Best1:04.27/)
  await click('target-3')
  assert.equal(
    await page.locator('[data-action="mode-trial"]').getAttribute('aria-pressed'),
    'true'
  )
  assert.match(await page.locator('.masterTimes').innerText(), /1:04.27/)
  assert.equal(await page.locator('[data-action="clear-ghost"]').count(), 0)
  assert.deepEqual(errors, [])
})
