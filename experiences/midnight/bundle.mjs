import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { validateSitekey } from '../../src/lib/midnight-key.mjs'

// Music can be fetched after opt-in even when the rest of the game is offline.
// Keep the gated internet pilot effects-only until it has a media origin.
export async function bundleMidnight({
  offline = false,
  shelf = false,
  online = false,
  rooms = '',
  turnstileKey = '',
  keeper = /** @type {{ origin: string, sitekey: string } | null} */ (null),
  release = false,
  music = online ? 'off' : offline ? 'inline' : 'linked',
} = {}) {
  if (!['off', 'linked', 'inline'].includes(music)) throw Error('Unknown music delivery')
  if (rooms && !/^(?:https:\/\/[a-z0-9.-]+|http:\/\/127\.0\.0\.1:\d{1,5})$/.test(rooms)) {
    throw Error('Invalid room service')
  }
  validateSitekey(rooms, turnstileKey)
  if (keeper) {
    const local = /^http:\/\/127\.0\.0\.1:[1-9]\d{0,4}$/.test(keeper.origin)
    const hosted = release
      ? 'https://treehouse-saves.treezcode.workers.dev'
      : 'https://treehouse-saves-staging.treezcode.workers.dev'
    if (offline || online || !keeper.sitekey || (keeper.origin !== hosted && (!local || release))) {
      throw Error('Invalid Treehouse account service')
    }
    validateSitekey(keeper.origin, keeper.sitekey)
  }
  const game = (file) => readFile(join(process.cwd(), 'experiences/midnight', file), 'utf8')
  const vendor = (file) => readFile(join(process.cwd(), 'node_modules/three', file), 'utf8')
  const modules = [
    'drive.js',
    'racing.js',
    'traffic.js',
    'close-pass.js',
    'afterburn.js',
    'club.js',
    'crew-kit.js',
    'society.js',
    'lumen.js',
    'ghost-tape.js',
    'invitational.js',
    'cup-tour.js',
    'cup-podium.js',
    'night-lobby.js',
    'race-entry.js',
    'live.js',
    'dyno.js',
    'first-night.js',
    'pine-run.js',
    'second-runs.js',
    'second-keys.js',
    'long-runs.js',
    'long-way.js',
    'underground-runs.js',
    'underground.js',
    'legend-runs.js',
    'legend-pace.js',
    'legends.js',
    'mill-report.js',
    'driver-card.js',
    'identity.js',
    'mastery.js',
    'portable.js',
    'built.js',
    'desk.js',
    'textures.js',
    'harbor.js',
    'blackpine.js',
    'glass.js',
    'beacon.js',
    'sunbreak.js',
    'daybreak.js',
    'express.js',
    'pass.js',
    'coupe.js',
    'motorcade.js',
    'workshop.js',
    'second-bay.js',
    'long-stage.js',
    'garage-print.js',
    'road-print.js',
    'society-key.js',
    'workbench.js',
    'moving-up.js',
    'lookout.js',
    'homecoming.js',
    '../arcade/audio.js',
    'engine.js',
    'arrival.js',
    ...(music === 'off' ? [] : ['score.js', 'radio-art.js']),
    'radio.js',
    'ticket.js',
    'highlights.js',
    'touch.js',
    'race-camera.js',
    ...(keeper ? ['keeper-sync.js', 'keeper.js'] : []),
    'menu-fit.js',
    'main.js',
  ]
  const [template, css, license, three, ...parts] = await Promise.all([
    game('index.html'),
    Promise.all([
      game('style.css'),
      game('desk.css'),
      game('portable.css'),
      ...(keeper ? [game('keeper.css')] : []),
      game('first-night.css'),
      game('pine-run.css'),
      game('expressway.css'),
      game('density.css'),
      game('live.css'),
      game('night-lobby.css'),
      game('race-entry.css'),
      game('society.css'),
      game('identity.css'),
      game('moving-up.css'),
      game('mill-report.css'),
      game('radio.css'),
      ...(rooms ? [game('clubhouse.css')] : []),
      game('mastery.css'),
      game('touch.css'),
      game('afterburn.css'),
      game('race-camera.css'),
      game('cup-tour.css'),
      game('cup-podium.css'),
      game('second-keys.css'),
      game('long-way.css'),
      game('underground.css'),
      game('built.css'),
      game('menu-fit.css'),
      game('legends.css'),
      game('title.css'),
    ]).then((files) => files.join('\n')),
    vendor('LICENSE'),
    vendor('build/three.cjs'),
    game('astra-glass.json').then(
      (data) => 'window.astraGlass=' + JSON.stringify(JSON.parse(data))
    ),
    game('apex-glass.json').then((data) => 'window.apexGlass=' + JSON.stringify(JSON.parse(data))),
    game('apex-sunbreak.json').then(
      (data) => 'window.apexSunbreak=' + JSON.stringify(JSON.parse(data))
    ),
    ...modules.map(game),
  ])
  const bundle =
    '/*!\n' +
    license +
    '*/\nconst THREE={};(function(exports){\n' +
    three +
    '\n})(THREE);\n' +
    (rooms
      ? (await game('clubhouse.js'))
          .replace('/*clubhouse-service*/', JSON.stringify(rooms))
          .replace('/*clubhouse-key*/', JSON.stringify(turnstileKey)) + ';\n'
      : '') +
    (keeper
      ? 'window.keeperConfig=' +
        JSON.stringify({ origin: keeper.origin, sitekey: keeper.sitekey }) +
        ';\n'
      : '') +
    parts.join(';\n')
  let html = template
    .replace('/*style*/', () => css)
    .replace('/*bundle*/', () => bundle.replace(/<\/script/gi, '<\\/script'))
  if (release && !offline && !online) {
    const title = 'Midnight Motor Club | Free browser racing game'
    const description =
      'Start with a used car, build your garage and race five roads. Try all sixteen cars in Quick Play.' +
      (turnstileKey
        ? ' Host or join a private Race Night for 2–4 drivers.'
        : rooms
          ? ' Join a private Race Night with an invite.'
          : '')
    const url = 'https://buildwithtreez.com/play/midnight-motor-club'
    html = html
      .replace(
        '<meta name="robots" content="noindex">',
        '<meta name="robots" content="index, follow">\n<link rel="canonical" href="' +
          url +
          '">\n<meta property="og:url" content="' +
          url +
          '">'
      )
      .replace(/<title>[^<]+<\/title>/, '<title>' + title + '</title>')
      .replace(
        /<meta property="og:title" content="[^"]*">/,
        '<meta property="og:title" content="' +
          title +
          '">\n<meta name="twitter:title" content="' +
          title +
          '">'
      )
      .replace(
        /(<meta (?:name="description"|property="og:description") content=")[^"]*"/g,
        '$1' + description + '"'
      )
      .replace(
        /<meta property="og:image(:alt)?" content="([^"]+)">/g,
        (_, suffix, value) =>
          _ + '\n<meta name="twitter:image' + (suffix || '') + '" content="' + value + '">'
      )
      .replace(
        '<meta name="twitter:card"',
        '<meta name="twitter:description" content="' + description + '">\n<meta name="twitter:card"'
      )
  } else if (rooms)
    html = html.replace(
      'Midnight Motor Club · Midnight Radio</title>',
      'Midnight Motor Club · Treehouse Arcade</title>'
    )
  if (music === 'inline') {
    for (const path of new Set(html.match(/\/portfolio\/midnight\/[\w-]+\.mp3/g))) {
      const content = await readFile(join(process.cwd(), 'public', path))
      html = html.replaceAll(path, 'data:audio/mpeg;base64,' + content.toString('base64'))
    }
  }
  if (offline) {
    html = html.replaceAll(
      'href="/arcade"',
      shelf ? 'href="../index.html"' : 'href="https://buildwithtreez.com/"'
    )
    if (!shelf) html = html.replaceAll('Back to Treehouse Arcade', 'Visit Build With Treez')
  }
  return html
}
