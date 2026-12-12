import { chromium } from 'playwright'
import sharp from 'sharp'
import { bundleRooftail } from '../experiences/rooftail/bundle.mjs'

// Print the title artwork with the game's own compositor. No local server required.
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 2,
    reducedMotion: 'reduce',
  })
  await page.setContent(await bundleRooftail({ offline: true }))
  await page.addStyleTag({
    content: `
    #game{width:1200px}
    #frame{border-radius:0}
    #hud, #controls, #opening p, #opening .row, .extra,.utility,.mark span{display:none}
    #opening{top:31%;left:6%;width:52%}
    .mark{top:12%;font-size:18px}
    .chapter{font-size:25px;letter-spacing:.49em}
    #intro::after{content:"buildwithtreez.com";position:absolute;bottom:12%;left:6.6%;font-size:23px;color:#ffcd81;font-weight:bold}
  `,
  })
  await page.evaluate(async () => {
    await document.fonts.ready
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  })
  const destination = 'public/portfolio/rooftail/'
  await sharp(await page.screenshot())
    .resize(1200, 630)
    .png({ compressionLevel: 9 })
    .toFile(destination + 'cover.png')
  await page.addStyleTag({ content: '#intro{display:none}' })
  await sharp(await page.screenshot())
    .extract({ left: 970, top: 0, width: 1428, height: 1190 })
    .resize(900, 750)
    .webp({ quality: 91 })
    .toFile(destination + 'flight.webp')
} finally {
  await browser.close()
}
