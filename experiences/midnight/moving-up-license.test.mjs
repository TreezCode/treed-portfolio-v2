import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

test('A named driver can transfer a license before buying a car', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const html = await bundleMidnight({ offline: true, shelf: true, online: true })
  const key = 'treehouse:midnight:drivers:v1:0'
  const open = async (host, hash = '') => {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(16000)
    await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
    await page.goto('http://' + host + '/games/society.html' + hash)
    return page
  }
  const original = await open('localhost', '#license')
  await original.fill('#driverName', 'Lantern')
  await original.fill('#driverNumber', '73')
  await original.click('[data-ink="2"]')
  await original.click('[data-symbol="3"]')
  await original.click('#licSubmit')
  await original.click('#licCancel')
  await original.click('[data-action="drivers"]')
  const profile = await original.evaluate((k) => JSON.parse(localStorage.getItem(k)).profile, key)
  assert.equal(profile.starter, null)
  assert.equal(profile.identity.number, '73')
  const [download] = await Promise.all([
    original.waitForEvent('download'),
    original.click('[data-action="export"]'),
  ])
  const buffer = await readFile(await download.path())
  assert.deepEqual(JSON.parse(buffer).profile, profile)
  await original.close()

  const destination = await open('127.0.0.1')
  await destination.click('[data-action="drivers"]')
  assert.ok(await destination.isDisabled('[data-action="export"]'))
  const [picker] = await Promise.all([
    destination.waitForEvent('filechooser'),
    destination.click('[data-action="import"]'),
  ])
  await picker.setFiles({ name: 'driver.json', mimeType: 'application/json', buffer })
  await destination.click('#confirmRestore')
  await destination.waitForFunction((k) => !!localStorage.getItem(k), key)
  await destination.reload()
  const restored = await destination.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)).profile,
    key
  )
  assert.deepEqual(restored, profile)
  await destination.click('[data-action="license"]')
  assert.equal(await destination.inputValue('#driverName'), 'Lantern')
  assert.equal(await destination.inputValue('#driverNumber'), '73')
})

test('The printed license gains one permanent impression per cup, including old saves', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage()
  for (const file of ['club', 'driver-card']) {
    await page.addScriptTag({ path: 'experiences/midnight/' + file + '.js' })
  }
  const prints = await page.evaluate(() => {
    const p = Club.defaultProfile()
    Club.purchase(p, 'hammer')
    return Array.from({ length: 17 }, (_, i) => {
      p.round = Math.min(i, 15)
      p.medal = i === 16
      const profile = Club.restore({ version: 1, profile: p })
      const print = DriverCard.reverse({ profile })
      const c = print.getContext('2d')
      // Count bright ink in the five stamp positions, ignoring blank guides.
      return Club.cups.map((_, j) => {
        const data = c.getImageData(50 + 308 * j, 831, 268, 117).data
        let ink = 0
        for (let k = 0; k < data.length; k += 4)
          if (Math.max(data[k], data[k + 1], data[k + 2]) > 192) ink++
        return ink > 1000
      })
    })
  })
  for (const [i, strip] of prints.entries()) {
    assert.deepEqual(
      strip,
      [3, 6, 9, 12, 15].map((gate) => i >= gate),
      'round ' + i
    )
  }
})
