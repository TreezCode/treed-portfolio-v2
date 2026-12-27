import { test, expect } from '@playwright/test'

const hub = '/playground'
const bench = '/playground/geometry-bench'
const game = '/play/portal-keeper'
const story = '/work/portal-keeper'
const afterHours = '#bench=v1.orbit.7.4.72.37.36.271828.cosmic'

test('page spacing survives shared typography and production CSS ordering', async ({ page }) => {
  await page.addInitScript(() => {
    if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const checkLayout = async (path: string, margins: Record<string, number>) => {
    await page.goto(path)
    await page.evaluate(() => document.fonts.ready)
    for (const width of [390, 660, 786, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      for (const [selector, minimum] of Object.entries(margins)) {
        const spaces = await page.locator(selector).evaluateAll((elements) =>
          elements.map((e) => {
            // Featured titles now have their own link beneath the interactive image.
            const before = (e.closest('#work article > a') ?? e).previousElementSibling!
            return e.getBoundingClientRect().top - before.getBoundingClientRect().bottom
          })
        )
        const message = path + ' at ' + width + 'px, ' + selector
        expect(spaces.length, message).toBeGreaterThan(0)
        expect(Math.min(...spaces), message).toBeGreaterThanOrEqual(minimum)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width
      )
    }
  }
  await checkLayout('/', {
    '#folio-title + p': 19,
    '#folio-title + p + div': 19,
    '#work article h3': 19,
    '[aria-labelledby="worlds-title"] h3': 11,
    '#home-about-title + p': 20,
  })
  await checkLayout('/articles', { 'main article h2': 10, 'main article h2 + p': 10 })
  await checkLayout('/articles/portfolio-redesign-with-astra', {
    'article p + p': 14,
    'article p + h2': 32,
  })
  await checkLayout(hub, { '.playground-story h2 + p': 17 })
})

test('Astra story compares real screens and links the interactive swarm to the print tutorial', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const path = '/articles/portfolio-redesign-with-astra'
  await page.goto(path + '?utm_source=facebook&utm_medium=social&utm_campaign=astra_portfolio')
  const canonical = 'https://buildwithtreez.com' + path
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', canonical)
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical)
  await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'article')
  const card = 'https://buildwithtreez.com/portfolio/2026' + path + '/cover.png'
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', card)
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', card)
  const comparison = page.getByRole('figure', { name: 'Portfolio before and after' })
  const slider = comparison.getByRole('slider')
  const button = (name: string) => comparison.getByRole('button', { name, exact: true })
  await button('After').click()
  await expect(slider).toHaveValue('0')
  await slider.press('End')
  await expect(button('Before')).toHaveAttribute('aria-pressed', 'true')
  await button('Split').click()
  await slider.press('ArrowLeft')
  await expect(slider).toHaveValue('49')
  for (const [name, href] of [
    ['Playground', hub],
    ['Still Atlas', hub + '/still-atlas'],
    ['Geometry Bench', bench],
    ['Portal Keeper', game],
    ['Home', '/'],
  ]) {
    await button(name).click()
    await expect(comparison.getByRole('link')).toHaveAttribute('href', href)
    await expect(slider).toHaveValue('49')
    await expect
      .poll(() =>
        comparison
          .locator('img')
          .evaluateAll((images: HTMLImageElement[]) => images.map((img) => img.naturalWidth))
      )
      .toEqual([1440, 1440])
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  await expect(button('After')).toHaveAttribute('aria-pressed', 'true')
  await comparison.getByRole('combobox').selectOption('atlas')
  await expect(slider).toHaveAccessibleName('Compare Still Atlas before and after')
  await expect
    .poll(() =>
      comparison
        .locator('img')
        .evaluateAll((images: HTMLImageElement[]) => images.map((img) => img.naturalWidth))
    )
    .toEqual([390, 390])
  await page.getByRole('button', { name: 'Gather fireflies' }).click()
  await expect(page.getByRole('link', { name: 'How symmetry works' }).first()).toHaveAttribute(
    'href',
    '/articles/radial-symmetry'
  )
  await expect(page.getByRole('button', { name: 'Release fireflies' })).toBeVisible()
})

test('the treehouse leads to a printable pattern that opens intact in Geometry Bench', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  const gather = page.getByRole('button', { name: 'Gather fireflies' })
  const tutorial = page.getByRole('link', { name: 'How symmetry works' })
  await expect(gather).toBeVisible()
  const decline = page.getByRole('button', { name: 'No analytics', exact: true })
  if (await decline.isVisible()) await decline.click()
  await gather.press('Enter')
  await expect(tutorial).toBeVisible()
  await page.getByRole('button', { name: 'Release fireflies' }).press('Enter')
  await expect(tutorial).toHaveCount(0)
  await gather.press('Enter')
  await tutorial.click()
  await expect(page).toHaveURL((url) => url.pathname === '/articles/radial-symmetry')

  await page.locator('#bloom-symmetry').press('End')
  await page.locator('#bloom-twist').press('Home')
  const greenPrint = await page.getByRole('link', { name: 'Save SVG print' }).getAttribute('href')
  expect(decodeURIComponent(greenPrint!)).toContain('Lichen')
  const saved = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Save SVG print' }).click()
  expect((await saved).suggestedFilename()).toBe('bloom-12-fold--90deg.svg')
  await page.getByRole('link', { name: 'Open in Geometry Bench' }).click()
  await expect(page).toHaveURL((url) => url.pathname === bench && url.hash.startsWith('#bench='))
  await expect(page.locator('#bench-symmetry')).toHaveValue('12')
  await expect(page.locator('#bench-twist')).toHaveValue('-90')
  await expect(page.getByRole('button', { name: 'Lichen', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await expect(page.locator('.bench-poster img')).toHaveAttribute('src', greenPrint!)
})

test('the Starlight print stays in sync with edits and the original palette is still available', async ({
  page,
}) => {
  await page.addInitScript(() => {
    if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
  })
  await page.goto(bench)
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(button('Starlight')).toHaveAttribute('aria-pressed', 'true')
  await button('Flat print').click()
  await expect(button('Flat print')).toHaveAttribute('aria-pressed', 'true')
  const img = page.locator('.bench-poster img')
  const poster = await img.getAttribute('src')
  expect(decodeURIComponent(poster!)).toContain('Starlight')
  await page.locator('#bench-symmetry').press('End')
  await expect(img).not.toHaveAttribute('src', poster!)
  await button('Lichen').click()
  await expect(img).toHaveAttribute('src', /Lichen/)
  await button('3D view').click()
  await expect(button('3D view')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('#bench-symmetry')).toHaveValue('12')
})

test('previews are links that work on the first tap with motion reduced', async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    reducedMotion: 'reduce',
  })
  try {
    await page.addInitScript(() => {
      if (window === window.top) localStorage.setItem('treez-analytics-consent:v1', 'declined')
    })
    for (const path of ['/play/wickwing', bench, game, hub + '/still-atlas']) {
      await page.goto(hub)
      const preview = page.locator(`.playground-preview[href="${path}"]`)
      await preview.scrollIntoViewIfNeeded()
      await expect(preview).not.toHaveAttribute('data-playing')
      await preview.tap()
      await expect(page).toHaveURL((url) => url.pathname === path)
    }
    await page.locator('.mast .back-link').tap()
    await expect(page).toHaveURL((url) => url.pathname === hub)
  } finally {
    await page.close()
  }
})

test('hub offers all four experiences; dedicated bench keeps its canonical and explanatory anchor', async ({
  page,
}) => {
  await page.goto(hub, { waitUntil: 'networkidle' })
  await expect(page.getByRole('link', { name: 'Play Wickwing' })).toHaveAttribute(
    'href',
    '/play/wickwing'
  )
  await expect(page.locator(`a[href="${bench}"]`).first()).toBeVisible()
  await expect(page.locator(`a[href="${game}"]`).first()).toBeVisible()
  const atlas = page
    .locator('article')
    .filter({ has: page.getByRole('heading', { name: 'Still Atlas.' }) })
  for (const name of ['Open Still Atlas', 'Explore the gallery']) {
    await expect(atlas.getByRole('link', { name, exact: true })).toHaveAttribute(
      'href',
      '/playground/still-atlas'
    )
  }
  await expect(page.locator('canvas')).toHaveCount(0)

  await page.locator(`a[href="${bench}"]`).first().click()
  await expect(page).toHaveURL((url) => url.pathname === bench)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Geometry')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /\/playground\/geometry-bench$/
  )
  await page.getByRole('link', { name: 'How it works', exact: true }).click()
  await expect(page).toHaveURL((url) => url.pathname === bench && url.hash === '#how-it-works')
  await expect(page.locator('#how-it-works')).toBeInViewport()
  await page.getByRole('link', { name: 'Back to the Playground', exact: true }).click()
  await expect(page).toHaveURL((url) => url.pathname === hub && url.hash === '')
  await page.reload({ waitUntil: 'networkidle' })
  await expect(page).toHaveURL((url) => url.pathname === hub && url.hash === '')
  await expect(page.locator('canvas')).toHaveCount(0)
})

test('the gallery card opens a first-party document and the project bookmark survives a reload', async ({
  page,
}) => {
  const gallery = '/playground/still-atlas'
  await page.goto(hub)
  await page.getByRole('link', { name: 'Explore the gallery', exact: true }).click()
  await expect(page).toHaveURL((url) => url.pathname === gallery && url.hash === '')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://buildwithtreez.com/playground/still-atlas'
  )
  await page.getByRole('button', { name: 'Grid', exact: true }).click()
  const tile = page.getByRole('button', { name: 'Open Fieldpost Press', exact: true })
  await tile.focus()
  await tile.press('Enter')
  await expect(page).toHaveURL(
    (url) => url.pathname === gallery && url.hash === '#project/fieldpost-press'
  )
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Fieldpost Press', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Close project', exact: true }).click()
  await expect(page).toHaveURL((url) => url.pathname === gallery && url.hash === '')
  await expect(tile).toBeFocused()
})

test('Atlas deep links follow the active project and can open the instrument', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto(`${hub}/still-atlas#project/portal-keeper`)
  const visit = page.locator('#detail-link')
  await expect(visit).toHaveAttribute('href', game)
  await page.keyboard.press('ArrowLeft')
  await expect(visit).toBeHidden()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('ArrowRight')
  await expect(visit).toHaveAttribute('href', bench)
  await visit.click()
  await expect(page).toHaveURL((url) => url.pathname === bench)
})

test('legacy recipe preserves query and settings, then copies the new route', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const query = '?from=old-share&theme=after-hours'
  await page.goto(`${hub}${query}${afterHours}`, { waitUntil: 'networkidle' })
  await expect(page).toHaveURL(
    (url) => url.pathname === bench && url.search === query && url.hash === afterHours
  )
  await expect(page.getByRole('button', { name: /^After Hours/ })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await expect(page.getByRole('combobox', { name: 'Form', exact: true })).toHaveValue('orbit')
  await expect(page.locator('#bench-symmetry')).toHaveValue('7')
  await expect(page.locator('#bench-layers')).toHaveValue('4')
  await expect(page.getByRole('button', { name: 'Cosmic', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await expect(page.locator('.bench-stage-caption')).toContainText('Seed 271828')
  await expect(page.locator('.bench-status')).toContainText('Shared recipe loaded')

  await page.getByRole('button', { name: 'Copy recipe link', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Link copied', exact: true })).toBeVisible()
  const copied = new URL(await page.evaluate(() => navigator.clipboard.readText()))
  expect(copied.pathname).toBe(bench)
  expect(copied.search).toBe(query)
  expect(copied.hash).toBe(afterHours)

  await page.getByRole('link', { name: 'Back to the Playground', exact: true }).click()
  await expect(page).toHaveURL((url) => url.pathname === hub && url.hash === '')
  await page.evaluate((hash) => {
    window.location.hash = hash
  }, afterHours)
  await expect(page).toHaveURL((url) => url.pathname === bench && url.hash === afterHours)
  await expect(page.getByRole('button', { name: /^After Hours/ })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await page.goBack({ waitUntil: 'networkidle' })
  await expect(page).toHaveURL((url) => url.pathname === hub && url.hash === '')
  await expect(page.locator('canvas')).toHaveCount(0)
})

test('invalid recipes retain recovery and legacy explanatory bookmarks still resolve', async ({
  page,
}) => {
  await page.goto(`${hub}?from=invalid#bench=v2.bad`, { waitUntil: 'networkidle' })
  await expect(page).toHaveURL(
    (url) =>
      url.pathname === bench && url.search === '?from=invalid' && url.hash === '#bench=v2.bad'
  )
  await expect(page.locator('.bench-status')).toContainText('That recipe could not be opened')
  await expect(page.getByRole('combobox', { name: 'Form', exact: true })).toHaveValue('bloom')

  await page.goto(`${hub}#how-it-works`, { waitUntil: 'networkidle' })
  await expect(page).toHaveURL((url) => url.pathname === bench && url.hash === '#how-it-works')
  await expect(page.locator('#how-it-works')).toBeInViewport()

  await page.goto(`${hub}#unrelated-bookmark`, { waitUntil: 'networkidle' })
  await expect(page).toHaveURL((url) => url.pathname === hub && url.hash === '#unrelated-bookmark')
  await expect(page.locator(`a[href="${bench}"]`).first()).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
})

test('clipboard denial exposes a selectable recipe on the new route', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator.clipboard, 'writeText', {
      configurable: true,
      value: async () => {
        throw new DOMException('Clipboard write denied for this check', 'NotAllowedError')
      },
    })
  })
  await page.goto(`${bench}${afterHours}`, { waitUntil: 'networkidle' })
  await expect(page.getByRole('button', { name: /^After Hours/ })).toHaveAttribute(
    'aria-pressed',
    'true'
  )
  await page.getByRole('button', { name: 'Copy recipe link', exact: true }).click()
  const fallback = page.getByRole('textbox', { name: 'Recipe link', exact: true })
  await expect(fallback).toBeVisible()
  const url = new URL(await fallback.inputValue())
  expect(url.pathname).toBe(bench)
  expect(url.hash).toBe(afterHours)
  await expect(page.locator('.bench-status')).toContainText('Copy this recipe link')
})

test('Portal Keeper story survives direct refresh and its light-path states match the puzzle', async ({
  page,
}) => {
  await page.goto(story, { waitUntil: 'networkidle' })
  await page.reload({ waitUntil: 'networkidle' })
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The Portal Keeper.')
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    /\/work\/portal-keeper$/
  )
  await expect(page.locator(`a[href="${game}"]`).first()).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)

  const demo = page.locator('.keeper-path-demo')
  const states = [
    {
      label: 'Misaligned',
      stage: 'misaligned',
      receiver: 'Waiting',
      pattern: 'Lens not placed',
      portal: 'Sleeping',
    },
    {
      label: 'Routed',
      stage: 'routed',
      receiver: 'Lit',
      pattern: 'Lens not placed',
      portal: 'Sleeping',
    },
    { label: 'Awake', stage: 'awake', receiver: 'Lit', pattern: 'Matched', portal: 'Awake' },
  ]
  for (const state of states) {
    const button = page.getByRole('button', { name: state.label, exact: true })
    await button.click()
    await expect(button).toHaveAttribute('aria-pressed', 'true')
    await expect(demo).toHaveAttribute('data-path-stage', state.stage)
    const values = demo.locator('.keeper-path-facts dd')
    await expect(values).toHaveText([state.receiver, state.pattern, state.portal])
  }
  await page.getByRole('button', { name: 'Misaligned', exact: true }).click()
  await expect(demo).toHaveAttribute('data-path-stage', 'misaligned')
  await expect(demo.locator('.keeper-path-facts dd')).toHaveText([
    'Waiting',
    'Lens not placed',
    'Sleeping',
  ])
})
