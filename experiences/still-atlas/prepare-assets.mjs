// From the repository root, after refreshing the twelve project stills:
// PORTFOLIO_URL=http://127.0.0.1:3113 node experiences/still-atlas/prepare-assets.mjs
import { readFile, writeFile } from 'node:fs/promises'
import { chromium } from '@playwright/test'
import sharp from 'sharp'

const base = new URL(process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:3113')
if (!['localhost', '127.0.0.1'].includes(base.hostname)) throw Error('Use the local portfolio')
const assets = 'public/playground/still-atlas/assets'
const html = 'experiences/still-atlas/index.html'

// Paint each 4:3 still into the inline opening sheet before the full image decodes.
async function openingSheet() {
  const document = await readFile(html, 'utf8')
  const ids = Array.from(
    document.matchAll(/class="project-tile"[^>]*data-id="(\d+)"/g),
    (x) => x[1]
  )
  if (new Set(ids).size !== 12 || ids.length !== 12) throw Error('Expected twelve gallery tiles')
  const tiles = await Promise.all(
    ids.map(async (id, i) => ({
      input: await sharp(`${assets}/stills/${id}.webp`).resize(64, 48).png().toBuffer(),
      left: (i % 4) * 64,
      top: Math.floor(i / 4) * 48,
    }))
  )
  const sheet = await sharp({
    create: { width: 256, height: 144, channels: 3, background: '#041219' },
  })
    .composite(tiles)
    .webp({ quality: 73, effort: 6 })
    .toBuffer()
  const pattern = /--preview-sheet:url\('data:image\/webp;base64,[a-zA-Z0-9+/=]+'\)/
  if (!pattern.test(document)) throw Error('Missing gallery preview sheet')
  return document.replace(
    pattern,
    "--preview-sheet:url('data:image/webp;base64," + sheet.toString('base64') + "')"
  )
}

// Frame the real, stationary sphere beside the wordmark and title.
async function shareImage() {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 1200, height: 630 },
      reducedMotion: 'no-preference',
    })
    await page.addInitScript(() => sessionStorage.setItem('still-atlas-auto-orbit', 'off'))
    await page.goto(new URL('/playground/still-atlas', base).href, { waitUntil: 'networkidle' })
    await page.locator('body.ready[data-view=sphere]').waitFor({ timeout: 6000 })
    await page.addStyleTag({
      content: `
      body.ready .mast { position: fixed; left: 0; top: 36px; border: none; }
      .brand { font-size: 27px; gap: 14px; }
      .brand svg { width: 51px; height: 51px; }
      .back-link, .ready .switch.enhanced, .ready .foot.enhanced { display: none; }
      #gallery { display: flex; flex-direction: row !important; align-items: stretch; }
      #stage { margin-left: -20px; mask-image: linear-gradient(to right, transparent, #000 12%); }
      .intro { width: 425px; flex: none; padding: 42px 0 0 50px; z-index: 2; }
      .intro h1 { font-size: 116px; line-height: .97; }
      .intro em { display: inline-block; }
      .intro p { width: 270px; font-size: 26px; line-height: 1.3; margin-top: 32px; }
    `,
    })
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all(
        [...document.querySelectorAll('.project-tile img')].map((img) => img.decode())
      )
    })
    // The final tile arrives after 1,002 ms. The idle orbit is disabled for this capture.
    await page.waitForTimeout(1250)
    return await page.screenshot({ type: 'jpeg', quality: 94 })
  } finally {
    await browser.close()
  }
}

const [nextHtml, card] = await Promise.all([openingSheet(), shareImage()])
await writeFile(html, nextHtml)
await writeFile(`${assets}/still-atlas-share.jpg`, card)
console.log('Updated the Still Atlas opening thumbnails and 1200 × 630 share card.')
