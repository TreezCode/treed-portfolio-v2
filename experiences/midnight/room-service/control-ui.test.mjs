// node --test experiences/midnight/room-service/control-ui.test.mjs
// Set MMC_CONTROL_SHOTS=1 for local screenshots. No keys or live services used.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes } from 'node:crypto'
import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'

const target = 'https://control.example/control'
const shots = 'output/playwright/release19/control'
const capture = async (page, id) => {
  if (process.env.MMC_CONTROL_SHOTS !== '1') return
  await mkdir(shots, { recursive: true })
  await page.screenshot({ path: shots + '/' + id + '.png', fullPage: true })
}

test('Race Control uses ephemeral operator access, confirmed changes and explicit service estimates', async (t) => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--host-resolver-rules=MAP * ~NOTFOUND'],
  })
  t.after(() => browser.close())
  const html = await readFile(new URL('./control.html', import.meta.url), 'utf8')
  const page = await browser.newPage({ viewport: { width: 1280, height: 850 } })
  const key = randomBytes(24).toString('hex')
  const wrong = randomBytes(24).toString('hex')
  const snapshot = {
    now: Date.UTC(2026, 11, 14, 16, 10),
    resetsAt: Date.UTC(2026, 11, 15),
    enabled: true,
    paused: false,
    publicRooms: 1,
    ownerRooms: 1,
    drivers: 6,
    pending: 0,
    publicLimit: 2,
    used: 11834,
    reserved: 5100,
    limit: 40000,
    total: 15142,
    activeSeconds: 4341,
    frames: 298307,
    opened: 9,
    denied: 3,
    openingHold: 12500,
    roomCeiling: 70000,
    budgetBlocked: false,
  }
  const requests = [],
    failures = []
  let status = 200
  page.setDefaultTimeout(9000)
  page.on('pageerror', () => failures.push('script error'))
  page.on('console', (message) => {
    if (message.text().includes(key)) failures.push('key in console')
  })
  await page.route('**/*', async (route) => {
    const req = route.request()
    if (req.url().split('#')[0] !== target) {
      failures.push('unexpected URL')
      return route.abort()
    }
    if (req.method() === 'GET')
      return route.fulfill({
        contentType: 'text/html',
        headers: {
          'content-security-policy':
            "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
          'referrer-policy': 'no-referrer',
        },
        body: html,
      })
    const h = await req.allHeaders()
    const action = h['x-control-action']
    if (
      req.method() !== 'POST' ||
      h.origin !== new URL(target).origin ||
      h.cookie ||
      h.authorization ||
      req.postData()
    )
      failures.push('bad request')
    if (h['x-clubhouse-control'] !== key) return route.fulfill({ status: 403 })
    requests.push(action)
    if (status !== 200) return route.fulfill({ status })
    if (action === 'pause' || action === 'resume') snapshot.paused = action === 'pause'
    return route.fulfill({ json: snapshot })
  })
  const fits = async () => {
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true
    )
    assert.equal((await page.content()).includes(key), false)
    assert.equal(await page.evaluate(() => localStorage.length + sessionStorage.length), 0)
    assert.ok(page.url() === target)
  }
  const state = async (text) => page.getByText(text, { exact: true }).waitFor()
  await page.clock.install()
  await page.goto(target + '#control=' + key)
  await state('Enabled')
  await fits()
  assert.equal(await page.innerText('#available'), '23,066')
  assert.deepEqual(requests, ['status'])
  await capture(page, 'desktop')
  await page.setViewportSize({ width: 390, height: 844 })
  await fits()
  await capture(page, 'phone')
  await page.click('#toggle')
  await capture(page, 'confirm')
  await page.keyboard.press('Escape')
  assert.deepEqual(requests, ['status'])
  await page.click('#toggle')
  await page.click('#accept')
  await state('Paused')
  assert.deepEqual(requests, ['status', 'pause'])
  await page.click('#toggle')
  await page.click('#accept')
  await state('Enabled')
  assert.deepEqual(requests, ['status', 'pause', 'resume'])
  snapshot.pending = 1
  await page.clock.fastForward(61000)
  await state('Rooms full')
  snapshot.used = 24900
  snapshot.total = 31042
  snapshot.pending = 0
  snapshot.budgetBlocked = true
  await page.click('#refresh')
  await state('Budget low')
  assert.equal(await page.innerText('#available'), '10,000')
  snapshot.enabled = false
  await page.click('#refresh')
  await state('Disabled')
  assert.equal(await page.isVisible('#toggle'), false)
  snapshot.enabled = true
  status = 503
  await page.click('#refresh')
  await state('Unconfirmed')
  assert.equal(await page.isDisabled('#toggle'), true)
  status = 200
  await page.click('#refresh')
  await state('Budget low')
  await page.setViewportSize({ width: 320, height: 680 })
  await fits()
  await capture(page, 'compact')
  await page.addStyleTag({ content: 'html { font-size:140% }' })
  await fits()
  await page.click('#lock')
  await page.locator('#pass').waitFor()
  const count = requests.length
  await page.clock.fastForward(61000)
  assert.equal(requests.length, count)
  assert.equal(await page.isVisible('#dashboard'), false)
  for (const input of [target + '#join=' + wrong, wrong]) {
    await page.fill('#pass', input)
    await page.press('#pass', 'Enter')
    await page.locator('#authError').waitFor()
    assert.equal(await page.inputValue('#pass'), '')
  }
  await page.fill('#pass', key)
  await page.press('#pass', 'Enter')
  await state('Budget low')
  await page.locator('#dashboard').waitFor()
  status = 403
  await page.click('#refresh')
  await page.getByText(/Access denied/).waitFor()
  assert.equal(await page.isVisible('#dashboard'), false)
  await page.reload()
  await page.locator('#pass').waitFor()
  await fits()
  assert.deepEqual(failures, [])
})
