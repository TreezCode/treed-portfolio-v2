// Capture the same artwork and web fonts as the room without any game state or controls.
// Run against the local portfolio with PORTFOLIO_URL set to its origin.
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.goto(new URL('/arcade', process.env.PORTFOLIO_URL || 'http://localhost:3000').href)
  await page.evaluate(async () => {
    const cover = document.createElement('div')
    cover.style.cssText =
      'position:fixed;z-index:2147483647;inset:0;background:linear-gradient(to bottom,#0a0818f2,#151025ac 21%,#120d2500 58%),url("/portfolio/arcade/room.webp") center 42% /cover no-repeat; color:#fff4d2;display:flex;align-items:center;flex-direction:column;text-shadow:0 3px 16px #080716;'
    const studio = document.createElement('div')
    studio.textContent = '✦   BUILD WITH TREEZ   ✦'
    studio.style.cssText =
      'font:500 18px var(--font-geist-mono),monospace;letter-spacing:5px;margin-top:51px;color:#ffce81;white-space:pre'
    const title = document.createElement('div')
    title.style.cssText =
      'font:400 111px/1.13 var(--font-fraunces),serif;letter-spacing:-4px;margin-top:9px;'
    title.textContent = 'Treehouse '
    const word = document.createElement('em')
    word.style.color = '#ffca7b'
    word.textContent = 'Arcade'
    title.append(word)
    cover.append(studio, title)
    document.body.append(cover)
    const art = new Image()
    art.src = '/portfolio/arcade/room.webp'
    await art.decode()
    await document.fonts.ready
  })
  await page.screenshot({ path: 'public/portfolio/arcade/cover.png' })
} finally {
  await browser.close()
}
