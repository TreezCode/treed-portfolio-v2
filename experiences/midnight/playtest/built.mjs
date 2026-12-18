// Two local origins keep a sample workshop separate from a fresh career.
// A visit never replaces a garage already saved in this browser.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { bundleMidnight } from '../bundle.mjs'
import '../club.js'

function guestPass() {
  const p = Club.defaultProfile()
  Club.purchase(p, 'tr33z')
  p.round = p.wins = p.races = 9
  p.season = p.season.map((_, i) => (i < 9 ? { won: true, mark: false } : null))
  p.money = 48000
  p.identity = Club.identity(p, { name: 'Pilot', number: '26' })
  return JSON.stringify({ version: 1, profile: p })
}
const demo = `<script>
try {
 const root='treehouse:midnight:drivers:v1:'
 if(location.hash==='#used' && !Object.keys(localStorage).some(k=>k.startsWith(root)))
   localStorage.setItem(root+'0',${JSON.stringify(guestPass())})
} catch {}
</script>`
for (const port of [4394, 4395]) {
  const practice = port === 4394
  const host = '127.0.0.1:' + port
  createServer(async (req, res) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.headers.host !== host || req.method !== 'GET') {
      res.writeHead(400)
      return res.end()
    }
    try {
      if (/^\/portfolio\/midnight\/[\w-]+\.mp3$/.test(req.url)) {
        const data = await readFile('public' + req.url)
        res.writeHead(200, { 'Content-Type': 'audio/mpeg' })
        return res.end(data)
      }
      if (req.url === '/favicon.ico') {
        res.writeHead(204)
        return res.end()
      }
      if (req.url !== '/' && req.url !== '/play/midnight-motor-club') {
        res.writeHead(404)
        return res.end()
      }
      let html = await bundleMidnight({ offline: true, music: 'linked' })
      if (practice) html = html.replace('<title>', '<title>Sample workshop · ')
      const payload = practice ? html.replace('</head>', () => demo + '</head>') : html
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Encoding': 'gzip',
        'X-Frame-Options': 'DENY',
      })
      res.end(gzipSync(payload))
    } catch (error) {
      console.error(error.message)
      res.writeHead(500)
      res.end('Preview unavailable')
    }
  }).listen(port, '127.0.0.1', () =>
    console.log('Built, Not Bought http://' + host + (practice ? '/#used' : '/#first-night'))
  )
}
