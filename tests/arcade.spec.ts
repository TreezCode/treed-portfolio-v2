import { test, expect, type Page } from '@playwright/test'
import { midnightRelease } from '../src/lib/midnight-release'

// Run the suite with the same build settings as the site under test.
const { published, preview, rooms } = midnightRelease(process.env)
const gameCount = published || preview ? 4 : 3
const stops = ['Rooftail', 'Wickwing', 'Portal Keeper', 'Motor Club'].slice(0, gameCount)
const paths = [
  '/play/rooftail',
  '/play/wickwing',
  '/play/portal-keeper',
  '/play/midnight-motor-club',
].slice(0, gameCount)
const centers = gameCount === 4 ? [0.11, 0.29, 0.71, 0.89] : [0.14, 0.38, 0.86]

async function selectCabinet(page: Page, index: number) {
  const stop = page.getByRole('button', { name: stops[index], exact: true })
  await stop.tap()
  await expect(stop).toHaveAttribute('aria-pressed', 'true')
  const action = page.getByRole('link', { name: /^Start / })
  await expect(action).toHaveAttribute('href', paths[index])
  await action.tap({ trial: true })
}

async function checkScreen(page: Page, index: number) {
  // A screen must actually be visible and accept input where the game is painted.
  await expect
    .poll(() =>
      page
        .locator('main img')
        .first()
        .evaluate((image, x) => {
          const box = image.getBoundingClientRect()
          return document
            .elementFromPoint(box.x + box.width * x, box.y + box.height * 0.45)
            ?.closest('a')?.pathname
        }, centers[index])
    )
    .toBe(paths[index])
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
  })
})

test('the front door, keyboard games and native return trips work', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await page.getByRole('link', { name: 'Step inside Treehouse Arcade' }).click()
  await expect(page.getByRole('heading', { name: 'Treehouse Arcade' })).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://buildwithtreez.com/arcade'
  )
  const games = ['rooftail', 'wickwing', 'portal-keeper']
  if (published) games.push('midnight-motor-club')
  for (const path of games) {
    const link = page.locator('a[href="/play/' + path + '"]').first()
    await link.focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new RegExp('/play/' + path + '$'))
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://buildwithtreez.com/play/' + path
    )
    if (path === 'rooftail') {
      await page.locator('#start').click()
      await page.keyboard.press('m')
      await expect(page.locator('#game')).toHaveAttribute('data-screen', 'atlas')
      await page.keyboard.press('Escape')
      await page.keyboard.press('Escape')
      await page.getByRole('button', { name: 'Title', exact: true }).click()
    }
    await page
      .getByRole('link', { name: /Back to (the|Treehouse) Arcade/ })
      .first()
      .click()
    await expect(page).toHaveURL(/\/arcade$/)
  }
  expect(errors).toEqual([])
})
test('the journey ends in the room and can be interrupted without trapping the visitor', async ({
  page,
}) => {
  await page.goto('/')
  const door = page.getByRole('link', { name: 'Step inside Treehouse Arcade' })
  await expect(page.getByRole('button', { name: 'Gather fireflies' })).toBeVisible()
  await door.click()
  await expect(page.locator('[data-passage]')).toHaveCount(1)
  await expect(page.locator('[data-passage]')).toHaveCount(0)
  await expect(page.locator('main[data-view="cabinets"]')).toBeVisible()
  await page.getByRole('button', { name: 'Pet the sleeping cat' }).click()
  await expect(page.getByRole('status')).toHaveText('The cat purrs.')
  await expect(page.getByRole('button', { name: /workbench/i })).toHaveCount(0)
  await page.getByRole('button', { name: /Keepsakes/ }).click()
  await expect(page.getByRole('dialog')).toContainText('Last Belfry')
  await page.getByRole('button', { name: 'Close keepsakes' }).click()
  await expect(page.getByRole('button', { name: /Keepsakes/ })).toBeFocused()
  await page.getByRole('link', { name: 'Back to the portfolio' }).click()
  await door.press('Enter')
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-passage]')).toHaveCount(0)
  await expect(page.getByRole('navigation', { name: 'Choose a game' })).toBeVisible()
})

test('saved rewards, keyboard ledger and storage failures', async ({ page }) => {
  await page.goto('/arcade')
  await page.evaluate(() => {
    localStorage.setItem(
      'rooftail:afterlight:v1',
      JSON.stringify({ version: 1, phase: 3, done: true })
    )
    localStorage.setItem(
      'wickwing:records:v1',
      JSON.stringify({ 0: { stars: 2, time: 30, score: 600 } })
    )
    localStorage.setItem(
      'portal-keeper:journey:v1',
      JSON.stringify({
        active: 'kiln',
        last: 'tide',
        rooms: { tide: { best: 9 }, kiln: { best: 11 } },
      })
    )
  })
  await page.reload()
  await expect(page.locator('svg[data-room="tide"]')).toBeVisible()
  await page.waitForFunction(() => typeof window.drawWhale === 'function')
  await page.getByRole('button', { name: 'Keepsakes, 3 of ' + gameCount }).click()
  const journal = page.getByRole('dialog')
  await expect(journal.locator('li[data-earned="true"]')).toHaveCount(3)
  await expect(journal).toContainText('Morrow')
  await expect(journal).toContainText('fireflies')
  await expect(journal).toContainText('The Tidal Engine')
  await expect(journal.locator('use[href="#arcade-prism"]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Play The Portal Keeper' })).toBeVisible()
  await page.evaluate(() => {
    localStorage.setItem('rooftail:afterlight:v1', '{bad')
    localStorage.removeItem('portal-keeper:journey:v1')
    localStorage.setItem(
      'portal-keeper:observatory:v1',
      JSON.stringify({ version: 1, state: { entered: true } })
    )
  })
  await page.reload()
  await expect(page.getByRole('button', { name: 'Keepsakes, 2 of ' + gameCount })).toBeVisible()
  await expect(page.locator('svg[data-room="observatory"]')).toBeVisible()
  await page.addInitScript(() => {
    if (window === window.top)
      Storage.prototype.getItem = () => {
        throw Error('Unavailable')
      }
  })
  await page.reload()
  await page.getByRole('button', { name: 'Keepsakes, 0 of ' + gameCount }).click()
  await expect(page.getByRole('dialog')).toContainText('Storage is off')
})
test('touch and reduced motion preserve all painted targets', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ baseURL, hasTouch: true, reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    if (window.top === window) localStorage.setItem('treez-analytics-consent:v1', 'declined')
  })
  await page.goto('/playground')
  await page.getByRole('link', { name: 'Enter Treehouse Arcade' }).tap()
  await expect(page.getByRole('heading', { name: 'Treehouse Arcade' })).toBeVisible()
  await expect(page.getByRole('button', { name: /Pause motion/ })).toHaveCount(0)
  await expect(page.locator('[data-passage]')).toHaveCount(0)
  const seat = page.getByRole('button', { name: 'Window seat', exact: true })
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [768, 1024],
    [844, 390],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    if (width < height) {
      await expect(seat).toHaveAttribute('aria-pressed', 'true')
      await page.getByRole('button', { name: 'Pet the sleeping cat' }).tap({ trial: true })
      await page.getByRole('button', { name: /^Look left/ }).tap()
      await expect(page.getByRole('link', { name: 'Start Wickwing' })).toBeVisible()
      await page.getByRole('button', { name: /^Look right/ }).tap()
      await expect(seat).toHaveAttribute('aria-pressed', 'true')
      for (const i of paths.keys()) {
        await selectCabinet(page, i)
        await checkScreen(page, i)
      }
      await seat.tap()
    } else {
      await expect(seat).toBeHidden()
      for (const i of paths.keys()) await checkScreen(page, i)
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    )
  }
  await page.close()
})

test('the phone panorama keeps swipe, keyboard and cabinet activation in sync', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  })
  try {
    await page.addInitScript(() => localStorage.setItem('treez-analytics-consent:v1', 'declined'))
    await page.goto('/arcade')
    const seat = page.getByRole('button', { name: 'Window seat', exact: true })
    await expect(seat).toHaveAttribute('aria-pressed', 'true')
    const cat = page.getByRole('button', { name: 'Pet the sleeping cat' })
    await cat.focus()
    await page.keyboard.press('ArrowLeft')
    await checkScreen(page, 1)
    await expect(page.getByRole('link', { name: 'Play Wickwing' })).toBeFocused()
    await page.keyboard.press('ArrowRight')
    await expect(cat).toBeFocused()
    await expect(seat).toHaveAttribute('aria-pressed', 'true')
    // Dispatch touch input through Chromium so the browser owns scrolling and snapping.
    const client = await page.context().newCDPSession(page)
    const drag = (x: number, initial = false) =>
      client.send('Input.dispatchTouchEvent', {
        type: initial ? 'touchStart' : 'touchMove',
        touchPoints: [{ x, y: 305 }],
      })
    await drag(345, true)
    for (let i = 1; i <= 12; i++) {
      await drag(345 - 300 * (1 - (1 - i / 12) ** 2))
      await page.evaluate(
        () => new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
      )
    }
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    await expect(page.getByRole('button', { name: 'Portal Keeper', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
    await checkScreen(page, 2)
    await page.getByRole('link', { name: 'Start The Portal Keeper' }).tap()
    await expect(page).toHaveURL(/\/play\/portal-keeper$/)
  } finally {
    await page.close()
  }
})
test('a phone keeps direct links when scripts or the painting are unavailable', async ({
  browser,
  baseURL,
}) => {
  for (const javaScriptEnabled of [false, true]) {
    const page = await browser.newPage({
      baseURL,
      javaScriptEnabled,
      viewport: { width: 320, height: 568 },
      isMobile: true,
      hasTouch: true,
    })
    try {
      if (javaScriptEnabled) {
        await page.addInitScript(() =>
          localStorage.setItem('treez-analytics-consent:v1', 'declined')
        )
        await page.route('**/portfolio/arcade/*.webp', (request) => request.abort())
      }
      await page.goto('/arcade')
      if (javaScriptEnabled) await expect(page.locator('main[data-broken]')).toBeVisible()
      for (const path of paths) {
        await expect(page.locator('nav a[href="' + path + '"]')).toBeVisible()
      }
      await page.getByRole('link', { name: 'Play Wickwing' }).tap()
      await expect(page).toHaveURL(/\/play\/wickwing$/)
    } finally {
      await page.close()
    }
  }
})

test('the optional analytics notice leaves game links and flight controls usable', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ baseURL, hasTouch: true, isMobile: true })
  // Exercise the same panel even on builds without an analytics ID.
  const withNotice = async (url: string) => {
    await page.goto(url)
    const notice = page.getByRole('region', { name: 'Optional analytics' })
    await expect
      .poll(async () => {
        if (await notice.isVisible()) return true
        await page.evaluate(() => window.dispatchEvent(new Event('treez:analytics-preferences')))
        return notice.isVisible()
      })
      .toBe(true)
  }
  try {
    await withNotice('/arcade')
    for (const [width, height] of [
      [1366, 768],
      [844, 390],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height })
      if (width < height) {
        for (const i of paths.keys()) await selectCabinet(page, i)
        if (rooms) await page.getByRole('link', { name: /Race Night/ }).tap({ trial: true })
      } else {
        const links = page.getByRole('navigation', { name: 'Choose a game' }).getByRole('link')
        await expect(links).toHaveCount(gameCount + (rooms ? 1 : 0))
        for (const link of await links.all()) await link.tap({ trial: true })
      }
    }
    await withNotice('/play/wickwing')
    await page.getByRole('button', { name: 'Start flight' }).tap()
    const pulse = page.getByRole('button', { name: 'Pulse', exact: true })
    await pulse.tap()
    await expect(pulse).toBeDisabled()
    await page.getByRole('button', { name: 'Pause flight' }).tap()
    await page.getByRole('button', { name: 'Exit expanded view' }).tap()
    await page.getByRole('button', { name: 'No analytics' }).tap()
    await expect(page.getByRole('region', { name: 'Optional analytics' })).toHaveCount(0)
  } finally {
    await page.close()
  }
})

test('a phone carries the mix across games without carrying sound permission', async ({
  browser,
  baseURL,
}) => {
  const phone = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const music: string[] = []
  phone.on('request', (request) => {
    const path = new URL(request.url()).pathname
    if (path.endsWith('.mp3')) music.push(path)
  })
  await phone.addInitScript(() => {
    if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
  })
  const button = (name: string) => phone.getByRole('button', { name, exact: true })
  const sliders = phone.getByRole('slider', { name: /^Music/ })
  try {
    await phone.goto('/play/rooftail')
    await phone.locator('#mix').tap()
    await sliders.press('Home')
    await sliders.press('ArrowRight')
    const saved = await sliders.inputValue()
    expect(Number(saved)).toBeGreaterThan(0)
    expect(Number(saved)).toBeLessThan(72)
    await phone.keyboard.press('Escape')
    for (const game of ['portal-keeper', 'wickwing']) {
      await phone.goto('/play/' + game)
      await expect(button('Sound off')).toHaveAttribute('aria-pressed', 'false')
      await button('Sound settings').tap()
      await expect(sliders).toHaveValue(saved)
      await button('Done').tap()
      await expect(button('Sound off')).toBeVisible()
    }
    expect(music).toEqual([])
    await button('Sound off').tap()
    await expect.poll(() => music).toContain('/portfolio/wickwing/dusk.mp3')
    await button('Daily Night Flight').tap()
    await button('Start challenge').tap()
    await expect.poll(() => music).toContain('/portfolio/wickwing/night.mp3')
    await button('Sound on').tap()
    await phone.reload()
    await expect(button('Sound off')).toHaveAttribute('aria-pressed', 'false')
    await button('Sound settings').tap()
    await expect(sliders).toHaveValue(saved)
  } finally {
    await phone.close()
  }
})

test('sitemap lists arcade games and cover images resolve on this host', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text()
  for (const path of ['/arcade', '/play/rooftail', '/play/wickwing', '/play/portal-keeper']) {
    expect(xml).toContain('https://buildwithtreez.com' + path + '</loc>')
    const response = await request.get(path)
    const markup = await response.text()
    const image = markup.match(/property="og:image" content="([^"]+)"/)?.[1]
    expect(image).toBeTruthy()
    const url = new URL(image!)
    const file = await request.get(url.pathname + url.search)
    expect(file.status()).toBe(200)
    expect(file.headers()['content-type']).toContain('image/png')
    const png = await file.body()
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630])
  }
})

test('a first visit on a short phone keeps the island and both choices clear', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 320, height: 568 },
  })
  try {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Gather fireflies' })).toBeVisible()
    for (const name of ['Explore my work', 'Treehouse Arcade', 'Step inside Treehouse Arcade']) {
      const door = page.getByRole('link', { name, exact: true }).first()
      await expect(door).toBeInViewport()
      await door.tap({ trial: true })
    }
    await expect(page.locator('.analytics-notice:not([data-inline])')).toHaveCount(0)
    expect(await page.evaluate(() => localStorage.getItem('treez-analytics-consent:v1'))).toBeNull()
    const entry = page.locator('#playground a[href="/arcade"]')
    await entry.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const origin = await page.evaluate(() => scrollY)
    await entry.tap()
    await expect(page.locator('main[data-pan]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('.analytics-notice')).toHaveCount(0)
    await page.getByRole('link', { name: 'Back to the portfolio' }).tap()
    await expect(entry).toBeInViewport()
    await expect
      .poll(async () => Math.abs((await page.evaluate(() => scrollY)) - origin))
      .toBeLessThan(4)
  } finally {
    await page.close()
  }
})
test('a complete small painting survives missing high resolution art', async ({ page }) => {
  await page.route('**/portfolio/arcade/*.webp', (route) =>
    route.request().url().endsWith('-first.webp') ? route.continue() : route.abort()
  )
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Gather fireflies' })).toBeVisible()
  await page.getByRole('link', { name: 'Step inside Treehouse Arcade' }).click()
  await expect(page.locator('[data-passage]')).toHaveAttribute('style', /entry-first\.webp/)
  await expect(page.locator('main[data-art]')).toHaveAttribute('style', /-first\.webp/)
  await expect(page.locator('[data-passage]')).toHaveCount(0)
  await expect(page.locator('[data-interior] canvas')).toBeVisible()
  await page.getByRole('link', { name: 'Play Wickwing' }).click({ trial: true })
})
test('a first observatory solve lights the right cabinet exactly once', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    hasTouch: true,
    isMobile: true,
    viewport: { width: 390, height: 844 },
  })
  const table = page.locator('.keeper-table')
  try {
    await page.goto('/arcade')
    await selectCabinet(page, 2)
    await page.getByRole('link', { name: 'Start The Portal Keeper' }).tap()
    await expect(page.locator('.analytics-notice')).toHaveCount(0)
    const enter = table.getByRole('button', { name: 'Enter the portal', exact: true })
    await expect(table.locator('.keeper-table-score')).toContainText('Par 2')
    for (const id of ['A', 'B']) {
      const turn = table.getByRole('button', { name: new RegExp('^Turn mirror ' + id + ',') })
      await expect(enter).toBeDisabled()
      await expect(turn).toHaveAccessibleName('Turn mirror ' + id + ', falling diagonal.')
      await expect(turn).toBeInViewport({ ratio: 1 })
      await turn.tap()
      await expect(turn).toHaveAccessibleName('Turn mirror ' + id + ', rising diagonal.')
    }
    await expect(table.locator('.keeper-table-score')).toContainText('Turns 2')
    await expect(enter).toBeInViewport({ ratio: 1 })
    await enter.tap()
    await expect(table).toHaveAttribute('data-phase', 'arrived')
    await page.getByRole('link', { name: 'See your crystal in the arcade' }).tap()
    await expect(page.locator('main[data-award="2"]')).toBeVisible()
    await expect(page.getByText('Your crystal holds The Sleeping Observatory.')).toBeInViewport()
    await checkScreen(page, 2)
    await page.getByRole('link', { name: 'Start The Portal Keeper' }).tap()
    await expect(table).toHaveAttribute('data-phase', 'arrived')
    await page.goBack()
    await expect(page.locator('main[data-arrived][data-cabinet="2"]')).toBeVisible()
    await checkScreen(page, 2)
    await expect(page.locator('[data-award]')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Keepsakes, 1 of/ })).toBeVisible()
  } finally {
    await page.close()
  }
})
