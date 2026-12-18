// Against the flagged Arcade preview, run
// node --experimental-strip-types --test tests/clubhouse-room.spec.ts
import { after, before, test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { chromium, expect, type Browser, type Page } from '@playwright/test'

const baseURL = process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4360'
const game = '/play/midnight-motor-club'
const saves = 'treehouse:midnight:drivers:v1:'
let browser: Browser
before(async () => {
  browser = await chromium.launch({ channel: 'chrome' })
})
after(async () => {
  await browser?.close()
})

async function room(check: (page: Page) => Promise<void>, touch = false) {
  const page = await browser.newPage({
    baseURL,
    hasTouch: touch,
    isMobile: touch,
    reducedMotion: touch ? 'reduce' : 'no-preference',
  })
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  try {
    const loopback = (url: URL) => ['localhost', '127.0.0.1'].includes(url.hostname)
    await page.route(
      (url) => !loopback(url),
      (request) => request.abort()
    )
    await page.routeWebSocket(
      (url) => !loopback(url),
      (socket) => socket.close()
    )
    await page.addInitScript(() => localStorage.setItem('treez-analytics-consent:v1', 'declined'))
    await page.goto('/arcade')
    await expect(page.getByRole('button', { name: 'Keepsakes, 0 of 4' })).toBeVisible()
    await page.evaluate(() => document.fonts.ready)
    await check(page)
    expect(errors).toEqual([])
  } finally {
    await page.close()
  }
}

test('the shelf opens Race Night by keyboard without creating a room', () =>
  room(async (page) => {
    const destinations = await page.evaluate(() =>
      performance.getEntriesByType('resource').map((entry) => new URL(entry.name).pathname)
    )
    expect(
      destinations.some((path) => path.includes('midnight') || /\.(mp3|wav|ogg)$/.test(path))
    ).toBe(false)
    const night = page.getByRole('link', { name: /Race Night/ })
    await expect(night).toHaveAttribute('href', game + '#live')
    await night.press('Enter')
    await expect(page).toHaveURL(new URL(game + '#live', baseURL).href)
    await expect(page.getByRole('button', { name: 'Host a private race' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Join race' })).toBeVisible()
    await page.goBack()
    await page.getByRole('button', { name: /Keepsakes/ }).click()
    await expect(page.getByRole('link', { name: /Visit Pip/ })).toHaveAttribute(
      'href',
      game + '#first-night'
    )
    await expect(page.getByRole('link', { name: /Create driver/ })).toHaveAttribute(
      'href',
      game + '#license'
    )
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }))

test('Keepsakes opens the optional account directly without signing a guest in', () =>
  room(async (page) => {
    await page.getByRole('button', { name: /Keepsakes/ }).click()
    const account = page.getByRole('link', { name: 'Treehouse account' })
    if (process.env.TEST_KEEPER !== '1') {
      await expect(account).toHaveCount(0)
      return
    }
    await expect(account).toHaveAttribute('href', game + '#account')
    await account.click()
    await expect(page.locator('#keeper')).toBeVisible()
    await expect(page.getByRole('button', { name: 'I have a garage key' })).toBeVisible()
    expect(
      await page.evaluate(() =>
        performance
          .getEntriesByType('resource')
          .some((entry) => /challenges\.cloudflare\.com|\/v1\/driver/.test(entry.name))
      )
    ).toBe(false)
  }, true))

test('a career exported on a different origin engraves the keys after import', () =>
  room(async (page) => {
    const source = new URL(game + '#license', baseURL)
    source.hostname = source.hostname === '127.0.0.1' ? 'localhost' : '127.0.0.1'
    const action = (name: string) => page.locator('[data-action="' + name + '"]').click()
    await page.goto(source.href)
    await page.locator('#driverName').fill('Cinder')
    await page.locator('#driverNumber').fill('27')
    await page.locator('[data-ink="4"]').click()
    await page.locator('#licSubmit').click()
    await page.locator('#licCancel').click()
    for (const step of [
      'career',
      'buy',
      'skip',
      'shop',
      'part-engine',
      'install',
      'studio',
      'paint-2',
      'apply',
      'drivers',
    ]) {
      await action(step)
    }
    const [download] = await Promise.all([page.waitForEvent('download'), action('export')])
    const buffer = await readFile(await download.path())
    const { profile } = JSON.parse(buffer.toString())
    expect(profile.identity.name).toBe('Cinder')
    expect(profile.garage.tr33z.parts).toContain('engine')
    expect(profile.garage.tr33z.paint).toBe('#ffd046')

    await page.goto('/arcade')
    expect(await page.evaluate(() => location.origin)).not.toBe(source.origin)
    expect(await page.evaluate((key) => localStorage.getItem(key), saves + '0')).toBeNull()
    await expect(page.locator('[data-key="starter"]')).toHaveText('M/C')
    await page.getByRole('link', { name: 'Play Midnight Motor Club' }).click()
    await action('drivers')
    const [picker] = await Promise.all([page.waitForEvent('filechooser'), action('import')])
    await picker.setFiles({
      name: download.suggestedFilename(),
      mimeType: 'application/json',
      buffer,
    })
    await page.locator('#confirmRestore').click()
    await expect(page.getByText('Restored in Cinder.')).toBeVisible()
    const imported = await page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)!),
      saves + '0'
    )
    expect(imported.profile).toEqual(profile)

    await page.locator('#mark').click()
    await expect(page.getByRole('button', { name: 'Keepsakes, 1 of 4' })).toBeVisible()
    await expect(page.locator('[data-key="starter"]')).toHaveText('TR33Z')
    await expect(page.locator('#key-red stop').first()).toHaveAttribute('stop-color', '#ffd046')
    const plate = page.getByRole('link', { name: /Cinder, number 27/ })
    await expect(plate.locator('text')).toHaveText('Cinder')
    await expect(plate.locator('span')).toHaveCSS('color', 'rgb(188, 156, 255)')
    await plate.click()
    await expect(page.locator('#driverName')).toHaveValue('Cinder')
  }))

test('the active license and first car follow the save without modifying it', () =>
  room(async (page) => {
    const slot = JSON.stringify({
      version: 1,
      profile: {
        identity: { name: 'Rosa 7', number: '27', color: '#65edff' },
        starter: 'hammer',
        selected: 'solstice',
        garage: { hammer: { paint: '#179aff' } },
        round: 15,
        medal: true,
      },
    })
    await page.evaluate(
      ({ saves, slot }) => {
        localStorage.setItem(saves + 'slot', '2')
        localStorage.setItem(saves + '2', slot)
        localStorage.setItem('rooftail:afterlight:v1', JSON.stringify({ phase: 3, done: true }))
        localStorage.setItem('wickwing:records:v1', JSON.stringify({ s: { stars: 2 } }))
        localStorage.setItem(
          'portal-keeper:journey:v1',
          JSON.stringify({ rooms: { tide: { best: 1 } } })
        )
        window.dispatchEvent(new Event('storage'))
      },
      { saves, slot }
    )
    const license = page.getByRole('link', { name: /Rosa 7, number 27/ })
    await expect(license).toHaveAttribute('href', game + '#license')
    await expect(page.locator('[data-key="starter"]')).toHaveText('HAMMER')
    await expect(page.locator('#key-red stop').first()).toHaveAttribute('stop-color', '#179aff')
    await expect(page.locator('[data-key="spare"]')).toBeVisible()
    await page.getByRole('button', { name: 'Keepsakes, 4 of 4' }).click()
    await expect(page.getByRole('dialog')).toContainText('You beat Astra in the Hammerhead')
    await expect(page.getByRole('link', { name: /Revisit the overlook/ })).toHaveAttribute(
      'href',
      game + '#society'
    )
    await page.keyboard.press('Escape')
    expect(await page.evaluate((key) => localStorage.getItem(key), saves + '2')).toBe(slot)
    await page.evaluate((saves) => {
      localStorage.setItem(saves + 'slot', '1')
      localStorage.setItem(
        saves + '1',
        JSON.stringify({
          version: 1,
          profile: { identity: { name: 'Joey' }, starter: null },
        })
      )
      window.dispatchEvent(new Event('pageshow'))
    }, saves)
    await expect(page.getByRole('link', { name: /Joey, number 02/ })).toBeVisible()
    await expect(page.locator('[data-key="starter"]')).toHaveText('M/C')
    await expect(page.locator('[data-key="spare"]')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Keepsakes, 3 of 4' })).toBeVisible()
  }))

test('the brass key and other painted objects keep their touch targets', () =>
  room(async (page) => {
    const games = page.getByRole('navigation', { name: 'Choose a game' }).getByRole('link')
    await expect(games).toHaveCount(5)
    await expect(page.getByRole('button', { name: /Pause motion/ })).toHaveCount(0)
    for (const notice of [false, true]) {
      if (notice) {
        await page.evaluate(() => window.dispatchEvent(new Event('treez:analytics-preferences')))
        await expect(page.getByRole('region', { name: 'Optional analytics' })).toBeVisible()
      }
      for (const [width, height] of [
        [1366, 768],
        [768, 1024],
        [390, 844],
        [844, 390],
        [568, 320],
        [320, 568],
      ]) {
        await page.setViewportSize({ width, height })
        await page.evaluate(() => window.scrollTo(0, 0))
        await expect
          .poll(() =>
            page.evaluate(() => {
              const picture = document.querySelector('main picture img')!.getBoundingClientRect()
              const fob = document.querySelector('[data-key="starter"]')!.getBoundingClientRect()
              const points = [
                [0.21, 0.67],
                [0.5, 0.65],
                [0.79, 0.6],
              ].map(([x, y]) => [picture.x + picture.width * x, picture.y + picture.height * y])
              points.push([fob.x + fob.width / 2, fob.y + fob.height / 2])
              return points.map(([x, y]) =>
                document.elementFromPoint(x, y)?.closest('a')?.getAttribute('href')
              )
            })
          )
          .toEqual(['/play/rooftail', '/play/wickwing', '/play/portal-keeper', game])
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width
        )
        await games.last().tap({ trial: true })
      }
    }
  }, true))

test('a Stage III Velt keeps the original key and license on the shelf', () =>
  room(async (page) => {
    const profile = {
      starter: 'tr33z',
      selected: 'velt',
      identity: { name: 'Vega', number: '42', color: '#65edff' },
      garage: {
        tr33z: { paint: '#ff5827', parts: [] },
        velt: { paint: '#1859d8', parts: ['engine'] },
      },
      round: 9,
      builds: { version: 1, levels: { velt: { engine: 3 } }, proven: ['velt'] },
    }
    for (const version of [6, 7]) {
      const slot = JSON.stringify({ version, profile })
      await page.evaluate(
        ({ key, slot }) => {
          localStorage.setItem(key, slot)
          window.dispatchEvent(new Event('storage'))
        },
        { key: saves + '0', slot }
      )
      const key = page.locator('[data-key="starter"]')
      await expect(key).toHaveText(version === 6 ? 'TR33Z' : 'M/C')
      await expect(page.getByRole('link', { name: /Vega, number 42/ })).toHaveCount(
        version === 6 ? 1 : 0
      )
      expect(await page.evaluate((k) => localStorage.getItem(k), saves + '0')).toBe(slot)
    }
  }))

test('a damaged or blocked save leaves the games playable', () =>
  room(async (page) => {
    await page.evaluate((key) => localStorage.setItem(key, '{bad'), saves + '0')
    await page.reload()
    await expect(page.locator('[data-key="starter"]')).toHaveText('M/C')
    expect(await page.evaluate((key) => localStorage.getItem(key), saves + '0')).toBe('{bad')
    await page.addInitScript(() => {
      Storage.prototype.getItem = () => {
        throw Error('Storage unavailable')
      }
    })
    await page.reload()
    await page.getByRole('button', { name: 'Keepsakes, 0 of 4' }).click()
    await expect(page.getByRole('dialog')).toContainText('Storage is off')
    await page.keyboard.press('Escape')
    await expect(page.getByRole('link', { name: /Play Midnight Motor Club/ })).toHaveAttribute(
      'href',
      game
    )
  }))
