import { test, expect, type Page } from '@playwright/test'

const route = '/play/portal-keeper'
const saveKey = 'portal-keeper:observatory:v1'
// Consent UI has its own suite. Keep this journey focused on the puzzle's
// native keyboard scrolling instead of placing the first-visit notice over it.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // A deploy preview can include sandboxed toolbar frames with no storage.
    if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
  })
})
async function routeLight(page: Page) {
  for (let i = 0; i < 4; i++)
    await page.getByRole('button', { name: 'Turn Mirror A right', exact: true }).click()
  await page.getByRole('button', { name: 'Mirror B Toward the portal', exact: true }).click()
  for (let i = 0; i < 2; i++)
    await page.getByRole('button', { name: 'Turn Mirror B left', exact: true }).click()
}
async function placeLens(page: Page) {
  await page.getByRole('button', { name: 'Pattern lens The final piece', exact: true }).click()
  await page.getByRole('button', { name: 'Place the lens', exact: true }).click()
}

test('mix changes persist but room audio always needs an explicit choice', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 })
  await page.goto(route)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(button('Turn Mirror A right')).toBeEnabled()
  await expect(button('Sound off')).toHaveAttribute('aria-pressed', 'false')
  await button('Sound settings').click()
  const dialog = page.getByRole('dialog', { name: 'Sound' })
  await expect(dialog).toContainText('Six Doors of Glass')
  const music = dialog.getByRole('slider', { name: 'Music' })
  await music.press('Home')
  await expect(music).toHaveAttribute('aria-valuetext', '0%')
  await music.press('Escape')
  await expect(button('Sound settings')).toBeFocused()
  await button('Sound off').click()
  await expect(button('Sound on')).toHaveAttribute('aria-pressed', 'true')
  await button('Flat view').click()
  await button('Turn Mirror A right').click()
  await page.getByRole('button', { name: /Room 3\./ }).click()
  await expect(button('Sound on')).toBeVisible()
  await page.reload()
  await expect(button('Sound off')).toBeVisible()
  await button('Sound settings').click()
  await expect(music).toHaveAttribute('aria-valuetext', '0%')
  await button('Done').click()
  await expect(dialog).toHaveCount(0)
})

test('complete room, wrong pattern, restoration, undo and reversible reset', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto(route)
  await expect(page.getByRole('button', { name: 'Turn Mirror A right', exact: true })).toBeEnabled()
  await expect(page.getByRole('button', { name: 'Enter the portal', exact: true })).toBeDisabled()
  await routeLight(page)
  await expect(page.locator('.keeper-state')).toContainText('Place the patterned lens')
  await page.reload()
  await expect(page.locator('.keeper-progress > span').first()).toHaveAttribute(
    'data-complete',
    'true'
  )
  await placeLens(page)
  await expect(page.getByRole('button', { name: 'Enter the portal', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Turn Pattern lens left', exact: true }).click()
  await expect(page.locator('.portal-keeper')).toHaveAttribute('data-phase', 'awake')
  await page.getByRole('button', { name: 'Enter the portal', exact: true }).click()
  await expect(page.locator('.portal-keeper')).toHaveAttribute('data-phase', 'arrived')
  await expect(page.getByRole('heading', { name: /Some worlds just need/ })).toBeVisible()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  await expect(page.locator('.portal-keeper')).toHaveAttribute('data-phase', 'awake')
  await page.getByRole('button', { name: 'Turn Pattern lens right', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Enter the portal', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Reset', exact: true }).click()
  await page.getByRole('button', { name: 'Undo', exact: true }).click()
  const saved = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).state, saveKey)
  expect(saved).toMatchObject({ mirrorA: 6, mirrorB: 6, lensPlaced: true, lensStep: 0 })
  await page.getByRole('button', { name: 'Pattern lens The final piece', exact: true }).click()
  await page.getByRole('button', { name: 'Turn Pattern lens left', exact: true }).click()
  await page.getByRole('button', { name: 'Enter the portal', exact: true }).click()
  await page.reload()
  await expect(page.locator('.portal-keeper')).toHaveAttribute('data-phase', 'arrived')
  expect(errors).toEqual([])
})

test('phone layout, keyboard controls and reduced motion retain complete play', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(route)
  const turn = page.getByRole('button', { name: 'Turn Mirror A right', exact: true })
  await expect(turn).toBeEnabled()
  await turn.focus()
  await expect
    .poll(async () =>
      turn.evaluate((element) => {
        const rect = element.getBoundingClientRect()
        return element.contains(
          document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        )
      })
    )
    .toBe(true)
  for (let i = 0; i < 4; i++) await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Mirror B', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Turn Mirror B left', exact: true }).focus()
  for (let i = 0; i < 2; i++) await page.keyboard.press('Space')
  await page.getByRole('button', { name: 'Pattern lens', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Place the lens', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.getByRole('button', { name: 'Turn Pattern lens left', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Enter the portal', exact: true })).toBeEnabled()
  const layout = await page.evaluate(() => {
    const stage = document.querySelector('.keeper-stage')!.getBoundingClientRect()
    const controls = document.querySelector('.keeper-instrument-controls')!.getBoundingClientRect()
    return {
      overflow: document.documentElement.scrollWidth > innerWidth,
      stageBottom: stage.bottom,
      controlsTop: controls.top,
    }
  })
  expect(layout.overflow).toBe(false)
  expect(layout.controlsTop).toBeGreaterThanOrEqual(layout.stageBottom)
  await page.getByRole('button', { name: 'Enter the portal', exact: true }).focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.portal-keeper')).toHaveAttribute('data-phase', 'arrived')
  await expect
    .poll(async () =>
      page.locator('.keeper-completion h2').evaluate((element) => {
        const rect = element.getBoundingClientRect()
        return element.contains(
          document.elementFromPoint(rect.left + rect.width / 2, rect.top + rect.height / 2)
        )
      })
    )
    .toBe(true)
  await page.setViewportSize({ width: 320, height: 740 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})

test('unavailable WebGL uses a playable diagram; corrupt progress is recoverable', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      kind: string,
      ...args: unknown[]
    ) {
      if (kind === 'webgl' || kind === 'webgl2' || kind === 'experimental-webgl') return null
      return Reflect.apply(original, this, [kind, ...args])
    } as typeof original
  })
  await page.goto(route)
  await expect(page.getByText('3D is unavailable. The flat puzzle still works.')).toBeVisible()
  await expect(page.locator('.keeper-diagram')).toBeVisible()
  await routeLight(page)
  await placeLens(page)
  await page.getByRole('button', { name: 'Turn Pattern lens left', exact: true }).click()
  await page.getByRole('button', { name: 'Enter the portal', exact: true }).click()
  await expect(page.locator('.keeper-garden-diagram')).toBeVisible()
  await page.locator('.keeper-room-map button').nth(1).click()
  await expect(page.locator('.keeper-chamber-field')).toBeVisible()
  await page.locator('.chamber-tap').nth(3).click()
  await expect(page.locator('.keeper-table-score')).toContainText('Turns 1')
  await page.locator('.keeper-room-map button').first().click()
  await page.evaluate(
    (key) => localStorage.setItem(key, '{"version":1,"state":{"entered":true}}'),
    saveKey
  )
  await page.reload()
  await expect(page.locator('.keeper-state')).toContainText('could not be opened')
  await expect(page.locator('.portal-keeper')).toHaveAttribute('data-phase', 'sleeping')
})

test('an existing observatory save continues through all five clockwork tables', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const solved = { mirrorA: 6, mirrorB: 6, lensStep: 3, lensPlaced: true, entered: true }
  await page.addInitScript(
    ({ key, state }) => {
      if (window === window.top && !localStorage.getItem(key))
        localStorage.setItem(key, JSON.stringify({ version: 1, state }))
    },
    { key: saveKey, state: solved }
  )
  await page.goto(route)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const dials = page.locator('.chamber-tap')
  await button('Enter the Glasshouse').click()
  await expect(button('Enter the portal')).toBeDisabled()
  await button('Hint').click()
  await button('More help').click()
  await button('Show a turn').click()
  await expect(page.locator('#chamber-hint')).toContainText('Tap mirror D once.')
  await expect(dials.nth(3)).toBeVisible()
  await dials.nth(3).press('Enter')
  await button('Reset').click()
  await button('Undo').click()
  await page.reload()
  await expect(page.locator('.keeper-table-score')).toContainText('Turns 1')
  const moves = ['ABBCEE', 'CAABDDEFF', 'GFFDECCBBAA', 'GIHHFBCCDDEAA', 'EAABCCDFHHJIIGGKK']
  for (const [i, sequence] of moves.entries()) {
    if (i === 3) await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('.chamber-model[data-ready] canvas')).toBeVisible()
    await expect(button('Enter the portal')).toBeDisabled()
    for (const id of sequence) {
      const dial = dials.nth(id.charCodeAt(0) - 65)
      if (i === 3) await dial.press('Space')
      else await dial.click()
    }
    await expect(page.locator('.keeper-table')).toHaveAttribute('data-phase', 'awake')
    await button('Enter the portal').click()
    await expect(page.locator('.keeper-arrival')).toContainText('A perfect route')
    await expect(page.locator('.chamber-model[data-open="true"] canvas')).toBeVisible()
    if (i < moves.length - 1) await page.locator('.keeper-arrival button').click()
  }
  await expect(page.getByRole('heading', { name: 'Six doors open.' })).toBeVisible()
  await expect(page.locator('.keeper-room-map [data-complete="true"]')).toHaveCount(6)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Six doors open.' })).toBeVisible()
  await button('Replay').click()
  await expect(page.locator('.keeper-table-score')).toContainText('Best 17')
  await expect(button('Enter the portal')).toBeDisabled()
  await button('Undo').click()
  await expect(page.getByRole('heading', { name: 'Six doors open.' })).toBeVisible()
  await page.setViewportSize({ width: 320, height: 740 })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.locator('.keeper-room-map button').first().click()
  await expect(page.locator('.portal-keeper')).toHaveAttribute('data-phase', 'arrived')
  expect(
    await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).state, saveKey)
  ).toEqual(solved)
})

test('view changes preserve the dial state, undo history, hints and room preference', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(route)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const map = page.locator('.keeper-room-map button')
  await map.nth(1).click()
  const d = page.locator('.chamber-tap').nth(3)
  await button('Hint').click()
  await expect(d).toBeVisible()
  await d.press('Space')
  await expect(d).toHaveAccessibleName('Turn mirror D, rising diagonal.')
  await button('Flat view').click()
  await expect(page.locator('.keeper-chamber-field')).toBeVisible()
  await expect(d).toHaveAccessibleName('Turn mirror D, rising diagonal.')
  await expect(page.locator('#chamber-hint')).toBeVisible()
  await d.click()
  await button('3D room').click()
  await expect(page.locator('.chamber-model[data-ready]')).toBeVisible()
  await expect(d).toHaveAccessibleName('Turn mirror D, falling diagonal.')
  await button('Undo').click()
  await expect(d).toHaveAccessibleName('Turn mirror D, rising diagonal.')
  await button('Flat view').click()
  await map.nth(2).click()
  await expect(page.locator('.keeper-chamber-field')).toBeVisible()
  await map.first().click()
  await expect(page.locator('.keeper-diagram')).toBeVisible()
  await button('3D room').click()
  await map.nth(1).click()
  await expect(page.locator('.chamber-model[data-ready]')).toBeVisible()
  await expect(d).toHaveAccessibleName('Turn mirror D, rising diagonal.')
})

test('touch controls follow the camera and a lost context preserves play', async ({
  browser,
  baseURL,
}) => {
  const phone = await browser.newPage({
    baseURL,
    hasTouch: true,
    viewport: { width: 360, height: 800 },
    reducedMotion: 'reduce',
  })
  try {
    await phone.addInitScript(() => {
      if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
    })
    await phone.goto(route)
    await phone.locator('.keeper-room-map button').last().tap()
    const model = phone.locator('.chamber-model[data-ready]')
    const a = model.locator('.chamber-tap').first()
    await expect(a).toBeVisible()
    const initial = await a.evaluate((node) => node.getBoundingClientRect().x)
    await phone.getByRole('button', { name: 'Turn view', exact: true }).tap()
    await expect
      .poll(() => a.evaluate((node) => node.getBoundingClientRect().x))
      .toBeLessThan(initial - 4)
    for (const dial of await model.locator('.chamber-tap').all()) {
      await dial.tap()
    }
    const score = phone.locator('.keeper-table-score')
    await expect(score).toContainText('Turns 11')
    await model.locator('canvas').evaluate((node) => {
      const gl = (node as HTMLCanvasElement).getContext('webgl2')!
      gl.getExtension('WEBGL_lose_context')!.loseContext()
    })
    await expect(phone.locator('.keeper-chamber-field')).toBeVisible()
    await expect(score).toContainText('Turns 11')
    await phone.locator('.chamber-tap').first().tap()
    await expect(score).toContainText('Turns 12')
  } finally {
    await phone.close()
  }
})
