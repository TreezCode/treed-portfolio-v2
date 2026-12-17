import { DurableObject } from 'cloudflare:workers'
import { createRaceService } from './service.mjs'
import { raceBudget } from './budget.mjs'
import {
  siteOrigin,
  secondaryOrigin,
  hostDigest,
  closed,
  local,
  controlPage,
  controlDigest,
  openInvitations,
} from './settings.mjs'

// The staging builds share a meter and keep tickets and seats separate.
// Control is same-origin on the Worker with an independent credential.
const acceptsOrigin = (origin) =>
  origin === siteOrigin || (!!secondaryOrigin && origin === secondaryOrigin)
const allowedHeaders = [
  'authorization',
  'x-race-action',
  'x-race-byo',
  'x-race-grid',
  'x-blackpine-version',
  'x-clubhouse-host',
  'x-clubhouse-turnstile',
]
const privacy = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow',
  Vary: 'Origin',
}
const corsFor = (origin) => ({
  ...privacy,
  'Access-Control-Allow-Origin': origin,
  'Access-Control-Allow-Methods': 'POST',
  'Access-Control-Allow-Headers': allowedHeaders.join(', '),
})
const refuse = (status, headers) => new Response(null, { status, headers })

async function fingerprint(value) {
  const data = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value))
  return Array.from(new Uint8Array(data), (b) => b.toString(16).padStart(2, '0')).join('')
}

async function checkChallenge(token, env, origin) {
  if (!openInvitations || !token || token.length > 2048) return ''
  if (local && token === 'local') return crypto.randomUUID()
  if (!env.TURNSTILE_SECRET || local) return ''
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: JSON.stringify({ secret: env.TURNSTILE_SECRET, response: token }),
    headers: { 'Content-Type': 'application/json' },
    redirect: 'manual',
    signal: AbortSignal.timeout(8000),
  })
  if (!result.ok) throw Error('Verification unavailable')
  const answer = await result.json()
  return answer.success === true &&
    answer.action === 'host_race' &&
    answer.hostname === new URL(origin).hostname
    ? fingerprint(token)
    : ''
}

async function forward(env, url, method, headers) {
  try {
    // Rotating credentials must not reset today's allowance or a manual pause.
    const group = env.CLUB.getByName('race-night-v19/' + siteOrigin)
    return await group.fetch(new Request(url, { method, headers }))
  } catch {
    return refuse(503, privacy)
  }
}

async function raceControl(req, env, url) {
  if (!controlDigest || closed) return refuse(404, privacy)
  if (req.method === 'GET')
    return new Response(controlPage, {
      headers: {
        ...privacy,
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy':
          "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; form-action 'none'; base-uri 'none'",
        'X-Frame-Options': 'DENY',
        'Referrer-Policy': 'same-origin',
        'Cross-Origin-Opener-Policy': 'same-origin',
      },
    })
  const proof = req.headers.get('X-Clubhouse-Control')
  const action = req.headers.get('X-Control-Action')
  if (
    req.method !== 'POST' ||
    req.headers.get('Origin') !== url.origin ||
    !['status', 'pause', 'resume'].includes(action) ||
    !valid(proof) ||
    (await fingerprint(proof)) !== controlDigest
  )
    return refuse(403, privacy)
  return forward(env, req.url, 'POST', { Origin: siteOrigin, 'X-Control-Action': action })
}

const gateway = {
  async fetch(req, env) {
    const url = new URL(req.url)
    if (!local && url.protocol !== 'https:') return refuse(403, privacy)
    if (req.url !== url.origin + url.pathname) return refuse(404, privacy)
    if (url.pathname === '/control') return raceControl(req, env, url)
    const origin = req.headers.get('Origin')
    if (!acceptsOrigin(origin) || req.headers.has('X-Clubhouse-Control'))
      return refuse(403, privacy)
    const cors = corsFor(origin)
    const deny = (status = 403) => refuse(status, cors)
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
      if (req.method !== 'POST' || req.headers.has('Upgrade')) return deny(405)
    } else if (
      url.pathname !== '/live' ||
      req.method !== 'GET' ||
      req.headers.get('Upgrade')?.toLowerCase() !== 'websocket' ||
      req.headers.has('Sec-WebSocket-Protocol')
    )
      return deny(404)

    if (closed) return deny(503)
    const proof = req.headers.get('X-Clubhouse-Host')
    const token = req.headers.get('X-Clubhouse-Turnstile')
    let verified
    if (url.pathname === '/ticket') {
      if (req.headers.get('X-Race-Action') === 'host') {
        if (req.headers.has('Authorization')) return deny()
        if (proof !== null) {
          if (token !== null || !valid(proof) || (await fingerprint(proof)) !== hostDigest)
            return deny()
        } else if (origin !== siteOrigin) {
          // Safe Keeping is an owner-hosted playtest even if a later Race
          // Control change reopens public hosting on the Clubhouse preview.
          return deny()
        } else if (!local || hostDigest || token !== null) {
          try {
            verified = await checkChallenge(token, env, origin)
          } catch {
            return Response.json({ error: 'verification' }, { status: 503, headers: cors })
          }
          if (!verified) return deny()
        }
      } else if (proof !== null || token !== null) return deny()
    } else if (req.headers.has('Authorization') || proof !== null || token !== null) {
      return deny()
    }

    // Overwrite any browser-supplied rate key. Keep the address and host
    // credential out of game messages, room state, and application logs.
    const ip = local ? 'loopback' : req.headers.get('CF-Connecting-IP')
    if (!ip) return deny()
    const headers = new Headers({ Origin: origin })
    headers.set('X-Clubhouse-Client', await fingerprint(ip))
    if (verified) headers.set('X-Verified-Challenge', verified)
    if (url.pathname === '/ticket') {
      for (const name of allowedHeaders) {
        if (name === 'x-clubhouse-host' || name === 'x-clubhouse-turnstile') continue
        const value = req.headers.get(name)
        if (value) headers.set(name, value)
      }
    } else headers.set('Upgrade', 'websocket')
    return forward(env, req.url, req.method, headers)
  },
}

export default gateway

export class Clubhouse extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env)
    this.budget = raceBudget({
      sql: ctx?.storage.sql,
      enabled: openInvitations && (local || !!env?.TURNSTILE_SECRET),
    })
    this.races = createRaceService({ siteOrigin, secondaryOrigin, budget: this.budget })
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
    this.budget.advance(!!this.timer)
    this.budget.charge(20)
    const origin = req.headers.get('Origin')
    if (closed || !acceptsOrigin(origin)) return refuse(403, privacy)
    if (new URL(req.url).pathname === '/control') {
      const action = req.headers.get('X-Control-Action')
      if (
        origin !== siteOrigin ||
        !controlDigest ||
        !['status', 'pause', 'resume'].includes(action)
      )
        return refuse(403, privacy)
      return Response.json(this.races.control(action), { headers: privacy })
    }
    const client = req.headers.get('X-Clubhouse-Client')
    if (!client) return refuse(403, privacy)
    if (req.method === 'POST') {
      // Build the original same-origin protocol request without forwarding
      // bodies. Issue and redemption share the very same coordinator.
      const request = new Request(origin + '/api/race-night/ticket', {
        method: 'POST',
        headers: req.headers,
      })
      const result = this.races.issue(request, client, req.headers.get('X-Verified-Challenge'))
      return new Response(result.body, {
        status: result.status,
        headers: { ...corsFor(origin), 'Content-Type': 'application/json' },
      })
    }
    if (!this.allowSocket(client)) return refuse(429, privacy)
    const [browser, socket] = Object.values(new WebSocketPair())
    const peer = this.races.connect({
      origin,
      send(data) {
        if (socket.readyState === 1 && !(socket.bufferedAmount >= 64000)) socket.send(data)
      },
      close(code) {
        if (socket.readyState === 1) socket.close(code)
      },
    })
    if (!peer) return refuse(503, privacy)
    socket.accept()
    socket.addEventListener('message', ({ data }) => {
      this.budget.advance(true)
      if (
        typeof data !== 'string' ||
        data.length > 2048 ||
        (data.length > 682 && new TextEncoder().encode(data).length > 2048)
      ) {
        this.budget.charge(1)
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
      this.budget.advance(true)
      this.races.tick()
      const { rooms, sockets } = this.races.counts()
      if (!sockets && !rooms) {
        this.budget.flush()
        clearInterval(this.timer)
        this.timer = null
      }
    }, 25)
    return new Response(null, { status: 101, webSocket: browser })
  }
}
