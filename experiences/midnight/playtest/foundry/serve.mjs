// Loopback only. No directory serving or connection to game accounts.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
const routes = new Map([
  ...['index.html', 'workshop.css', 'foundry.mjs', 'models.mjs', 'scenery.mjs', 'setups.mjs'].map(
    (name) => ['/' + name, name]
  ),
  ['/', 'index.html'],
  ['/drive.js', '../../drive.js'],
  ['/engine.js', '../../engine.js'],
  ['/coupe.js', '../../coupe.js'],
  ['/club.js', '../../club.js'],
  ['/dyno.js', '../../dyno.js'],
  ['/three.module.min.js', '../../../../node_modules/three/build/three.module.min.js'],
  ['/three.core.min.js', '../../../../node_modules/three/build/three.core.min.js'],
])
const port = 4392
createServer(async (req, res) => {
  const file = routes.get(req.url.split('?')[0])
  if (req.headers.host !== '127.0.0.1:' + port || !file || !['GET', 'HEAD'].includes(req.method))
    return res.writeHead(404).end()
  try {
    const content = await readFile(new URL(file, import.meta.url))
    const type =
      extname(file) === '.css'
        ? 'text/css'
        : extname(file) === '.html'
          ? 'text/html'
          : 'text/javascript'
    res.writeHead(200, {
      'Content-Type': type + '; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'none'; base-uri 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
    })
    res.end(content)
  } catch {
    res.writeHead(404).end()
  }
}).listen(port, '127.0.0.1', () => console.log('The Foundry · http://127.0.0.1:' + port + '/'))
