import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

async function open(t, options) {
  const [browser, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ offline: true, shelf: true }),
  ])
  t.after(() => browser.close())
  const page = await browser.newPage(options)
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  t.after(() => assert.deepEqual(errors, []))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  return page
}

test('A touchscreen PC starts with keyboard hints and Space never accelerates a coasting car', async (t) => {
  const page = await open(t, { viewport: { width: 1366, height: 768 } })
  await page.addInitScript(() => Object.defineProperty(navigator, 'maxTouchPoints', { value: 10 }))
  await page.goto('http://localhost/drivers.html#apex')
  await page.evaluate(() => {
    // Observe the exact inputs entering the Time Trial recording.
    const record = GhostTape.record
    GhostTape.record = (...args) => {
      const tape = record(...args)
      return {
        ...tape,
        push(input) {
          window.lastInput = input
          tape.push(input)
        },
      }
    }
  })
  await page.locator('[data-action="race"]').click()
  const pads = page.locator('#pads')
  assert.equal(await pads.isVisible(), false)
  const device = await page.context().newCDPSession(page)
  await device.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 460, y: 370, id: 1 }],
  })
  await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  assert.equal(await pads.isVisible(), true)
  for (const [instrument, button] of [
    ['.speed', '.gas'],
    ['.time', '#left'],
  ]) {
    const [dial, pad] = await Promise.all(
      [instrument, button].map((s) => page.locator(s).boundingBox())
    )
    assert.ok(dial.y + dial.height < pad.y)
  }
  await page.mouse.click(660, 370)
  assert.equal(await pads.isVisible(), false)
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('↑'))
  assert.equal(await pads.isVisible(), false)
  await page.keyboard.down('ArrowUp')
  await page.waitForFunction(() => window.lastInput?.throttle)
  await page.keyboard.up('ArrowUp')
  await page.keyboard.down('Space')
  await page.waitForFunction(() => window.lastInput.drift)
  assert.equal(await page.evaluate(() => window.lastInput.throttle), false)
  await page.keyboard.up('Space')
})

test('A touch driver gets pedals at tablet size and can switch back from a keyboard', async (t) => {
  const page = await open(t, {
    viewport: { width: 1180, height: 820 },
    isMobile: true,
    hasTouch: true,
  })
  await page.goto('http://localhost/drivers.html')
  await page.tap('#help')
  assert.match(await page.locator('#detail').textContent(), /GAS.*Skyway.*Arcade/)
  await page.locator('#options .go').tap()
  const pads = page.locator('#pads')
  assert.equal(await pads.isVisible(), true)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await pads.isVisible(), false)
  await page.touchscreen.tap(590, 410)
  assert.equal(await pads.isVisible(), true)
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('GAS'))
  await page.keyboard.press('a')
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('↑'))
  assert.equal(await pads.isVisible(), false)
})

test('Releasing GAS after a finish cannot tap the menu underneath it', async (t) => {
  const page = await open(t, {
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  await page.goto('http://localhost/drivers.html')
  await page.tap('#start')
  const pedal = page.locator('#pads .gas')
  await pedal.waitFor()
  const box = await pedal.boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const device = await page.context().newCDPSession(page)
  await device.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y, id: 1 }],
  })
  await page.locator('#pads .gas.held').waitFor()
  // Simulate the finish overlay arriving under the held pedal. In a narrow
  // landscape lobby the Leave room button can occupy these same coordinates.
  await page.evaluate(() => {
    document.querySelector('#pads').hidden = true
    const action = document.createElement('button')
    action.id = 'finishAction'
    action.style.cssText = 'position:fixed;inset:0;z-index:100;width:100%;height:100%'
    action.onclick = () => (action.textContent = 'Left')
    document.body.append(action)
  })
  await device.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  const action = page.locator('#finishAction')
  assert.equal(await action.textContent(), '')
  await page.touchscreen.tap(x, y)
  assert.equal(await action.textContent(), 'Left')
})
