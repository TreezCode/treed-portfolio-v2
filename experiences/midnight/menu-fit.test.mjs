import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import './club.js'

async function open(t, width, height) {
  const [browser, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({
      rooms: 'http://127.0.0.1:4444',
      keeper: { origin: 'http://127.0.0.1:4445', sitekey: 'local' },
      music: 'off',
    }),
  ])
  t.after(() => browser.close())
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  t.after(() => assert.deepEqual(errors, []))
  const profile = Club.defaultProfile()
  assert.ok(Club.purchase(profile, 'tr33z'))
  profile.round = profile.wins = profile.races = 12
  profile.identity = Club.identity(profile, { name: 'MidnightExpress', number: '23' })
  await p.addInitScript((profile) => {
    for (let slot = 0; slot < 3; slot++)
      localStorage.setItem(
        'treehouse:midnight:drivers:v1:' + slot,
        JSON.stringify({ version: 1, profile })
      )
  }, profile)
  p.setDefaultTimeout(12000)
  await p.route('**/*', (route) =>
    route.request().isNavigationRequest()
      ? route.fulfill({ contentType: 'text/html', body: html })
      : route.abort()
  )
  await p.goto('http://127.0.0.1:4446/')
  return p
}

async function ready(p) {
  await p.evaluate(
    () =>
      new Promise((done) =>
        requestAnimationFrame(() =>
          requestAnimationFrame(() => requestAnimationFrame(() => done()))
        )
      )
  )
}
const more = '.menuTravel button'
const garage = '#garage'
async function reachable(p, selector) {
  assert.ok(
    await p.locator(selector).evaluate((el) => {
      const b = el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2))
    }),
    selector + ' must be tappable'
  )
}
async function explore(p, selector) {
  const panel = p.locator(selector)
  await ready(p)
  const initial = await panel.evaluate((el) => ({
    height: el.clientHeight,
    range: el.scrollHeight - el.clientHeight,
    over: el.scrollWidth - el.clientWidth,
  }))
  assert.ok(initial.over <= 1, selector + ' has horizontal overflow')
  const cue = p.locator(more)
  const count = await p.locator('.menuTravel').count()
  assert.equal(count, initial.range > 1 ? 1 : 0, selector + ' wrong number of indicators')
  if (!count) return 0
  const steps = Math.ceil(initial.range / (initial.height * 0.6)) + 1
  for (let i = 0; i < steps && (await cue.isVisible()); i++) {
    const before = await panel.evaluate((el) => el.scrollTop)
    await cue.tap()
    await ready(p)
    assert.ok(
      await panel.evaluate((el, y) => el.scrollTop > y, before),
      selector + ' failed to advance'
    )
  }
  assert.equal(await cue.isVisible(), false)
  const remaining = await panel.evaluate((el) => el.scrollHeight - el.clientHeight - el.scrollTop)
  assert.ok(remaining < 2, selector + ' did not reveal end')
  await panel.evaluate((el) => {
    el.scrollTop = 0
  })
  await cue.waitFor()
  return count
}

test('Room for drivers, files and license controls across a phone rotation', async (t) => {
  const p = await open(t, 320, 568)
  await p.tap('[data-action=drivers]')
  assert.equal(await explore(p, garage), 0)
  for (const selector of ['[data-action=slot-2]', '[data-action=export]', '[data-action=import]'])
    assert.ok(
      await p.locator(selector).evaluate((el) => el.getBoundingClientRect().bottom <= innerHeight)
    )
  await p.tap('[data-action=license]')
  assert.equal(await explore(p, '#license'), 1)
  assert.equal(await p.locator('#license .menuTravel').count(), 1)
  await p.setViewportSize({ width: 844, height: 390 })
  assert.equal(await explore(p, '#license'), 0)
  await p.tap('#licClose')
  assert.equal(await explore(p, garage), 0)
})

test('An overflowing career pages to the final controls without covering the car or following a driver into a race', async (t) => {
  const p = await open(t, 568, 320)
  await p.tap('[data-action=career]')
  assert.equal(await explore(p, garage), 1)
  for (const selector of [more, '#angle', '[data-action=underground]']) await reachable(p, selector)
  await p.tap('#angle')
  await p.locator('.menuTravel').waitFor({ state: 'detached' })
  await p.tap('#closeInspect')
  await p.locator(more).waitFor()
  await p.tap('[data-action=back]')
  await p.tap('[data-action=quick]')
  await explore(p, garage)
  await p.tap('[data-action=race]')
  await p.waitForSelector('[data-state=race]')
  await ready(p)
  assert.equal(await p.locator('.menuTravel').count(), 0)
})

test('All five Quick Play grids keep the launch and traffic controls in view on a short phone', async (t) => {
  const p = await open(t, 568, 320)
  await p.tap('[data-action=quick]')
  for (let i = 0; i < 5; i++) {
    assert.equal(await explore(p, garage), 0)
    for (const id of ['race', 'density-rush', 'track+'])
      await reachable(p, '[data-action="' + id + '"]')
    await p.tap('[data-action="track+"]')
  }
  for (const mode of ['trial', 'duel', 'daily', 'drift', 'free']) {
    await p.tap('[data-action="mode-' + mode + '"]')
    assert.equal(await explore(p, garage), 0, mode)
    await reachable(p, '[data-action=race]')
  }
})

test('A swipe starting over a career shortcut scrolls the sheet without opening the shortcut', async (t) => {
  const p = await open(t, 568, 320)
  await p.tap('[data-action=career]')
  await p.locator(more).waitFor()
  const rect = await p.locator('#garage .skInvite').first().boundingBox()
  const session = await p.context().newCDPSession(p)
  const touch = (type, dy = 0) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints:
        type === 'touchEnd'
          ? []
          : [{ x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 - dy }],
    })
  await touch('touchStart')
  for (const dy of [12, 35, 62, 84]) await touch('touchMove', dy)
  await touch('touchEnd')
  await p.waitForFunction(() => document.querySelector('#garage').scrollTop > 20)
  assert.equal(await p.locator('#stage').getAttribute('data-deck'), 'career')
})
