// Only the referee, coordinator and room adapter belong in this package.
import { readFile, mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'

export const compatibilityDate = '2026-06-01'
const productionOrigin = 'https://buildwithtreez.com'
const modules = [
  '../drive.js',
  '../traffic.js',
  '../club.js',
  '../crew-kit.js',
  '../ghost-tape.js',
  '../referee.mjs',
  '../invitational.js',
  '../race-rooms.mjs',
  'budget.mjs',
  'service.mjs',
  'worker.mjs',
]

export async function buildClubhouse({
  siteOrigin,
  secondaryOrigin = '',
  hostDigest = '',
  controlDigest = '',
  openInvitations = false,
  closed = false,
  local = false,
}) {
  const url = new URL(siteOrigin)
  if (
    url.origin !== siteOrigin ||
    (local ? url.hostname !== '127.0.0.1' : url.protocol !== 'https:')
  )
    throw Error('Use the exact HTTPS game origin without a path or trailing slash')
  // Only the two staging aliases may share a coordinator. Embed the exact
  // values, never an origin pattern, in the generated Worker.
  if (
    secondaryOrigin !== '' &&
    (!/^https:\/\/clubhouse-[a-f0-9]+--buildwithtreez\.netlify\.app$/.test(siteOrigin) ||
      typeof secondaryOrigin !== 'string' ||
      !/^https:\/\/safekeeping-[a-f0-9]+--buildwithtreez\.netlify\.app$/.test(secondaryOrigin))
  )
    throw Error('A secondary origin requires the Clubhouse and Safe Keeping staging previews')
  if ((!local && !closed) || hostDigest) {
    if (!/^[a-f0-9]{64}$/.test(hostDigest))
      throw Error('An open service requires the lowercase SHA-256 digest of the host credential')
  }
  if (controlDigest && (!/^[a-f0-9]{64}$/.test(controlDigest) || controlDigest === hostDigest))
    throw Error('Race Control requires an independent credential digest')
  if (openInvitations && (closed || !controlDigest || !hostDigest))
    throw Error('Open Invitations needs both private credentials and an open Worker')
  const controlPage = controlDigest
    ? await readFile(new URL('control.html', import.meta.url), 'utf8')
    : ''
  const config = {
    siteOrigin,
    secondaryOrigin,
    hostDigest,
    controlDigest,
    controlPage,
    openInvitations,
    closed,
    local,
  }
  const settings = Object.entries(config).map(([k, v]) => 'const ' + k + '=' + JSON.stringify(v))
  const scripts = await Promise.all(
    modules.map(async (file) => {
      const source = await readFile(new URL(file, import.meta.url), 'utf8')
      // Relative imports are inlined above in dependency order. Handle both
      // single-line and formatter-wrapped lists, retaining cloudflare:workers.
      return source.replace(/^import\s+(?:\{[^}]*\}\s+from\s+)?['"]\.\.?\/[^'"]+['"];?\s*$/gm, '')
    })
  )
  return [...settings, ...scripts].join(';\n')
}

export async function stageClubhouse({
  siteOrigin,
  secondaryOrigin,
  hostDigest,
  controlDigest,
  openInvitations,
  closed,
  production = false,
  root = join(
    process.cwd(),
    production ? 'build/midnight-production-rooms' : 'build/clubhouse-rooms'
  ),
}) {
  if (production !== (siteOrigin === productionOrigin))
    throw Error('The production Worker and the public game origin must be used together')
  const name = production ? 'midnight-clubhouse' : 'midnight-clubhouse-staging'
  const worker = await buildClubhouse({
    siteOrigin,
    secondaryOrigin,
    hostDigest,
    controlDigest,
    openInvitations,
    closed,
  })
  const folder = join(root, '.cloudflare/output/v0')
  const out = join(folder, 'workers/default')
  const config = {
    name,
    compatibilityDate,
    workersDev: true,
    previewUrls: false,
    exports: { Clubhouse: { type: 'durable-object', storage: 'sqlite' } },
    env: { CLUB: { type: 'durable-object', worker: name, exportName: 'Clubhouse' } },
    manifest: {
      type: 'complete',
      mainModule: 'index.mjs',
      modules: { 'index.mjs': { type: 'esm' } },
    },
  }
  await mkdir(join(out, 'bundle'), { recursive: true })
  await Promise.all([
    writeFile(join(folder, 'config.json'), JSON.stringify({ buildContext: { isPreview: false } })),
    writeFile(join(out, 'worker.config.json'), JSON.stringify(config)),
    writeFile(join(out, 'bundle/index.mjs'), worker),
  ])
  return {
    name,
    closed: !!closed,
    sha256: createHash('sha256').update(worker).digest('hex'),
    gzipBytes: gzipSync(worker).length,
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.slice(2).some((arg) => !['--closed', '--production'].includes(arg)))
    throw Error('Only --closed and --production are supported')
  const closed = process.argv.includes('--closed')
  const production = process.argv.includes('--production')
  const digest = production ? process.env.MIDNIGHT_HOST_SHA256 : process.env.CLUBHOUSE_HOST_SHA256
  const control = production
    ? process.env.MIDNIGHT_CONTROL_SHA256
    : process.env.CLUBHOUSE_CONTROL_SHA256
  const open = production
    ? process.env.MIDNIGHT_OPEN_INVITATIONS
    : process.env.CLUBHOUSE_OPEN_INVITATIONS
  if (production && !closed && control && control === process.env.CLUBHOUSE_CONTROL_SHA256)
    throw Error('Use a separate production control credential')
  if (production && !closed && digest && digest === process.env.CLUBHOUSE_HOST_SHA256)
    throw Error('Use a separate production host credential')
  console.log(
    await stageClubhouse({
      production,
      siteOrigin: production ? productionOrigin : process.env.CLUBHOUSE_SITE_ORIGIN,
      secondaryOrigin: production ? '' : process.env.CLUBHOUSE_SECONDARY_ORIGIN,
      hostDigest: closed ? '' : digest,
      controlDigest: closed ? '' : control,
      openInvitations: !closed && open === '1',
      closed,
    })
  )
}
