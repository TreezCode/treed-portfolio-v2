import test from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'
import { createKeeper } from './keeper-service/local.mjs'

// Every request stays in the test process. Neither the guest's key nor a
// complete profile should be printed if a test fails.
const game = 'http://127.0.0.1:4444'
const addr = game + '/v1/driver'
const storage = 'treehouse:midnight:drivers:v1:0'
const action = (page, id) =>
  page
    .locator('#keeper [data-do="' + id + '"]')
    .first()
    .click()
const issue = (p) => p.locator('#keeperError:not(:empty)').waitFor({ timeout: 3200 })
async function tabs(t) {
  const keeper = createKeeper({ origin: game })
  const browser = await chromium.launch({ channel: 'chrome' })
  const context = await browser.newContext({ serviceWorkers: 'block' })
  context.setDefaultTimeout(10000)
  const html = await bundleMidnight({ music: 'off', keeper: { origin: game, sitekey: 'local' } })
  const calls = []
  const errors = []
  t.after(async () => {
    await browser.close()
    keeper.close()
    assert.equal(errors.length, 0)
  })
  await context.route('**/*', async (route) => {
    const r = route.request()
    if (r.url() === game + '/') return route.fulfill({ contentType: 'text/html', body: html })
    if (!r.url().startsWith(addr)) return route.abort()
    const headers = await r.allHeaders()
    headers.origin = game
    calls.push(r.method())
    const res = await keeper.fetch(
      new Request(r.url(), { headers, method: r.method(), body: r.postData() })
    )
    await route.fulfill({
      status: res.status,
      headers: Object.fromEntries(res.headers),
      body: await res.text(),
    })
  })
  const open = async () => {
    const p = await context.newPage()
    p.on('pageerror', (e) => errors.push(e.name))
    await p.goto(game + '/#account')
    return p
  }
  const a = await open()
  await a.locator('[data-do=license]').waitFor()
  await a.evaluate((k) => {
    const profile = Club.defaultProfile()
    Club.purchase(profile, 'hammer')
    profile.identity = Club.identity(profile, { name: 'Ember', number: '33' })
    localStorage.setItem(k, JSON.stringify({ version: 1, profile }))
  }, storage)
  await a.reload()
  const create = async (p) => {
    await action(p, 'new')
    await p.check('#keeperSaved')
    await action(p, 'create')
    await p.locator('.safeStamp').waitFor()
  }
  await create(a)
  const b = await open()
  await b.locator('.safeStamp').waitFor()
  const relink = async () => {
    await action(b, 'unlink')
    await action(b, 'leave')
    await create(b)
  }
  return { a, b, relink, calls }
}

test('A pending deletion cannot erase the replacement account linked by a second tab', async (t) => {
  const { a, b, relink, calls } = await tabs(t)
  await action(a, 'delete')
  await relink()
  calls.length = 0
  await action(a, 'erase')
  await a.waitForFunction(() => !document.querySelector('#keeper').hasAttribute('aria-busy'))
  assert.equal(calls.includes('DELETE'), false)
  await issue(a)
  assert.equal(await b.evaluate(async () => (await GarageSync.read(0))?.base), 1)
  await b.reload()
  await b.locator('.safeStamp').waitFor()
})

test('A stale sign-out cannot unlink the next driver in that slot', async (t) => {
  const { a, b, relink } = await tabs(t)
  await action(a, 'unlink')
  await relink()
  await action(a, 'leave')
  await a.waitForFunction(() => !document.querySelector('#keeper').hasAttribute('aria-busy'))
  assert.equal(await b.evaluate(async () => (await GarageSync.read(0))?.base), 1)
  await issue(a)
})

test('A busy tab coming back online cannot upload its older wallet over a newer backup', async (t) => {
  const { a, b, calls } = await tabs(t)
  await action(a, 'exit')
  await a.locator('#garage [data-action=license]').click()
  await a.locator('#license[open]').waitFor()
  const original = await a.evaluate(() => DriverFiles.snapshot().profile.money)
  await b.evaluate((k) => {
    const save = JSON.parse(localStorage.getItem(k))
    save.profile.money += 500
    localStorage.setItem(k, JSON.stringify(save))
  }, storage)
  await b.reload()
  // waitForFunction sees an async predicate's Promise as truthy before the
  // IndexedDB read resolves. Wait for the receipt before counting any retries.
  await b.evaluate(async () => {
    const deadline = performance.now() + 10000
    while (performance.now() < deadline) {
      const entry = await GarageSync.read(0)
      if (entry?.base === 2 && !entry.pending) return
      await new Promise((resolve) => setTimeout(resolve, 25))
    }
    throw Error('The newer wallet did not finish backing up')
  })
  assert.equal(await b.evaluate(() => DriverFiles.snapshot().profile.money), original + 500)
  assert.equal(await a.evaluate(() => DriverFiles.snapshot().profile.money), original)
  assert.equal(await a.evaluate(() => DriverFiles.committed(0).profile.money), original + 500)
  calls.length = 0
  await a.evaluate(() => GarageSync.check(0, true).catch(() => {}))
  assert.equal(calls.includes('PUT'), false)
  assert.equal(await b.evaluate(async () => (await GarageSync.read(0))?.base), 2)
})
test('A changed link blocks stale history, publishing and restoring after a preview opened', async (t) => {
  const { a, b, relink, calls } = await tabs(t)
  await a.evaluate(async () => {
    const api = GarageSync
    const expected = api.marker(await api.read(0))
    const remote = await api.fetchVersion(0, undefined, expected)
    const local = DriverFiles.snapshot()
    window.oldAccount = { expected, remote, local }
    window.restoring = api.restore(remote, { slot: 0, head: remote, expected }).then(
      () => null,
      (e) => e.code
    )
  })
  await a.locator('#replaceCheck').waitFor()
  await relink()
  calls.length = 0
  await a.check('#replaceCheck')
  await a.click('#confirmRestore')
  assert.equal(await a.evaluate(() => window.restoring), 'changed')
  const codes = await a.evaluate(async () => {
    const { expected, remote, local } = window.oldAccount
    return Promise.all(
      [GarageSync.fetchVersion(0, 1, expected), GarageSync.publish(0, remote, expected, local)].map(
        (task) =>
          task.then(
            () => null,
            (e) => e.code
          )
      )
    )
  })
  assert.deepEqual(codes, ['changed', 'changed'])
  assert.equal(calls.length, 0)
  assert.equal(await b.evaluate(async () => (await GarageSync.read(0))?.base), 1)
})

test('The first backup needs the same local driver the player reviewed', async (t) => {
  const { a, b, calls } = await tabs(t)
  await action(a, 'unlink')
  await action(a, 'leave')
  await action(a, 'new')
  await a.check('#keeperSaved')
  await b.evaluate((k) => {
    const driver = JSON.parse(localStorage.getItem(k))
    driver.profile.money += 250
    localStorage.setItem(k, JSON.stringify(driver))
  }, storage)
  calls.length = 0
  await action(a, 'create')
  await issue(a)
  assert.equal(calls.includes('PUT'), false)
  assert.equal(await b.evaluate(async () => !!(await GarageSync.read(0))), false)
})
