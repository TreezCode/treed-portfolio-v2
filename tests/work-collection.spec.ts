import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('treez-analytics-consent:v1', 'declined'))
})

test('Back from a featured project restores the homepage and its selected work', async ({
  page,
}) => {
  await page.goto('/')
  const homeTitle = await page.title()
  await page.getByRole('link', { name: 'Explore my work' }).click()
  await expect(page).toHaveURL(/\/#work$/)
  const project = page.getByRole('link', { name: 'Try the privacy demo' })
  await expect(project).toBeInViewport()
  await project.click()
  await expect(page).toHaveURL(/\/work\/presentsphere#interactive-example$/)
  await expect(page.locator('#interactive-example')).toBeInViewport()
  await page.goBack()
  await expect(page).toHaveURL(/\/#work$/)
  await expect(page).toHaveTitle(homeTitle)
  await expect(page.getByRole('heading', { name: 'Selected work' })).toBeInViewport()
  await expect(project).toBeInViewport()
  await page.getByRole('link', { name: /All \d+ projects/ }).click()
  await expect(page.locator('.folio-project-grid article')).toHaveCount(12)
  await page.goBack()
  await expect(page).toHaveURL(/\/#work$/)
  await expect(page).toHaveTitle(homeTitle)
  await expect(page.getByRole('heading', { name: 'Selected work' })).toBeInViewport()
})

test('Back restores the project and filters, including after a shared list reload', async ({
  page,
}) => {
  await page.goto('/work')
  const tools = page.getByRole('button', { name: /Tools & systems/ })
  const search = page.getByRole('searchbox')
  const project = page.getByRole('link', { name: 'Local Second Brain' })
  await tools.click()
  await search.fill('local brain')
  await page.getByRole('button', { name: 'List view' }).click()
  await expect(page).toHaveURL(/\/work#category=tools&q=local\+brain&view=list$/)
  await page.reload()
  await expect(page.locator('.folio-project-list article')).toHaveCount(1)
  await project.press('Enter')
  await expect(page).toHaveURL(/\/work\/local-knowledge-base$/)
  await page.goBack()
  await expect(project).toBeFocused()
  await expect(project).toBeInViewport()
  await expect(tools).toHaveAttribute('aria-pressed', 'true')
  await expect(search).toHaveValue('local brain')
  await expect(page.locator('.folio-project-list article')).toHaveCount(1)
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(search).toBeFocused()
  await expect(page.locator('.folio-project-list article')).toHaveCount(2)
  await page
    .getByRole('navigation', { name: 'Main navigation' })
    .getByRole('link', { name: 'Work' })
    .click()
  await expect(page.locator('.folio-project-grid article')).toHaveCount(12)
})

test('Featured work shows the effect of each decision before opening the full project', async ({
  page,
}) => {
  await page.goto('/#work')
  for (const [name, result] of [
    ['Reveal the idea', 'gift idea stays private'],
    ['Wake the room', 'open a portal'],
    ['Inspect the roof', 'exposed underlayment'],
  ]) {
    const button = page.getByRole('button', { name })
    const id = await button.getAttribute('aria-controls')
    await button.click()
    await expect(page.locator('#' + id)).toContainText(result)
    await expect(page).toHaveURL(/\/#work$/)
  }
  await page.getByRole('link', { name: 'See the Roof Record' }).click()
  await expect(page.locator('#roof-result')).toContainText('between the rafters')
  await page.getByRole('button', { name: 'After the fix' }).click()
  await expect(page.locator('#roof-result')).toContainText('outdoors')
  await page.goBack()
  await expect(page.getByRole('heading', { name: 'Ascension Roofing' })).toBeInViewport()
})

test('The privacy demo keeps the recipient separate from collaborators', async ({ page }) => {
  await page.goto('/work/presentsphere#interactive-example')
  const demo = page.locator('#sharing-result')
  await expect(demo.getByText('Stargazing', { exact: true })).toHaveCount(2)
  await page.getByRole('button', { name: 'Private idea' }).click()
  await expect(demo.getByText('Gift hidden')).toBeInViewport()
  await expect(demo.locator('li[data-visible=true]')).toHaveCount(1)
  // The last row of controls can be visible before either result is.
  const plan = page.getByRole('button', { name: 'Gift plan' })
  await plan.evaluate((button) => button.scrollIntoView({ block: 'end', behavior: 'instant' }))
  await expect(demo.getByText('Gift hidden')).not.toBeInViewport()
  await plan.click()
  await expect(demo.getByText('Gift hidden')).toBeInViewport()
  await expect(demo.locator('li[data-visible=true]')).toHaveCount(2)
  await expect(demo.locator('li[data-visible=false]')).toContainText('Adult recipient')
  await page.getByRole('button', { name: 'Profile', exact: true }).click()
  await expect(demo.locator('li[data-visible=true]')).toHaveCount(3)
})

test('Selected work returns to the same card after following a section link', async ({ page }) => {
  await page.goto('/work#category=web')
  const project = page.getByRole('link', { name: 'PresentSphere' })
  await expect(page.locator('.folio-project-grid article')).toHaveCount(6)
  await project.click()
  await page.locator('.folio-case-nav a').last().click()
  await expect(page).toHaveURL(/\/work\/presentsphere#.+/)
  await page.getByRole('link', { name: 'Selected work' }).click()
  await expect(page).toHaveURL(/\/work#category=web$/)
  await expect(project).toBeFocused()
  await expect(project).toBeInViewport()
})

test('A deep case returns to the same reading position. Direct visits start fresh.', async ({
  page,
}) => {
  await page.goto('/work#category=creative')
  await expect(page.locator('.folio-project-grid article')).toHaveCount(4)
  const project = page.getByRole('link', { name: 'Rift Riders' })
  await project.evaluate((link) => link.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const top = await page.evaluate(() => window.scrollY)
  await project.click()
  const back = page.getByRole('link', { name: 'Selected work' })
  await back.click()
  await expect(project).toBeFocused()
  await expect
    .poll(async () => Math.abs((await page.evaluate(() => window.scrollY)) - top))
    .toBeLessThan(3)
  await page.goto('/work/portal-keeper')
  await back.click()
  await expect(page).toHaveURL(/\/work$/)
  await expect(page.locator('.folio-project-grid article')).toHaveCount(12)
})
