import { chromium } from 'playwright'
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ path: 'experiences/midnight/ticket.js' })
  const uri = await page.evaluate(() => window.MidnightTicket.draw({ cover: true }).toDataURL())
  const pixels = Buffer.from(uri.split(',')[1], 'base64')
  await mkdir('public/portfolio/midnight', { recursive: true })
  const compressed = await sharp(pixels)
    .png({ palette: true, quality: 95, colours: 256 })
    .toBuffer()
  await writeFile('public/portfolio/midnight/cover.png', compressed)
} finally {
  await browser.close()
}
