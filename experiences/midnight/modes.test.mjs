import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

// Step only the browser clock. Steering, countdown, scoring, branching and
// saving all pass through the game, including the two Couch Rivals launches.
async function drive(page, mode) {
  return page.evaluate((mode) => {
    const $ = (id) => document.getElementById(id)
    const press = (code, down) =>
      window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
    const { spawn, ai, step } = window.Pass
    const guide = spawn()
    const gl = WebGL2RenderingContext.prototype
    const old = { drawElements: gl.drawElements, drawArrays: gl.drawArrays }
    gl.drawElements = gl.drawArrays = () => {}
    const rivalHidden = [$('bot').hidden, $('pos').hidden]
    const timed = !$('timer').hidden
    const label = $('gap').textContent
    let split = '',
      wrapped = false,
      last = 0
    try {
      for (let i = 0; i < 24; i++) window.nextFrame()
      press('ArrowUp', true)
      for (let i = 0; i < 2400 && $('stage').dataset.state === 'race'; i++) {
        const input = ai(guide, 1.2, 1).steering
        const steering = Math.abs(input) > 0.26 ? Math.sign(input) : 0
        const drift =
          mode === 'drift' && ((guide.s > 130 && guide.s < 160) || (guide.s > 850 && guide.s < 889))
        press('ArrowRight', steering > 0)
        press('ArrowLeft', steering < 0)
        press('Space', drift)
        for (let j = 0; j < 12; j++) step(guide, { steering, drift, throttle: true })
        window.nextFrame()
        if (!$('splitTime').hidden) split = $('splitTime').textContent
        const progress = parseFloat($('course').style.width)
        if (last > 98 && progress < 2) {
          wrapped = true
          break
        }
        last = progress
      }
    } finally {
      Object.assign(gl, old)
      for (const key of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'Space']) press(key, false)
    }
    window.nextFrame()
    return {
      state: $('stage').dataset.state,
      label,
      rivalHidden,
      timed,
      split,
      wrapped,
      title: $('heading').textContent,
      details: $('detail').textContent,
    }
  }, mode)
}

test('Quick Play modes finish without changing an existing career', async (t) => {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const html = await bundleMidnight({ offline: true, shelf: true })
  for (const mode of ['trial', 'duel', 'drift', 'daily', 'free'])
    await t.test(mode, async (t) => {
      const page = await browser.newPage({ viewport: { width: 980, height: 640 } })
      t.after(() => page.close())
      const errors = []
      page.on('pageerror', (err) => errors.push(err.message))
      await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: html }))
      await page.addInitScript(() => {
        Date.now = () => Date.UTC(2026, 11, 11, 23, 59)
        let now = 0
        const queue = []
        window.requestAnimationFrame = (fn) => queue.push(fn)
        window.nextFrame = () => {
          now += 100
          for (const fn of queue.splice(0)) fn(now)
        }
      })
      await page.goto('http://localhost/games/midnight.html')
      const click = (action) =>
        page.locator('#garage [data-action="' + action + '"]').evaluate((button) => button.click())
      const next = () => page.locator('#options .go').evaluate((button) => button.click())
      const career = () =>
        page.evaluate(() => localStorage.getItem('treehouse:midnight:drivers:v1:0'))
      await click('career')
      await click('buy')
      await click('skip')
      const save = await career()
      assert.equal(JSON.parse(save).profile.starter, 'tr33z')
      await click('back')
      await click('quick')
      await click('mode-' + mode)
      if (mode === 'daily') {
        // The menu can stay open across midnight. Verify the new stock
        // pairing is shown before the next daily race is actually started.
        assert.match(await page.locator('#garage .contract').innerText(), /2026-12-11/)
        await page.evaluate(() => {
          Date.now = () => Date.UTC(2026, 11, 12)
        })
        await click('race')
        assert.equal(await page.locator('#stage').getAttribute('data-state'), 'garage')
        assert.match(await page.locator('#garage .contract').innerText(), /2026-12-12/)
        assert.equal(await page.locator('#garage .pick').count(), 0)
      }
      await click('race')
      const first = await drive(page, mode)
      assert.equal(first.state, mode === 'free' ? 'race' : 'result')
      assert.deepEqual(first.rivalHidden, [mode !== 'daily', mode !== 'daily'])
      assert.equal(first.timed, mode !== 'free')
      const records = await page.evaluate(() =>
        Object.keys(localStorage).filter((k) => /^treehouse:midnight:v\d+:/.test(k))
      )
      if (mode === 'duel' || mode === 'free') assert.deepEqual(records, [])
      else {
        assert.equal(records.length, 1)
        // The Dec 12 Daily is Blackpine. Its old survey has incompatible ghosts.
        const prefix =
          mode === 'daily'
            ? 'treehouse:midnight:v6:0:daily:1:'
            : 'treehouse:midnight:v3:0:' + mode + ':0:'
        assert.ok(records[0].startsWith(prefix))
        const record = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), records[0])
        assert.ok(record.lap.length > 500)
        if (mode === 'drift') {
          assert.ok(record.high > 0)
          assert.equal(first.title, record.high.toLocaleString('en-US') + ' pts')
        }
        if (mode === 'daily')
          assert.ok(records[0].endsWith(':' + Math.floor(Date.UTC(2026, 11, 12) / 86400000) + ':'))
      }
      if (mode === 'trial') {
        assert.equal(first.title, 'Personal best')
        await next()
        const repeat = await drive(page, mode)
        assert.equal(repeat.title, 'Time trial')
        assert.match(repeat.split, /Ghost/)
      }
      if (mode === 'duel') {
        assert.equal(first.label, 'Driver 1')
        assert.equal(first.title, 'Pass the keys')
        await next()
        const other = await drive(page, mode)
        assert.equal(other.label, 'Driver 2')
        assert.equal(other.title, 'Dead heat')
        assert.match(other.details, /0\.00 seconds/)
      }
      if (mode === 'free') assert.equal(first.wrapped, true)
      assert.equal(await career(), save)
      assert.deepEqual(errors, [])
    })
})
