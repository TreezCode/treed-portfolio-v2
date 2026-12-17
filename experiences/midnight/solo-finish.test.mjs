import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { mkdir } from 'node:fs/promises'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './drive.js'
import './club.js'
import './race-camera.js'

test('The solo portrait decelerates to a stop and never changes the scoring car', () => {
  for (let track = 0; track < 5; track++) {
    Pass.selectTrack(track)
    for (const side of [-1, 1]) {
      const p = Object.freeze({
        ...Pass.spawn(),
        s: Pass.finish,
        x: side * 5.8,
        slide: side * 11,
        speed: 83,
        time: 75,
        done: true,
      })
      let distance = Pass.finish
      for (let frame = 1; frame <= 80; frame++) {
        const pose = RaceCamera.portraitPose(p, frame / 80)
        assert.ok(pose.s > distance && pose.s < 4400)
        assert.ok(Math.abs(pose.x) <= Pass.path(pose.s, pose.lane).w - 1.19)
        distance = pose.s
      }
      assert.equal(RaceCamera.portraitPose(p, 1).speed, 0)
      assert.equal(p.time, 75)
      assert.equal(p.s, Pass.finish)
    }
  }
})

test('Skip, reduced motion and resetting for the next drive leave a single active UI', () => {
  const controls = {
    stage: { dataset: {} },
    panel: { inert: false },
    cast: {
      insertAdjacentHTML() {},
      style: {
        getPropertyValue() {
          return ''
        },
        setProperty() {},
      },
    },
    castNext: {},
    finishSkip: { focus() {} },
    options: { firstElementChild: { focus() {} } },
  }
  const reduced = { matches: false }
  const director = RaceCamera.create({
    $: (id) => controls[id],
    time: String,
    text() {},
    off() {},
    reduced,
  })
  const car = { ...Pass.spawn(), s: Pass.finish, done: true, speed: 58, time: 90 }
  const race = { track: 0, car: { id: 'tr33z' } }
  director.present(car, race, 'Second place', false)
  assert.equal(controls.panel.inert, true)
  assert.equal(controls.cast.hidden, false)
  controls.finishSkip.onclick()
  assert.equal(controls.panel.inert, false)
  assert.equal(controls.cast.hidden, true)
  assert.equal(director.view.pose.speed, 0)
  assert.equal(director.animateFinish(0.1), false)
  director.reset()
  assert.equal(controls.stage.dataset.finish, undefined)
  assert.equal(director.view, null)
  reduced.matches = true
  director.present(car, race, 'First place', true)
  assert.equal(controls.panel.inert, false)
  assert.equal(controls.cast.hidden, true)
  assert.equal(director.view.pose.speed, 0)
  assert.equal(director.finishing, false)
})

test('The career pays once at the stripe, then rolls, reveals the receipt and returns from highlights', async (t) => {
  const [b, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ music: 'off' }),
  ])
  t.after(() => b.close())
  const page = await b.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await page.addInitScript(() => {
    let now = 0
    const frames = []
    window.requestAnimationFrame = (fn) => frames.push(fn)
    window.frame = (count = 1) => {
      for (let i = 0; i < count; i++) {
        now += 100
        for (const fn of frames.splice(0)) fn(now)
      }
    }
  })
  const profile = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem('treehouse:midnight:drivers:v1:0')).profile)
  const shot = async (name) => {
    if (!process.env.MIDNIGHT_CAPTURE_FINISH) return
    const dir = 'output/playwright/safe-keeping/finish'
    await mkdir(dir, { recursive: true })
    await page.waitForTimeout(560)
    await page.screenshot({ path: dir + '/' + name + '.jpg', quality: 92 })
  }
  await page.goto('http://localhost/')
  await page.addScriptTag({ content: 'window.controller=' + digitalDriver.toString() })
  await page.evaluate(() => {
    const capture = Pass.separate
    Pass.separate = (p, r) => {
      capture(p, r)
      window.player = p
    }
    const act = (action) => document.querySelector('[data-action="' + action + '"]').click()
    frame()
    act('career')
    act('buy')
    act('skip')
    act('race')
    const key = (code, on) =>
      window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
    const gl = WebGL2RenderingContext.prototype
    const orig = { drawElements: gl.drawElements, drawArrays: gl.drawArrays }
    const policy = controller(1.5)
    try {
      gl.drawElements = gl.drawArrays = () => {}
      frame(25)
      key('ArrowUp', true)
      for (let i = 0; i < 1600 && document.getElementById('stage').dataset.state === 'race'; i++) {
        const p = window.player || Pass.spawn()
        const u = policy(p)
        for (let j = 1; j < 12; j++) policy(p)
        key('ArrowLeft', u.steering < 0)
        key('ArrowRight', u.steering > 0)
        key('ArrowDown', !!u.brake)
        key('Space', !!u.drift)
        frame()
      }
    } finally {
      Object.assign(gl, orig)
    }
    for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space']) key(k, false)
    frame()
  })
  assert.deepEqual(errors, [])
  const stage = page.locator('#stage')
  assert.equal(await stage.getAttribute('data-camera-cut'), 'solo')
  const atLine = await profile()
  assert.equal(atLine.races, 1)
  assert.equal(atLine.wins, 1)
  assert.equal(await page.locator('#panel').evaluate((el) => el.inert), true)
  await shot('flag')
  await page.evaluate(() => frame(9))
  assert.equal(await page.evaluate(() => window.player.s), 4200)
  await shot('roll')
  await page.evaluate(() => frame(20))
  assert.equal(await page.locator('#panel').evaluate((el) => el.inert), false)
  assert.equal(await stage.getAttribute('data-camera-cut'), null)
  assert.equal(await page.evaluate(() => document.activeElement.className), 'go')
  assert.ok(
    (await page.locator('.finishPay').textContent()).includes(
      '$' + atLine.money.toLocaleString('en-US')
    )
  )
  for (const [width, height] of [
    [1280, 720],
    [844, 390],
    [390, 844],
    [568, 320],
  ]) {
    await page.setViewportSize({ width, height })
    await page.evaluate(() => {
      window.dispatchEvent(new Event('resize'))
      frame()
    })
    await shot('receipt-' + width)
    assert.ok(await page.locator('#panel>div').evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  await page.evaluate(() => {
    document.getElementById('options').children[1].click()
    frame(3)
  })
  assert.equal(await stage.getAttribute('data-state'), 'replay')
  await page.keyboard.press('Escape')
  assert.equal(await stage.getAttribute('data-state'), 'result')
  assert.equal(await stage.getAttribute('data-camera-cut'), null)
  assert.equal(await page.isVisible('#cast'), false)
  assert.deepEqual(await profile(), atLine)
  assert.deepEqual(errors, [])
})
