import { validateSitekey } from './midnight-key.mjs'

// Resolve the build once. The production site never inherits the test host,
// and an ordinary deploy preview cannot open rooms on the production service.
export function midnightRelease(env: Record<string, string | undefined>) {
  const production = env.CONTEXT === 'production'
  const published = production && env.MIDNIGHT_RELEASE === '1'
  const preview = !production && env.NEXT_PUBLIC_MIDNIGHT_CLUBHOUSE === '1'
  const rooms = (published ? env.MIDNIGHT_ROOMS : preview ? env.CLUBHOUSE_ROOMS : '') ?? ''
  if (
    published &&
    rooms &&
    ![
      'https://race.buildwithtreez.com',
      'https://midnight-clubhouse.treezcode.workers.dev',
    ].includes(rooms)
  ) {
    throw new Error('MIDNIGHT_ROOMS must be the dedicated production race service origin')
  }
  const port = /^http:\/\/127\.0\.0\.1:([1-9]\d{0,4})$/.exec(rooms)?.[1]
  if (
    preview &&
    rooms &&
    rooms !== 'https://midnight-clubhouse-staging.treezcode.workers.dev' &&
    !(port && Number(port) <= 65535)
  ) {
    throw new Error('CLUBHOUSE_ROOMS must be the staging race service origin or loopback')
  }
  // With rooms off, the site also loses the widget and its CSP permissions.
  const turnstileKey = rooms
    ? ((published ? env.MIDNIGHT_TURNSTILE_SITEKEY : env.CLUBHOUSE_TURNSTILE_SITEKEY) ?? '')
    : ''
  validateSitekey(rooms, turnstileKey)
  return { published, preview, rooms, turnstileKey }
}

// Independent of Race Night. Never send a preview driver's key to production.
export function keeperRelease(env: Record<string, string | undefined>) {
  const { published, preview } = midnightRelease(env)
  const sitekey = published
    ? env.MIDNIGHT_KEEPER_SITEKEY
    : preview
      ? env.CLUBHOUSE_KEEPER_SITEKEY
      : ''
  if (!sitekey) return null
  const origin = published
    ? 'https://treehouse-saves.treezcode.workers.dev'
    : 'https://treehouse-saves-staging.treezcode.workers.dev'
  validateSitekey(origin, sitekey)
  return { origin, sitekey }
}
