// Run against the isolated loopback preview. Do not print a key or take a screenshot of it.
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
const site = 'http://127.0.0.1:4361/#account'
const dir = 'output/playwright/safe-keeping/'
await mkdir(dir, { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const saved = (page, n) =>
  page.waitForFunction(
    (n) => document.querySelector('.safeStamp')?.innerText.includes('Backup ' + n + ' ·'),
    n
  )
const button = (page, id) =>
  page
    .locator('#keeper [data-do="' + id + '"]')
    .first()
    .click()
const snap = async (p, name) => {
  await p.waitForTimeout(180)
  await p.screenshot({ path: dir + name + '.jpg', quality: 91 })
}
const rename = async (p, name) => {
  await p.locator('#garage [data-action=license]').click()
  await p.fill('#driverName', name)
  await p.click('#licSubmit')
  await p.click('#licCancel')
}
const confirm = async (p, replace = false) => {
  await p.locator('#restoreDriver').waitFor()
  if (replace) await p.check('#replaceCheck')
  await p.click('#confirmRestore')
}
const state = (p, kind) =>
  p.waitForFunction((kind) => GarageSync.status(DriverFiles.slot) === kind, kind)
try {
  const [a, b] = await Promise.all([
    browser.newPage({ viewport: { width: 1280, height: 720 } }),
    browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }),
  ])
  for (const p of [a, b]) {
    p.setDefaultTimeout(11500)
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
  }
  await a.addInitScript(() => {
    const storage = 'treehouse:midnight:drivers:v1:0'
    if (localStorage.getItem(storage)) return
    window.addEventListener('DOMContentLoaded', () => {
      const p = Club.defaultProfile()
      Club.purchase(p, 'hammer')
      Club.install(p, 'engine')
      p.identity = Club.identity(p, { name: 'Ridge', number: '33' })
      localStorage.setItem(storage, JSON.stringify({ version: 1, profile: p }))
    })
  })
  for (const p of [a, b])
    p.on('response', (r) => {
      if (r.url().includes('/v1/driver'))
        console.log(p === a ? 'A' : 'B', r.request().method(), r.status())
    })
  const base = async (p, num) => {
    for (let tick = 0; tick < 70; tick++) {
      if ((await p.evaluate(async () => (await GarageSync.read(0))?.base)) === num) return
      await p.waitForTimeout(100)
    }
    throw Error('Revision ' + num + ' not written')
  }
  await a.goto(site)
  await a.reload()
  await a.locator('[data-do=new]').waitFor()
  await snap(a, 'account')
  await button(a, 'new')
  const privateKey = await a.inputValue('#keeperNew')
  assert.ok(privateKey.length === 47)
  await a.check('#keeperSaved')
  // The service accepts signup but the reply never reaches the game.
  // Retrying must link the original garage and charge exactly one write.
  let accepted = false
  await a.route('**/v1/driver', async (route) => {
    if (route.request().method() !== 'PUT' || accepted) return route.continue()
    const reply = await route.fetch()
    accepted = reply.status() === 200
    await route.abort('failed')
  })
  await button(a, 'create')
  await a.locator('#keeperError:not(:empty)').waitFor()
  assert.ok(accepted)
  await a.unroute('**/v1/driver')
  await button(a, 'create')
  await saved(a, 1)
  console.log('Lost first backup response recovered without a duplicate')
  await snap(a, 'created')
  await button(a, 'exit')
  await b.goto(site)
  await button(b, 'license')
  await b.fill('#driverName', 'Rain')
  await b.click('#licSubmit')
  await b.click('#licCancel')
  await b.locator('[data-do=new]').waitFor()
  console.log('A guest can create a license and return to account setup')
  await b.evaluate(() => localStorage.clear())
  await b.reload()
  await button(b, 'join')
  await b.fill('#keeperInput', privateKey)
  await button(b, 'find')
  await b.locator('#restoreDriver').waitFor()
  await snap(b, 'phone-preview')
  await confirm(b)
  await saved(b, 1)
  assert.deepEqual(
    await a.evaluate(() => DriverFiles.snapshot()),
    await b.evaluate(() => DriverFiles.snapshot())
  )
  await snap(b, 'phone')
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 568, height: 320 },
  ]) {
    await b.setViewportSize(viewport)
    assert.ok(await b.locator('#keeper').evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
    await snap(b, 'linked-' + viewport.width)
  }
  await b.setViewportSize({ width: 390, height: 844 })
  await button(b, 'exit')
  console.log('Garage transfer and device layouts OK')
  await a.context().setOffline(true)
  await rename(a, 'Pine')
  await state(a, 'offline')
  await rename(b, 'Rook')
  await base(b, 2)
  await a.context().setOffline(false)
  await a.waitForTimeout(900)
  console.log(
    'Reconnect',
    await a.evaluate(async () => [
      navigator.onLine,
      GarageSync.status(0),
      (await GarageSync.read(0))?.base,
      !!(await GarageSync.read(0))?.pending,
    ])
  )
  await state(a, 'conflict')
  await a.click('[data-action=keeper]')
  await a.locator('[data-do=pull]').waitFor()
  await snap(a, 'compare')
  await button(a, 'pull')
  await confirm(a, true)
  await saved(a, 2)
  assert.equal(await a.evaluate(() => DriverFiles.snapshot().profile.identity.name), 'Rook')
  console.log('Offline conflict resolved by explicit restore')
  await button(a, 'revision-1')
  await confirm(a, true)
  await saved(a, 3)
  assert.equal(await a.evaluate(() => DriverFiles.snapshot().profile.identity.name), 'Ridge')
  await a.reload()
  await saved(a, 3)
  await snap(a, 'history')
  await button(a, 'exit')
  await a.context().setOffline(true)
  await rename(a, 'Zephyr')
  await state(a, 'offline')
  await a.context().setOffline(false)
  await base(a, 4)
  await b.click('[data-action=keeper]')
  await b.locator('[data-do=pull]').waitFor()
  await button(b, 'pull')
  await confirm(b, true)
  await saved(b, 4)
  assert.equal(await b.evaluate(() => DriverFiles.snapshot().profile.identity.name), 'Zephyr')
  console.log('Revision history, trusted reload and offline retry OK')
  for (const p of [a, b]) {
    assert.ok(
      await p.evaluate(
        (k) =>
          !JSON.stringify(localStorage).includes(k) &&
          !JSON.stringify(DriverFiles.snapshot()).includes(k),
        privateKey
      )
    )
  }
  await button(b, 'delete')
  await button(b, 'erase')
  await b.locator('[data-do=new]').waitFor()
  assert.equal(await b.evaluate(() => DriverFiles.snapshot().profile.identity.name), 'Zephyr')
  await a.click('[data-action=keeper]')
  await state(a, 'missing')
  await button(a, 'unlink')
  await button(a, 'leave')
  await a.locator('[data-do=new]').waitFor()
  assert.deepEqual(errors, [])
  console.log('Deletion, device-only driver and disconnect OK')
} finally {
  await browser.close()
}
