import { chromium } from 'playwright'
import sharp from 'sharp'

// Render the actual game at rest. Run against a local preview with PORTFOLIO_URL.
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 1360, height: 900 },
    reducedMotion: 'reduce',
  })
  await page.addInitScript(() => localStorage.setItem('treez-analytics-consent:v1', 'declined'))
  await page.goto((process.env.PORTFOLIO_URL || 'http://127.0.0.1:3113') + '/play/wickwing')
  const stage = page.getByRole('region', { name: 'Wickwing flight' })
  await page.waitForFunction(() => document.querySelector('canvas')?.width > 500)
  await page.evaluate(async () => {
    const scene = new Image()
    scene.src = '/portfolio/wickwing/scenery-wood.webp'
    await scene.decode()
    await document.fonts.ready
  })
  await page.addStyleTag({
    content: `
  [aria-label="Wickwing flight"]{width:1200px!important;height:630px!important;outline:none!important;border-radius:0!important}
  [aria-label="Wickwing flight"] :is(button,[role="group"]), nextjs-portal{display:none!important}
  [aria-label="Wickwing flight"] canvas+div{top:49%;left:6%}
  [aria-label="Wickwing flight"] canvas+div p{font-size:28px}
  [aria-label="Wickwing flight"] canvas+div>div{font-size:19px}
  [aria-label="Wickwing flight"] canvas+div h2{font-size:115px}
  [aria-label="Wickwing flight"]:after{content:'buildwithtreez.com';position:absolute;left:6%;bottom:42px;color:#ffdf96;font-size:24px}
 `,
  })
  await page.waitForFunction(() => document.querySelector('canvas')?.width === 1200)
  const path = 'public/portfolio/wickwing/'
  await sharp(await stage.screenshot())
    .png({ compressionLevel: 9 })
    .toFile(path + 'cover.png')
  await page.addStyleTag({
    content: `
   [aria-label="Wickwing flight"]:after,[aria-label="Wickwing flight"] canvas+div {display:none!important}
   [aria-label="Wickwing flight"] canvas{transform:translate(-21.5%, 4.5%) scale(1.19);transform-origin:71.5% 45.5%}
   [aria-label="Wickwing flight"] canvas:before{display:none}
   [aria-label="Wickwing flight"]>div:before{opacity:.32}
 `,
  })
  await sharp(await stage.screenshot())
    .resize(900, 600)
    .webp({ quality: 89 })
    .toFile(path + 'flight.webp')
} finally {
  await browser.close()
}
