import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

test('Workshop receipts only confirm changes and use the actual balance', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const body = await bundleMidnight({ music: 'off' })
  const page = await browser.newPage({
    viewport: { width: 375, height: 740 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body }))
  await page.goto('http://localhost/#first-night')
  const act = (name) =>
    page
      .locator('[data-action="' + name + '"]')
      .first()
      .tap()
  const line = page.locator('.garageReceipt')
  const check = async (expected, scene) => {
    await line.waitFor()
    assert.equal(await line.textContent(), expected)
    assert.equal(await line.evaluate((el) => getComputedStyle(el).animationName), 'none')
    assert.ok(
      await line.evaluate((el) => {
        const box = el.getBoundingClientRect()
        const viewport = el.closest('#garage').getBoundingClientRect()
        return (
          box.top >= viewport.top &&
          box.bottom <= viewport.bottom &&
          box.width <= el.parentElement.clientWidth
        )
      })
    )
    if (process.env.MIDNIGHT_CAPTURE_FINISH) {
      const dir = 'output/playwright/safe-keeping/finish'
      await mkdir(dir, { recursive: true })
      await page.screenshot({ path: dir + '/' + scene + '.jpg', quality: 92 })
    }
  }
  await act('buy')
  assert.equal(await line.count(), 0)
  await act('skip')
  await act('shop')
  await act('part-engine')
  await act('install')
  await check('Engine fitted −$1,100 · $500 left', 'engine')
  await act('studio')
  await act('look-2')
  assert.equal(await line.count(), 0)
  await act('apply')
  await check('Look applied to TR33Z', 'style')
  await act('look-1')
  await act('plate')
  await page.locator('#registration').fill('test123')
  await page.locator('#plate [value=save]').tap()
  await check('Plate TEST123 fitted · Look still in preview', 'plate')
  await page.evaluate(() => {
    const key = 'treehouse:midnight:drivers:v1:0'
    const data = JSON.parse(localStorage.getItem(key))
    data.profile.money = 10000
    localStorage.setItem(key, JSON.stringify(data))
  })
  await page.goto('http://localhost/')
  await page.reload()
  await act('career')
  await act('lot')
  await act('car+')
  await act('buy')
  await check('Kestrel purchased −$3,000 · $7,000 left', 'purchase')
  await act('lot')
  await act('car-')
  await act('buy')
  assert.equal(await line.count(), 0)
  assert.equal(await page.locator('.bank').first().textContent(), '$7,000')
  assert.deepEqual(errors, [])
})
