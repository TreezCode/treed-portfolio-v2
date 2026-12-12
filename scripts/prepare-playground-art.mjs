// Run against the local dev server, then run experiences/still-atlas/prepare-assets.mjs
// to refresh the gallery's embedded sheet and share card from the new stills.
import { chromium } from '@playwright/test'
import { readFile, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const base = new URL(process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:3113')
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('Use the local portfolio')
const stills = 'public/playground/still-atlas/assets/stills'
const art = 'public/portfolio'
const keeper = art + '/portal-keeper'
const tasks = process.argv.slice(2)
const selected = (task) => !tasks.length || tasks.includes(task)

const browser = await chromium.launch({ channel: 'chrome' })
async function open(path, state, deviceScaleFactor = 1) {
  const page = await browser.newPage({
    viewport: { width: 1640, height: 1480 },
    deviceScaleFactor,
    reducedMotion: 'reduce',
  })
  await page.addInitScript((save) => {
    localStorage.setItem('treez-analytics-consent:v1', 'declined')
    if (save)
      localStorage.setItem(
        'portal-keeper:observatory:v1',
        JSON.stringify({ version: 1, state: save })
      )
  }, state)
  await page.goto(new URL(path, base).href)
  await page.addStyleTag({ content: 'nextjs-portal { display: none }' })
  await page.evaluate(() => document.fonts.ready)
  return page
}

async function captureView(page, selector, width, height) {
  const locator = page.locator(selector)
  await locator.scrollIntoViewIfNeeded()
  // Let the Three.js camera refit to the requested aspect ratio after layout.
  await page.waitForFunction(
    ([selector, w, h]) => {
      const canvas = document.querySelector(selector + ' canvas')
      return canvas?.clientWidth === w && canvas.clientHeight === h && canvas.width >= w
    },
    [selector, width, height]
  )
  await page.waitForTimeout(1300)
  const capture = await locator.screenshot()
  const { channels } = await sharp(capture).stats()
  if (channels[0].max < 160 || channels[1].stdev < 5) throw Error('Empty scene')
  return capture
}

async function captureBench() {
  const page = await open('/playground/geometry-bench', null, 1.5)
  await page.addStyleTag({
    content: `
    .bench-stage { width:820px!important;height:750px!important }
    .bench-stage-actions, .bench-stage-caption { display:none!important }
    .bench-view { inset:70px auto auto 9px!important;width:800px!important;height:600px!important }
  `,
  })
  await page.locator('.bench-stage[data-renderer="webgl"]').waitFor()
  const capture = await captureView(page, '.bench-view', 800, 600)
  await sharp(capture)
    .webp({ quality: 94, effort: 6 })
    .toFile(stills + '/06.webp')
  const data = await page.locator('.bench-poster img').getAttribute('src')
  const svg = decodeURIComponent(data.slice(data.indexOf(',') + 1))
  if (!svg.includes('Starlight')) throw Error('Expected a Starlight print')
  await writeFile(art + '/geometry-bench-poster.svg', svg + '\n')
  await page.close()
}

async function captureGame(name, width, height, entered) {
  const state =
    name === 'observatory'
      ? null
      : { mirrorA: 6, mirrorB: 6, lensPlaced: true, lensStep: 3, entered }
  const page = await open('/play/portal-keeper', state)
  await page.addStyleTag({
    content: `
    .keeper-scene {width:${width}px!important;height:${height}px!important;margin:auto!important}
  `,
  })
  if (state)
    await page.locator(`.portal-keeper[data-phase="${entered ? 'arrived' : 'awake'}"]`).waitFor()
  const capture = await captureView(page, '.keeper-scene', width, height)
  if (width === 1200)
    await sharp(capture)
      .webp({ quality: 92, effort: 6 })
      .toFile(stills + '/05.webp')
  else
    await sharp(capture)
      .webp({ quality: 95, effort: 6 })
      .toFile(keeper + '/' + name + '-starlight.webp')
  await page.close()
}

async function captureCards() {
  // Lay out all twelve stills once, then animate individual windows on the sheet.
  const tiles = await Promise.all(
    Array.from({ length: 12 }, async (_, i) => ({
      input: await sharp(await readFile(stills + '/' + String(i + 1).padStart(2, '0') + '.webp'))
        .resize(256, 192)
        .png()
        .toBuffer(),
      left: 256 * (i % 4),
      top: 192 * Math.floor(i / 4),
    }))
  )
  await sharp({ create: { width: 1024, height: 576, channels: 3, background: '#041219' } })
    .composite(tiles)
    .webp({ quality: 87, effort: 6 })
    .toFile(art + '/atlas-tiles.webp')
  const page = await open('/playground')
  await page.addStyleTag({
    content: `
    .playground-experiences { display:block!important }
    .playground-preview { width:1200px!important; height:800px!important; border-radius:0!important; outline:0!important }
    .playground-experience { display:block!important }
  `,
  })
  await page.waitForFunction(() =>
    performance
      .getEntriesByType('resource')
      .some((r) => r.name.includes('atlas-tiles.webp') && r.responseEnd > 0)
  )
  for (const [selector, file] of [
    ['.playground-experience-atlas a', 'still-atlas-celestial'],
    ['.playground-preview-bench', 'geometry-bench'],
  ]) {
    const card = page.locator(selector).first()
    await card.scrollIntoViewIfNeeded()
    const screenshot = await card.screenshot()
    await sharp(screenshot)
      .webp({ quality: 91, effort: 6 })
      .toFile(art + '/' + file + '.webp')
  }
  await page.close()
}

try {
  if (selected('bench')) await captureBench()
  if (selected('keeper')) {
    for (const name of ['observatory', 'awake', 'garden'])
      await captureGame(name, 960, 641, name === 'garden')
    await captureGame('awake', 1200, 900, false)
  }
  if (selected('cards')) await captureCards()
} finally {
  await browser.close()
}
