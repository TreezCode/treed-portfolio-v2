import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

async function game(t, options = {}) {
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage(options)
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  t.after(() => assert.deepEqual(errors, []))
  const html = await bundleMidnight({ offline: true, shelf: true })
  assert.match(html, /href="\.\.\/index.html"/)
  assert.doesNotMatch(html, /\/portfolio\/midnight\/.+?\.mp3/)
  await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  return page
}

test('Opt-in audio, touch steering, silent pause and local mixer levels', async (t) => {
  const page = await game(t, {
    hasTouch: true,
    isMobile: true,
    viewport: { width: 844, height: 390 },
  })
  await page.addInitScript(() => {
    window.voices = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        window.voices.push(this)
      }
    }
    window.cues = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer?.duration > 12) window.cues.push([this.buffer.duration, this.loop])
      start.apply(this, args)
    }
  })
  await page.goto('http://localhost/games/midnight.html')
  assert.equal(await page.evaluate(() => window.voices.length), 0)
  await page.tap('#sound')
  await page.waitForFunction(() => window.voices[0]?.state === 'running')
  await page.waitForFunction(() => window.cues.length === 1)
  const [garage, loop] = await page.evaluate(() => window.cues[0])
  assert.ok(loop && garage > 44 && garage < 47)
  await page.tap('#mix')
  await page.locator('#effects').fill('39')
  await page.tap('#mixer .go')
  await page.tap('#start')
  assert.ok(await page.locator('#right').isVisible())
  await page.waitForFunction(() => document.querySelector('#hint').textContent.includes('Tap GO'))
  assert.equal(await page.evaluate(() => window.cues.length), 1)
  await page.locator('.drift').hover()
  await page.mouse.down()
  await page.waitForFunction(() => window.cues.length === 2)
  await page.mouse.up()
  const [race, repeat] = await page.evaluate(() => window.cues[1])
  assert.ok(repeat && race > 90 && race < 92)
  await page.tap('#pause')
  await page.waitForFunction(() => window.voices[0].state === 'suspended')
  await page.getByRole('button', { name: 'Resume' }).tap()
  await page.waitForFunction(() => window.voices[0].state === 'running')
  await page.tap('#sound')
  await page.waitForFunction(() => window.voices[0].state === 'closed')
  await page.reload()
  assert.equal(await page.locator('#effects').inputValue(), '39')
  assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false')
})

test('Race, watch four real camera shots, print a card and keep the original ghost', async (t) => {
  const page = await game(t, { viewport: { width: 760, height: 460 } })
  // Drive time in 100ms steps. Skip GPU draw calls during the long keyboard
  // run, then restore the renderer for the replay. Never alter game state.
  await page.addInitScript(() => {
    let now = 0
    const queue = []
    window.requestAnimationFrame = (callback) => queue.push(callback)
    window.nextFrame = () => {
      now += 100
      for (const cb of queue.splice(0)) cb(now)
    }
  })
  await page.goto('http://localhost/games/midnight.html')
  const clock = await page.evaluate(() => {
    const { ai, separate, spawn } = window.Pass
    let player = spawn()
    window.Pass.separate = (p, r) => {
      separate(p, r)
      player = p
    }
    const press = (code, on) =>
      window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
    const gl = WebGL2RenderingContext.prototype
    const old = { drawElements: gl.drawElements, drawArrays: gl.drawArrays }
    gl.drawElements = gl.drawArrays = () => {}
    document.querySelector('#start').click()
    for (let i = 0; i < 24; i++) window.nextFrame()
    press('ArrowUp', true)
    for (let i = 0; i < 1200 && !player.done; i++) {
      const { steering } = ai(player, 1.2, 1)
      const dir = Math.abs(steering) > 0.26 ? Math.sign(steering) : 0
      const s = player.s
      const drift = (s > 130 && s < 160) || (s > 850 && s < 889) || (s > 2568 && s < 2629)
      press('ArrowRight', dir === 1)
      press('ArrowLeft', dir === -1)
      press('Space', drift)
      window.nextFrame()
    }
    Object.assign(gl, old)
    window.nextFrame()
    return document.querySelector('#detail').innerText
  })
  assert.match(clock, /1:1[6-9]\.\d{2}/)
  assert.match(clock, /Service road/)
  const ghost = () =>
    page.evaluate(() => localStorage.getItem('treehouse:midnight:v3:0:race:0:tr33z:110::'))
  const first = await ghost()
  assert.ok(JSON.parse(first).lap.length > 1000)
  const views = await page.evaluate(() => {
    const names = new Set()
    document.querySelector('#options').children[1].click()
    for (let i = 0; i < 202; i++) {
      window.nextFrame()
      names.add(document.querySelector('#shot').textContent.trim())
    }
    return [...names]
  })
  assert.deepEqual(
    views.map((v) => v.split('/')[1].trim()),
    ['Sable Peak', 'Ion Tunnel', 'Service road', 'Harbor']
  )
  assert.equal(await page.locator('#stage').getAttribute('data-state'), 'result')
  assert.equal(await ghost(), first)
  const pending = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save race card' }).evaluate((b) => b.click())
  const card = await pending
  assert.match(card.suggestedFilename(), /service-1-1[6-9]-\d{2}\.png/)
  assert.equal(await card.failure(), null)
})

test('WebGL unavailable leaves a working exit instead of a blank page', async (t) => {
  const page = await game(t)
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (type, ...rest) {
      return type.startsWith('webgl') ? null : get.call(this, type, ...rest)
    }
  })
  await page.goto('http://localhost/games/midnight.html')
  assert.equal(await page.locator('#heading').textContent(), 'WebGL 2 needed')
  await page.getByRole('button', { name: 'Back to arcade' }).click()
  await page.waitForURL('http://localhost/index.html')
})
