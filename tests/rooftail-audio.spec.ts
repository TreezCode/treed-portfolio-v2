import { test, expect, type Page } from '@playwright/test'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

const url =
  process.env.ROOFTAIL_URL || pathToFileURL(resolve('build/rooftail/Afterlight.html')).href
async function instrument(page: Page) {
  await page.addInitScript(() => {
    const audio: AudioContext[] = [],
      analysers: AnalyserNode[] = []
    const Base = window.AudioContext
    window.AudioContext = class extends Base {
      constructor() {
        super()
        audio.push(this)
        const analyser = this.createAnalyser()
        analysers.push(analyser)
        const create = this.createGain.bind(this)
        this.createGain = () => {
          const master = create()
          master.connect(analyser)
          this.createGain = create
          return master
        }
      }
    }
    Object.assign(window, {
      checkSound() {
        const a = analysers.at(-1)
        const samples = new Float32Array(2048)
        a?.getFloatTimeDomainData(samples)
        return {
          count: audio.length,
          state: audio.at(-1)?.state,
          peak: Math.max(...samples.map(Math.abs)),
        }
      },
    })
  })
}
const read = (p: Page) =>
  p.evaluate(() =>
    (
      window as unknown as { checkSound: () => { count: number; state: string; peak: number } }
    ).checkSound()
  )
const waitState = (p: Page, state: string) =>
  expect.poll(async () => (await read(p)).state).toBe(state)
const button = (p: Page, name: string) => p.getByRole('button', { name, exact: true })

test('a late decode cannot start music after mute or cross into another scene', async ({
  page,
}) => {
  // Use a silent buffer fixture so the test is independent of the music master.
  await page.addInitScript(() => {
    const starts: number[] = [],
      pending: Array<() => void> = []
    Object.assign(window, { starts, pending })
    Object.defineProperty(window, 'rooftailScore', {
      configurable: true,
      get: () => ({
        town: { url: 'data:audio/mpeg;base64,AQ==', loop: true },
        race: { url: 'data:audio/mpeg;base64,Ag==', loop: true },
      }),
      set: () => {},
    })
    Object.defineProperty(AudioContext.prototype, 'decodeAudioData', {
      value: function (this: AudioContext, bytes: ArrayBuffer) {
        const id = new Uint8Array(bytes)[0]
        return new Promise((resolve) =>
          pending.push(() => resolve(this.createBuffer(1, id * 2300, this.sampleRate)))
        )
      },
    })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && this.buffer.length < 5000) starts.push(this.buffer.length)
      start.apply(this, args)
    }
  })
  await page.goto(url)
  const release = async () => {
    await page.waitForFunction(() => Reflect.get(window, 'pending').length > 0)
    await page.evaluate(() => Reflect.get(window, 'pending').shift()())
  }
  const played = () => page.evaluate(() => Reflect.get(window, 'starts'))
  await page.click('#sound')
  await page.waitForFunction(() => Reflect.get(window, 'pending').length === 1)
  await page.click('#sound')
  await release()
  expect(await played()).toEqual([])
  await page.click('#sound')
  await page.waitForFunction(() => Reflect.get(window, 'pending').length === 1)
  await page.click('#routes')
  await page.locator('[data-zone]').first().click()
  await release()
  await release()
  await expect.poll(played).toEqual([4600])
  await page.keyboard.press('Escape')
  await button(page, 'Resume').click()
  expect(await played()).toEqual([4600])
})

test('no autoplay, live mix, persistent levels, pause and disposal', async ({ page }) => {
  await instrument(page)
  const requests: string[] = []
  page.on('request', (r) => {
    if (r.url().includes('.mp3')) requests.push(r.url())
  })
  await page.goto(url)
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false')
  expect((await read(page)).count).toBe(0)
  expect(requests).toEqual([])
  await page.click('#mix')
  await page.locator('#effectsLevel').press('Home')
  await page.locator('#effectsLevel').press('ArrowRight')
  await page.keyboard.press('Escape')
  await expect(page.locator('#mixer')).not.toBeVisible()
  await expect(page.locator('#game')).toHaveAttribute('data-screen', 'title')
  expect((await read(page)).count).toBe(0)
  await page.click('#sound')
  await waitState(page, 'running')
  await expect.poll(async () => (await read(page)).peak).toBeGreaterThan(0.00001)
  await page.click('#start')
  await page.keyboard.press('Escape')
  await waitState(page, 'suspended')
  await expect(page.locator('#sound')).toBeHidden()
  await page.click('#pauseMix')
  await page.keyboard.press('Escape')
  await expect(page.locator('#game')).toHaveAttribute('data-screen', 'menu')
  await button(page, 'Resume').click()
  await waitState(page, 'running')
  await page.click('#sound')
  await waitState(page, 'closed')
  await page.reload()
  expect((await read(page)).count).toBe(0)
  await page.click('#mix')
  await expect(page.locator('#effectsLevel')).toHaveValue('1')
})

test('footsteps produce a signal with music and ambience down', async ({ page }) => {
  await instrument(page)
  await page.goto(url)
  await page.click('#mix')
  if (await page.locator('#musicRow').isVisible()) await page.locator('#musicLevel').press('Home')
  await page.locator('#ambienceLevel').press('Home')
  await page.click('#listen')
  await button(page, 'Done').click()
  await page.click('#start')
  await waitState(page, 'running')
  await page.keyboard.down('d')
  await expect.poll(async () => (await read(page)).peak, { intervals: [40] }).toBeGreaterThan(0.001)
  await page.keyboard.up('d')
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await waitState(page, 'suspended')
  await button(page, 'Resume').click()
  await waitState(page, 'running')
  await expect.poll(async () => (await read(page)).peak).toBeLessThan(0.00001)
})

test('no audio API and no storage still allow play', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', { value: undefined })
    Object.defineProperty(window, 'webkitAudioContext', { value: undefined })
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw Error('blocked')
      },
    })
  })
  await page.goto(url)
  await page.click('#sound')
  await expect(page.locator('#soundNotice')).toContainText('unavailable')
  await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false')
  await page.click('#start')
  await expect(page.locator('#game')).toHaveAttribute('data-screen', 'run')
})

async function completedAdventure(page: Page) {
  await instrument(page)
  await page.addInitScript(() =>
    localStorage.setItem(
      'rooftail:afterlight:v1',
      JSON.stringify({
        version: 1,
        land: 'town',
        stops: { town: -1, grotto: 2, orchard: 2, crown: -1 },
        talked: true,
        feather: true,
        phase: 3,
        mail: 7,
        delivered: 7,
        silk: 1,
        done: true,
        flightBest: 0,
      })
    )
  )
  await page.goto(url)
  await page.click('#sound')
  await page.click('#start')
}

test('the town theme continues underground, the orchard and belfry get their own music', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const cues: number[] = []
    Object.assign(window, { cues })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && this.buffer.duration > 10 && this.loop) cues.push(this.buffer.duration)
      start.apply(this, args)
    }
  })
  await completedAdventure(page)
  const played = () => page.evaluate(() => Reflect.get(window, 'cues') as number[])
  await expect.poll(played).toHaveLength(1)
  for (const [land, n] of [
    ['grotto', 1],
    ['orchard', 2],
    ['crown', 3],
  ] as const) {
    await page.keyboard.press('m')
    await page.locator('[data-land="' + land + '"]').click()
    await expect.poll(played).toHaveLength(n)
  }
  expect(new Set(await played()).size).toBe(3)
  await page.keyboard.press('Escape')
  await button(page, 'Resume').click()
  await waitState(page, 'running')
})

test('takeoff, pause, retry and home from a completed save', async ({ page }) => {
  await completedAdventure(page)
  await page.keyboard.press('m')
  await button(page, 'Fly with Morrow').click()
  await button(page, 'Take off').click()
  await expect(page.locator('#game')).toHaveAttribute('data-flying', 'true')
  await waitState(page, 'running')
  await page.keyboard.press('Escape')
  await waitState(page, 'suspended')
  await button(page, 'Retry flight').click()
  await waitState(page, 'running')
  await page.keyboard.press('Escape')
  await button(page, 'Land in town').click()
  await waitState(page, 'running')
  await expect(page.locator('#game')).toHaveAttribute('data-flying', 'false')
  expect((await read(page)).count).toBe(1)
})

test('the real flight score runs through landing, resolves and returns to Lantern Row', async ({
  page,
}) => {
  test.setTimeout(100000)
  await page.addInitScript(() => {
    const music: Array<{ loop: boolean; at: number; duration: number }> = []
    Object.assign(window, { music })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.buffer && this.buffer.duration > 10)
        music.push({
          loop: this.loop,
          at: this.context.currentTime,
          duration: this.buffer.duration,
        })
      start.apply(this, args)
    }
  })
  const played = () =>
    page.evaluate(
      () => Reflect.get(window, 'music') as { loop: boolean; at: number; duration: number }[]
    )
  await completedAdventure(page)
  await expect.poll(played).toHaveLength(1)
  await page.keyboard.press('m')
  await button(page, 'Fly with Morrow').click()
  await button(page, 'Take off').click()
  await expect.poll(played).toHaveLength(2)
  const [town, flight] = await played()
  expect(town.loop).toBe(true)
  expect(flight.loop).toBe(false)
  await button(page, 'Land in Lantern Row').click({ timeout: 47000 })
  expect(await played()).toHaveLength(2)
  await expect.poll(played, { timeout: 60000, intervals: [500] }).toHaveLength(3)
  const coda = (await played())[2]
  expect(coda.duration).toEqual(town.duration)
  expect(coda.at - flight.at).toBeCloseTo(flight.duration, 0)
  await expect(page.locator('#place')).toContainText('Lantern Row')
})

test('portrait leaves the route, controls and sound settings usable after rotation', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 320, height: 568 },
    hasTouch: true,
    isMobile: true,
  })
  try {
    await page.goto(url)
    await expect(page.locator('#sound')).toHaveAttribute('aria-pressed', 'false')
    await expect(page.locator('#start')).toBeInViewport({ ratio: 1 })
    await page.tap('#start')
    await expect(page.locator('.postal .here')).toHaveAttribute('data-district', 'town')
    await expect(page.locator('#frame > canvas')).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Jump' })).toBeInViewport({ ratio: 1 })
    await page.tap('#journal')
    await expect(page.getByRole('button', { name: 'Back to game' })).toBeInViewport({ ratio: 1 })
    await page.keyboard.press('Escape')
    await page.setViewportSize({ width: 568, height: 320 })
    await expect(page.locator('.postal')).toBeHidden()
    await page.tap('#pause')
    await page.tap('#pauseMix')
    await expect(page.getByRole('dialog', { name: 'Sound' })).toBeVisible()
  } finally {
    await page.close()
  }
})
