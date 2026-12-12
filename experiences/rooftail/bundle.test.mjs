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

test('website music stays external and the offline cues match each encoded file', async () => {
  const web = await bundleRooftail()
  const offline = await bundleRooftail({ offline: true })
  const tracks = Array.from(web.matchAll(/\/portfolio\/rooftail\/[\w-]+\.mp3/g), (m) => m[0])
  assert.equal(new Set(tracks).size, 4)
  assert.doesNotMatch(web, /<audio|rel="preload"|data:audio\/mpeg;base64,[a-z0-9+/]{100}/i)
  assert.doesNotMatch(offline, /\/portfolio\/rooftail\/[\w-]+\.mp3/)
  for (const path of tracks) {
    const file = await readFile('public' + path)
    assert.ok(offline.includes('data:audio/mpeg;base64,' + file.toString('base64')))
  }
})
