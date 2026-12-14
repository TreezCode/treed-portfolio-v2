// A sitekey is the only Turnstile value that belongs in the game HTML.
// Reject test widgets, longer secret keys and private Race Night credentials.
export function validateSitekey(rooms, key) {
  if (key === '') return
  const port = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})$/.exec(rooms)?.[1]
  if (key === 'local' && port && Number(port) <= 65535) return
  if (typeof key !== 'string' || !/^0x4[\w-]{21,23}$/.test(key) || !rooms.startsWith('https://')) {
    throw Error('Expected a public Turnstile sitekey for HTTPS rooms or local for loopback')
  }
}
