import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
const path = '/play/wickwing?flight=v1-2026-12-12&score=3950'
test('Wickwing challenge survives pause, links back to its dated course and prints the flown route', async ({
  page,
  context,
  baseURL,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => {
    if (window !== window.top) return
    localStorage.setItem('treez-analytics-consent:v1', 'declined')
    localStorage.setItem('wickwing:last-flight:v1', JSON.stringify({ id: 3, calm: true }))
    // Accelerate presentation timestamps. The game still computes every 120 Hz physics tick.
    const animate = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (fn) => animate((t) => fn(t * 5))
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.goto(path)
  await expect(page.getByText(/Dec 12, 2026 · Beat 3950 pts/)).toBeVisible()
  await button('Start challenge').click()
  await page.keyboard.press('p')
  await expect(button('Resume')).toBeFocused()
  await button('Resume').click()
  const canvas = page.locator('canvas')
  const rect = await canvas.boundingBox()
  expect(rect!.width / rect!.height).toBeCloseTo(1.5, 2)
  await canvas.click({ position: { x: rect!.width * 0.78, y: rect!.height * 0.72 } })
  await expect(page.getByText('1 lit', { exact: true })).toBeVisible()
  await expect(button('Copy challenge link')).toBeVisible({ timeout: 95000 })
  await button('Copy challenge link').click()
  const url = await page.evaluate(() => navigator.clipboard.readText())
  expect(url).toBe(new URL('/play/wickwing?flight=v1-2026-12-12&score=700', baseURL).href)
  const download = page.waitForEvent('download')
  await button('Save card').click()
  const card = await download
  expect(card.suggestedFilename()).toBe('wickwing-2026-12-12-700pts.png')
  const file = await readFile(await card.path())
  expect([file.readUInt32BE(16), file.readUInt32BE(20)]).toEqual([1440, 900])
  await page.goto(url)
  await expect(page.getByText(/Dec 12, 2026 · Beat 700 pts/)).toBeVisible()
  await expect(page.getByText(/Best score 700/)).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('wickwing:last-flight:v1'))).toBe(
    '{"id":3,"calm":true}'
  )
  await page.getByRole('button', { name: /Endless Night/ }).click()
  await expect(button('Play endless')).toBeVisible()
  await expect(page).toHaveURL('/play/wickwing')
})
