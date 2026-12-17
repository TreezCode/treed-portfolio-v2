// Explicit loopback test only. Never publish the SQLite file or authenticate a live account here.
import { createServer } from 'node:http'
import { Readable } from 'node:stream'
import { mkdir, readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { bundleMidnight } from '../bundle.mjs'
import { createKeeper } from './local.mjs'

const game = 'http://127.0.0.1:4361',
  api = 'http://127.0.0.1:4362'
await mkdir('build/midnight/safe-keeping', { recursive: true })
const store = createKeeper({ origin: game, path: 'build/midnight/safe-keeping/test-only.sqlite' })
function serve(origin, handle) {
  const url = new URL(origin)
  const server = createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Frame-Options', 'DENY')
    if (req.headers.host !== url.host) {
      res.writeHead(400)
      return res.end()
    }
    try {
      await handle(req, res)
    } catch {
      res.writeHead(500)
      res.end('Local preview unavailable')
    }
  })
  server.listen(Number(url.port), url.hostname)
}
serve(api, async (req, res) => {
  const headers = new Headers()
  for (const [id, value] of Object.entries(req.headers)) if (value) headers.set(id, value)
  const request = new Request(api + req.url, {
    method: req.method,
    headers,
    ...(['DELETE', 'PUT'].includes(req.method)
      ? { body: Readable.toWeb(req), duplex: 'half' }
      : {}),
  })
  const reply = await store.fetch(request)
  res.writeHead(reply.status, Object.fromEntries(reply.headers))
  res.end(Buffer.from(await reply.arrayBuffer()))
})
serve(game, async (req, res) => {
  if (/^\/portfolio\/midnight\/[\w-]+\.mp3$/.test(req.url)) {
    const data = await readFile('public' + req.url)
    res.writeHead(200, { 'Content-Type': 'audio/mpeg' })
    return res.end(data)
  }
  if (req.url !== '/' && req.url !== '/play/midnight-motor-club') {
    res.writeHead(404)
    return res.end()
  }
  const html = await bundleMidnight({ keeper: { origin: api, sitekey: 'local' } })
  const data = gzipSync(
    html
      .replaceAll('href="/arcade"', 'href="https://buildwithtreez.com/arcade"')
      .replaceAll('Back to Treehouse Arcade', 'Visit the public Treehouse Arcade')
  )
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Encoding': 'gzip',
    'Content-Security-Policy':
      "default-src 'self'; script-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; style-src 'self' 'unsafe-inline'; connect-src 'self' " +
      api +
      "; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
  })
  res.end(data)
})
console.log('Safe Keeping test garage · ' + game + '/#account')
