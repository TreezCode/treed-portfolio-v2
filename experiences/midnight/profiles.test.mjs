import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { bundleMidnight } from './bundle.mjs'

async function session(t, options = {}) {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage(options)
  const errors = []
  t.after(() => assert.deepEqual(errors, []))
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(9000)
  const html = await bundleMidnight({ offline: true, shelf: true })
  await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  return page
}
const site = 'http://localhost/games/drivers.html'
const key = 'treehouse:midnight:drivers:v1:'
test('a downloaded career goes to a spare slot and leaves the Classic ghost and original wallet intact', async (t) => {
  const p = await session(t)
  await p.goto(site)
  const act = (action) => p.click('[data-action="' + action + '"]')
  await p.evaluate(() => localStorage.setItem('treehouse:midnight:sable:1', 'classic'))
  await act('career')
  await act('buy')
  await act('skip')
  await act('shop')
  await act('part-engine')
  await act('install')
  await act('studio')
  await act('plate')
  await p.locator('#registration').fill('kraken7')
  await p.locator('#plate .go').click()
  await p.locator('[data-action="plate"]').filter({ hasText: 'KRAKEN7' }).waitFor()
  await act('paint-2')
  await act('apply')
  await act('drivers')
  const saved = p.waitForEvent('download')
  await act('export')
  const file = await (await saved).path(),
    bytes = await readFile(file)
  const data = JSON.parse(bytes.toString())
  assert.equal(data.profile.money, 500)
  assert.equal(data.profile.garage.tr33z.plate, 'KRAKEN7')
  assert.equal(data.profile.garage.tr33z.paint, '#ffd046')
  const upload = async (buffer) => {
    const wait = p.waitForEvent('filechooser')
    await act('import')
    await (await wait).setFiles({ name: 'garage.json', mimeType: 'application/json', buffer })
  }
  await upload(Buffer.from('not a save'))
  await p.getByText('Could not open this career.', { exact: false }).waitFor()
  await upload(bytes)
  await p.click('#confirmRestore')
  await p.getByText('Restored in Driver 02.').waitFor()
  await act('home')
  await act('career')
  await act('shop')
  await act('part-brake')
  await act('install')
  await p.reload()
  const [a, b, classic] = await p.evaluate(
    (k) => [
      localStorage.getItem(k + 0),
      localStorage.getItem(k + 1),
      localStorage.getItem('treehouse:midnight:sable:1'),
    ],
    key
  )
  assert.deepEqual(JSON.parse(a).profile, data.profile)
  assert.equal(JSON.parse(b).profile.money, 0)
  assert.equal(JSON.parse(b).profile.garage.tr33z.plate, 'KRAKEN7')
  assert.equal(classic, 'classic')
})
test('two thumbs can steer and slide from gas to drift and back without lifting', async (t) => {
  const p = await session(t, {
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  })
  await p.goto(site)
  await p.tap('#steering')
  await p.tap('#useManual')
  await p.tap('#steerDone')
  await p.reload()
  await p.tap('#start')
  await p.waitForFunction(() => document.querySelector('#hint').textContent.includes('GAS'))
  const device = await p.context().newCDPSession(p)
  const coords = await p.evaluate(() =>
    Object.fromEntries(
      [...document.querySelectorAll('[data-key]')].map((b) => {
        const { x, y, width, height } = b.getBoundingClientRect()
        return [b.dataset.key, { x: x + width / 2, y: y + height / 2 }]
      })
    )
  )
  const input = (type, ...buttons) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: buttons.map((name, i) => ({ ...coords[name], id: i + 1 })),
    })
  await input('touchStart', 'ArrowUp')
  await p.waitForFunction(() => +document.querySelector('#km').innerText > 76)
  await input('touchStart', 'ArrowUp', 'ArrowRight')
  await input('touchMove', 'Space', 'ArrowRight')
  await p.waitForSelector('.drift.held')
  assert.equal(await p.locator('.gas.held').count(), 0)
  assert.equal(await p.locator('#right.held').count(), 1)
  await input('touchMove', 'ArrowUp', 'ArrowLeft')
  await p.waitForSelector('.gas.held')
  assert.equal(await p.locator('#left.held').count(), 1)
  await input('touchEnd')
  await p.waitForSelector('#pads .held', { state: 'detached' })
  await p.tap('#pause')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.getByRole('button', { name: 'Resume' }).tap()
  await p.waitForSelector('#hud')
})
test('a private browser still gets a usable local session', async (t) => {
  const p = await session(t, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  await p.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('Disabled')
      },
    })
  })
  await p.goto(site)
  await p.tap('[data-action="career"]')
  await p.tap('[data-action="buy"]')
  await p.tap('[data-action="skip"]')
  await p.getByText(/This session only/).waitFor()
  await p.tap('[data-action="race"]')
  await p.waitForSelector('#hud')
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390)
})
