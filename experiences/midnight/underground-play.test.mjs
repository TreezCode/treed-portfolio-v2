// MIDNIGHT_CAPTURE_UNDERGROUND=1 also records rendered frames. The preview
// lives entirely in isolated Chrome storage and never talks to the room service.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './club.js'

const capture = process.env.MIDNIGHT_CAPTURE_UNDERGROUND === '1'
const directory = 'output/playwright/underground/duels'
const stations = [
  [45],
  [1502],
  [672],
  [2488],
  [46],
  [2476],
  [508],
  [2767],
  [1206],
  [938, 1260, 1340, 3780],
]

// Supply an existing garage. The ten invitations, 130 reputation and
// sponsor marks must then be won with the keyboard through the real menus.
function savedTern() {
  const p = { ...Club.defaultProfile(), round: 6, races: 8, wins: 6, money: 31500 }
  assert.ok(Club.purchase(p, 'tr33z'))
  assert.ok(Club.openTrip(p, 'tern'))
  for (const leg of [0, 1, 2]) {
    const race = { mode: 'way', chapter: 'tern', leg, car: { id: 'tern' } }
    assert.ok(Club.recordTrip(p, race, { won: true, time: [15.4, 23.8, 42.1][leg] }))
  }
  assert.ok(Club.buyTrip(p, 'tern', 8800))
  assert.ok(Club.install(p, 'engine'))
  Object.assign(p.garage.tern, {
    plate: 'JETTY',
    style: Club.appearance({ livery: 2, wheels: 1, rim: 1, glow: 1, aero: 2 }),
  })
  p.identity = Club.identity(p, { name: 'Jetty', number: '23' })
  return p
}

test('A Tern earns both liveries in ten keyboard duels, then reopens its completed invitation book', async (t) => {
  const [browser, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ music: 'off' }),
  ])
  t.after(() => browser.close())
  if (capture) await mkdir(directory, { recursive: true })
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    reducedMotion: capture ? 'no-preference' : 'reduce',
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route('**/*', (route) => route.fulfill({ contentType: 'text/html', body: html }))
  const seed = savedTern()
  await page.addInitScript((p) => {
    const key = 'treehouse:midnight:drivers:v1:0'
    if (!localStorage.getItem(key))
      localStorage.setItem(key, JSON.stringify({ version: 3, profile: p }))
    const queue = []
    let t = 0
    window.requestAnimationFrame = (cb) => queue.push(cb)
    window.advance = (frames = 1) => {
      for (let i = 0; i < frames; i++) {
        t += 100
        for (const cb of queue.splice(0)) cb(t)
      }
    }
  }, seed)
  await page.goto('http://127.0.0.1:4496/#underground')
  await page.addScriptTag({ content: digitalDriver.toString() })
  await page.evaluate(() => {
    const begin = UndergroundRuns.begin
    UndergroundRuns.begin = (race, p, ...rest) => {
      const run = begin(race, p, ...rest)
      // Release just beyond the charge line to keep a chain going at race pace.
      window.driver = {
        race,
        p,
        control: digitalDriver(1.5, { route: race.index === 1 ? 0 : 1, releaseAt: 0.245 }),
      }
      return run
    }
    advance(2)
  })
  const action = async (name) => {
    await page.evaluate((name) => {
      const button = document.querySelector(
        name === 'next' ? '#options button' : '[data-action="ug-' + name + '"]'
      )
      if (!button || button.disabled || button.closest('[inert],[hidden]'))
        throw Error('Unavailable action ' + name)
      button.click()
      advance(2)
    }, name)
    assert.deepEqual(errors, [])
  }
  const save = () => page.evaluate(() => DriverFiles.snapshot())
  const shot = async (name) => {
    if (!capture) return
    await page.waitForTimeout(300)
    await page.screenshot({ path: directory + '/' + name + '.jpg', quality: 94 })
  }
  const sign = async (id) => {
    await action('sponsors')
    await action(id)
    if (id === 'voltage')
      assert.deepEqual(await page.locator('.ugSeals span').allTextContents(), ['4×', '5×', '6×'])
    await action('sign')
    assert.equal((await save()).profile.underground.sponsor, id)
  }
  // Only intermediate GPU draws are skipped. No writes to car position,
  // time, tune or challenge outcomes. Each input is held for 12 physics ticks.
  const drive = (station) =>
    page.evaluate((station) => {
      const { p, race, control } = window.driver
      const gl = WebGL2RenderingContext.prototype
      const draws = { drawArrays: gl.drawArrays, drawElements: gl.drawElements }
      const press = (code, on) =>
        window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code }))
      const stage = document.querySelector('#stage')
      try {
        gl.drawElements = gl.drawArrays = () => {}
        if (!p.time) {
          advance(25)
          press('ArrowUp', true)
        }
        for (let frame = 0; frame < 1400 && stage.dataset.state === 'race'; frame++) {
          const inputs = control(p)
          for (let n = 1; n < 12; n++) control(p)
          press('ArrowLeft', inputs.steering < 0)
          press('ArrowRight', inputs.steering > 0)
          press('ArrowDown', inputs.brake)
          press('Space', inputs.drift)
          if (station && p.s >= station) Object.assign(gl, draws)
          advance()
          if (station && p.s >= station + 8) break
        }
      } finally {
        Object.assign(gl, draws)
        if (!station)
          for (const code of ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'])
            press(code, false)
      }
      if (!station) advance(2)
      return {
        state: stage.dataset.state,
        won: stage.dataset.finish,
        title: race.title,
        index: race.index,
        car: race.car.id,
        rating: race.car.rating,
        seconds: p.time,
        lane: p.lane,
        links: p.bestLinks,
        impacts: p.impacts,
      }
    }, station)
  const report = []
  await sign('voltage')
  for (let i = 0; i < 10; i++) {
    if (i === 3) await sign('apex')
    if (i < 3) assert.ok((await page.textContent('.ugContract')).includes(4 + i + '× drift chain'))
    await action('start')
    if (capture) {
      await shot(i + '-grid')
      for (const s of stations[i]) {
        assert.equal((await drive(s)).state, 'race')
        await shot(i + '-at-' + s)
      }
    }
    const result = await drive(0)
    report.push(result)
    assert.equal(result.index, i)
    assert.equal(result.car, 'tern')
    assert.equal(result.rating, 171)
    assert.equal(result.won, 'won', JSON.stringify(result))
    assert.equal(result.impacts, 0)
    if (capture) {
      await shot(i + '-flag')
      await page.evaluate(() => advance(25))
      await shot(i + '-result')
    }
    const file = await save()
    assert.equal(file.version, 5)
    assert.equal(file.profile.money, seed.money)
    assert.deepEqual(file.profile.journey, seed.journey)
    assert.deepEqual(file.profile.garage.tern.parts, ['engine'])
    const score = file.profile.underground.runs[i]
    assert.equal(score.wins, 1)
    assert.equal(score.lane, i === 1 ? 0 : 1)
    assert.equal(score.time, result.seconds)
    assert.equal(score.marks, i < 3 ? 2 : i < 6 ? 1 : 0, JSON.stringify(result))
    if (i < 3) assert.ok(result.links >= 4 + i)
    await action('next')
    if (i === 2 || i === 5) {
      await shot(i + '-reward')
      await action('fit')
      assert.equal((await save()).profile.garage.tern.style.livery, i === 2 ? 5 : 4)
    }
  }
  const complete = await save()
  assert.equal(Club.rep(complete.profile), 130)
  assert.ok(Club.vinyl(complete.profile, 4) && Club.vinyl(complete.profile, 5))
  assert.equal(await page.locator('.ugWon').count(), 10)
  await shot('all-ten')
  const [download] = await Promise.all([page.waitForEvent('download'), action('pass')])
  assert.match(download.suggestedFilename(), /^midnight-underground-\d\d\.png$/)
  const bytes = await readFile(await download.path())
  assert.equal(bytes.readUInt32BE(16), 1080)
  assert.equal(bytes.readUInt32BE(20), 1350)
  if (capture) await download.saveAs(directory + '/challenge.png')
  assert.deepEqual(await save(), complete)
  await page.reload()
  await page.evaluate(() => advance(3))
  assert.deepEqual(await save(), complete)
  await action('inbox')
  assert.equal(await page.locator('.ugWon').count(), 10)
  assert.deepEqual(errors, [])
  if (capture) await writeFile(directory + '/times.json', JSON.stringify(report, null, 2))
})
