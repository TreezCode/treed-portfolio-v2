import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { bundleMidnight } from './bundle.mjs'

const base = 'treehouse:midnight:drivers:v1:'
const origin = 'http://127.0.0.1:8080/play/midnight-motor-club'
async function garage(t) {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  t.after(() => assert.deepEqual(errors, []))
  page.setDefaultTimeout(12000)
  const html = await bundleMidnight()
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await page.goto(origin)
  return page
}
const select = (p, action) =>
  p
    .locator('[data-action="' + action + '"]')
    .first()
    .click()
async function load(page, raw) {
  const [picker] = await Promise.all([page.waitForEvent('filechooser'), select(page, 'import')])
  await picker.setFiles({
    name: 'my-driver.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(raw)),
  })
}
test('download includes Night Shift progress, clears the reminder and preserves old driver files', async (t) => {
  const p = await garage(t)
  await p.evaluate((k) => localStorage.setItem(k + 'night:1:0', '[7,3,0,0,0,0,0]'), base)
  await p.reload()
  for (const action of ['career', 'buy', 'skip', 'back']) await select(p, action)
  await p.locator('.backupLink').click()
  const [dl] = await Promise.all([p.waitForEvent('download'), select(p, 'export')])
  const file = JSON.parse(await readFile(await dl.path(), 'utf8'))
  assert.equal(file.version, 2)
  assert.ok(file.exportedAt > 0)
  assert.equal(file.night.tr33z, 7)
  assert.equal(file.profile.starter, 'tr33z')
  await select(p, 'home')
  assert.equal(await p.locator('.backupLink').count(), 0)
  await select(p, 'drivers')
  await load(p, { ...file, version: 5 })
  await p.getByText('This file needs another game version.', { exact: false }).waitFor()
  assert.equal(await p.evaluate((k) => localStorage.getItem(k + 1), base), null)
  await load(p, file)
  await p.click('#confirmRestore')
  await p.getByText('Restored in Driver 02.', { exact: false }).waitFor()
  assert.equal(
    JSON.parse(await p.evaluate((k) => localStorage.getItem(k + 'night:1:1'), base))[0],
    7
  )
  await load(p, {
    game: file.game,
    version: 1,
    profile: file.profile,
    night: [7, 2, 1, 0, 0, 0, 0],
  })
  await p.click('#confirmRestore')
  await p.getByText('Restored in Driver 03.', { exact: false }).waitFor()
})
test('a damaged save falls back to the previous good copy, but a future version is protected', async (t) => {
  const p = await garage(t)
  for (const action of ['career', 'buy', 'skip', 'shop', 'part-engine', 'install'])
    await select(p, action)
  const old = await p.evaluate((k) => {
    const old = localStorage.getItem(k + 'previous:0')
    localStorage.setItem(k + 0, '{broken')
    return old
  }, base)
  assert.equal(JSON.parse(old).profile.starter, 'tr33z')
  await p.goto(origin + '#drivers')
  await p.reload()
  await p.getByText('Recovered the previous save.', { exact: false }).waitFor()
  const future = '{"version":5,"profile":{"starter":"unknown"}}'
  await p.evaluate(([key, raw]) => localStorage.setItem(key + '0', raw), [base, future])
  await p.reload()
  await p.getByText('This slot is read-only.', { exact: false }).waitFor()
  await load(p, { ...JSON.parse(old), game: 'Midnight Motor Club' })
  await p.click('#confirmRestore')
  await p.getByText('Restored in Driver 02.', { exact: false }).waitFor()
  assert.equal(await p.evaluate((k) => localStorage.getItem(k + 0), base), future)
})

test('Preview transfers compact clocks and marks, with deterministic data and separate ghost namespaces', async (t) => {
  const page = await garage(t)
  await page.evaluate((base) => {
    const profile = Club.defaultProfile()
    Club.purchase(profile, 'hammer')
    profile.identity = Club.identity(profile, { name: 'Phoenix' })
    localStorage.setItem(base + '0', JSON.stringify({ version: 1, profile }))
    localStorage.setItem(base + 'lumen:1:0:vesper', '3')
    localStorage.setItem(base + 'mill:2:0:hammer:2', '17.325')
    localStorage.setItem(base + 'night:1:0', '[7,3,0,1,0,0,0]')
    localStorage.setItem(base + 'mastery:1:0', '{"hammer/2/1":7100}')
    localStorage.setItem(
      'treehouse:midnight:afterburn:v1:0:crossfire',
      JSON.stringify({
        time: 67.11,
        lap: [
          [0, 0, 0, 1, 1],
          [1, 0, 0, 1, 1],
        ],
      })
    )
  }, base)
  await page.reload()
  await select(page, 'drivers')
  const original = await page.evaluate(() => DriverFiles.snapshot())
  assert.deepEqual(original.afterburn, { crossfire: 67.11 })
  assert.deepEqual(original.mill, { 'hammer/2/2': 17.325 })
  assert.deepEqual(original.lumen, { vesper: 3 })
  assert.deepEqual(original.mastery, { 'hammer/2/1': 7100 })
  assert.equal(original.night.kestrel, 3)
  assert.ok(!JSON.stringify(original).includes('lap'))
  await page.evaluate((data) => {
    window.restored = DriverFiles.preview(data)
  }, original)
  await page.locator('#restoreDriver').waitFor()
  assert.equal(await page.locator('#restoreSlot').inputValue(), '1')
  assert.equal(await page.evaluate(() => DriverFiles.slot), 0)
  await page.click('#cancelRestore')
  assert.equal(await page.evaluate(() => window.restored), null)
  await page.evaluate((data) => {
    window.restored = DriverFiles.preview(data, 1, async () => false)
  }, original)
  await page.click('#confirmRestore')
  assert.equal(await page.evaluate(() => window.restored), null)
  assert.equal(await page.evaluate(() => DriverFiles.slot), 0)
  await page.evaluate((data) => {
    window.restored = DriverFiles.preview(data, 1)
  }, original)
  await page.click('#confirmRestore')
  assert.equal(await page.evaluate(() => window.restored), 1)
  assert.equal(
    JSON.stringify(await page.evaluate(() => DriverFiles.snapshot())),
    JSON.stringify(original)
  )
  await page.reload()
  assert.deepEqual(await page.evaluate(() => DriverFiles.snapshot()), original)
  await page.goto(origin + '#afterburn')
  await page.getByText('✓ 1:07.11').waitFor()
  assert.equal(
    await page.evaluate(
      () => Object.keys(localStorage).filter((k) => k.includes(':afterburn:v1:1:')).length
    ),
    0
  )
})
test('Full slots require an explicit choice and confirmation, with reversible replacements', async (t) => {
  const page = await garage(t)
  await page.evaluate((base) => {
    for (const [slot, name] of ['Jo', 'Leo', 'Mira'].entries()) {
      const profile = Club.defaultProfile()
      Club.purchase(profile, Club.cars[slot].id)
      profile.identity = Club.identity(profile, { name }, slot)
      localStorage.setItem(base + slot, JSON.stringify({ version: 1, profile }))
    }
    localStorage.setItem(base + 'mill:2:1:hammer:2', '14.02')
    localStorage.setItem(base + 'night:1:1', '[2,0,3,1,1,0,0]')
    localStorage.setItem(base + 'mastery:1:1', '{"hammer/2/1":7300}')
    localStorage.setItem(base + 'lumen:1:1:vesper', '1')
  }, base)
  await page.reload()
  await select(page, 'drivers')
  const snapshots = await page.evaluate(() => [0, 1, 2].map((i) => DriverFiles.snapshot(i)))
  await load(page, snapshots[2])
  await page.locator('#restoreDriver').waitFor()
  assert.equal(await page.locator('#restoreSlot').inputValue(), '')
  assert.ok(await page.isDisabled('#confirmRestore'))
  await page.selectOption('#restoreSlot', '1')
  assert.ok(await page.isDisabled('#confirmRestore'))
  await page.check('#replaceCheck')
  await page.click('#confirmRestore')
  await page.getByText('Restored in Mira.').waitFor()
  assert.deepEqual(await page.evaluate(() => DriverFiles.snapshot(1)), snapshots[2])
  await select(page, 'undo-driver')
  await page.check('#replaceCheck')
  await page.click('#confirmRestore')
  await page.getByText('Restored in Leo.').waitFor()
  assert.deepEqual(
    await page.evaluate(() => [0, 1, 2].map((i) => DriverFiles.snapshot(i))),
    snapshots
  )
})
test('Bad records, another tab or quota exhaustion cannot silently overwrite a driver', async (t) => {
  const page = await garage(t)
  for (const action of ['career', 'buy', 'skip', 'back', 'drivers']) await select(page, action)
  const snapshot = await page.evaluate(() => DriverFiles.snapshot())
  await load(page, { ...snapshot, afterburn: { invented: 42 } })
  await page.getByText(/Could not open this career/).waitFor()
  await load(page, snapshot)
  await page.locator('#restoreDriver').waitFor()
  await page.evaluate((base) => localStorage.setItem(base + '1', '{"version":9}'), base)
  await page.click('#confirmRestore')
  await page.getByText(/changed in another tab/).waitFor()
  assert.equal(
    await page.evaluate((base) => localStorage.getItem(base + '1'), base),
    '{"version":9}'
  )
  await page.reload()
  await select(page, 'drivers')
  const previous = await page.evaluate(() => ({ ...localStorage }))
  await load(page, { ...snapshot, lumen: { tr33z: 1 }, mill: { 'vesper/1/2': 18.0 } })
  await page.locator('#restoreDriver').waitFor()
  await page.evaluate((base) => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function (id, value) {
      if (id === base + '2') throw new DOMException('Storage full', 'QuotaExceededError')
      return set.call(this, id, value)
    }
  }, base)
  await page.click('#confirmRestore')
  await page.getByText(/Storage unavailable/).waitFor()
  assert.deepEqual(await page.evaluate(() => ({ ...localStorage })), previous)
})
