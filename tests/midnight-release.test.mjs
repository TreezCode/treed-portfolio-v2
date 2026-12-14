// node --experimental-strip-types --test tests/midnight-release.test.mjs
import test from 'node:test'
import assert from 'node:assert/strict'
import { midnightRelease } from '../src/lib/midnight-release.ts'
import { bundleMidnight } from '../experiences/midnight/bundle.mjs'

const live = 'https://race.buildwithtreez.com'
const staging = 'https://midnight-clubhouse-staging.treezcode.workers.dev'
const production = { CONTEXT: 'production', MIDNIGHT_RELEASE: '1' }
const preview = {
  CONTEXT: 'deploy-preview',
  NEXT_PUBLIC_MIDNIGHT_CLUBHOUSE: '1',
  CLUBHOUSE_ROOMS: staging,
}
const hidden = { published: false, preview: false, rooms: '', turnstileKey: '' }

test('the fourth game stays unlisted unless the correct build opts in', () => {
  for (const env of [
    {},
    { CONTEXT: 'production' },
    { ...preview, CONTEXT: 'production' },
    { ...production, CONTEXT: 'deploy-preview', MIDNIGHT_ROOMS: live },
    { ...production, CONTEXT: 'branch-deploy' },
    { MIDNIGHT_RELEASE: '1', MIDNIGHT_ROOMS: live },
  ])
    assert.deepEqual(midnightRelease(env), hidden)
})

test('staging and public releases never inherit each other’s service', () => {
  assert.deepEqual(midnightRelease({ ...preview, MIDNIGHT_ROOMS: live }), {
    published: false,
    preview: true,
    rooms: staging,
    turnstileKey: '',
  })
  assert.deepEqual(midnightRelease({ ...preview, ...production }), {
    published: true,
    preview: false,
    rooms: '',
    turnstileKey: '',
  })
  for (const rooms of [live, 'https://midnight-clubhouse.treezcode.workers.dev']) {
    assert.deepEqual(midnightRelease({ ...production, MIDNIGHT_ROOMS: rooms }), {
      published: true,
      preview: false,
      rooms,
      turnstileKey: '',
    })
    assert.throws(() => midnightRelease({ ...preview, CLUBHOUSE_ROOMS: rooms }), /CLUBHOUSE_ROOMS/)
  }
  const local = 'http://127.0.0.1:4350'
  assert.equal(midnightRelease({ ...preview, CLUBHOUSE_ROOMS: local }).rooms, local)
  for (const rooms of [
    staging,
    local,
    live + '/live',
    live + '?key=123',
    live + '#host=123',
    live + '.example.org',
    'https://user:pass@race.buildwithtreez.com',
  ]) {
    assert.throws(() => midnightRelease({ ...production, MIDNIGHT_ROOMS: rooms }), /MIDNIGHT_ROOMS/)
  }
})

// Syntactically plausible fixtures only. No widget, network or account needed.
const liveKey = '0x4AAAAAAAFixtures_12345'
const previewKey = '0x4AAAAAAAFixtures_67890'
const keys = { MIDNIGHT_TURNSTILE_SITEKEY: liveKey, CLUBHOUSE_TURNSTILE_SITEKEY: previewKey }
const local = 'http://127.0.0.1:4353'

test('hosting follows the active room service and never borrows another environment’s widget', () => {
  const online = { ...production, MIDNIGHT_ROOMS: live }
  assert.equal(midnightRelease({ ...online, ...keys }).turnstileKey, liveKey)
  assert.equal(midnightRelease({ ...preview, ...keys }).turnstileKey, previewKey)
  for (const env of [
    { ...keys },
    { ...production, ...keys },
    { ...online, CLUBHOUSE_TURNSTILE_SITEKEY: previewKey },
    { ...preview, MIDNIGHT_TURNSTILE_SITEKEY: liveKey },
    { ...preview, ...keys, CLUBHOUSE_ROOMS: '' },
  ]) {
    assert.equal(midnightRelease(env).turnstileKey, '')
  }
  assert.equal(
    midnightRelease({ ...preview, CLUBHOUSE_ROOMS: local, CLUBHOUSE_TURNSTILE_SITEKEY: 'local' })
      .turnstileKey,
    'local'
  )
})

test('test widgets, private credentials and loopback checks stay off hosted builds', async () => {
  for (const turnstileKey of [
    'local',
    '1x00000000000000000000AA',
    'your-real-sitekey',
    '0x4' + 'a'.repeat(32),
    'a'.repeat(48),
    liveKey + '\n',
    '</script><script>1',
  ]) {
    assert.throws(
      () =>
        midnightRelease({
          ...production,
          MIDNIGHT_ROOMS: live,
          MIDNIGHT_TURNSTILE_SITEKEY: turnstileKey,
        }),
      /sitekey/
    )
    assert.throws(
      () => midnightRelease({ ...preview, CLUBHOUSE_TURNSTILE_SITEKEY: turnstileKey }),
      /sitekey/
    )
    await assert.rejects(bundleMidnight({ rooms: live, turnstileKey }), /sitekey/)
  }
  await assert.rejects(bundleMidnight({ rooms: local, turnstileKey: liveKey }), /sitekey/)
  await assert.rejects(bundleMidnight({ turnstileKey: liveKey }), /sitekey/)
})

test('the sitekey is present only in the matching game, never its metadata', async () => {
  for (const env of [
    { ...production, ...keys, MIDNIGHT_ROOMS: live },
    { ...preview, ...keys },
    { ...production, ...keys },
    { ...production, MIDNIGHT_ROOMS: live },
  ]) {
    const { published, rooms, turnstileKey } = midnightRelease(env)
    const html = await bundleMidnight({ release: published, rooms, turnstileKey, music: 'off' })
    const metadata = html.slice(0, html.indexOf('<style>'))
    assert.equal(metadata.includes('Host or join'), published && !!turnstileKey)
    assert.ok(!html.includes('/*clubhouse-key*/'))
    for (const key of [liveKey, previewKey]) {
      assert.equal(html.includes(key), key === turnstileKey)
      assert.equal(metadata.includes(key), false)
    }
  }
})

test('only public game pages have an indexable, clean canonical and share card', async () => {
  const url = 'https://buildwithtreez.com/play/midnight-motor-club'
  for (const env of [{}, preview, production, { ...production, MIDNIGHT_ROOMS: live }]) {
    const { published, rooms } = midnightRelease(env)
    const html = await bundleMidnight({ release: published, rooms, music: 'off' })
    const metadata = html.slice(0, html.indexOf('<style>'))
    assert.equal(metadata.includes('name="robots" content="noindex"'), !published)
    assert.equal(metadata.includes('rel="canonical" href="' + url + '"'), published)
    assert.equal(metadata.includes('property="og:url" content="' + url + '"'), published)
    assert.doesNotMatch(metadata, /#(?:join|host)=|workers\.dev|race\.buildwithtreez\.com/)
    assert.equal(html.includes('window.Clubhouse = (('), !!rooms)
    if (rooms) assert.equal(html.includes(JSON.stringify(rooms)), true)
    if (published) {
      assert.match(metadata, /<title>Midnight Motor Club .*browser racing game<\/title>/)
      assert.match(
        metadata,
        /name="twitter:image" content="https:\/\/buildwithtreez.com\/portfolio\/midnight\/cover.png"/
      )
      assert.match(metadata, /name="twitter:image:alt" content="[^"]+"/)
      assert.equal(metadata.includes('Race Night'), !!rooms)
      assert.equal(html.includes(staging), false)
    }
  }
})
