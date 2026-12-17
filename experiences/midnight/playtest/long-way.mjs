// Loopback-only dress rehearsal. The fixture belongs to this preview, never the bundle.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { gzipSync } from 'node:zlib'
import { bundleMidnight } from '../bundle.mjs'
import '../club.js'
function lastWeekend() {
  const p = Club.defaultProfile()
  Club.purchase(p, 'tr33z')
  Club.install(p, 'engine')
  for (let n = 0; n < 3; n++)
    Club.finish(p, Club.career(p), { done: true, won: true, impacts: 0, releases: 2, lane: 0 })
  delete p.handoff
  p.garage.tr33z.plate = 'FIRST'
  Club.discover(p)
  for (let second = 0; second < 3; second++)
    Club.recordProject(
      p,
      { mode: 'second', second, car: { id: 'rookery' }, part: 'grip' },
      {
        won: true,
        time: [16.47, 34.26, 73.04][second],
        clean: 3,
        exit: 195,
        brakeAt: 130,
      }
    )
  Club.takeKeys(p, 'grip')
  p.round = 12
  p.races = p.wins = 12
  p.season = p.season.map((_, i) => (i < 12 ? { won: true, mark: false } : null))
  p.identity = Club.identity(p, { name: 'Pilot', number: '23' })
  p.money = 65300
  return JSON.stringify({ version: 2, profile: p })
}
const demo = `<script>
try {
 const root='treehouse:midnight:drivers:v1:'
 if(['#tern','#relay','#meridian','#long-way-home'].includes(location.hash) && !Object.keys(localStorage).some(k=>k.startsWith(root)))
   localStorage.setItem(root+'0',${JSON.stringify(lastWeekend())})
} catch {}
</script>`
for (const port of [4366, 4367]) {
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
      const html = await bundleMidnight({ offline: true, music: 'linked' })
      const payload = port === 4366 ? html.replace('</head>', () => demo + '</head>') : html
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
    console.log('The Long Way Home http://' + host + (port === 4366 ? '/#tern' : '/#first-night'))
  )
}
