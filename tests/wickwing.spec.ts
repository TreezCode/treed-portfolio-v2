import { test, expect, type Page } from '@playwright/test'

const url = '/play/wickwing'
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
  })
})

test('Sound settings pause the flight and remember the mix without opting in on reload', async ({
  page,
}) => {
  await page.goto(url)
  await button(page, 'Sound off').click()
  await expect(button(page, 'Sound on')).toHaveAttribute('aria-pressed', 'true')
  await button(page, 'Expand').click()
  await button(page, 'Start flight').click()
  await button(page, 'Sound settings').click()
  const mixer = page.getByRole('dialog', { name: 'Sound', exact: true })
  const effects = mixer.getByRole('slider', { name: 'Effects' })
  await effects.press('Home')
  await effects.press('ArrowRight')
  await expect(effects).toHaveValue('1')
  await page.keyboard.press('p')
  await page.keyboard.press('Escape')
  await expect(mixer).not.toBeVisible()
  await expect(button(page, 'Exit expanded view')).toBeVisible()
  await button(page, 'Resume').click()
  await expect(page.locator('canvas')).toBeFocused()
  await button(page, 'Sound on').click()
  await expect(button(page, 'Sound off')).toBeVisible()
  await expect(page.locator('canvas')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(button(page, 'Pulse')).toBeDisabled()
  await button(page, 'Sound off').press('Space')
  await expect(button(page, 'Sound on')).toBeFocused()
  await page.reload()
  await expect(button(page, 'Sound off')).toHaveAttribute('aria-pressed', 'false')
  await button(page, 'Sound settings').click()
  await expect(effects).toHaveValue('1')
})

test('Wickwing supports a keyboard flight, safe pause, restart, and changing routes', async ({
  page,
}) => {
  await page.goto(url)
  await button(page, 'Expand').click()
  await button(page, 'Start flight').press('Enter')
  await expect(page.locator('canvas')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(button(page, 'Pulse')).toBeDisabled()
  await expect(page.locator('[aria-label$="fireflies carried"]')).not.toHaveAttribute(
    'aria-label',
    '0 fireflies carried'
  )
  await page.keyboard.down('ArrowLeft')
  await page.keyboard.press('p')
  await page.keyboard.up('ArrowLeft')
  await expect(button(page, 'Resume')).toBeFocused()
  await button(page, 'Restart').click()
  await expect(page.locator('[aria-label="0 fireflies carried"]')).toBeVisible()
  await expect(button(page, 'Pulse')).toBeEnabled()
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect(button(page, 'Resume')).toBeFocused()
  await button(page, 'Resume').click()
  await page.keyboard.press('Escape')
  await button(page, 'Choose flight').click()
  await button(page, 'Exit expanded view').click()
  await page.getByRole('button', { name: /Endless Night/ }).click()
  await button(page, 'Play endless').click()
  await expect(page.getByText('Wave 1', { exact: true })).toBeVisible()
  await page.reload()
  await expect(button(page, 'Play endless')).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://buildwithtreez.com' + url
  )
})

test('Wickwing steers by touch, banks lights, and survives interrupted storage', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  try {
    await page.addInitScript(() => {
      if (window !== window.top) return
      localStorage.setItem('treez-analytics-consent:v1', 'declined')
      localStorage.setItem('wickwing:records:v1', 'corrupt save')
    })
    await page.goto(url)
    await page.getByRole('button', { name: /Calm flight/ }).tap()
    await button(page, 'Start flight').tap()
    const canvas = page.locator('canvas')
    await expect(canvas).toBeFocused()
    const lesson = page.getByText('Drag through the lights to the lantern')
    await expect(lesson).toBeInViewport({ ratio: 1 })
    await expect(button(page, 'Pulse')).toBeInViewport({ ratio: 1 })
    await button(page, 'Pulse').tap()
    await expect(lesson).toBeHidden()
    await expect(button(page, 'Pulse')).toBeDisabled()
    await expect(page.locator('[aria-label="5 fireflies carried"]')).toBeVisible()
    const box = await canvas.boundingBox()
    await canvas.tap({ position: { x: box!.width * 0.15, y: box!.height * 0.33 } })
    await expect(page.getByText('1 / 3 lit')).toBeVisible()
    await button(page, 'Pause flight').tap()
    await page.setViewportSize({ width: 820, height: 390 })
    await expect(button(page, 'Resume')).toBeInViewport({ ratio: 1 })
    await expect(button(page, 'Pulse')).toBeInViewport({ ratio: 1 })
    await button(page, 'Resume').tap()
    await expect(page.getByText('1 / 3 lit')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(820)
  } finally {
    await page.close()
  }
})
