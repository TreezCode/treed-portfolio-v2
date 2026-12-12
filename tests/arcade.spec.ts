import { test, expect } from '@playwright/test'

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
  for (const path of ['rooftail', 'wickwing', 'portal-keeper']) {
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
  await page.getByRole('button', { name: 'Keepsakes, 3 of 3' }).click()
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
  await expect(page.getByRole('button', { name: 'Keepsakes, 2 of 3' })).toBeVisible()
  await expect(page.locator('svg[data-room="observatory"]')).toHaveCount(1)
  await page.addInitScript(() => {
    if (window === window.top)
      Storage.prototype.getItem = () => {
        throw Error('Unavailable')
      }
  })
  await page.reload()
  await page.getByRole('button', { name: 'Keepsakes, 0 of 3' }).click()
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
    const checks = await page.evaluate(() => {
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
    expect(checks).toEqual(['/play/rooftail', '/play/wickwing', '/play/portal-keeper'])
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      width
    )
  }
  await page.close()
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
