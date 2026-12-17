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
  assert.equal(await page.isVisible('#steering'), false)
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
    ['.speed', '.drift'],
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

test('A phone shows steering on the first menu frame without moving the first tap', async (t) => {
  const page = await open(t, {
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  await page.addInitScript(() => {
    const media = window.matchMedia.bind(window)
    window.matchMedia = (query) => {
      // A coarse screen can also offer a fine pen. Some touch browsers omit
      // the primary pointer report but still report that hover is unavailable.
      if (location.search === '?pen' && query === '(any-pointer: fine)') return media('all')
      if (location.search === '?unknown' && query === '(pointer: coarse)') return media('not all')
      return media(query)
    }
    window.menuBoxes = () =>
      ['#steering', '#sound', '#mix', '#garage', '#start', '#help'].map((selector) => {
        const { x, y, width, height } = document.querySelector(selector).getBoundingClientRect()
        return [x, y, width, height]
      })
    requestAnimationFrame(function firstMenu() {
      if (document.querySelector('#start')) window.firstMenu = window.menuBoxes()
      else requestAnimationFrame(firstMenu)
    })
  })
  for (const [width, height, input] of [
    [390, 844, 'pen'],
    [844, 390, 'pen'],
    [568, 320, 'unknown'],
  ]) {
    await page.setViewportSize({ width, height })
    await page.goto('http://localhost/drivers.html?' + input)
    await page.waitForFunction(() => !!window.firstMenu)
    const initial = await page.evaluate(() => window.firstMenu)
    assert.ok(initial[0][2] > 0, 'steering on first frame at ' + width)
    await page.touchscreen.tap(width - 8, height - 8)
    assert.deepEqual(await page.evaluate(() => window.menuBoxes()), initial)
    await page.keyboard.press('ArrowLeft')
    assert.deepEqual(await page.evaluate(() => window.menuBoxes()), initial)
    await page.tap('#steering')
    assert.ok(await page.isVisible('#useStick'))
    await page.tap('#steerDone')
  }
})

test('A touch driver gets pedals at tablet size and can switch back from a keyboard', async (t) => {
  const page = await open(t, {
    viewport: { width: 1180, height: 820 },
    isMobile: true,
    hasTouch: true,
  })
  await page.goto('http://localhost/drivers.html')
  await page.tap('#help')
  assert.match(await page.locator('#detail').textContent(), /GO.*DRIFT.*Skyway.*Arcade/)
  await page.locator('#options .go').tap()
  const pads = page.locator('#pads')
  assert.equal(await pads.isVisible(), true)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await pads.isVisible(), false)
  await page.touchscreen.tap(590, 410)
  assert.equal(await pads.isVisible(), true)
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('Tap GO'))
  await page.keyboard.press('a')
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('↑'))
  assert.equal(await pads.isVisible(), false)
})

test('Releasing the combined pedal after a finish cannot tap the menu underneath it', async (t) => {
  const page = await open(t, {
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  await page.goto('http://localhost/drivers.html')
  await page.tap('#start')
  const pedal = page.locator('#pads .drift')
  await pedal.waitFor()
  const box = await pedal.boundingBox()
  const x = box.x + box.width / 2
  const y = box.y + box.height / 2
  const device = await page.context().newCDPSession(page)
  await device.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y, id: 1 }],
  })
  await page.locator('#pads .drift.held').waitFor()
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
