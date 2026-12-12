import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { bundleRooftail } from './bundle.mjs'

test('The static route serves the self-contained game and its arcade links', async () => {
  const html = await bundleRooftail()
  assert.match(html, /<h1 aria-label="Rooftail: Afterlight">/)
  assert.match(html, /rel="canonical" href="https:\/\/buildwithtreez\.com\/play\/rooftail"/)
  assert.match(
    html,
    /property="og:image" content="https:\/\/buildwithtreez\.com\/portfolio\/rooftail\/cover\.png"/
  )
  assert.match(html, /name="twitter:card" content="summary_large_image"/)
  assert.match(html, /href="\/arcade" aria-label="Back to Treehouse Arcade"/)
  assert.match(html, /class="exit micro" href="\/arcade"/)
  assert.doesNotMatch(html, /<script src=|<link rel="stylesheet"|localhost|127\.0\.0\.1/)
  assert.ok(html.indexOf('global.RooftailGame =') < html.indexOf('root.Afterlight ='))
  const png = await readFile('public/portfolio/rooftail/cover.png')
  assert.equal(png.readUInt32BE(16), 1200)
  assert.equal(png.readUInt32BE(20), 630)
})

test('The offline build needs no hosted CSS, script or favicon', async () => {
  const html = await bundleRooftail({ offline: true })
  assert.doesNotMatch(html, /<script src=|<link rel="stylesheet"|href="\//)
  assert.match(html, /href="https:\/\/buildwithtreez\.com\/arcade"/)
})
