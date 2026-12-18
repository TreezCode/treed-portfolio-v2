import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import './drive.js'
import './club.js'
import './ghost-tape.js'
import './pine-run.js'
import './afterburn.js'
import './crew-kit.js'
import './portable.js'
import { createKeeper } from './keeper-service/local.mjs'
import { bundleMidnight } from './bundle.mjs'

const slot = 'treehouse:midnight:drivers:v1:0'
const origin = 'http://127.0.0.1:4516'
const endpoint = 'http://127.0.0.1:4517'
const lap = (time, met = true) => ({ time, met })
const file = (profile) => ({
  game: PortableDriver.game,
  version: PortableDriver.format({ profile }),
  profile,
  night: {},
  afterburn: {},
  lumen: {},
  mastery: {},
  mill: {},
})
function garage() {
  const profile = { ...Club.defaultProfile(), round: 3, money: 12000 }
  assert.ok(Club.purchase(profile, 'tr33z'))
  assert.ok(Club.purchase(profile, 'kestrel'))
  assert.ok(Club.sign(profile, 'apex'))
  const earlier = structuredClone(profile)
  profile.legends = {
    version: 1,
    weeks: { 2971: [lap(6543), lap(6313), lap(7134)] },
    signatures: { tr33z: lap(6545), kestrel: lap(8240, false) },
  }
  profile.garage.tr33z.style = Club.appearance({ livery: 7 })
  profile.garage.kestrel.style = Club.appearance({ livery: 6 })
  return { earlier, profile }
}

async function rehearsal(t) {
  const service = createKeeper({ origin })
  t.after(() => service.close())
  const html = await bundleMidnight({
    music: 'off',
    keeper: { origin: endpoint, sitekey: 'local' },
  })
  const browser = await chromium.launch({ channel: 'chrome' })
  t.after(() => browser.close())
  const errors = [],
    writes = []
  t.after(() => assert.deepEqual(errors, []))
  async function open(phone = false) {
    const context = await browser.newContext(
      phone ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } : {}
    )
    const p = await context.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errors.push(e.message))
    await p.context().route('**/*', async (route) => {
      const req = route.request()
      if (req.url().split('#')[0] === origin + '/')
        return route.fulfill({ contentType: 'text/html', body: html })
      if (!req.url().startsWith(endpoint + '/v1/driver')) return route.abort()
      if (req.method() === 'PUT') {
        const { snapshot, replaceProject } = req.postDataJSON()
        writes.push([snapshot.version, !!replaceProject])
      }
      const res = await service.fetch(
        new Request(req.url(), {
          method: req.method(),
          headers: req.headers(),
          body: req.postDataBuffer(),
        })
      )
      await route.fulfill({
        status: res.status,
        headers: Object.fromEntries(res.headers),
        body: Buffer.from(await res.arrayBuffer()),
      })
    })
    return p
  }
  return { open, writes }
}
const stored = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k)), slot)
const snapshot = (p) => p.evaluate(() => DriverFiles.snapshot())
const setLocal = (p, profile, version = 5) =>
  p.evaluate(
    ({ slot, profile, version }) =>
      localStorage.setItem(slot, JSON.stringify({ version, profile })),
    { slot, profile, version }
  )

const action = (p, key) =>
  p
    .locator('#keeper [data-do="' + key + '"]')
    .first()
    .click()
const wait = (p, n) =>
  p
    .locator('.safeStamp')
    .filter({ hasText: 'Backup ' + n + ' ·' })
    .waitFor()
const replace = async (p) => {
  assert.equal(await p.isDisabled('#confirmRestore'), true)
  await p.check('#replaceCheck')
  await p.click('#confirmRestore')
}

export {
  action,
  file,
  garage,
  lap,
  origin,
  rehearsal,
  replace,
  setLocal,
  slot,
  snapshot,
  stored,
  wait,
}
