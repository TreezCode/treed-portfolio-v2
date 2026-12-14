import assert from 'node:assert/strict'
import { test } from 'node:test'
import { chromium } from 'playwright'
import { bundleMidnight } from './bundle.mjs'

test('A shelf tab keeps old Blackpine saves, flags old tapes and can switch away from an older LAN road', async (t) => {
  const [browser, html] = await Promise.all([
    chromium.launch({ channel: 'chrome' }),
    bundleMidnight({ online: true }),
  ])
  t.after(() => browser.close())
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: 'reduce',
  })
  const base = 'http://127.0.0.1:4350/games/society.html'
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.route('**/*', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  // Emulate an earlier LAN host, with no road version in its lobby snapshots.
  let declared
  await page.routeWebSocket('ws://127.0.0.1:4351/live', (ws) => {
    function lobby(track) {
      ws.send(
        JSON.stringify({
          type: 'state',
          now: 100,
          phase: 'lobby',
          round: 0,
          size: 2,
          track,
          traffic: false,
          cars: ['vesper', 'vesper'],
          occupied: [true, true],
          online: [true, true],
          votes: [track, track],
          ready: [false, false],
          wins: [0, 0],
        })
      )
    }
    ws.onMessage((raw) => {
      const m = JSON.parse(raw)
      if (m.type === 'create') {
        declared = m.blackpine
        ws.send(
          JSON.stringify({ type: 'seat', seat: 0, token: 'a', code: 'b', url: base, lan: true })
        )
        lobby(1)
      } else if (m.type === 'choose') lobby(m.vote)
      else if (m.type === 'ping') ws.send(JSON.stringify({ type: 'pong', now: 100, sent: m.sent }))
    })
  })
  const prefix = 'treehouse:midnight:drivers:v1:mill:'
  const old = prefix + '1:0:comet:0'
  await page.addInitScript((key) => {
    localStorage.setItem(key, '1.23')
    const read = Storage.prototype.getItem
    window.reads = []
    Storage.prototype.getItem = function (k) {
      window.reads.push(k)
      return read.call(this, k)
    }
  }, old)
  await page.goto(base + '#mill-run')
  const records = await page.evaluate(
    (k) => ({ keys: [...window.reads], old: localStorage.getItem(k) }),
    old
  )
  assert.ok(records.keys.includes(prefix + '2:0:comet:0'))
  assert.ok(!records.keys.includes(old))
  assert.equal(records.old, '1.23')
  await page.goto(base + '#blackpine')
  await page.click('[data-action="mode-trial"]')
  const [picker] = await Promise.all([
    page.waitForEvent('filechooser'),
    page.click('[data-action="load-ghost"]'),
  ])
  await picker.setFiles({
    name: 'old.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({
        kind: 'midnight/time-trial',
        version: 1,
        id: 'comet',
        track: 1,
        inputs: 'E',
      })
    ),
  })
  assert.match(await page.locator('.warn[role=alert]').innerText(), /Blackpine handling changed/)
  await page.goto(base + '#live')
  await page.waitForFunction(() =>
    document.getElementById('liveStatus').textContent.includes('Blackpine')
  )
  assert.equal(declared, 2)
  assert.equal(await page.isDisabled('#liveReady'), true)
  await page.selectOption('#nightVote', '3')
  await page.waitForFunction(() => !document.getElementById('liveReady').disabled)
  assert.equal(await page.locator('#nightLead').innerText(), 'Glass District')
  assert.deepEqual(errors, [])
})
