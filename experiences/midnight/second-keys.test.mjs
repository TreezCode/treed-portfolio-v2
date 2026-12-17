import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './club.js'
function rookie(id = 'tr33z') {
  const p = Club.defaultProfile()
  Club.purchase(p, id)
  Club.install(p, 'engine')
  p.garage[id].plate = 'MOTH'
  p.identity = Club.identity(p, { name: 'Fern', number: '28' })
  return p
}
function qualify(p) {
  for (let i = 0; i < 3; i++) {
    const r = Club.career(p)
    assert.ok(
      Club.finish(p, r, { done: true, won: r.mustWin, impacts: 1, releases: 1, lane: 1 }).advanced
    )
  }
  delete p.handoff
  return p
}
test('A mixed driver can restore the car or keep their tuned starter. No dealer shortcut or repeat charge', () => {
  for (const id of ['tr33z', 'kestrel', 'hammer']) {
    const p = rookie(id)
    assert.equal(Club.discover(p), false)
    qualify(p)
    if (id === 'hammer') assert.equal(p.money, 4650)
    const before = p.money
    const original = structuredClone(p.garage[id])
    assert.ok(Club.career(p).eligible)
    assert.ok(Club.discover(p))
    assert.equal(Club.purchase({ ...p, money: 99999 }, 'rookery'), false)
    const finish = (second, won, time = 80) =>
      Club.recordProject(
        p,
        { mode: 'second', second, part: 'grip', car: Club.spec('rookery') },
        { won, time, clean: 3, exit: 191, brakeAt: 140 }
      )
    assert.equal(finish(1, true), null)
    assert.equal(finish(0, false), null)
    assert.ok(finish(0, true, 15).first)
    assert.equal(finish(0, true, 16).best, false)
    assert.equal(p.second.cold.time, 15)
    assert.equal(Club.takeKeys(p, 'grip'), false)
    assert.ok(finish(1, true))
    assert.ok(finish(2, true))
    assert.equal(p.round, 3)
    assert.equal(p.money, before)
    assert.equal(Club.takeKeys({ ...p, money: 4499 }, 'brake'), false)
    assert.ok(Club.takeKeys(p, 'grip'))
    assert.equal(Club.takeKeys(p, 'brake'), false)
    assert.deepEqual(p.garage.rookery.parts, ['grip'])
    assert.deepEqual(p.garage[id], original)
    assert.equal(p.money, before - 4500)
    assert.equal(p.selected, 'rookery')
    assert.ok(Club.career(p).eligible)
    const restored = Club.restore({ version: 1, profile: p })
    assert.deepEqual(restored.second, p.second)
    assert.deepEqual(restored.garage, p.garage)
    assert.equal(restored.starter, id)
    assert.equal(restored.round, 3)
  }
})
test('Blackpine to the second set of keys, original garage, personal print and file recovery', async (t) => {
  const [b, body] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ music: 'off' }),
  ])
  t.after(() => b.close())
  const p = await b.newPage({ viewport: { width: 1280, height: 720 } })
  const key = 'treehouse:midnight:drivers:v1:0'
  const seed = qualify(rookie('hammer'))
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(11000)
  await p.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body }))
  await p.addInitScript(
    ({ seed, key }) => {
      // Only the timed driving leg uses a deterministic animation clock.
      if (location.port !== '4466') return
      if (location.port === '4466' && !localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({ version: 1, profile: seed }))
      let time = 0
      const queue = []
      window.requestAnimationFrame = (f) => queue.push(f)
      window.advance = (count = 1) => {
        for (let i = 0; i < count; i++) {
          time += 100
          for (const f of queue.splice(0)) f(time)
        }
      }
    },
    { seed, key }
  )
  const click = (id) =>
    p.evaluate((id) => {
      document.querySelector('[data-action="' + id + '"]').click()
      advance(2)
    }, id)
  const shot = async (name) => {
    if (!process.env.MIDNIGHT_CAPTURE_SECOND) return
    await mkdir('output/playwright/second-keys/story', { recursive: true })
    await p.waitForTimeout(460)
    await p.screenshot({
      path: 'output/playwright/second-keys/story/' + name + '.jpg',
      quality: 94,
    })
  }
  const file = () => p.evaluate(() => DriverFiles.snapshot())
  await p.goto('http://127.0.0.1:4466/#second-keys')
  await p.addScriptTag({ content: 'window.controller=' + digitalDriver.toString() })
  await p.evaluate(() => {
    const begin = SecondRuns.begin
    SecondRuns.begin = (race, p, r, c) => {
      window.car = p
      return begin(race, p, r, c)
    }
    advance()
  })
  await shot('note')
  await click('bay-reveal')
  await p.evaluate(() => advance(9))
  await shot('reveal')
  await p.evaluate(() => advance(17))
  await shot('offer')
  await click('bay-project')
  for (let i = 0; i < 3; i++) {
    await shot('brief-' + i)
    const result = await p.evaluate(() => {
      document.querySelector('[data-action=bay-start]').click()
      const gl = WebGL2RenderingContext.prototype
      const orig = { drawArrays: gl.drawArrays, drawElements: gl.drawElements }
      const press = (code, on) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
      const stage = document.getElementById('stage'),
        pilot = controller(1.5)
      try {
        gl.drawArrays = gl.drawElements = () => {}
        advance(25)
        press('ArrowUp', true)
        for (let i = 0; i < 1300 && stage.dataset.state === 'race'; i++) {
          const u = pilot(car)
          for (let n = 1; n < 12; n++) pilot(car)
          press('ArrowLeft', u.steering < 0)
          press('ArrowRight', u.steering > 0)
          press('ArrowDown', u.brake)
          press('Space', u.drift)
          advance()
        }
      } finally {
        Object.assign(gl, orig)
        for (const code of ['ArrowUp', 'ArrowLeft', 'ArrowRight', 'ArrowDown', 'Space'])
          press(code, false)
      }
      advance(30)
      return { won: stage.dataset.finish, title: document.querySelector('#heading').innerText }
    })
    assert.equal(result.won, 'won', JSON.stringify(result))
    await shot('report-' + i)
    const before = await file()
    assert.equal(before.version, 3)
    assert.equal(before.profile.money, 4650)
    assert.equal(Club.buildStage(before.profile), i + 1)
    await p.evaluate(() => {
      document.querySelector('#options button').click()
      advance(7)
    })
    await shot('fit-' + i)
    await p.evaluate(() => advance(12))
  }
  await click('bay-grip')
  await shot('invoice')
  await click('bay-claim')
  await shot('fobs')
  await p.evaluate(() => advance(28))
  await shot('home')
  const end = await file()
  const local = () => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), key)
  assert.equal((await local()).version, 2)
  assert.equal(end.version, 3)
  assert.equal(end.profile.money, 150)
  assert.equal(end.profile.selected, 'rookery')
  assert.deepEqual(end.profile.garage.hammer, seed.garage.hammer)
  assert.deepEqual(end.profile.garage.rookery.parts, ['grip'])
  await click('bay-print')
  await shot('sheet')
  const [print] = await Promise.all([
    p.waitForEvent('download'),
    p.evaluate(() => document.querySelector('#garagePrint .go').click()),
  ])
  const bitmap = await readFile(await print.path())
  assert.equal(bitmap.readUInt32BE(16), 1440)
  assert.equal(bitmap.readUInt32BE(20), 1200)
  if (process.env.MIDNIGHT_CAPTURE_SECOND)
    await writeFile('output/playwright/second-keys/story/print.png', bitmap)
  await p.evaluate(() => document.querySelector('#garagePrint').close())
  await click('bay-drive')
  assert.equal(await p.getAttribute('#stage', 'data-deck'), 'career')
  await click('drivers')
  const [save] = await Promise.all([p.waitForEvent('download'), click('export')])
  const buffer = await readFile(await save.path())
  await p.goto('http://127.0.0.1:4467/#drivers')
  const [picker] = await Promise.all([
    p.waitForEvent('filechooser'),
    p.locator('[data-action=import]').click(),
  ])
  await picker.setFiles({ name: 'garage.json', mimeType: 'application/json', buffer })
  await p.locator('#confirmRestore').click()
  await p.waitForFunction(() => !!DriverFiles.snapshot()?.profile.garage.rookery, null, {
    polling: 50,
  })
  assert.deepEqual(await file(), end)
  assert.equal((await local()).version, 2)
  await p.reload()
  assert.deepEqual(await file(), end)
  await p.goto('http://127.0.0.1:4467/#second-keys')
  await p.locator('[data-action=bay-starter]').waitFor()
  assert.equal(await p.locator('[data-action=bay-claim]').count(), 0)
  await p.locator('[data-action=bay-starter]').click()
  assert.equal((await file()).profile.selected, 'hammer')
  assert.equal((await file()).profile.money, 150)
  await p.evaluate((k) => localStorage.setItem(k, '{broken'), key)
  await p.reload()
  assert.deepEqual(await file(), end)
  await p.evaluate((k) => {
    const future = JSON.parse(localStorage.getItem(k.replace(':0', ':previous:0')))
    future.profile.second.version = 44
    localStorage.setItem(k, JSON.stringify(future))
  }, key)
  await p.reload()
  assert.equal(await file(), null)
  assert.equal((await local()).profile.second.version, 44)
  assert.deepEqual(errors, [])
})
