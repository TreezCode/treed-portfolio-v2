import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { sunbreakApex } from './apex-sunbreak.mjs'
import { bundleMidnight } from './bundle.mjs'

test('The bundled Sunbreak target is a reproducible stock 0:58.40 on the service road', async () => {
  const data = JSON.parse(await readFile(new URL('./apex-sunbreak.json', import.meta.url), 'utf8'))
  Pass.selectTrack(1)
  assert.deepEqual(sunbreakApex(), data)
  const ghost = GhostTape.read(data)
  assert.equal(Pass.track, 1)
  assert.equal(ghost.id, 'solstice')
  assert.equal(ghost.track, 4)
  assert.equal(ghost.lap.at(-1)[2], 1)
  assert.equal(Math.floor(ghost.time * 100), 5840)
})

test('Sunbreak Apex can be selected, beaten and cleared independently of Glass District', async (t) => {
  const html = await bundleMidnight({ online: true })
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await page.addInitScript(() => {
    let now = 0
    const frames = []
    window.requestAnimationFrame = (fn) => frames.push(fn)
    window.frame = () => {
      now += 100
      for (const fn of frames.splice(0)) fn(now)
    }
  })
  await page.goto('http://localhost/daybreak.html#sunbreak-apex')
  const act = (action) =>
    page.locator('#garage [data-action="' + action + '"]').evaluate((button) => button.click())
  const picks = () => page.locator('#garage .pick b').allTextContents()
  const description = () => page.locator('#garage').textContent()
  assert.deepEqual(await picks(), ['Solstice', 'Sunbreak'])
  assert.match(await description(), /Beat 0:58\.40 in the Solstice/)
  await act('clear-ghost')
  await act('car-')
  await act('sunbreak-apex')
  assert.deepEqual(await picks(), ['Solstice', 'Sunbreak'])
  assert.equal(await page.locator('[data-action="traffic"]').count(), 0)
  await act('race')
  // Use only keyboard events. Release the drift for one extra 100 ms
  // after leaving the tunnel to squeeze past Apex by a few hundredths.
  const result = await page.evaluate(() => {
    const gl = WebGL2RenderingContext.prototype
    const draw = { drawArrays: gl.drawArrays, drawElements: gl.drawElements }
    const key = (code, held) =>
      window.dispatchEvent(new KeyboardEvent(held ? 'keydown' : 'keyup', { code }))
    const inputs = window.apexSunbreak.inputs
    try {
      gl.drawElements = gl.drawArrays = () => {}
      for (let i = 0; i < 24; i++) window.frame()
      for (let i = 0; i < inputs.length; i += 12) {
        const u = GhostTape.decode(inputs.charCodeAt(i) - 65)
        key('ArrowUp', u.throttle)
        key('ArrowDown', u.brake)
        key('ArrowLeft', u.steering < 0)
        key('ArrowRight', u.steering > 0)
        key('Space', u.drift && i !== 2496)
        window.frame()
        if (document.getElementById('stage').dataset.state === 'result') break
      }
    } finally {
      Object.assign(gl, draw)
      for (const code of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'])
        key(code, false)
    }
    return document.getElementById('panel').textContent
  })
  assert.match(result, /Ghost beaten/)
  assert.match(result, /0:58\.35.*Apex 0:58\.40 · 0\.05 s apart/)
  assert.match(result, /Save ghost/)
  await page
    .locator('#options button')
    .nth(3)
    .evaluate((button) => button.click())
  await act('track-')
  await act('apex-ghost')
  assert.deepEqual(await picks(), ['Vesper', 'Glass District'])
  assert.match(await description(), /Apex · 0:59\.96/)
  assert.deepEqual(errors, [])
})
