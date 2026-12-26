import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import './club.js'

const C = globalThis.Club
const archive = (p) => JSON.parse(JSON.stringify({ version: 1, profile: p }))
test('First Keys preserves the starter’s look and resets only its performance', () => {
  const p = C.defaultProfile()
  C.purchase(p, 'kestrel')
  p.money = 84000
  p.round = 15
  p.greeting = 'lights'
  C.install(p, 'engine')
  const car = p.garage.kestrel
  car.style = C.appearance({ glow: 4, rim: 1, livery: 3, aero: 1, accent: 2, finish: 1, wheels: 2 })
  car.plate = 'KITE'
  car.paint = '#dc3850'
  C.purchase(p, 'solstice')
  const next = C.restore(archive(p))
  assert.deepEqual(next, p)
  const rematch = C.career(next)
  assert.deepEqual(rematch.car.style, car.style)
  assert.equal(rematch.car.plate, car.plate)
  assert.deepEqual(rematch.car.tune, C.spec('kestrel').tune)
  assert.deepEqual(next.garage.kestrel.parts, ['engine'])
  assert.equal(next.selected, 'solstice')
  assert.deepEqual(C.spec('solstice').style, C.appearance())
  const broken = archive(p)
  broken.profile.greeting = '<img>'
  broken.profile.garage.kestrel.style = {
    wheels: '1',
    glow: 82,
    rim: 1,
    accent: -1,
    unknown: 'abc',
  }
  const loaded = C.restore(broken)
  assert.deepEqual(loaded.garage.kestrel.style, C.appearance({ rim: 1 }))
  assert.equal(loaded.greeting, null)
})
test('A phone opens on two drives, keeps club events accessible and restores the next heat', async (t) => {
  const b = await chromium.launch({ channel: 'chrome' })
  t.after(() => b.close())
  const html = await bundleMidnight({ music: 'off' })
  const p = await b.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (r) =>
    r.request().isNavigationRequest()
      ? r.fulfill({ contentType: 'text/html', body: html })
      : r.abort()
  )
  const button = (id) => p.locator('[data-action="' + id + '"]')
  const tappable = (id) =>
    button(id).evaluate((el) => {
      const r = el.getBoundingClientRect()
      return (
        r.height >= 44 &&
        el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      )
    })
  await p.goto('http://localhost/play/midnight-motor-club')
  assert.equal(await button('career').textContent(), 'First Night')
  assert.equal(await button('start').textContent(), 'Quick race')
  for (const id of ['career', 'start', 'browse']) assert.ok(await tappable(id), id)
  assert.equal(await tappable('quick'), false)
  await button('browse').tap()
  for (const id of ['cover', 'quick', 'help', 'club']) assert.ok(await tappable(id), id)
  await p.keyboard.press('Escape')
  assert.ok(await tappable('career'))
  await button('career').tap()
  await button('buy').tap()
  await p.reload()
  assert.equal(await button('career').textContent(), 'Continue career')
  assert.match(await p.locator('.nightTitle').innerText(), /Sable Pass.*Pip/)
  assert.equal(await p.evaluate(() => sessionStorage.getItem('treehouse:two-flashes')), null)
  await p.setViewportSize({ width: 568, height: 320 })
  for (const id of ['career', 'start', 'browse']) assert.ok(await tappable(id), id)
  await button('start').tap()
  await p.waitForSelector('[data-state=race]')
  assert.deepEqual(errors, [])
})
test('Buy, signal Astra, compare, style, photograph and replay without charging twice', async (t) => {
  const b = await chromium.launch({ channel: 'chrome' })
  t.after(() => b.close())
  const html = await bundleMidnight({ offline: true, shelf: true })
  const site = 'http://localhost/games/drivers.html#first-night'
  const key = 'treehouse:midnight:drivers:v1:0'
  const p = await b.newPage({ viewport: { width: 1180, height: 760 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await p.addInitScript(() => {
    let t = 0
    const frames = []
    window.requestAnimationFrame = (cb) => frames.push(cb)
    window.stepScene = (n) => {
      for (let i = 0; i < n; i++) {
        t += 100
        for (const cb of frames.splice(0)) cb(t)
      }
    }
  })
  const action = (name) =>
    p.evaluate((name) => {
      const button = document.querySelector('[data-action="' + name + '"]')
      if (!button || button.disabled) throw new Error('Unavailable action ' + name)
      button.click()
    }, name)
  const save = () => p.evaluate((key) => JSON.parse(localStorage.getItem(key))?.profile, key)
  const advance = (n) => p.evaluate((n) => stepScene(n), n)
  const phase = () => p.locator('#stage').getAttribute('data-phase')
  await p.goto(site)
  assert.equal(await phase(), 'keys')
  await action('key-1')
  assert.equal(await save(), undefined)
  await action('buy')
  assert.equal(await phase(), 'arrival')
  assert.equal((await save()).money, 2000)
  await advance(37)
  assert.equal(await phase(), 'astra')
  assert.match(await p.locator('.storyCaption').innerText(), /little one/)
  await action('answer-rev')
  assert.equal(await p.evaluate(() => sessionStorage.getItem('treehouse:two-flashes')), null)
  assert.equal(await phase(), 'gone')
  assert.equal(await p.locator('#sound').getAttribute('aria-pressed'), 'false')
  await advance(21)
  assert.equal((await save()).greeting, 'rev')
  await action('shop')
  const first = await save()
  for (const part of C.parts) {
    await action('part-' + part.id)
    assert.ok((await p.locator('.readout.changed').count()) > 0)
    assert.deepEqual(await save(), first)
  }
  await action('install')
  const upgraded = await save()
  assert.deepEqual(upgraded.garage.kestrel.parts, ['brake'])
  assert.equal(upgraded.money, 1500)
  assert.ok(await p.locator('[data-action="install"]').isDisabled())
  await action('studio')
  await action('look-0')
  assert.deepEqual(await save(), upgraded)
  await action('undo')
  assert.ok(await p.locator('[data-action="apply"]').isDisabled())
  await action('look-2')
  await action('category-2')
  await action('wheels-3')
  await action('category-3')
  await action('glow-1')
  await action('apply')
  const customized = await save()
  assert.equal(customized.money, 1500)
  assert.equal(customized.garage.kestrel.style.livery, 3)
  assert.equal(customized.garage.kestrel.style.wheels, 3)
  assert.equal(customized.garage.kestrel.style.glow, 1)
  await p.evaluate(() => document.querySelector('#angle').click())
  await p.keyboard.press('ArrowLeft')
  await advance(5)
  const pending = p.waitForEvent('download')
  await p.evaluate(() => document.querySelector('#saveCar').click())
  const photo = await pending
  const bytes = await readFile(await photo.path())
  assert.equal(photo.suggestedFilename(), 'midnight-kestrel.png')
  assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [1600, 900])
  assert.ok(bytes.length > 50000)
  await p.keyboard.press('Escape')
  assert.ok(await p.locator('#inspect').isHidden())
  await action('collection')
  await action('replay')
  await advance(37)
  await action('answer-lights')
  assert.equal(await p.evaluate(() => sessionStorage.getItem('treehouse:two-flashes')), '1')
  await advance(21)
  await action('skip')
  assert.deepEqual(await save(), customized)
  await p.reload()
  assert.equal(await phase(), 'arrival')
  await action('skip')
  await action('shop')
  await action('studio')
  await action('category-3')
  assert.equal(await p.locator('[data-action="glow-1"]').getAttribute('aria-pressed'), 'true')
  assert.deepEqual(await save(), customized)
  await action('career')
  await action('race')
  await advance(3)
  assert.equal(await p.locator('#stage').getAttribute('data-state'), 'race')
  assert.deepEqual(errors, [])
})
