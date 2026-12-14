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
  assert.equal(file.night[0], 7)
  assert.equal(file.profile.starter, 'tr33z')
  await select(p, 'home')
  assert.equal(await p.locator('.backupLink').count(), 0)
  await select(p, 'drivers')
  await load(p, { ...file, version: 2 })
  await p.getByText('This file needs another game version.', { exact: false }).waitFor()
  assert.equal(await p.evaluate((k) => localStorage.getItem(k + 1), base), null)
  await load(p, file)
  await p.getByText('Restored in Driver 02.', { exact: false }).waitFor()
  assert.equal(
    JSON.parse(await p.evaluate((k) => localStorage.getItem(k + 'night:1:1'), base))[0],
    7
  )
  await load(p, { game: file.game, version: 1, profile: file.profile })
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
  await p.getByText('Restored in Driver 02.', { exact: false }).waitFor()
  assert.equal(await p.evaluate((k) => localStorage.getItem(k + 0), base), future)
})
