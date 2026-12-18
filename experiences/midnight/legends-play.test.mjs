// Controlled clock with actual keyboard controls, stock driving and isolated saves.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { digitalDriver } from './digital-driver.mjs'
import './club.js'

const capture = process.env.MIDNIGHT_CAPTURE_LEGENDS === '1'
const directory = 'output/playwright/legends/tour'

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

test('Weekly challenge, matching ghost, owned Tern, Signature and both collector prints survive a reload', async (t) => {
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
    Date.now = () => Date.UTC(2026, 11, 17, 12)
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
  await page.goto('http://127.0.0.1:4497/#legends')
  await page.addScriptTag({ content: digitalDriver.toString() })
  await page.evaluate(() => {
    // For open practice, follow the same inputs on a separate stock car.
    // Signature and circuit telemetry below comes from their actual judge.
    const record = GhostTape.record
    GhostTape.record = (track, id) => {
      const tape = record(track, id)
      const p = { ...Pass.spawn(), tune: Club.spec(id).tune }
      window.driver = {
        p,
        race: { track, id, title: Club.tracks[track].name },
        control: digitalDriver(10, { route: 1 }),
      }
      return {
        ...tape,
        push(input) {
          tape.push(input)
          Pass.step(p, input)
        },
      }
    }
    const begin = LegendRuns.begin
    LegendRuns.begin = (s, ...rest) => {
      const checker = begin(s, ...rest)
      window.driver = { race: s, p: Pass.spawn(), control: digitalDriver(10, { route: 1 }) }
      return {
        ...checker,
        step(p, before) {
          window.driver.p = p
          checker.step(p, before)
        },
      }
    }
    advance(2)
  })
  const action = async (name) => {
    await page.evaluate((name) => {
      const button = document.querySelector(
        name === 'next' ? '#options button' : '[data-action="lg-' + name + '"]'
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

  // Only intermediate GPU draws are skipped. No writes to car position,
  // time, tune or challenge outcomes. Each input is held for 12 physics ticks.
  const drive = (station) =>
    page.evaluate((station) => {
      const { race, control } = window.driver
      let p = window.driver.p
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
          p = window.driver.p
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
        index: race.leg,
        car: race.id,
        receipt: document.querySelector('#detail').innerText,
        seconds: p.time,
        lane: p.lane,
        links: p.bestLinks,
        impacts: p.impacts,
      }
    }, station)

  const runs = []
  async function card(name) {
    const [png] = await Promise.all([page.waitForEvent('download'), action('print')])
    const bytes = await readFile(await png.path())
    assert.equal(bytes.readUInt32BE(16), 1080)
    assert.equal(bytes.readUInt32BE(20), 1350)
    if (capture) await png.saveAs(directory + '/' + name + '.png')
  }
  let file
  const frames = [[2350, 2560, 2594], [2482, 2620], [1278, 1310, 1420], [1720]]
  for (let i = 0; i < 4; i++) {
    if (i === 3) {
      await action('garage')
      await shot('signature')
      const [picker] = await Promise.all([page.waitForEvent('filechooser'), action('ghost')])
      await picker.setFiles(file)
      await page.waitForFunction(
        () => document.querySelector('[data-action=lg-ghost]').innerText.includes('Remove'),
        null,
        { polling: 60, timeout: 3500 }
      )
    }
    if (i < 3) {
      await action('pace')
      assert.equal(await page.locator('[data-action=lg-pace]').getAttribute('aria-pressed'), 'true')
    }
    await action('start')
    if (capture) {
      await shot(i + '-grid')
      for (const s of frames[i]) {
        const mid = await drive(s)
        assert.equal(mid.state, 'race', JSON.stringify(mid))
        await shot(i + '-at-' + s)
      }
    }
    const result = await drive(0)
    runs.push(result)
    if (capture) await page.evaluate(() => advance(25))
    await shot(i + '-result')
    if (i < 3) assert.match(result.receipt, /Astra/)
    const snapshot = await save()
    assert.equal(result.state, 'result', JSON.stringify(result))
    assert.equal(result.car, 'tern')
    assert.equal(snapshot.version, 6)
    assert.equal(snapshot.profile.money, seed.money)
    assert.deepEqual(snapshot.profile.garage.tern.parts, seed.garage.tern.parts)
    const entry =
      i === 3 ? snapshot.profile.legends.signatures.tern : snapshot.profile.legends.weeks[2971][i]
    assert.ok(entry?.met, JSON.stringify(result))
    if (i === 0) {
      const [ghost] = await Promise.all([
        page.waitForEvent('download'),
        page.evaluate(() =>
          Array.from(document.querySelectorAll('#options button'))
            .find((b) => b.textContent === 'Save ghost')
            .click()
        ),
      ])
      file = {
        name: 'tern-ghost.json',
        mimeType: 'application/json',
        buffer: await readFile(await ghost.path()),
      }
    }
    await action('next')
    await shot(i + '-after')
    if (i >= 2) {
      await card(i === 2 ? 'circuit' : 'signature')
      await action('fit')
      assert.equal((await save()).profile.garage.tern.style.livery, i === 2 ? 6 : 7)
    }
  }
  await action('back')
  await action('track-0')
  for (const t of [0, 3]) {
    await action('start')
    const result = await drive(0)
    runs.push(result)
    assert.equal(result.state, 'result')
    assert.match(result.receipt, /Gold/)
    if (capture) await page.evaluate(() => advance(25))
    await shot('road-' + t)
    await action('next')
  }
  await shot('gold-edition')
  await card('gold')
  const complete = await save()
  assert.deepEqual(Club.legendsSummary(complete.profile), { weeks: 1, signatures: 1, clears: 3 })
  assert.equal(Object.keys(complete.mastery).length, 5)
  await page.reload()
  await page.evaluate(() => advance(3))
  assert.deepEqual(await save(), complete)
  await shot('weekly-complete')
  assert.deepEqual(errors, [])
  if (capture) await writeFile(directory + '/tour.json', JSON.stringify(runs, null, 2))
})
