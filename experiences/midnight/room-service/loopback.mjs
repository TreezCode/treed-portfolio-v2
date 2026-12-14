// A disposable loopback adapter for protocol checks. This never hosts the game,
// accepts LAN connections or reads the pilot's host credential.
import { createServer } from 'node:http'
import WebSocket from 'ws'
import { createRaceService } from './service.mjs'

export async function loopback({ clock } = {}) {
  const sockets = new WebSocket.Server({
    noServer: true,
    maxPayload: 2048,
    perMessageDeflate: false,
  })
  const server = createServer(async (req, res) => {
    if (req.headers.host !== host) return res.writeHead(404).end()
    // Serve an inert document over real HTTP so Chrome sees a loopback origin.
    if (req.method === 'GET' && req.url === '/play/midnight-motor-club')
      return res
        .writeHead(200, { 'Content-Type': 'text/html', 'Cache-Control': 'no-store' })
        .end('<!doctype html><title>Race Night protocol check</title>')
    if (req.method !== 'POST' || req.url !== '/api/race-night/ticket')
      return res.writeHead(404).end()
    const request = new Request(origin + req.url, { method: 'POST', headers: req.headers })
    const result = service.issue(request, req.socket.remoteAddress)
    res.writeHead(result.status, Object.fromEntries(result.headers))
    res.end(await result.text())
  })
  await new Promise((resolve, reject) =>
    server.once('error', reject).listen(0, '127.0.0.1', resolve)
  )
  const host = '127.0.0.1:' + server.address().port
  const origin = 'http://' + host
  const service = createRaceService({ siteOrigin: origin, clock })
  server.on('upgrade', (request, socket, head) => {
    if (
      request.headers.host !== host ||
      request.headers.origin !== origin ||
      request.url !== '/live'
    )
      return socket.destroy()
    sockets.handleUpgrade(request, socket, head, (ws) => {
      const peer = service.connect({
        origin: request.headers.origin,
        send: (data) => {
          if (ws.readyState === WebSocket.OPEN && ws.bufferedAmount < 64000) ws.send(data)
        },
        close: (code) => ws.close(code),
      })
      if (!peer) return ws.close(1013)
      ws.on('message', (data) => peer.message(data))
      ws.on('close', peer.disconnect)
      ws.on('error', () => ws.terminate())
    })
  })
  const timer = setInterval(service.tick, 25)
  return {
    origin,
    counts: service.counts,
    close() {
      clearInterval(timer)
      for (const ws of sockets.clients) ws.terminate()
      sockets.close()
      server.close()
      server.closeAllConnections()
    },
  }
}
