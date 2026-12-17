import { test } from 'node:test'
import assert from 'node:assert/strict'
import { keeperRelease } from '../src/lib/midnight-release.ts'
import { bundleMidnight } from '../experiences/midnight/bundle.mjs'

const stage = { CONTEXT: 'deploy-preview', NEXT_PUBLIC_MIDNIGHT_CLUBHOUSE: '1' }
const live = { CONTEXT: 'production', MIDNIGHT_RELEASE: '1' }
const keys = {
  MIDNIGHT_KEEPER_SITEKEY: '0x4AAAAAAAFixtures_12345',
  CLUBHOUSE_KEEPER_SITEKEY: '0x4AAAAAAAFixtures_67890',
}
test('Account endpoints are explicit and separated for preview and production', async () => {
  const solo = await bundleMidnight({ music: 'off' })
  assert.equal(solo.includes('window.GarageSync ='), false)
  assert.equal(solo.includes('treehouse-saves.'), false)
  for (const env of [
    keys,
    stage,
    live,
    { ...stage, MIDNIGHT_KEEPER_SITEKEY: keys.MIDNIGHT_KEEPER_SITEKEY },
    { ...live, CLUBHOUSE_KEEPER_SITEKEY: keys.CLUBHOUSE_KEEPER_SITEKEY },
  ])
    assert.equal(keeperRelease(env), null)
  for (const env of [stage, live]) {
    const keeper = keeperRelease({ ...env, ...keys })
    const release = env === live
    assert.equal(
      keeper.origin,
      'https://treehouse-saves' + (release ? '' : '-staging') + '.treezcode.workers.dev'
    )
    assert.equal(
      keeper.sitekey,
      release ? keys.MIDNIGHT_KEEPER_SITEKEY : keys.CLUBHOUSE_KEEPER_SITEKEY
    )
    const html = await bundleMidnight({ keeper, release, music: 'off' })
    assert.ok(html.includes(keeper.origin))
    assert.ok(html.includes(keeper.sitekey))
    assert.ok(!html.includes('KEEPER_TURNSTILE_SECRET'))
    assert.ok(!html.slice(0, html.indexOf('<style>')).includes('workers.dev'))
    await assert.rejects(bundleMidnight({ keeper, release: !release, music: 'off' }))
    await assert.rejects(bundleMidnight({ keeper, offline: true }))
  }
  await assert.rejects(
    bundleMidnight({
      keeper: { origin: 'https://example.org', sitekey: keys.MIDNIGHT_KEEPER_SITEKEY },
    })
  )
  await assert.rejects(
    bundleMidnight({ release: true, keeper: { origin: 'http://127.0.0.1:4361', sitekey: 'local' } })
  )
})
