import { mkdir, readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import sharp from 'sharp'

const asset = async (name, type) =>
  'data:' + type + ';base64,' + (await readFile('public/' + name)).toString('base64')
const font = (name) => asset('playground/still-atlas/assets/fonts/' + name + '.woff2', 'font/woff2')
const [sky, tree, regular, italic, sans] = await Promise.all([
  asset('portfolio/nightsky.svg', 'image/svg+xml'),
  asset('portfolio/treehouse.webp', 'image/webp'),
  font('fraunces'),
  font('fraunces-italic'),
  font('archivo'),
])

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.setContent(`<!doctype html><meta charset="utf-8">
    <style>
      @font-face{font-family:fraunces;src:url("${regular}")}
      @font-face{font-family:fraunces;font-style:italic;src:url("${italic}")}
      @font-face{font-family:archivo;src:url("${sans}");font-weight:100 900}
      body{margin:0;background:#041219 url("${sky}") center/1340px;color:#faf4e5;
        font-family:archivo;overflow:hidden}
      img{position:absolute;right:-7px;top:-5px;width:640px;
        mask-image:linear-gradient(90deg,transparent,black 15%,black 94%,transparent),
          linear-gradient(transparent,black 6%,black 92%,transparent);mask-composite:intersect}
      canvas{position:absolute;inset:0}
      header,h1,footer{position:absolute;left:66px}
      header{top:53px;font:650 28px archivo;letter-spacing:-1.2px;
        display:flex;align-items:center;gap:13px}
      header svg{margin-left:-4px}
      h1{margin:0;top:143px;font:400 81px/1.015 fraunces;letter-spacing:-2.6px}
      em,b{color:#ffcf80}
      footer{bottom:54px;font-size:25px;color:#cedcda;letter-spacing:-.35px}
      footer span{color:#ffcf80;margin-inline:14px}
    </style>
    <img src="${tree}" alt="">
    <canvas width="1200" height="630"></canvas>
    <header>
      <svg viewBox="0 0 100 100" width="56" height="56" fill="none" stroke="#ffcf80" stroke-width="1.25">
        <circle cx="50" cy="50" r="43"/>
        ${[0, 60, 120, 180, 240, 300].map((deg) => '<circle cx="50" cy="29" r="21" transform="rotate(' + deg + ' 50 50)"/>').join('')}
        <path d="M50 8 86 71H14L50 8ZM50 92 14 29H86L50 92Z" stroke-width=".8"/>
      </svg>
      <div>buildwithtreez<b>.</b></div>
    </header>
    <h1>I gave Astra<br>my portfolio.<br><em>It gave me<br>fireflies.</em></h1>
    <footer>My redesign with GPT-6.3 Astra<span>✦</span>Joey Kubalak</footer>`)
  await page.evaluate(async () => {
    await document.fonts.ready
    const ctx = document.querySelector('canvas').getContext('2d')
    const fract = (x) => x - Math.floor(x)
    function glow(x, y, r) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      for (const [stop, color] of [
        [0, '#fffef0'],
        [0.08, '#ffffb9'],
        [0.14, '#ffd576b0'],
        [0.27, '#ffb83e47'],
        [1, '#feba3600'],
      ]) {
        g.addColorStop(stop, color)
      }
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, 2 * r, 2 * r)
    }
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 135; i++) {
      const t = i / 134
      const spread = (fract(Math.sin(i * 89) * 343.47) - 0.5) * (0.18 + Math.sin(Math.PI * t) ** 2)
      glow(
        366 + 380 * t + spread * 25,
        427 + Math.sin(t * 6.5) * 52 - 136 * t + spread * 96,
        2 + 16 * fract(i * 0.28459) ** 4
      )
    }
    for (let i = 0; i < 80; i++) {
      const a = i * 0.618034 * Math.PI * 2
      const r = 100 + fract(i * 0.47987) * 181
      glow(886 + r * Math.sin(a), 276 + r * 0.83 * Math.cos(a), 2 + 13 * fract(i * 0.447) ** 5)
    }
  })
  await sharp(await page.screenshot())
    .png({ compressionLevel: 9 })
    .toFile('public/portfolio/2026/articles/portfolio-redesign-with-astra/cover.png')

  // Use the same uncropped desktop captures as the interactive comparison.
  const folder = 'content/treehouse-2026-12-11/sharing/photos'
  await mkdir(folder, { recursive: true })
  await page.setViewportSize({ width: 1080, height: 1350 })
  const views = [
    ['home', 'The homepage'],
    ['playground', 'The Playground'],
    ['atlas', 'Still Atlas'],
    ['bench', 'The Geometry Bench'],
    ['keeper', 'The Portal Keeper'],
  ]
  for (const [index, [key, label]] of views.entries()) {
    const number = '0' + (index + 1)
    const screenshot = (variant) =>
      asset(
        'portfolio/2026/articles/portfolio-redesign-with-astra/' +
          key +
          '-' +
          variant +
          '-desktop.webp',
        'image/webp'
      )
    await page.setContent(`<!doctype html><meta charset="utf-8">
      <style>
        @font-face{font-family:fraunces;src:url("${regular}")}
        @font-face{font-family:fraunces;font-style:italic;src:url("${italic}")}
        @font-face{font-family:archivo;src:url("${sans}");font-weight:100 900}
        body{margin:0;background:radial-gradient(ellipse at 76% 72%,#0e3748,transparent 70%),
          #041219 url("${sky}") center/1640px;color:#faf4e5;font:400 27px archivo}
        main{width:904px;margin-left:113px}
        header, footer {display:flex;align-items:center;justify-content:space-between}
        header{height:115px}
        h1{font:400 62px fraunces;margin:0;letter-spacing:-1.7px}
        i,span{color:#ffcf80}
        header div{font-variant-numeric:tabular-nums;color:#b5c6c9}
        figure{margin:0;position:relative}
        figure+figure{margin-top:25px}
        img{display:block;width:904px;height:565px;outline:1px solid #ffffff42}
        figcaption{position:absolute;left:-65px;top:50%;color:#b5c6c9;
          translate:-50% -50%;rotate:-90deg;
          display:flex;gap:26px;align-items:center;font:italic 400 39px fraunces}
        figcaption:before,figcaption:after{content:'';height:1px;width:174px;background:currentColor;opacity:.4}
        figure+figure figcaption{color:#ffcf80}
        footer{height:80px;color:#d4dddc;letter-spacing:-.47px}
        footer span{margin-right:12px}
      </style>
      <main>
        <header><h1>${label}<i>.</i></h1><div><span>${number}</span>　/　05</div></header>
        <figure><img src="${await screenshot('before')}"><figcaption>Before</figcaption></figure>
        <figure><img src="${await screenshot('after')}"><figcaption>After</figcaption></figure>
        <footer><div><span>✦</span>My portfolio redesign with GPT-6.3 Astra</div>buildwithtreez.com</footer>
      </main>`)
    await page.evaluate(() => document.fonts.ready)
    await sharp(await page.screenshot())
      .jpeg({ quality: 94, chromaSubsampling: '4:4:4' })
      .toFile(folder + '/' + number + '-' + key + '.jpg')
  }
} finally {
  await browser.close()
}
