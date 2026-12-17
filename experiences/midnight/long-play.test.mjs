import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import { wayPilot } from './way-pilot.mjs'
import './drive.js'
import './club.js'
import './racing.js'
import './pine-run.js'
import './second-runs.js'

const root = 'http://127.0.0.1:4486/'
const directory = 'output/playwright/long-way/browser'
const capture = process.env.MIDNIGHT_CAPTURE_WAY === '1'
const stations = {
  tern: [126, 1240, 2458],
  relay: [26, 1492, 2940],
  meridian: [1148, 3160, 3420],
}

// Bring an existing Blackpine garage into the browser test. Generate the
// three earlier times on the road so the print contains twelve real runs.
function blackpine(seed) {
  Pass.selectTrack(1)
  assert.ok(Club.discover(seed))
  for (let leg = 0; leg < 3; leg++) {
    const race = SecondRuns.config(leg)
    const p = Pass.spawn(),
      r = Pass.spawn(true)
    p.tune = { ...race.car.tune }
    Racing.setup(r, race.level, p.tune, race.track)
    const log = PineRun.begin(p.tune, !!race.from)
    const runner = SecondRuns.begin(race, p, r)
    const pilot = digitalDriver(1.5)
    for (let t = 0; t < 16500; t++) {
      const before = p.s,
        other = r.s,
        contacts = p.impacts
      const control = pilot(p)
      Pass.step(p, control)
      if (!race.solo) {
        Pass.step(r, Racing.rival(p, r, race.level, race.track))
        Pass.separate(p, r)
      }
      log.step(p, control.brake, p.impacts !== contacts)
      const report = runner.step(p, r, before, other, log)
      if (report) {
        assert.ok(Club.recordProject(seed, race, report))
        break
      }
    }
  }
  assert.ok(Club.takeKeys(seed, 'grip'))
}

test('Lot 23 to the coast: nine playable runs, one sale per car, and a persistent garage', async (t) => {
  const [browser, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ music: 'off' }),
  ])
  t.after(() => browser.close())
  if (capture) await mkdir(directory, { recursive: true })
  const page = await browser.newPage({
    viewport: { width: 1280, height: 720 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  // The fixture grants access only. All times, vehicle sales, stamps and
  // subsequent changes must be earned by driving and using the menus.
  const seed = Club.defaultProfile()
  Club.purchase(seed, 'tr33z')
  Club.install(seed, 'engine')
  seed.garage.tr33z.plate = 'FIRST'
  seed.identity = Club.identity(seed, { name: 'Piper', number: '23' })
  seed.races = seed.wins = seed.round = 12
  seed.money = 69500
  blackpine(seed)
  assert.equal(seed.money, 65000)
  await page.addInitScript((seed) => {
    const key = 'treehouse:midnight:drivers:v1:0'
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify({ version: 2, profile: seed }))
    const queue = []
    let time = 0
    window.requestAnimationFrame = (f) => queue.push(f)
    window.advance = (n = 1) => {
      for (let i = 0; i < n; i++) {
        time += 100
        for (const f of queue.splice(0)) f(time)
      }
    }
  }, seed)
  await page.goto(root + '#tern')
  const install = async () => {
    await page.addScriptTag({ content: digitalDriver.toString() + '\n' + wayPilot.toString() })
    await page.evaluate(() => {
      const start = LongRuns.begin
      LongRuns.begin = (race, p, ...rest) => {
        window.drive = { car: p, pilot: wayPilot(race) }
        return start(race, p, ...rest)
      }
      advance(2)
    })
  }
  await install()
  const file = () => page.evaluate(() => DriverFiles.snapshot())
  const scene = () => page.locator('.lwShell').getAttribute('data-page', { timeout: 3500 })
  const action = async (act) => {
    await page.evaluate((act) => {
      const button = document.querySelector(
        act === 'next' ? '#options button' : '[data-action="way-' + act + '"]'
      )
      if (!button || button.disabled || button.closest('[inert]'))
        throw Error(
          'Cannot use ' + act + ' in ' + document.querySelector('#garage').innerText.slice(0, 150)
        )
      button.click()
      advance(2)
    }, act)
    assert.deepEqual(errors, [])
  }
  const shot = async (name) => {
    if (!capture) return
    await page.waitForTimeout(310)
    await page.screenshot({ path: directory + '/' + name + '.jpg', quality: 92 })
  }
  // Ignore WebGL draws between inspected frames. Physics, HUD updates,
  // the race clock, key handling and career settlement still run normally.
  const drive = async (station) =>
    page.evaluate((station) => {
      const gl = WebGL2RenderingContext.prototype
      const orig = { drawArrays: gl.drawArrays, drawElements: gl.drawElements }
      const stage = document.querySelector('#stage')
      const press = (code, on) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
      const { car, pilot } = window.drive
      let frame = 0
      try {
        gl.drawElements = gl.drawArrays = () => {}
        if (!car.time) {
          advance(25)
          press('ArrowUp', true)
        }
        while (stage.dataset.state === 'race' && frame++ < 1150) {
          const u = pilot(car)
          for (let i = 1; i < 12; i++) pilot(car)
          press('ArrowLeft', u.steering < 0)
          press('ArrowRight', u.steering > 0)
          press('ArrowDown', u.brake)
          press('Space', u.drift)
          if (station && car.s >= station) Object.assign(gl, orig)
          advance()
          if (station && car.s >= station + 8) break
        }
      } finally {
        Object.assign(gl, orig)
        if (!station)
          for (const key of ['ArrowUp', 'ArrowRight', 'ArrowLeft', 'ArrowDown', 'Space'])
            press(key, false)
      }
      if (!station) advance(3)
      return {
        won: stage.dataset.finish,
        chapter: stage.dataset.state,
        heading: document.querySelector('#heading').innerText,
        seconds: car.time,
        impacts: car.impacts,
      }
    }, station)

  let money = seed.money
  for (const [id, legs] of Object.entries(Club.trips)) {
    if (id !== 'tern') await action(id)
    assert.equal(await scene(), 'sealed')
    await shot(id + '-arrival')
    await action('reveal')
    for (const [index, leg] of legs.entries()) {
      assert.equal(await scene(), 'run')
      await shot(leg + '-brief')
      await action('start')
      if (capture) {
        const halfway = await drive(stations[id][index])
        assert.equal(halfway.chapter, 'race')
        await shot(leg + '-road')
      }
      const result = await drive(0)
      assert.equal(result.won, 'won', leg + ' ' + JSON.stringify(result))
      assert.equal(result.impacts, 0)
      await shot(leg + '-finish')
      const saved = await file()
      assert.equal(saved.version, 4)
      assert.equal(saved.profile.money, money)
      assert.equal(Club.stops(saved.profile, id), index + 1)
      assert.ok(Math.abs(saved.profile.journey[id].times[leg] - result.seconds) < 0.009)
      await action('next')
    }
    assert.equal(await scene(), 'sale')
    await shot(id + '-sale')
    if (id === 'tern') {
      await action('begin')
      await page.evaluate(() => advance(140))
      assert.equal(await scene(), 'sale')
      assert.equal((await file()).profile.money, money)
      await action('direct')
      assert.equal(await scene(), 'invoice')
      await shot('tern-invoice')
    }
    await action('buy')
    money -= Club.getCar(id).price
    const { profile } = await file()
    assert.equal(profile.money, money)
    assert.equal(profile.selected, id)
    assert.equal(profile.journey[id].price, Club.getCar(id).price)
    assert.equal(await scene(), 'owned')
    await shot(id + '-owned')
    await page.evaluate((id) => history.replaceState(null, '', '#' + id), id)
    await page.reload()
    await install()
    assert.equal(await scene(), 'owned')
    assert.equal(await page.locator('[data-action=way-buy]').count(), 0)
    assert.deepEqual((await file()).profile, profile)
  }
  const { profile } = await file()
  assert.equal(profile.money, 10600)
  assert.equal(profile.round, 12)
  assert.deepEqual(profile.garage.tr33z, seed.garage.tr33z)
  assert.equal(profile.starter, 'tr33z')
  assert.deepEqual(profile.garage.rookery, seed.garage.rookery)
  assert.equal(Object.keys(profile.garage).length, 5)
  await action('book')
  assert.equal(await scene(), 'book')
  await shot('road-book')
  await action('print')
  const label = await page
    .locator('#garagePrint canvas')
    .getAttribute('aria-label', { timeout: 3000 })
  assert.match(label, /PIPER/)
  assert.equal(label.match(/\d+:\d{2}\.\d{2}/g)?.length, 12)
  await shot('road-book-preview')
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: 5000 }),
    page.evaluate(() => document.querySelector('#garagePrint .go').click()),
  ])
  assert.equal(download.suggestedFilename(), 'Long-Way-Home-meridian-23.png')
  const bitmap = await readFile(await download.path())
  assert.equal(bitmap.readUInt32BE(16), 1600)
  assert.equal(bitmap.readUInt32BE(20), 1520)
  if (capture) await writeFile(directory + '/road-book.png', bitmap)
  assert.deepEqual(errors, [])
})
