// A driver key is generated on the device. Only a domain-separated credential
// travels to the save Worker. No account data belongs in a URL or driver file.
window.GarageSync = (() => {
  'use strict'
  const { origin } = window.keeperConfig
  const files = () => window.DriverFiles
  const encode = (value) => new TextEncoder().encode(value)
  const base64 = (bytes) =>
    btoa(String.fromCharCode(...new Uint8Array(bytes)))
      .replaceAll('+', '-')
      .replaceAll('/', '_')
      .replaceAll('=', '')
  const random = (size = 32) => crypto.getRandomValues(new Uint8Array(size))
  const hash = async (value) => base64(await crypto.subtle.digest('SHA-256', encode(value)))
  const key = () => 'TA1-' + base64(random())
  function problem(code) {
    return Object.assign(new Error('Treehouse account'), { code })
  }
  async function credential(value) {
    if (!/^TA1-[A-Za-z0-9_-]{43}$/.test(value)) throw problem('key')
    return hash('Treehouse Arcade | garage | 1 | ' + value)
  }
  // A non-extractable device key keeps the sign-in out of plain text settings.
  // A linked browser remains trusted until explicitly disconnected.
  async function wrap(secret) {
    const device = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, [
      'encrypt',
      'decrypt',
    ])
    const iv = random(12)
    const cipher = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv, additionalData: encode(origin) },
      device,
      encode(secret)
    )
    return { device, iv, cipher, ref: await hash(secret) }
  }
  async function unwrap(entry) {
    const plain = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: entry.iv, additionalData: encode(origin) },
      entry.device,
      entry.cipher
    )
    return new TextDecoder().decode(plain)
  }
  let connection
  function database() {
    return (connection ??= new Promise((resolve, reject) => {
      const req = indexedDB.open('treehouse:garage:' + origin, 1)
      req.onupgradeneeded = () => {
        const drivers = req.result.createObjectStore('accounts', { keyPath: 'slot' })
        drivers.createIndex('ref', 'ref', { unique: true })
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = req.onblocked = () => reject(problem('storage'))
    }))
  }
  async function transact(edit, fn) {
    const db = await database()
    return new Promise((resolve, reject) => {
      const tx = db.transaction('accounts', edit ? 'readwrite' : 'readonly')
      const req = fn(tx.objectStore('accounts'))
      tx.oncomplete = () => resolve(req.result)
      tx.onabort = () => reject(problem('storage'))
    })
  }
  const put = (entry) => transact(true, (s) => s.put(entry))
  const remove = (slot) => transact(true, (s) => s.delete(slot))
  const generation = (slot) => localStorage.getItem('treehouse:midnight:drivers:v1:records:' + slot)
  async function read(slot) {
    const state = await transact(false, (s) => s.get(slot))
    // An imported file or a different account must never inherit a link.
    if (state && state.generation !== generation(slot)) return null
    return state
  }
  // A slot number and a revision can both be reused by another account.
  // Retain only a local identity marker for the lifetime of the open dialog.
  const marker = ({ ref, generation }) => ({ ref, generation })
  function matches(entry, expected) {
    return (
      entry && expected && entry.ref === expected.ref && entry.generation === expected.generation
    )
  }
  async function linked(slot, expected) {
    const entry = await read(slot)
    if (!matches(entry, expected)) throw problem('changed')
    return entry
  }
  function unchanged(entry) {
    if (entry.generation !== generation(entry.slot)) throw problem('changed')
  }
  async function request(secret, method = 'GET', body, version) {
    if (!navigator.onLine) throw problem('offline')
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 12000)
    try {
      // An offline retry may have been queued by another build. Check the
      // envelope before sending it but keep its exact bytes for idempotency.
      if (method === 'PUT') files().validate(body.snapshot)
      const headers = { Authorization: 'Bearer ' + secret }
      if (body) headers['Content-Type'] = 'application/json'
      const response = await fetch(
        origin + '/v1/driver' + (version ? '?revision=' + Number(version) : ''),
        {
          method,
          headers,
          body: body ? JSON.stringify(body) : undefined,
          credentials: 'omit',
          referrerPolicy: 'no-referrer',
          redirect: 'error',
          cache: 'no-store',
          signal: controller.signal,
        }
      )
      if (!response.ok)
        throw problem(
          {
            400: 'invalid',
            403: 'verify',
            404: 'missing',
            409: 'conflict',
            413: 'size',
            429: 'limit',
          }[response.status] || 'unavailable'
        )
      const data = await response.json()
      if (method === 'DELETE' && data.deleted === true) return data
      if (
        !Number.isSafeInteger(data.revision) ||
        data.revision < 1 ||
        !Array.isArray(data.history) ||
        !Number.isSafeInteger(data.updatedAt)
      )
        throw problem('invalid')
      data.snapshot = files().validate(data.snapshot)
      return data
    } catch (e) {
      if (e.message === 'Treehouse account') throw e
      throw problem(e.name === 'AbortError' || e.name === 'TypeError' ? 'offline' : 'invalid')
    } finally {
      clearTimeout(timer)
    }
  }
  const fingerprint = (data) => hash(JSON.stringify(data))
  const queue = new Map()
  function lock(slot, task) {
    if (navigator.locks) return navigator.locks.request('keeper:' + origin + ':' + slot, task)
    const next = (queue.get(slot) ?? Promise.resolve()).then(task, task)
    queue.set(
      slot,
      next.catch(() => {})
    )
    return next
  }
  const notices = new Map()
  function notify(slot, status) {
    notices.set(slot, status)
    window.Keeper?.refresh()
  }
  function status(slot) {
    return notices.get(slot)
  }
  async function accept(entry, response, snapshot = response.snapshot) {
    entry.base = response.revision
    entry.at = response.updatedAt
    entry.hash = await fingerprint(snapshot)
    unchanged(entry)
    entry.pending = null
    await put(entry)
    unchanged(entry)
    notify(entry.slot, 'saved')
  }
  async function create(slot, value, challenge, confirmed) {
    return lock(slot, async () => {
      if (await read(slot)) throw problem('linked')
      const current = generation(slot)
      const snapshot = files().committed(slot)
      if (!snapshot) throw problem('empty')
      if (JSON.stringify(snapshot) !== JSON.stringify(confirmed)) throw problem('changed')
      const secret = await credential(value)
      const entry = { slot, generation: current, ...(await wrap(secret)) }
      unchanged(entry)
      const data = await request(secret, 'PUT', {
        base: 0,
        snapshot,
        // A dropped signup response must be retryable with the saved key.
        // D1 also compares the snapshot before returning its original receipt.
        mutation: await hash('Treehouse Arcade | first backup | ' + secret),
        challenge,
      })
      await accept(entry, data, snapshot)
      return { ...data, link: marker(entry) }
    })
  }
  // A retry reuses the exact body until acknowledged. Newer local edits
  // remain in the save and are compared again after the pending write.
  async function send(entry, secret, snapshot, base, replaceProject = false) {
    unchanged(entry)
    entry.pending = { base, mutation: base64(random(18)), snapshot }
    // Only a confirmed restore or override can replace a later chapter's
    // format with an earlier one. Keep this choice across a dropped response.
    if (replaceProject && snapshot.version < 6) entry.pending.replaceProject = true
    await put(entry)
    const reply = await request(secret, 'PUT', entry.pending)
    await accept(entry, reply, snapshot)
    return reply
  }
  async function check(slot, forceRead = false, expected) {
    return lock(slot, async () => {
      const entry = expected ? await linked(slot, expected) : await read(slot)
      if (!entry) {
        notify(slot, 'guest')
        return null
      }
      const secret = await unwrap(entry)
      if (entry.pending) {
        const reply = await request(secret, 'PUT', entry.pending)
        if (entry.generation !== generation(slot)) throw problem('changed')
        await accept(entry, reply, entry.pending.snapshot)
      }
      const snapshot = files().committed(slot)
      if (!snapshot) throw problem('empty')
      if (entry.hash !== (await fingerprint(snapshot))) {
        notify(slot, 'syncing')
        return send(entry, secret, snapshot, entry.base)
      }
      if (!forceRead) {
        notify(slot, 'saved')
        return null
      }
      const remote = await request(secret)
      unchanged(entry)
      if (remote.revision !== entry.base) {
        if ((await fingerprint(remote.snapshot)) === entry.hash) await accept(entry, remote)
        else notify(slot, 'newer')
      } else notify(slot, 'saved')
      return remote
    }).catch((error) => {
      notify(slot, error.code || 'storage')
      throw error
    })
  }
  async function lookup(value) {
    await database()
    const secret = await credential(value)
    const ref = await hash(secret)
    const existing = await transact(false, (s) => s.index('ref').getKey(ref))
    if (existing != null)
      await lock(existing, async () => {
        const old = await transact(false, (s) => s.get(existing))
        if (old?.ref !== ref) return
        if (old.generation === generation(existing)) throw problem('linked')
        await remove(existing)
      })
    return { secret, remote: await request(secret) }
  }
  async function fetchVersion(slot, revision, expected) {
    return lock(slot, async () => {
      const state = await linked(slot, expected)
      const response = await request(await unwrap(state), 'GET', null, revision)
      unchanged(state)
      return response
    })
  }
  async function restore(remote, { secret, slot, head, expected }) {
    const device = secret ? await wrap(secret) : null
    const apply = (destination, commit) =>
      lock(destination, async () => {
        if (slot != null && slot !== destination) throw problem('slot')
        const selected = await read(destination)
        if (secret && selected) throw problem('linked')
        if (!secret && !matches(selected, expected)) throw problem('changed')
        const entry = selected || { slot: destination, ...device }
        commit()
        entry.generation = generation(destination)
        const data = files().snapshot(destination)
        if (!data) throw problem('invalid')
        if (head && head.revision !== remote.revision) {
          // Restore an older version as a new head, without erasing its successor.
          await send(entry, await unwrap(entry), data, head.revision, true)
        } else await accept(entry, remote, data)
        return destination
      })
    return files().preview(remote.snapshot, slot, null, 'cloud', apply)
  }
  async function publish(slot, remote, expected, confirmed) {
    return lock(slot, async () => {
      const entry = await linked(slot, expected)
      const data = files().committed(slot)
      if (!data || JSON.stringify(confirmed) !== JSON.stringify(data)) throw problem('changed')
      return send(entry, await unwrap(entry), data, remote.revision, true)
    })
  }
  async function disconnect(slot, revision, expected) {
    return lock(slot, async () => {
      const entry = await linked(slot, expected)
      if (revision) await request(await unwrap(entry), 'DELETE', { base: revision })
      await remove(slot)
      notify(slot, 'guest')
    })
  }
  async function unlinkReplaced(slot) {
    return lock(slot, async () => {
      // A delayed file-import event must not remove a newly linked account.
      const prior = await transact(false, (s) => s.get(slot))
      if (prior && prior.generation !== generation(slot)) {
        await remove(slot)
        notify(slot, 'guest')
      }
    })
  }
  const timers = new Map()
  function schedule(slot, force = false) {
    clearTimeout(timers.get(slot))
    timers.set(
      slot,
      setTimeout(() => check(slot, force).catch(() => {}), force ? 100 : 650)
    )
  }
  window.addEventListener('midnight:save', (e) => schedule(e.detail.slot))
  window.addEventListener('midnight:replaced', (e) => {
    void unlinkReplaced(e.detail.slot).catch(() => {})
  })
  window.addEventListener('midnight:slot', (e) => schedule(e.detail.slot, true))
  window.addEventListener('online', () => {
    for (const i of [0, 1, 2]) schedule(i, true)
  })
  let lastReturn = Date.now()
  document.addEventListener('visibilitychange', () => {
    if (document.hidden || Date.now() - lastReturn < 60000 || !files()) return
    lastReturn = Date.now()
    schedule(files().slot, true)
  })
  queueMicrotask(() => {
    for (const i of [0, 1, 2]) schedule(i, true)
  })
  return {
    key,
    read,
    marker,
    status,
    check,
    create,
    lookup,
    fetchVersion,
    restore,
    publish,
    disconnect,
  }
})()
