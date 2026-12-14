import { DurableObject } from 'cloudflare:workers'
import { createRaceService } from './service.mjs'
import { siteOrigin, hostDigest, closed, local } from './settings.mjs'

// A staging service has one trusted game origin. Preflights carry no
// credential. Only an authorized host may start a new invitation group.
const allowedHeaders = [
  'authorization',
  'x-race-action',
  'x-race-byo',
  'x-blackpine-version',
  'x-clubhouse-host',
]
const privacy = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Origin',
}
const cors = {
  ...privacy,
  'Access-Control-Allow-Origin': siteOrigin,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': allowedHeaders.join(', '),
}
const refuse = (status = 403, headers = cors) => new Response(null, { status, headers })

async function fingerprint(value) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(data), (b) => b.toString(16).padStart(2, '0')).join('')
}

const gateway = {
  async fetch(req, env) {
    const url = new URL(req.url)
    if ((!local && url.protocol !== 'https:') || req.headers.get('Origin') !== siteOrigin)
      return refuse(403, privacy)
    if (req.url !== url.origin + url.pathname) return refuse(404)
    if (url.pathname === '/ticket') {
      if (req.method === 'OPTIONS') {
        const asked = (req.headers.get('Access-Control-Request-Headers') || '')
          .toLowerCase()
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
        if (
          req.headers.get('Access-Control-Request-Method') !== 'POST' ||
          asked.some((item) => !allowedHeaders.includes(item))
        )
          return refuse(403, privacy)
        return new Response(null, { status: 204, headers: cors })
      }
      if (req.method !== 'POST' || req.headers.has('Upgrade')) return refuse(405)
    } else if (
      url.pathname !== '/live' ||
      req.method !== 'GET' ||
      req.headers.get('Upgrade')?.toLowerCase() !== 'websocket' ||
      req.headers.has('Sec-WebSocket-Protocol')
    )
      return refuse(404)

    if (closed) return refuse(503)
    if (url.pathname === '/ticket') {
      if (req.headers.get('X-Race-Action') === 'host' && hostDigest) {
        const proof = req.headers.get('X-Clubhouse-Host')
        if (!/^[a-f0-9]{48}$/.test(proof || '') || (await fingerprint(proof)) !== hostDigest)
          return refuse()
      } else if (req.headers.has('X-Clubhouse-Host')) return refuse()
    } else if (req.headers.has('Authorization') || req.headers.has('X-Clubhouse-Host')) {
      return refuse()
    }

    // Overwrite any browser-supplied rate key. Keep the address and host
    // credential out of game messages, room state, and application logs.
    const ip = local ? 'loopback' : req.headers.get('CF-Connecting-IP')
    if (!ip) return refuse()
    const headers = new Headers({ Origin: siteOrigin })
    headers.set('X-Clubhouse-Client', await fingerprint(ip))
    if (url.pathname === '/ticket') {
      for (const name of allowedHeaders) {
        if (name === 'x-clubhouse-host') continue
        const value = req.headers.get(name)
        if (value) headers.set(name, value)
      }
    } else headers.set('Upgrade', 'websocket')
    // One bounded invitation group needs a shared budget for host requests,
    // seats and one-use grants. Keep it separate from other test editions.
    const group = env.CLUB.getByName(await fingerprint(siteOrigin + '/' + hostDigest))
    try {
      return await group.fetch(new Request(req.url, { method: req.method, headers }))
    } catch {
      return refuse(503)
    }
  },
}

export default gateway

export class Clubhouse extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.races = createRaceService({ siteOrigin })
    this.timer = null
    this.attempts = new Map()
  }

  allowSocket(client) {
    const now = Date.now()
    for (const [key, entry] of this.attempts) if (entry.until <= now) this.attempts.delete(key)
    let entry = this.attempts.get(client)
    if (!entry) {
      if (this.attempts.size >= 256) return false
      entry = { until: now + 60000, count: 0 }
      this.attempts.set(client, entry)
    }
    return ++entry.count <= 24
  }

  fetch(req) {
    const client = req.headers.get('X-Clubhouse-Client')
    if (closed || !client || req.headers.get('Origin') !== siteOrigin) return refuse()
    if (req.method === 'POST') {
      // Build the original same-origin protocol request without forwarding
      // bodies. Issue and redemption share the very same coordinator.
      const request = new Request(siteOrigin + '/api/race-night/ticket', {
        method: 'POST',
        headers: req.headers,
      })
      const result = this.races.issue(request, client)
      return new Response(result.body, {
        status: result.status,
        headers: { ...cors, 'Content-Type': 'application/json' },
      })
    }
    if (!this.allowSocket(client)) return refuse(429)
    const [browser, socket] = Object.values(new WebSocketPair())
    const peer = this.races.connect({
      origin: req.headers.get('Origin'),
      send(data) {
        if (socket.readyState === 1 && !(socket.bufferedAmount >= 64000)) socket.send(data)
      },
      close(code) {
        if (socket.readyState === 1) socket.close(code)
      },
    })
    if (!peer) return refuse(503)
    socket.accept()
    socket.addEventListener('message', ({ data }) => {
      if (
        typeof data !== 'string' ||
        data.length > 2048 ||
        (data.length > 682 && new TextEncoder().encode(data).length > 2048)
      ) {
        peer.disconnect()
        socket.close(1008)
        return
      }
      peer.message(data)
    })
    socket.addEventListener('close', peer.disconnect)
    socket.addEventListener('error', peer.disconnect)
    // The 120 Hz race clock requires regular traffic even if no driver is
    // steering. Stop the wakeup loop as soon as the last room retires.
    this.timer ??= setInterval(() => {
      this.races.tick()
      const { rooms, sockets } = this.races.counts()
      if (!sockets && !rooms) {
        clearInterval(this.timer)
        this.timer = null
      }
    }, 25)
    return new Response(null, { status: 101, webSocket: browser })
  }
}
