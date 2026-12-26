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

test('the racing cabinet opens Race Night by keyboard without creating a room', () =>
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
    await expect(page.getByRole('button', { name: 'Keepsakes, 0 of 4' })).toBeVisible()
    expect(await page.evaluate((key) => localStorage.getItem(key), saves + '0')).toBeNull()
    await expect(page.locator('[data-key="starter"]')).toHaveCount(0)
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
    await page.getByRole('button', { name: /Keepsakes/ }).click()
    const plate = page.getByRole('link', { name: /Cinder, number 27/ })
    await expect(plate.locator('span')).toHaveText('Cinder #27')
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
    await expect(page.locator('[data-key="starter"]')).toHaveText('HAMMER')
    await expect(page.locator('#key-red stop').first()).toHaveAttribute('stop-color', '#179aff')
    await expect(page.locator('[data-key="spare"]')).toBeVisible()
    await page.getByRole('button', { name: 'Keepsakes, 4 of 4' }).click()
    await expect(license).toHaveAttribute('href', game + '#license')
    await expect(page.getByRole('dialog').locator('use[href="#arcade-ignition"]')).toBeVisible()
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
      // A cached return restores the cabinet. A normal load runs the initial mount instead.
      window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    }, saves)
    await expect(page.getByRole('button', { name: 'Keepsakes, 3 of 4' })).toBeVisible()
    await expect(page.locator('[data-key="starter"]')).toHaveCount(0)
    await expect(page.locator('[data-key="spare"]')).toHaveCount(0)
    await page.getByRole('button', { name: 'Keepsakes, 3 of 4' }).click()
    await expect(page.getByRole('link', { name: /Joey, number 02/ })).toBeVisible()
    await expect(page.getByRole('dialog').locator('use[href="#arcade-ignition"]')).toHaveCount(0)
  }))

test('the racing key and the other cabinets keep their touch targets', () =>
  room(async (page) => {
    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 1,
          profile: { starter: 'tr33z', garage: { tr33z: {} }, round: 1 },
        })
      )
      window.dispatchEvent(new Event('storage'))
    }, saves + '0')
    await expect(page.locator('[data-key="starter"]')).toHaveText('TR33Z')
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
        for (const [name, path, x] of [
          ['Rooftail', '/play/rooftail', 0.11],
          ['Wickwing', '/play/wickwing', 0.29],
          ['Portal Keeper', '/play/portal-keeper', 0.71],
          ['Motor Club', game, 0.89],
        ] as const) {
          if (width < height) {
            const stop = page.getByRole('button', { name, exact: true })
            await stop.tap()
            await expect(stop).toHaveAttribute('aria-pressed', 'true')
            await expect(page.getByRole('link', { name: /^Start / })).toHaveAttribute('href', path)
          }
          await page.evaluate(() => window.scrollTo(0, 0))
          // On short landscape screens the fixed notice can cover the
          // steering wheel. The page must allow scrolling the key clear.
          if (notice && width > height && path === game) {
            await page
              .locator('#arcade-ignition')
              .evaluate((key) =>
                key.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
              )
          }
          await expect
            .poll(() =>
              page.evaluate(
                ({ x, key }) => {
                  const picture = document.querySelector('main img')!.getBoundingClientRect()
                  const fob = document.querySelector('#arcade-ignition')!.getBoundingClientRect()
                  const px = key ? fob.x + fob.width / 2 : picture.x + picture.width * x
                  const py = key ? fob.y + fob.height / 2 : picture.y + picture.height * 0.45
                  return document.elementFromPoint(px, py)?.closest('a')?.pathname
                },
                { x, key: path === game }
              )
            )
            .toBe(path)
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
          width
        )
        await page.getByRole('link', { name: /Race Night/ }).tap({ trial: true })
      }
    }
  }, true))

test('a version 6 garage hangs the original key on the racing cabinet', () =>
  room(async (page) => {
    await page.evaluate((key) => {
      localStorage.setItem(
        key,
        JSON.stringify({
          version: 6,
          profile: {
            builds: { version: 1, levels: {}, proven: [] },
            starter: 'tr33z',
            garage: { tr33z: {} },
            round: 1,
          },
        })
      )
      window.dispatchEvent(new Event('storage'))
    }, saves + '0')
    await expect(page.getByRole('button', { name: 'Keepsakes, 1 of 4' })).toBeVisible()
    await expect(page.locator('[data-key="starter"]')).toHaveText('TR33Z')
  }))

test('a damaged or blocked save leaves the games playable', () =>
  room(async (page) => {
    await page.evaluate((key) => localStorage.setItem(key, '{bad'), saves + '0')
    await page.reload()
    await expect(page.getByRole('button', { name: 'Keepsakes, 0 of 4' })).toBeVisible()
    await expect(page.locator('[data-key="starter"]')).toHaveCount(0)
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
