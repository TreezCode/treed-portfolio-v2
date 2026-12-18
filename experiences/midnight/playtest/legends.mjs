// Dedicated empty origins keep practice records off every earlier garage.
import { createServer } from 'node:http'
import { gzipSync } from 'node:zlib'
import { readFile } from 'node:fs/promises'
import { bundleMidnight } from '../bundle.mjs'
for (const port of [4370, 4371]) {
  const host = '127.0.0.1:' + port
  createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Frame-Options', 'DENY')
    if (req.method !== 'GET' || req.headers.host !== host) {
      res.writeHead(400)
      return res.end()
    }
    try {
      if (req.url === '/favicon.ico') {
        res.writeHead(204)
        return res.end()
      }
      if (/^\/portfolio\/midnight\/[\w-]+\.mp3$/.test(req.url)) {
        const data = await readFile('public' + req.url)
        res.writeHead(200, { 'Content-Type': 'audio/mpeg' })
        return res.end(data)
      }
      if (!['/', '/play/midnight-motor-club'].includes(req.url)) {
        res.writeHead(404)
        return res.end()
      }
      const html = await bundleMidnight({ offline: true, music: 'linked' })
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip' })
      return res.end(gzipSync(html))
    } catch (e) {
      console.error(e.message)
      res.writeHead(500)
      res.end('Preview unavailable')
    }
  }).listen(port, '127.0.0.1', () => console.log('Club Legends http://' + host + '/#legends'))
}
