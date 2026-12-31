import { expect, test } from '@playwright/test'

test('archive links match the sitemap even without scripts', async ({ browser, baseURL }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL })
  await page.goto('/articles')
  await expect(page.getByRole('searchbox')).toBeHidden()
  const urls = await page
    .locator('main article h2 a')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href')))
  const sitemap = await (await page.request.get('/sitemap.xml')).text()
  const published = [...sitemap.matchAll(/<loc>([^<]+\/articles\/[^<]+)<\/loc>/g)].map(
    ([, url]) => new URL(url).pathname
  )
  expect(published.length).toBeGreaterThan(0)
  expect(urls).toEqual(published)
  await page.close()
})

test('search and topic survive reloading, opening a story and returning', async ({ page }) => {
  await page.goto('/articles')
  const search = page.getByRole('searchbox', { name: 'Search articles' })
  const topics = page.getByRole('combobox', { name: 'Filter by topic' })
  const link = page.locator('#article-radial-symmetry')
  const count = await page.locator('main article').count()
  await topics.selectOption('Creative coding')
  await search.fill('radial symmetry')
  await expect(page).toHaveURL(/#q=radial\+symmetry&topic=Creative\+coding$/)
  await page.reload()
  await expect(search).toHaveValue('radial symmetry')
  await expect(topics).toHaveValue('Creative coding')
  await link.press('Enter')
  await expect(page).toHaveURL(/\/articles\/radial-symmetry$/)
  await expect(
    page.getByRole('navigation', { name: 'Keep reading' }).getByRole('link')
  ).toHaveCount(2)
  await page.getByRole('link', { name: 'All articles', exact: true }).click()
  await expect(link).toBeFocused()
  await expect(link).toBeInViewport()
  await expect(search).toHaveValue('radial symmetry')
  await search.fill('nothing-found-0123456789')
  await expect(page.getByText('No matching articles')).toBeVisible()
  await page.getByRole('button', { name: 'Show all articles' }).click()
  await expect(search).toBeFocused()
  await expect(topics).toHaveValue('')
  await expect(page.locator('main article')).toHaveCount(count)
  await topics.selectOption('Robotics')
  await expect(page.locator('#article-ai-robot-practice-world')).toBeVisible()
  await expect(page.locator('#article-figure-400-robots-one-second')).toBeVisible()
  await page.getByRole('button', { name: 'Clear filters' }).click()
  await search.fill('1048576')
  await expect(page.locator('#article-ai-wedding-million-conversations')).toBeVisible()
})

test('Back restores a deep archive entry and a direct story opens a clean index', async ({
  page,
}) => {
  await page.goto('/articles')
  const link = page.locator('main article h2 a').last()
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page.getByRole('navigation', { name: 'Keep reading' })).toBeVisible()
  await page.goBack()
  await expect(link).toBeFocused()
  await expect(link).toBeInViewport()
  await page.goto('/articles/ai-firefly-effect')
  await page.locator('main header a[href="/articles"]').click()
  await expect(page).toHaveURL(/\/articles$/)
  await expect(page.getByRole('searchbox')).toHaveValue('')
})

test('closing preferences preserves the choice and restores focus', async ({ page }) => {
  await page.goto('/articles')
  const trigger = page.getByRole('button', { name: 'Analytics preferences', exact: true })
  const close = page.getByRole('button', { name: 'Close analytics preferences' })
  await trigger.click()
  await page.getByRole('button', { name: 'No analytics' }).click()
  await expect(trigger).toBeFocused()
  for (const action of ['keyboard', 'pointer']) {
    await trigger.click()
    await expect(close).toBeVisible()
    if (action === 'keyboard') await page.keyboard.press('Escape')
    else await close.click()
    await expect(close).toBeHidden()
    await expect(trigger).toBeFocused()
    expect(await page.evaluate(() => localStorage.getItem('treez-analytics-consent:v1'))).toBe(
      'declined'
    )
  }
})
