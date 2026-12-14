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
const hidden = { published: false, preview: false, rooms: '' }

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
  })
  assert.deepEqual(midnightRelease({ ...preview, ...production }), {
    published: true,
    preview: false,
    rooms: '',
  })
  for (const rooms of [live, 'https://midnight-clubhouse.treezcode.workers.dev']) {
    assert.deepEqual(midnightRelease({ ...production, MIDNIGHT_ROOMS: rooms }), {
      published: true,
      preview: false,
      rooms,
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
