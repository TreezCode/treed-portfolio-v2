// The loopback preview creates Race Night rooms. Other devices need an
// active invitation on the chosen home subnet to fetch the game.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { randomBytes } from 'node:crypto'
import { networkInterfaces } from 'node:os'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { BlockList } from 'node:net'
import { gzipSync } from 'node:zlib'
import WebSocket from 'ws'
import { raceRooms } from './race-rooms.mjs'
import { bundleMidnight } from './bundle.mjs'

const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
function invite() {
  return Array.from(randomBytes(8), (n) => alphabet[n % alphabet.length]).join('')
}

// Use npm's bundled QR encoder when available. Typing the displayed URL
// works independently on installations with no encoder.
function qr(url) {
  try {
    const fromNpm = createRequire(join(dirname(process.execPath), 'node_modules/npm/package.json'))
    const Code = fromNpm('qrcode-terminal/vendor/QRCode')
    const code = new Code(-1, fromNpm('qrcode-terminal/vendor/QRCode/QRErrorCorrectLevel').M)
    code.addData(url)
    code.make()
    return code.modules.map((row) => row.map(Number).join(''))
  } catch {
    return null
  }
}

export function homeNetwork(networks = networkInterfaces()) {
  const candidates = Object.entries(networks)
    .filter(([name]) => !/vethernet|virtual|docker|wsl|vmware|loopback|vpn|tailscale/i.test(name))
    .flatMap(([, list]) => list)
    .filter(
      (n) =>
        n.family === 'IPv4' &&
        !n.internal &&
        n.cidr &&
        /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(n.address)
    )
  return candidates[0] || null
}

export async function hostRaces({ html, network = homeNetwork(), port = 4351 } = {}) {
  const endpoints = []
  const page = html || (await bundleMidnight({ offline: true, music: 'linked' }))
  const game = gzipSync(page, { level: 2 })
  const audio = new Set(page.match(/\/portfolio\/midnight\/[\w-]+\.mp3/g))
  const sockets = new WebSocket.Server({
    noServer: true,
    maxPayload: 2048,
    perMessageDeflate: false,
  })
  const clock = () => performance.now()
  let base
  function send(ws, data) {
    if (ws?.readyState === WebSocket.OPEN && ws.bufferedAmount < 64000)
      ws.send(JSON.stringify(data))
  }
  const rooms = raceRooms({
    clock,
    invite,
    token: () => randomBytes(24).toString('hex'),
    send,
    address: (code) => base + '/' + code,
    qr,
    share: !!network,
  })
  function attach(ws, local) {
    const connection = rooms.attach(ws, local)
    const joinedAt = clock()
    let pong = joinedAt
    const pulse = setInterval(() => {
      if (clock() - pong > 9000 || (!connection.joined() && clock() - joinedAt > 5000))
        return ws.terminate()
      if (ws.readyState === WebSocket.OPEN) ws.ping()
    }, 3000)
    ws.on('pong', () => {
      pong = clock()
    })
    ws.on('error', () => ws.terminate())
    ws.on('message', connection.message)
    ws.on('close', () => {
      clearInterval(pulse)
      connection.close()
    })
  }
  async function listen(address, local) {
    let origin
    const subnet = new BlockList()
    if (!local) subnet.addSubnet(address, Number(network.cidr.split('/')[1]))
    const valid = (req) =>
      req.headers.host === address + ':' + port && (local || subnet.check(req.socket.remoteAddress))
    const server = createServer((req, res) => {
      const code = req.url.slice(1).toUpperCase()
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('Referrer-Policy', 'no-referrer')
      res.setHeader('X-Frame-Options', 'DENY')
      // Audio uses normal HTTP after opt-in. Guests use their existing
      // invitation path, valid only while its private room is open.
      const music = /^\/(?:([A-Z2-9]{8})\/)?(portfolio\/midnight\/[\w-]+\.mp3)$/.exec(req.url)
      if (
        music &&
        valid(req) &&
        req.method === 'GET' &&
        audio.has('/' + music[2]) &&
        (music[1] ? rooms.has(music[1]) : local)
      ) {
        readFile(new URL('../../public/' + music[2], import.meta.url)).then(
          (bytes) => {
            res.writeHead(200, { 'Content-Type': 'audio/mpeg', 'Content-Length': bytes.length })
            res.end(bytes)
          },
          () => res.writeHead(404).end()
        )
        return
      }
      if (
        !valid(req) ||
        req.method !== 'GET' ||
        (!(local && req.url === '/') && !rooms.has(code))
      ) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
        return res.end('Room unavailable. Scan the code on the host computer again.')
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip' })
      res.end(game)
    })
    server.on('upgrade', (req, socket, head) => {
      const allowed =
        req.headers.origin === origin || (local && req.headers.origin === 'http://127.0.0.1:4350')
      if (!valid(req) || !allowed || req.url !== '/live' || sockets.clients.size >= 24)
        return socket.destroy()
      sockets.handleUpgrade(req, socket, head, (ws) => attach(ws, local))
    })
    await new Promise((resolve, reject) =>
      server.once('error', reject).listen(port, address, resolve)
    )
    port = server.address().port
    origin = 'http://' + address + ':' + port
    endpoints.push(server)
    base = origin
  }
  await listen('127.0.0.1', true)
  if (network) {
    try {
      await listen(network.address, false)
    } catch (e) {
      endpoints[0].close()
      throw e
    }
  }
  const timer = setInterval(rooms.tick, 16)
  return {
    base,
    close() {
      clearInterval(timer)
      for (const ws of sockets.clients) ws.terminate()
      sockets.close()
      for (const server of endpoints) server.close()
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const host = await hostRaces()
  console.log('Open http://127.0.0.1:4351/#live on this computer. Invite address', host.base)
  console.log('Keep this window open during the race. Ctrl+C stops the host.')
}
