import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import test from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

const challenge = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
const fixtureKey = '0x4AAAAAAAFixtures_12345'

// All requests, including the browser check, stay inside the test. A delayed
// callback lets us exercise cancellation and a stale response from a removed widget.
const widget = `
window.checks = []
window.turnstile = {
  render(container, options) {
    const index = checks.push(options) - 1
    container.textContent = 'Browser check ' + index
    return index
  },
  remove(index) {
    checks[index].removed = true
  }
}
`

async function openEntry(t, local = false) {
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
  page.setDefaultTimeout(15000)
  const origin = local ? 'http://127.0.0.1:4360' : 'https://game.example'
  const game = origin + '/play/midnight-motor-club'
  const rooms = local ? 'http://127.0.0.1:4353' : 'https://rooms.example'
  const html = await bundleMidnight({
    release: true,
    rooms,
    turnstileKey: local ? 'local' : fixtureKey,
    music: 'off',
  })
  const requests = []
  const errors = []
  const mock = { status: 503, error: 'paused', checks: 0 }
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('websocket', () => errors.push('Unexpected socket'))
  await page.route('**/*', async (route) => {
    const request = route.request()
    if (request.url().split('#')[0] === game)
      return route.fulfill({ contentType: 'text/html', body: html })
    if (request.url() === challenge) {
      mock.checks++
      if (mock.blockScript) return route.abort()
      return route.fulfill({ contentType: 'application/javascript', body: widget })
    }
    if (request.url() !== rooms + '/ticket') return route.abort()
    const h = request.headers()
    if (h['x-race-grid'] !== '2' || h['x-race-byo'] !== '1')
      errors.push('Missing garage capabilities')
    requests.push({
      role: h['x-race-action'],
      check: h['x-clubhouse-turnstile'],
      owner: h['x-clubhouse-host'],
      invitation: h.authorization,
    })
    return route.fulfill({
      status: mock.status,
      json: { error: mock.error },
      headers: { 'access-control-allow-origin': origin },
    })
  })
  return { page, game, requests, errors, mock }
}

test('Public hosting verifies once per room and preserves the garage on a capacity refusal', async (t) => {
  const { page, game, requests, errors, mock } = await openEntry(t)
  await page.goto(game + '#live')
  await page.locator('#clubInvite').waitFor()
  assert.equal(mock.checks, 0)
  assert.equal(await page.innerText('#clubHost'), 'Host a private race')
  assert.equal(await page.isVisible('#clubKey'), false)
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [568, 320],
    [844, 390],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    for (const id of ['#clubHost', '#clubInvite', '.clubPaste button', '#clubCancel']) {
      const box = await page.locator(id).boundingBox()
      assert.ok(box.x >= 0 && box.x + box.width <= width, id + ' at ' + width)
      assert.ok(box.y >= 0 && box.y + box.height <= height, id + ' at ' + height)
    }
  }
  await page.setViewportSize({ width: 568, height: 320 })
  mock.blockScript = true
  await page.tap('#clubHost')
  await page.locator('#clubError').filter({ hasText: 'browser check failed' }).waitFor()
  mock.blockScript = false
  await page.tap('#clubHost')
  await page.locator('#clubWidget').filter({ hasText: 'Browser check 0' }).waitFor()
  const options = await page.evaluate(() => {
    const { sitekey, action, size } = window.checks[0]
    return { sitekey, action, size }
  })
  assert.deepEqual(options, { sitekey: fixtureKey, action: 'host_race', size: 'compact' })
  await page.tap('#clubCheckBack')
  await page.evaluate(() => window.checks[0].callback('stale'))
  assert.equal(await page.evaluate(() => window.checks[0].removed), true)
  await page.tap('#clubHost')
  await page.evaluate(() => window.checks[1]['error-callback']())
  await page.locator('#clubError').waitFor()
  assert.equal(requests.length, 0)
  const reasons = [
    [503, 'paused', 'Hosting paused', /Join a friend/],
    [503, 'budget', 'Daily limit', /midnight UTC/],
    [503, 'verification', 'Check unavailable', /try again later/i],
    [429, 'limit', 'Pit stop', /Wait a minute/],
    [403, 'check', 'Check failed', /Try hosting again/],
    [503, 'capacity', 'Club full', /Play solo/],
  ]
  for (const [index, [status, error, heading, message]] of reasons.entries()) {
    if (index) await page.tap('#liveReady')
    Object.assign(mock, { status, error })
    await page.tap('#clubHost')
    await page
      .locator('#clubWidget')
      .filter({ hasText: 'Browser check ' + (index + 2) })
      .waitFor()
    await page.evaluate((i) => {
      const check = window.checks.at(-1)
      check.callback('test-' + i)
      check.callback('duplicate')
    }, index)
    await page.locator('#liveReady').filter({ hasText: 'Race Night' }).waitFor()
    assert.equal(await page.textContent('#liveTitle'), heading)
    assert.match(await page.textContent('#liveStatus'), message)
    assert.equal(requests.length, index + 1)
    assert.deepEqual(requests.at(-1), {
      role: 'host',
      check: 'test-' + index,
      owner: undefined,
      invitation: undefined,
    })
  }
  assert.equal(mock.checks, 2)
  await page.tap('#liveBack')
  await page.tap('#start')
  await page.locator('#hud').waitFor()
  assert.deepEqual(errors, [])
})

test('Public mode leaves owner, guest and seat recovery independent from Turnstile', async (t) => {
  const { page, game, requests, errors, mock } = await openEntry(t)
  const guest = randomBytes(24).toString('hex')
  const owner = randomBytes(24).toString('hex')
  const proof = randomBytes(24).toString('hex')
  await page.goto(game + '#host=' + owner)
  await page.tap('#clubHost')
  await page.locator('#liveBack').filter({ hasText: 'Garage' }).waitFor()
  assert.equal(page.url(), game + '#live')
  assert.ok(!(await page.locator('body').innerText()).includes(owner))
  await page.goto('about:blank')
  await page.goto(game + '#join=' + guest)
  await page.locator('#liveBack').filter({ hasText: 'Garage' }).waitFor()
  assert.equal(page.url(), game + '#live')
  await page.evaluate((proof) => sessionStorage.setItem('treehouse:midnight:seat:v1', proof), proof)
  await page.reload()
  await page.locator('#liveBack').filter({ hasText: 'Garage' }).waitFor()
  await page.tap('#liveBack')
  await page.tap('[data-action="live"]')
  await page.fill('#clubInvite', game + '#join=' + guest)
  await page.press('#clubInvite', 'Enter')
  await page.locator('#liveBack').filter({ hasText: 'Garage' }).waitFor()
  assert.equal(mock.checks, 0)
  assert.deepEqual(requests, [
    { role: 'host', check: undefined, owner, invitation: undefined },
    { role: 'join', check: undefined, owner: undefined, invitation: 'Bearer ' + guest },
    { role: 'resume', check: undefined, owner: undefined, invitation: 'Bearer ' + proof },
    { role: 'join', check: undefined, owner: undefined, invitation: 'Bearer ' + guest },
  ])
  assert.deepEqual(errors, [])
})

test('Loopback rehearsal takes the public path without a third-party script', async (t) => {
  const { page, game, requests, errors, mock } = await openEntry(t, true)
  await page.goto(game + '#live')
  await page.tap('#clubHost')
  await page.locator('#liveBack').filter({ hasText: 'Garage' }).waitFor()
  assert.equal(mock.checks, 0)
  assert.deepEqual(requests, [
    { role: 'host', check: 'local', owner: undefined, invitation: undefined },
  ])
  assert.deepEqual(errors, [])
})

test('Following an invitation in the same tab cancels an unfinished host check', async (t) => {
  const { page, game, requests, errors } = await openEntry(t)
  const guest = randomBytes(24).toString('hex')
  await page.goto(game + '#live')
  await page.tap('#clubHost')
  await page.locator('#clubWidget').filter({ hasText: 'Browser check 0' }).waitFor()
  await page.goto(game + '#join=' + guest)
  await page.locator('#liveBack').filter({ hasText: 'Garage' }).waitFor()
  assert.equal(await page.isVisible('#clubEntry'), false)
  await page.evaluate(() => window.checks[0].callback('late'))
  assert.deepEqual(requests, [
    { role: 'join', check: undefined, owner: undefined, invitation: 'Bearer ' + guest },
  ])
  assert.deepEqual(errors, [])
})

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
