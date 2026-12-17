// Use the dedicated loopback preview. Drop the first browser during the skippable camera shot.
import { chromium } from 'playwright'
import { digitalDriver } from '../digital-driver.mjs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
const account = 'http://127.0.0.1:4361/#account'
const errors = []
try {
  const [first, second] = await Promise.all([
    browser.newPage(),
    browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } }),
  ])
  for (const p of [first, second]) {
    p.on('pageerror', (e) => errors.push(e.message))
    p.setDefaultTimeout(9000)
  }

  await first.goto('http://127.0.0.1:4361/#first-night')
  for (const id of ['buy', 'skip'])
    await first
      .locator('[data-action=' + id + ']')
      .first()
      .click()
  await first.goto(account)
  await first.reload()
  const button = (p, id) =>
    p
      .locator('[data-do=' + id + ']')
      .first()
      .click()
  await button(first, 'new')
  const secret = await first.inputValue('#keeperNew')
  await first.check('#keeperSaved')
  await button(first, 'create')
  await first.locator('.safeStamp').waitFor()
  const before = await first.evaluate(() => DriverFiles.snapshot())
  let writes = 0
  first.on('response', (r) => {
    if (r.url().endsWith('/v1/driver') && r.request().method() === 'PUT' && r.ok()) writes++
  })
  await first.addInitScript(() => {
    let now = 0
    const frames = []
    window.requestAnimationFrame = (fn) => frames.push(fn)
    window.step = () => {
      now += 100
      for (const fn of frames.splice(0)) fn(now)
    }
  })
  await first.goto('http://127.0.0.1:4361/')
  await first.reload()
  await first.addScriptTag({ content: 'window.policy=(' + digitalDriver.toString() + ')(1.5)' })
  await first.evaluate(() => {
    const capture = Pass.separate
    Pass.separate = (p, r) => {
      capture(p, r)
      window.player = p
    }
    const key = (code, on) =>
      window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
    const act = (action) => document.querySelector('[data-action="' + action + '"]').click()
    step()
    act('career')
    act('race')
    const gl = WebGL2RenderingContext.prototype
    const orig = { drawElements: gl.drawElements, drawArrays: gl.drawArrays }
    gl.drawElements = gl.drawArrays = () => {}
    for (let i = 0; i < 25; i++) step()
    key('ArrowUp', true)
    for (let i = 0; i < 1600 && document.querySelector('#stage').dataset.state === 'race'; i++) {
      const player = window.player || Pass.spawn()
      const u = policy(player)
      for (let j = 1; j < 12; j++) policy(player)
      key('ArrowLeft', u.steering < 0)
      key('ArrowRight', u.steering > 0)
      key('ArrowDown', !!u.brake)
      key('Space', !!u.drift)
      step()
    }
    Object.assign(gl, orig)
    step()
  })
  assert.equal(await first.getAttribute('#stage', 'data-camera-cut'), 'solo')
  const paid = await first.evaluate(() => DriverFiles.snapshot())
  assert.equal(paid.profile.wins, 1)
  assert.ok(paid.profile.money > before.profile.money)
  for (let i = 0; i < 50 && writes < 1; i++) await first.waitForTimeout(100)
  assert.equal(writes, 1)
  console.log('One backup during the finish shot, balance', paid.profile.money)
  await first.close()
  await second.goto(account)
  await button(second, 'join')
  await second.fill('#keeperInput', secret)
  await button(second, 'find')
  await second.click('#confirmRestore')
  await second.locator('.safeStamp').waitFor()
  const restored = await second.evaluate(() => DriverFiles.snapshot())
  assert.equal(JSON.stringify(paid) === JSON.stringify(restored), true)
  console.log('Resumed full race payout and career on second device after closing at finish')
  await button(second, 'delete')
  await button(second, 'erase')
  await second.locator('[data-do=new]').waitFor()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
