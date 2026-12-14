// Local Worker simulation via the installed cf runtime. No account or host key.
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { buildClubhouse, compatibilityDate } from './pack.mjs'

export function cfRuntime() {
  const base =
    process.env.CF_PACKAGE ||
    (process.env.APPDATA && join(process.env.APPDATA, 'npm/node_modules/cf'))
  if (!base) return null
  const fromCF = createRequire(join(base, 'package.json'))
  try {
    return fromCF('miniflare')
  } catch (e) {
    if (e.code === 'MODULE_NOT_FOUND') return null
    throw e
  }
}

export async function simulate(options, port = 0) {
  const runtime = cfRuntime()
  if (!runtime) throw Error('Set CF_PACKAGE to the installed cf package directory')
  const { Miniflare, convertV4MiniflareOptions } = runtime
  const mf = new Miniflare({
    ...convertV4MiniflareOptions({
      modules: true,
      script: await buildClubhouse(options),
      compatibilityDate,
      host: '127.0.0.1',
      port,
      ...(options.verification
        ? {
            bindings: { TURNSTILE_SECRET: 'simulated' },
            outboundService: options.verification,
          }
        : {}),
      https: !options.local,
      durableObjects: { CLUB: { className: 'Clubhouse', useSQLite: true } },
    }),
    ...(options.persist ? { resourcePersistencePath: options.persist } : {}),
  })
  try {
    const { origin } = await mf.ready
    return { origin, close: () => mf.dispose() }
  } catch (error) {
    await mf.dispose()
    throw error
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const siteOrigin = process.env.CLUBHOUSE_SITE_ORIGIN || 'http://127.0.0.1:4360'
  const port = Number(process.env.CLUBHOUSE_PORT || '4353')
  const server = await simulate({ siteOrigin, local: true }, port)
  console.log('Local Clubhouse simulator', server.origin, 'for', siteOrigin)
  const stop = async () => {
    await server.close()
    process.exit(0)
  }
  process.once('SIGINT', stop)
  process.once('SIGTERM', stop)
}
