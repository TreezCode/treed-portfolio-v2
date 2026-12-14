import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { after, before, test } from 'node:test'
import { chromium } from 'playwright'

const source = (name) => readFile(new URL(name, import.meta.url), 'utf8')
const [index, score, radio] = await Promise.all(['index.html', 'score.js', 'radio.js'].map(source))
let browser
before(async () => {
  browser = await chromium.launch({ channel: 'chrome' })
})
after(() => browser?.close())

// Keep the real dialog, localStorage and click handlers. No graphics or audio files are loaded.
async function setup(t, withMusic = true) {
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  const markup = [
    /<header>[\s\S]*?<\/header>/,
    /<button id="liveRadio"[^>]*>.*?<\/button>/,
    /<dialog id="mixer"[\s\S]*?<\/dialog>/,
    /<div id="notice".*?<\/div>/,
    /<footer>[\s\S]*?<\/footer>/,
  ].map((pattern) => index.match(pattern)[0])
  await page.route('**/*', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><main id="stage">' + markup.join('') + '</main>',
    })
  )
  await page.addInitScript(() => {
    window.scenes = []
    window.prepared = []
    window.RadioArt = () => {}
    window.createArcadeSound = ({ onChange, onPlayback }) => {
      window.playback = onPlayback
      return {
        enabled: false,
        levels: { music: 72, effects: 84, ambience: 53 },
        enable(value) {
          this.enabled = value
          onChange(value)
        },
        setLevel(name, value) {
          this.levels[name] = Number(value)
        },
        setScene(mode, track, options) {
          window.scenes.push({ mode, track, ...options })
        },
        prepare(track) {
          window.prepared.push(track)
        },
        spectrum(bytes) {
          bytes.fill(0)
        },
      }
    }
  })
  async function load() {
    await page.goto('http://localhost/radio-test')
    if (withMusic) await page.addScriptTag({ content: score })
    await page.addScriptTag({ content: radio })
    await page.evaluate(() => {
      window.receiverTest = window.MotorRadio()
      window.receiverTest.scene('garage', 0)
    })
  }
  await load()
  return {
    page,
    load,
    scene: (...args) => page.evaluate((args) => window.receiverTest.scene(...args), args),
    last: () => page.evaluate(() => window.scenes.at(-1)),
    pressed: (id) => page.locator(id).getAttribute('aria-pressed'),
  }
}

test('Auto switches on the start signal, follows all five roads and returns to the garage', async (t) => {
  const { page, scene, last } = await setup(t)
  assert.equal((await last()).track, 'garage')
  await page.click('#sound')
  await page.evaluate(() => window.receiverTest.workshop(true))
  assert.equal((await last()).track, 'loft')
  await page.evaluate(() => window.receiverTest.workshop(false))
  assert.equal((await last()).track, 'garage')
  const roads = ['race', 'tide', 'tide', 'glass', 'dawn']
  for (const [course, track] of roads.entries()) {
    await scene('race', 0, 'ignition', course)
    const grid = await last()
    assert.equal(grid.track, 'garage')
    assert.equal(grid.entrance, 'ignition')
    assert.equal(await page.evaluate(() => window.prepared.at(-1)), track)
    await scene('race', 1) // main.js passes the course once, before countdown
    const start = await last()
    assert.equal(start.track, track)
    assert.ok(start.musicTrim > grid.musicTrim)
  }
  for (const [mode, track] of [
    ['result', 'harbor'],
    ['replay', 'replay'],
    ['garage', 'garage'],
  ]) {
    await scene(mode, 0)
    assert.equal((await last()).track, track)
  }
})

test('Rematches keep the outgoing loop through voting, changes wait for green, pins win', async (t) => {
  const { page, scene, last } = await setup(t)
  await page.click('#sound')
  await page.evaluate(() => document.getElementById('stage').classList.add('linked'))
  await scene('lobby', 0)
  assert.equal((await last()).track, 'garage')
  await scene('race', 0, null, 3)
  await scene('race', 1)
  const run = await last()
  assert.equal(run.track, 'glass')
  await scene('lobby', 400)
  const vote = await last()
  assert.equal(vote.track, 'glass')
  assert.ok(vote.musicTrim < run.musicTrim)
  await scene('race', 0, null, 3)
  const grid = await last()
  assert.equal(grid.track, 'glass')
  assert.ok(grid.musicTrim < vote.musicTrim)
  await scene('race', 1)
  assert.deepEqual(await last(), run)
  await scene('lobby', 400)
  await scene('race', 0, null, 0)
  assert.equal((await last()).track, 'glass')
  assert.deepEqual(await page.evaluate(() => window.prepared), ['glass', 'race'])
  await scene('race', 1)
  assert.equal((await last()).track, 'race')
  await scene('lobby', 250)
  assert.equal((await last()).track, 'race')
  await page.click('#mix')
  await page.click('[data-station="loft"]')
  await scene('race', 0, null, 2)
  await scene('race', 1)
  assert.equal((await last()).track, 'loft')
  await page.click('#fmAuto')
  assert.equal((await last()).track, 'tide')
  await scene('garage', 0)
  assert.equal((await last()).track, 'garage')
})

test('A saved pin and favorites survive reload without enabling sound', async (t) => {
  const { page, load, scene, last, pressed } = await setup(t)
  await page.click('#mix')
  await page.click('#fmPlay')
  await page.click('#fmCut')
  assert.equal((await last()).track, 'race')
  await page.click('#fmCut')
  assert.equal((await last()).track, 'garage')
  await page.click('#fmStar')
  await page.click('[data-station="glass"]')
  assert.equal((await last()).retune, true)
  assert.equal(await pressed('#fmStar'), 'false')
  await page.click('#fmStar')
  await load()
  assert.equal(await pressed('#sound'), 'false')
  assert.equal((await last()).track, 'glass')
  await page.click('#mix')
  assert.equal(await pressed('#fmStar'), 'true')
  assert.equal(await page.locator('#fmList .favorite').count(), 2)
  await page.click('#fmStar')
  await page.evaluate(() => window.receiverTest.workshop(true))
  await scene('race', 1, null, 4)
  assert.equal((await last()).track, 'glass')
  await page.click('#fmAuto')
  assert.equal((await last()).track, 'dawn')
  await load()
  assert.equal(await pressed('#fmAuto'), 'true')
  assert.equal(await page.locator('#fmList .favorite').count(), 1)
  assert.equal((await last()).track, 'garage')
})

test('Engine only suppresses tracks and preloads while retaining driving sound', async (t) => {
  const { page, load, scene, last, pressed } = await setup(t)
  await page.click('#mix')
  await page.click('#fmPlay')
  await page.click('#fmOff')
  assert.equal(await pressed('#sound'), 'true')
  assert.equal((await last()).track, '')
  await load()
  await page.click('#sound')
  assert.equal(await pressed('#fmOff'), 'true')
  await scene('race', 0, null, 3)
  await scene('race', 1)
  await scene('result', 1)
  assert.deepEqual(await page.evaluate(() => window.scenes.map((s) => s.track)), ['', '', '', ''])
  assert.deepEqual(await page.evaluate(() => window.prepared), [])
  assert.equal(await pressed('#sound'), 'true')
})

test('Paused races can audition a station and resume without restarting the cue', async (t) => {
  const { page, scene, last } = await setup(t)
  await page.click('#sound')
  await scene('race', 1, null, 3)
  await scene('pause', 1)
  assert.equal((await last()).paused, true)
  await page.click('#mix')
  assert.equal((await last()).paused, false)
  assert.equal((await last()).track, 'glass')
  await page.click('[data-station="tide"]')
  await page.evaluate(() => {
    window.playback('tide', 'playing')
    window.playback('glass', 'error') // a late callback for the previous request
  })
  assert.equal(await page.locator('#fmStatus').textContent(), 'On air')
  await page.click('#mixer .go')
  await page.waitForFunction(() => window.scenes.at(-1).paused)
  assert.equal((await last()).track, 'tide')
  await scene('race', 1)
  const resumed = await last()
  assert.equal(resumed.paused, false)
  assert.equal(resumed.track, 'tide')
  assert.ok(!resumed.retune && !resumed.restart)
})

test('Effects-only builds still expose working sound controls', async (t) => {
  const { page, scene, last, pressed } = await setup(t, false)
  await page.click('#mix')
  assert.equal(await page.locator('#music').isVisible(), false)
  await page.click('#listen')
  assert.equal(await pressed('#sound'), 'true')
  await scene('race', 1, null, 3)
  assert.equal((await last()).track, '')
})
