import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

test('Guests see invitations first and a private shortcut still opens hosting in one click', async (t) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--host-resolver-rules=MAP * ~NOTFOUND'],
  })
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.setDefaultTimeout(12000)
  const game = 'https://game.example/play/midnight-motor-club'
  const rooms = 'https://rooms.example'
  const html = await bundleMidnight({ release: true, rooms, music: 'off' })
  const host = randomBytes(24).toString('hex')
  const guest = randomBytes(24).toString('hex')
  const attempts = []
  await page.route('**/*', async (route) => {
    const request = route.request()
    if (request.url().split('#')[0] === game)
      return route.fulfill({ contentType: 'text/html', body: html })
    if (request.url() !== rooms + '/ticket') return route.abort()
    const h = request.headers()
    attempts.push({
      role: h['x-race-action'],
      valid: h['x-clubhouse-host'] === host && !h.authorization,
      guest: h.authorization === 'Bearer ' + guest && !h['x-clubhouse-host'],
    })
    return route.fulfill({
      status: 503,
      headers: { 'access-control-allow-origin': 'https://game.example' },
    })
  })
  const room = async () => {
    await page.locator('#liveBack').filter({ hasText: 'Garage' }).waitFor()
    assert.equal(page.url(), game + '#live')
    assert.ok(!(await page.locator('body').innerText()).includes(host))
  }
  await page.goto(game + '#live')
  await page.locator('#clubInvite').waitFor()
  const top = async (id) => (await page.locator(id).boundingBox()).y
  assert.ok((await top('#clubInvite')) < (await top('#clubHost')))
  assert.match(await page.innerText('#clubHost'), /Host link required/)
  await page.tap('#clubHost')
  assert.equal(await page.isVisible('#clubInvite'), false)
  await page.setViewportSize({ width: 568, height: 320 })
  await page.fill('#clubKey', game + '#join=' + guest)
  await page.press('#clubKey', 'Enter')
  await page.locator('#clubError').waitFor()
  const warning = await page.locator('#clubError').boundingBox()
  assert.ok(warning.y >= 0 && warning.y + warning.height <= 320)
  assert.equal(await page.getAttribute('#clubKey', 'aria-describedby'), 'clubError')
  assert.equal(await page.inputValue('#clubKey'), '')
  await page.tap('#clubSwitch')
  assert.equal(await page.isVisible('#clubKey'), false)
  assert.equal(attempts.length, 0)
  await page.fill('#clubInvite', game + '#join=' + guest)
  await page.tap('.clubPaste button')
  await room()
  assert.deepEqual(attempts, [{ role: 'join', valid: false, guest: true }])
  await page.goto('about:blank')
  await page.goto(game + '#host=' + host)
  await page.locator('#clubHost').waitFor()
  assert.equal(page.url(), game + '#live')
  assert.ok((await top('#clubHost')) < (await top('#clubInvite')))
  await page.tap('#clubHost')
  await room()
  assert.deepEqual(attempts.slice(1), [{ role: 'host', valid: true, guest: false }])
})
