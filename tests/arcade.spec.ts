import { test, expect } from '@playwright/test'
import { midnightRelease } from '../src/lib/midnight-release'

// Run the suite with the same build settings as the site under test.
const { published, preview, rooms } = midnightRelease(process.env)
const gameCount = published || preview ? 4 : 3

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
  await page.getByRole('button', { name: 'Keepsakes, 3 of ' + gameCount }).click()
  await expect(page.getByRole('dialog')).toContainText('The Tidal Engine')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('svg[data-room="tide"]')).toHaveCount(1)
  await page.waitForFunction(() => typeof window.drawWhale === 'function')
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
  await expect(page.locator('svg[data-room="observatory"]')).toHaveCount(1)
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
  for (const [width, height] of [
    [320, 640],
    [390, 844],
    [844, 390],
    [1024, 768],
    [1440, 900],
  ]) {
    await page.setViewportSize({ width, height })
    // Viewport units can lag the orientation change for a frame.
    const checks = () =>
      page.evaluate(() => {
        const { left, top, width, height } = document
          .querySelector('main picture img')!
          .getBoundingClientRect()
        return [
          [0.21, 0.67],
          [0.5, 0.65],
          [0.79, 0.6],
        ].map(([x, y]) =>
          document
            .elementFromPoint(left + x * width, top + y * height)
            ?.closest('a')
            ?.getAttribute('href')
        )
      })
    await expect.poll(checks).toEqual(['/play/rooftail', '/play/wickwing', '/play/portal-keeper'])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    )
  }
  await page.close()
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
      const links = page.getByRole('navigation', { name: 'Choose a game' }).getByRole('link')
      await expect(links).toHaveCount(gameCount + (rooms ? 1 : 0))
      for (const link of await links.all()) await link.tap({ trial: true })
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
