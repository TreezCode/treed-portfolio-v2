// Isolated keyboard playthrough. The seed unlocks the Elite shop. Every
// purchase, loan, timed result and certificate comes from actual gameplay.
import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './club.js'

const key = 'treehouse:midnight:drivers:v1:0'

test('Used car loans, Velt Works test, Stage III build and Career selection survive a reload', async (t) => {
  const [browser, body] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ music: 'off' }),
  ])
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body }))
  const profile = Club.defaultProfile()
  assert.ok(Club.purchase(profile, 'tr33z'))
  Object.assign(profile, { money: 48000, round: 12, races: 12, wins: 12 })
  await page.addInitScript(
    ({ key, profile }) => {
      if (!localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({ version: 1, profile }))
      const queue = []
      let clock = 0
      window.requestAnimationFrame = (cb) => queue.push(cb)
      window.advance = (frames = 1) => {
        for (let i = 0; i < frames; i++) {
          clock += 100
          for (const cb of queue.splice(0)) cb(clock)
        }
      }
    },
    { key, profile }
  )
  await page.goto('http://127.0.0.1:4498/#used')
  await page.addScriptTag({ content: digitalDriver.toString() })
  await page.evaluate(() => {
    // Observe the chase camera's existing road sample for steering. Leave
    // the simulated car, timer, collisions and outcome untouched.
    const look = Pass.look
    Pass.look = (p, ...rest) => {
      window.chase = p
      return look(p, ...rest)
    }
    advance(3)
  })
  const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).profile, key)
  const act = async (name) => {
    await page.evaluate((name) => {
      const selector =
        name === 'return'
          ? '#options button'
          : name === 'confirm' || name === 'cancel'
            ? '.bOrder [value="' + (name === 'confirm' ? 'buy' : 'back') + '"]'
            : '#garage [data-action="' + name + '"]'
      const button = document.querySelector(selector)
      if (!button || button.disabled || button.closest('[inert],[hidden]') || !button.offsetHeight)
        throw Error('Unavailable ' + name)
      button.click()
      advance(2)
    }, name)
    if (name === 'confirm' || name === 'cancel')
      await page.locator('.bOrder').waitFor({ state: 'detached' })
    assert.deepEqual(errors, [])
  }
  const drive = async () => {
    const result = await page.evaluate(() => {
      const gl = WebGL2RenderingContext.prototype
      const draws = { drawArrays: gl.drawArrays, drawElements: gl.drawElements }
      const press = (code, on) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
      const stage = document.querySelector('#stage')
      const control = digitalDriver(1.5)
      try {
        // Suppress only intermediate GPU draws. Use the normal twelve-step
        // input interval, including countdown and the whole finishing shot.
        gl.drawElements = gl.drawArrays = () => {}
        advance(25)
        press('ArrowUp', true)
        advance()
        for (let frame = 0; frame < 650 && stage.dataset.state === 'race'; frame++) {
          const input = control(window.chase)
          for (let n = 1; n < 12; n++) control(window.chase)
          press('ArrowLeft', input.steering < 0)
          press('ArrowRight', input.steering > 0)
          press('ArrowDown', input.brake)
          press('Space', input.drift)
          advance()
        }
        advance(35)
      } finally {
        Object.assign(gl, draws)
        for (const code of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'])
          press(code, false)
      }
      advance(2)
      return { state: stage.dataset.state, receipt: document.querySelector('#panel').innerText }
    })
    assert.deepEqual(errors, [])
    assert.equal(result.state, 'result')
    return result.receipt
  }
  assert.match(await page.locator('.bLot h2').textContent(), /Velt S4/)
  await act('dealer-club')
  await act('dealer-used')
  for (const car of Club.usedCars) {
    assert.equal(await page.locator('.bLot h2').textContent(), car.name)
    await act('car+')
  }
  const initial = await state()
  await act('dyno-3')
  const previewPrice = Club.buildCost(initial, 'velt', 3)
  assert.ok((await page.locator('.bHint').textContent()).includes(Club.cash(previewPrice)))
  await act('road-1')
  await act('dyno-0')
  await act('shakedown')
  assert.match(await drive(), /Loan returned/)
  await act('return')
  await act('dyno-3')
  await act('shakedown')
  assert.equal(await page.locator('#bot').getAttribute('hidden'), null)
  const receipt = await drive()
  assert.match(receipt, /Loan returned/)
  assert.match(receipt, /quicker than your last run/)
  await act('return')
  assert.deepEqual(await state(), initial)
  await act('buy')
  await act('cancel')
  assert.deepEqual(await state(), initial)
  await act('buy')
  await act('confirm')
  const stock = await state()
  assert.equal(stock.selected, 'velt')
  assert.equal(stock.money, profile.money - Club.getCar('velt').price)
  assert.equal(Club.builtSpec(stock).stage, 0)
  await act('road-2')
  await act('part-turbo')
  await act('try-fit')
  assert.match(await drive(), /Loan returned/)
  await act('return')
  assert.deepEqual(await state(), stock)
  for (const part of Club.buildParts) {
    await act('part-' + part.id)
    for (let level = 1; level <= 2; level++) {
      await act('install')
      await act('confirm')
      assert.equal(Club.partLevel(await state(), 'velt', part.id), level)
    }
  }
  assert.equal(await page.locator('[data-action=install]').isDisabled(), true)
  const tuned = await state()
  await act('shakedown')
  assert.match(await drive(), /Works certified/i)
  await act('return')
  assert.equal((await state()).money, tuned.money)
  assert.ok(Club.certified(await state(), 'velt'))
  await act('install')
  await act('confirm')
  await act('studio')
  await act('category-1')
  await act('livery-7')
  await act('apply')
  const final = await state()
  assert.equal(final.garage.velt.style.livery, 7)
  assert.equal(Club.builtSpec(final).stage, 3)
  assert.ok(Club.finalCar(final, 'velt'))
  await act('collection')
  await act('drive-tr33z')
  await act('drive-velt')
  await act('career')
  assert.match(await page.locator('.entry').first().textContent(), /Velt S4/)
  await page.reload()
  await page.evaluate(() => advance(3))
  await act('dyno-3')
  const remaining = Club.buildCost(final, 'velt', 3)
  assert.equal(remaining, previewPrice - (stock.money - final.money))
  assert.ok((await page.locator('.bHint').textContent()).includes(Club.cash(remaining)))
  await act('shop')
  await act('part-suspension')
  assert.match(await page.locator('.bPart').textContent(), /Fitted/)
  assert.deepEqual(await state(), final)
  assert.deepEqual(errors, [])
})

test('A phone can preview locked cars, decline an outdated offer and switch to a stock trial', async (t) => {
  const [browser, body] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ music: 'off' }),
  ])
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(12000)
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body }))
  const profile = Club.defaultProfile()
  assert.ok(Club.purchase(profile, 'tr33z'))
  Object.assign(profile, { money: 24000, round: 3, races: 3, wins: 3 })
  await page.addInitScript(
    ({ key, profile }) => localStorage.setItem(key, JSON.stringify({ version: 1, profile })),
    { key, profile }
  )
  await page.goto('http://127.0.0.1:4498/#used')
  const button = (name) => page.locator('#garage [data-action="' + name + '"]').first()
  const act = (name) => button(name).tap()
  await act('car-')
  assert.match(await button('buy').textContent(), /Reach Elite/)
  assert.ok(await button('buy').isDisabled())
  assert.ok(await button('shakedown').isEnabled())
  await act('car+')
  await act('buy')
  const changed = await page.evaluate((key) => {
    const data = JSON.parse(localStorage.getItem(key))
    data.profile.money += 100
    const newer = JSON.stringify(data)
    localStorage.setItem(key, newer)
    return newer
  }, key)
  await page.locator('.bOrder .go').tap()
  await page.locator('#garage [role=alert]').waitFor()
  assert.equal(await page.evaluate((key) => localStorage.getItem(key), key), changed)
  await act('back')
  await act('back')
  await act('quick')
  await act('car-')
  const picker = page.locator('#garage .pick b').first()
  for (const mode of ['race', 'drift', 'free']) {
    await act('mode-' + mode)
    assert.equal(await picker.textContent(), Club.usedCars.at(-1).name)
  }
  await act('mode-trial')
  assert.equal(await picker.textContent(), Club.cars[0].name)
  await act('mode-race')
  await act('car-')
  await act('mastery')
  assert.equal(await picker.textContent(), Club.cars[0].name)
  assert.deepEqual(errors, [])
})
