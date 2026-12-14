import assert from 'node:assert/strict'
import { once } from 'node:events'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import WebSocket from 'ws'
import { bundleMidnight } from './bundle.mjs'
import { hostRaces } from './live-server.mjs'

// Both interfaces stay on this machine. Only the first can create rooms.
const loopback = { address: '127.0.0.2', cidr: '127.0.0.2/8' }
const theme = '/portfolio/midnight/sable-pass.mp3'

async function seat(origin, entry) {
  const ws = new WebSocket(origin.replace('http:', 'ws:') + '/live', { origin })
  await once(ws, 'open')
  const response = once(ws, 'message')
  ws.send(JSON.stringify(entry))
  const [raw] = await response
  const data = JSON.parse(raw.toString())
  assert.equal(data.type, 'seat')
  return { ws, data }
}

async function room(t, html) {
  const server = await hostRaces({ network: loopback, port: 0, html })
  t.after(() => server.close())
  const lan = server.base
  const local = 'http://127.0.0.1:' + new URL(lan).port
  const { ws: host, data } = await seat(local, { type: 'create', byo: 1 })
  const invite = data.url
  assert.equal(invite, lan + '/' + data.code)
  const page = await fetch(invite)
  assert.equal(page.status, 200)
  const game = await page.text()
  assert.ok(!/data:audio[^,]*,[a-zA-Z0-9+/]{16}/.test(game), 'Embedded music in LAN page')
  return { host, local, lan, invite, game, code: data.code }
}

async function missing(url) {
  const response = await fetch(url)
  assert.equal(response.status, 404)
  assert.ok(!response.headers.get('content-type')?.startsWith('audio/'))
  await response.body.cancel()
}

async function checkSong(origin, path) {
  const [song, original] = await Promise.all([
    fetch(origin + path),
    readFile(new URL('../../public' + path, import.meta.url)),
  ])
  assert.equal(song.status, 200, path)
  assert.equal(song.headers.get('content-type'), 'audio/mpeg')
  assert.equal(song.headers.get('cache-control'), 'no-store')
  assert.equal(Number(song.headers.get('content-length')), original.length)
  assert.ok(Buffer.from(await song.arrayBuffer()).equals(original), path)
}

test(
  'LAN radio serves separate files to the host and active invite holders only',
  { timeout: 15000 },
  async (t) => {
    const { host, local, lan, invite, game, code } = await room(t)
    const { ws: guest, data } = await seat(lan, { type: 'join', code, byo: 1 })
    assert.equal(data.seat, 1)
    const catalog = new Set(game.match(/\/portfolio\/midnight\/[\w-]+\.mp3/g))
    assert.ok(catalog.has(theme))
    assert.ok(catalog.has('/portfolio/midnight/loft.mp3'))
    const otherCode = (code[0] === 'A' ? 'B' : 'A') + code.slice(1)
    await Promise.all([
      checkSong(local, theme),
      missing(lan + theme),
      missing(lan + '/' + otherCode + theme),
      missing(invite + '/portfolio/midnight/missing.mp3'),
      ...Array.from(catalog, (path) => checkSong(invite, path)),
    ])
    // Explicitly closing the room revokes the invite. Simply losing the host
    // socket would instead leave a recovery window.
    const closed = once(guest, 'close')
    host.send(JSON.stringify({ type: 'leave' }))
    await closed
    await Promise.all([missing(invite), missing(invite + theme)])
  }
)

test(
  'An effects-only game exposes no music path, even with a valid invitation',
  { timeout: 15000 },
  async (t) => {
    const html = await bundleMidnight({ offline: true, online: true })
    const { local, invite, game } = await room(t, html)
    assert.ok(!/\/portfolio\/midnight\/[\w-]+\.mp3/.test(game))
    await Promise.all([missing(local + theme), missing(invite + theme)])
  }
)
