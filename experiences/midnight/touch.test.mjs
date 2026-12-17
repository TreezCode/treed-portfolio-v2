import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

async function cockpit(t) {
  const [browser, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ music: 'off' }),
  ])
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  t.after(() => assert.deepEqual(errors, []))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  const device = await page.context().newCDPSession(page)
  const fingers = (type, ...points) =>
    device.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: points.map(([x, y], i) => ({ x, y, id: i + 1 })),
    })
  const center = async (sel) => {
    const { x, y, width, height } = await page.locator(sel).boundingBox()
    return [x + width / 2, y + height / 2]
  }
  return { page, fingers, center }
}

test('Touch steering offers a working dry run and persists across the garage, help and pause', async (t) => {
  const { page, fingers, center } = await cockpit(t)
  await page.goto('http://localhost/game')
  await page.tap('#steering')
  assert.equal(await page.getAttribute('#useArrows', 'aria-pressed'), 'true')
  await page.tap('#useStick')
  for (const [width, height] of [
    [390, 844],
    [568, 320],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    const [rail, knob] = await Promise.all(
      ['#tryStick', '#tryStick .steerGrip'].map((s) => page.locator(s).boundingBox())
    )
    assert.ok(
      knob.width <= rail.height && knob.y >= rail.y && knob.y + knob.height <= rail.y + rail.height
    )
    assert.equal(
      await page.locator('#steerSheet').evaluate((e) => e.scrollWidth <= e.clientWidth),
      true
    )
  }
  const [x, y] = await center('#tryStick')
  await fingers('touchStart', [x, y])
  await fingers('touchMove', [x - 125, y])
  assert.equal(await page.textContent('#steerReadout'), 'Left 100%')
  await fingers('touchEnd')
  assert.equal(await page.textContent('#steerReadout'), 'Center')
  await page.tap('#steerDone')
  await page.reload()
  await page.tap('#help')
  assert.match(await page.textContent('#steeringPause'), /Thumbstick/)
  await page.tap('#options .go')
  await page.locator('#stick').waitFor()
  assert.equal(await page.locator('#left').isVisible(), false)
  assert.equal(await page.locator('#stick').isVisible(), true)
  await page.tap('#pause')
  await page.tap('#steeringPause')
  await page.tap('#useArrows')
  await page.tap('#steerDone')
  await page.tap('#options .go')
  await page.locator('#left').waitFor()
  assert.equal(await page.locator('#left').isVisible(), true)
  assert.equal(await page.locator('#stick').isVisible(), false)
  await page.keyboard.press('ArrowRight')
  assert.equal(await page.locator('#pads').isVisible(), false)
  // The backup action needs to stay on screen alongside the steering tool.
  await page.evaluate(() => {
    const profile = Club.defaultProfile()
    Club.purchase(profile, 'hammer')
    profile.identity = Club.identity(profile, { name: 'Cinder', number: '22' })
    localStorage.setItem('treehouse:midnight:drivers:v1:0', JSON.stringify({ version: 1, profile }))
  })
  await page.reload()
  await page.locator('.backupLink').waitFor()
  for (const [width, height] of [
    [568, 320],
    [390, 844],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height })
    const fits = await page
      .locator('#garage')
      .evaluate((el) => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight)
    assert.ok(fits, 'starter menu ' + width)
  }
})

test('GO arms touch throttle, leaving DRIFT accelerates, brake takes priority and pause disarms', async (t) => {
  const { page, fingers, center } = await cockpit(t)
  await page.goto('http://localhost/game#apex')
  await page.evaluate(() => {
    const original = GhostTape.record
    GhostTape.record = (...args) => {
      const recorder = original(...args)
      return {
        ...recorder,
        push(input) {
          window.latest = input
          recorder.push(input)
        },
      }
    }
  })
  await page.tap('[data-action="race"]')
  assert.equal(await page.isVisible('.gas'), false)
  assert.equal(await page.textContent('#driveAction'), 'GO')
  await page.tap('#pedals .drift')
  await page.waitForFunction(() => +document.querySelector('#km').textContent > 75)
  assert.equal(await page.textContent('#driveAction'), 'DRIFT')
  assert.deepEqual(await page.evaluate(() => window.latest), {
    throttle: true,
    brake: false,
    steering: 0,
    drift: false,
  })
  const [drift, brake, left] = await Promise.all(['.drift', '.brake', '#left'].map(center))
  await fingers('touchStart', drift, left)
  await page.waitForFunction(() => window.latest.drift && window.latest.steering === -1)
  await fingers('touchMove', brake, left)
  await page.waitForFunction(
    () => window.latest.brake && !window.latest.throttle && !window.latest.drift
  )
  await fingers('touchEnd')
  await page.waitForFunction(() => window.latest.throttle && !window.latest.brake)
  await page.tap('#pause')
  await page.getByRole('button', { name: 'Resume' }).tap()
  await page.waitForFunction(() => !window.latest.throttle)
  assert.equal(await page.textContent('#driveAction'), 'GO')
  await page.tap('#pedals .drift')
  await page.waitForFunction(() => window.latest.throttle)
  await page.keyboard.press('ArrowLeft')
  await page.waitForFunction(() => !window.latest.throttle)
  assert.equal(await page.locator('#pads').isVisible(), false)
})

test('Two thumbs deliver proportional steering, full-lock reversals and drift without changing the ghost alphabet', async (t) => {
  const { page, fingers, center } = await cockpit(t)
  await page.goto('http://localhost/game#apex')
  await page.tap('#steering')
  await page.tap('#useStick')
  await page.tap('#useManual')
  await page.tap('#steerDone')
  await page.evaluate(() => {
    window.run = []
    const record = GhostTape.record
    GhostTape.record = (...args) => {
      const tape = record(...args)
      return {
        ...tape,
        push(input) {
          window.run.push(input)
          tape.push(input)
        },
      }
    }
  })
  await page.tap('[data-action="race"]')
  await page.locator('#stick').waitFor()
  const [[x, y], gas, [driftX, driftY]] = await Promise.all(
    ['#stick', '.gas', '.drift'].map(center)
  )
  await fingers('touchStart', [x + 31, y], gas)
  await page.waitForFunction(() => window.run.length >= 48)
  const sample = await page.evaluate(() => window.run.slice(0, 48))
  assert.ok(sample.every((s) => s.throttle && [0, 1].includes(s.steering)))
  const proportion = sample.reduce((sum, s) => sum + s.steering, 0) / sample.length
  assert.ok(proportion > 0.22 && proportion < 0.56, String(proportion))
  await fingers('touchMove', [x - 90, y - 42], [driftX, driftY - 48])
  await page.waitForFunction(() => window.run.at(-1)?.steering === -1 && window.run.at(-1)?.drift)
  assert.ok(await page.evaluate(() => window.run.at(-1).throttle))
  await fingers('touchMove', [x + 90, y + 25], [driftX, driftY])
  await page.waitForFunction(() => window.run.at(-1)?.steering === 1 && window.run.at(-1)?.drift)
  await fingers('touchMove', [x + 2, y], gas)
  await page.waitForFunction(() => window.run.at(-1)?.steering === 0 && !window.run.at(-1)?.drift)
  await fingers('touchMove', [x + 90, y], gas)
  await page.waitForFunction(() => window.run.at(-1)?.steering === 1)
  await fingers('touchCancel')
  await page.waitForFunction(
    () => window.run.at(-1)?.steering === 0 && !window.run.at(-1)?.throttle
  )
  assert.equal(await page.locator('#pads .held,#stick.engaged').count(), 0)
})
