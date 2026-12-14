// The station preference and sound permission have different lifetimes.
// Never start the AudioContext because a saved selection or a link exists.
window.MotorRadio = function () {
  const $ = (id) => document.getElementById(id)
  const tracks = window.midnightScore || {}
  const available = !!tracks.race
  const mixer = $('mixer')
  const presets = [
    [
      'sable',
      '88.4',
      'Sable FM',
      'Sable After Dark',
      'Club soundtrack',
      'Midnight Motor Club',
      '#ff9155',
    ],
    [
      'glass',
      '94.7',
      'Overpass',
      'Signal 847',
      'Drum and bass',
      'J. S. Bach · Prelude in C minor, BWV 847',
      '#73eeff',
    ],
    [
      'tide',
      '98.6',
      'Undertow',
      'Tide',
      'Liquid D&B',
      'J. S. Bach · Prelude in C major, BWV 846',
      '#66ffce',
    ],
    [
      'loft',
      '102.1',
      'The Loft',
      'Gymnopédie No. 1',
      'Lo-fi hip-hop',
      'Erik Satie · Loft edit',
      '#ffc387',
    ],
    [
      'dawn',
      '106.8',
      'First Light',
      'Clair de lune',
      'Downtempo',
      'Claude Debussy · Sunbreak edit',
      '#ffaba9',
    ],
  ].map(([id, frequency, name, title, genre, artist, color]) => ({
    id,
    frequency,
    name,
    title,
    genre,
    artist,
    color,
  }))
  const ids = presets.map((s) => s.id)
  const key = 'treehouse:midnight:radio:v1'
  const follows = ['sable', 'tide', 'tide', 'glass', 'dawn']
  const cuts = { garage: 'Garage', race: 'Race', harbor: 'Finish', replay: 'Replay' }
  let pinned = 'auto',
    saved = [],
    page = 'garage',
    driving = false,
    road = 0,
    liveRoad = null,
    shop = false,
    timer,
    art,
    current,
    status,
    frame,
    audition = false,
    musicPaused = false
  try {
    const pref = JSON.parse(localStorage.getItem(key))
    if (pref && [...ids, 'off'].includes(pref.station)) pinned = pref.station
    if (Array.isArray(pref?.favorites)) saved = ids.filter((id) => pref.favorites.includes(id))
  } catch {}
  function store() {
    try {
      localStorage.setItem(key, JSON.stringify({ station: pinned, favorites: saved }))
    } catch {}
  }
  // LAN guests fetch over the same invitation path. No audio or station
  // choice is sent through the room socket.
  const prefix = location.pathname.toUpperCase()
  if (/^\/[A-Z2-9]{8}$/.test(prefix))
    for (const track of Object.values(tracks))
      if (track.url.startsWith('/')) track.url = prefix + track.url
  function notice(message) {
    $('notice').textContent = message
    $('notice').hidden = false
    clearTimeout(timer)
    timer = setTimeout(() => ($('notice').hidden = true), 3200)
  }
  function route() {
    if (liveRoad) return liveRoad
    if ((page === 'race' || page === 'pause') && driving) return follows[road] || 'sable'
    return page === 'garage' && shop ? 'loft' : 'sable'
  }
  function station() {
    return presets.find((s) => s.id === (pinned === 'auto' ? route() : pinned)) || presets[0]
  }
  function cue() {
    if (!available || pinned === 'off') return ''
    const id = station().id
    if (id !== 'sable') return id
    if (audition) return 'race'
    if (page === 'result') return 'harbor'
    if (page === 'replay') return 'replay'
    if (liveRoad) return 'race'
    return (page === 'race' || page === 'pause') && driving ? 'race' : 'garage'
  }
  const sound = window.createArcadeSound({
    tracks,
    makeEffects: window.createMidnightEngine,
    wind: false,
    effectsTrim: 1.29,
    ambienceTrim: 2.25,
    report: notice,
    onChange(enabled) {
      $('sound').setAttribute('aria-pressed', String(enabled))
      $('sound').querySelector('span').innerText = enabled ? 'Sound on' : 'Sound off'
      $('listen').innerText = $('sound').title = enabled ? 'Mute sound' : 'Turn sound on'
      if (!enabled) status = ''
      render()
    },
    onPlayback: available
      ? (track, phase) => {
          if (track !== cue()) return
          status = phase
          render()
        }
      : undefined,
  })
  function tune(entrance, manual = false) {
    const track = cue()
    if (track !== current) status = ''
    current = track
    const grid = page === 'race' && !driving
    sound.setScene(page, track, {
      paused: page === 'pause' && !mixer.open,
      musicPaused,
      entrance,
      retune: manual,
      musicTrim: grid
        ? 0.36
        : liveRoad && page === 'lobby'
          ? 0.64
          : track === 'race'
            ? 0.91
            : cuts[track]
              ? 1
              : driving && page === 'race'
                ? 0.81
                : 0.72,
    })
    if (grid && available && pinned !== 'off') {
      const next = pinned === 'auto' ? follows[road] : pinned
      const upcoming = next === 'sable' ? 'race' : next
      if (upcoming !== track) sound.prepare(upcoming)
    }
    render()
  }
  function scene(mode, tick, entrance, course) {
    if (Number.isInteger(course)) road = course
    page = mode
    driving = !!tick
    // Stay with the outgoing road while the crew votes. A rematch picks up
    // the same loop without a trip through the garage track. Changes of road
    // still cue on green, with the countdown clear above both stations.
    if (!$('stage').classList.contains('linked') || (mode !== 'race' && mode !== 'lobby'))
      liveRoad = null
    else if (mode === 'race' && driving) liveRoad = follows[road] || 'sable'
    audition = false
    if (mode !== 'garage') shop = false
    tune(entrance)
  }
  function workshop(inside) {
    if (shop === inside) return
    shop = inside
    if (available && page === 'garage' && pinned === 'auto') tune()
  }
  function toggle() {
    sound.enable(!sound.enabled)
  }
  function select(id) {
    audition = false
    musicPaused = false
    pinned = id
    store()
    tune(undefined, true)
  }
  function skip(step) {
    if (!available) return
    const i = pinned === 'off' ? (step > 0 ? -1 : 0) : ids.indexOf(station().id)
    select(ids[(i + step + ids.length) % ids.length])
    if (!mixer.open)
      notice(station().name + '  /  ' + station().title + (sound.enabled ? '' : ' · Sound off'))
  }
  for (const [name, value] of Object.entries(sound.levels)) {
    const input = $(name)
    input.value = value
    const label = input.nextElementSibling
    label.value = value + '%'
    input.oninput = () => {
      sound.setLevel(name, input.value)
      label.value = input.value + '%'
      render()
    }
  }
  const pressed = (el, on) => el.setAttribute('aria-pressed', String(on))
  function render() {
    if (!available) return
    const s = station(),
      track = cue(),
      off = !track,
      enabled = sound.enabled
    const liked = !off && saved.includes(s.id)
    const line = !enabled
      ? 'Sound off'
      : off
        ? 'Driving only'
        : musicPaused
          ? 'Paused'
          : !sound.levels.music
            ? 'Music at zero'
            : status === 'loading'
              ? 'Tuning…'
              : status === 'error'
                ? 'Unavailable'
                : status === 'ended'
                  ? 'Finished'
                  : 'On air'
    const playing = line === 'On air'
    $('series').textContent = playing ? s.name + '  /  ' + s.title : 'M / C     01'
    $('mix').classList.toggle('onAir', playing)
    $('mix').title = playing ? 'Midnight Radio · ' + s.title : 'Midnight Radio'
    $('liveRadio').textContent = playing ? 'Radio · ' + s.name : 'Midnight Radio'
    mixer.style.setProperty('--dial', off ? '#b9c6de' : s.color)
    mixer.dataset.mode = pinned
    $('fmStatus').textContent = line
    $('fmTitle').textContent = off ? 'Engine only' : s.title
    $('credit').textContent = off
      ? 'Music off · Driving and ambience'
      : s.artist + (cuts[track] ? ' · ' + cuts[track] : '')
    $('fmBand').textContent = off ? 'M / C' : s.frequency + ' FM'
    $('fmStation').textContent = off ? 'Midnight Motor Club' : s.name + '   /   ' + s.genre
    $('fmInfo').textContent =
      page === 'race' && $('stage').classList.contains('linked')
        ? 'Race clock running'
        : status === 'error'
          ? 'Try another station'
          : pinned === 'auto'
            ? 'Follows the road'
            : off
              ? 'Music off'
              : 'Station pinned'
    $('fmCut').hidden = off || s.id !== 'sable' || page !== 'garage'
    $('fmCut').textContent = audition ? 'Garage cut' : 'Race cut'
    pressed($('fmCut'), audition)
    pressed($('fmAuto'), pinned === 'auto')
    pressed($('fmOff'), off)
    pressed($('fmStar'), liked)
    $('fmStar').hidden = off
    $('fmStar').setAttribute(
      'aria-label',
      liked ? 'Remove ' + s.name + ' from favorites' : 'Favorite ' + s.name
    )
    $('fmStar').title = $('fmStar').getAttribute('aria-label')
    const pause = enabled && !off && !musicPaused && status !== 'error' && status !== 'ended'
    $('fmPlay').setAttribute(
      'aria-label',
      pause ? 'Pause music' : !enabled ? 'Turn sound on' : 'Play music'
    )
    $('fmPlay').title = $('fmPlay').getAttribute('aria-label')
    $('fmPlay').classList.toggle('listening', pause)
    $('fmLive').classList.toggle('lit', playing)
    for (const button of $('fmList').children) {
      const id = button.dataset.station
      pressed(button, !off && s.id === id)
      button.classList.toggle('favorite', saved.includes(id))
    }
    if (mixer.open && art !== (off ? 'off' : s.id)) {
      art = off ? 'off' : s.id
      window.RadioArt($('fmCover'), art)
    }
  }
  const bars = new Uint8Array(256)
  function meter() {
    if (!mixer.open) return
    const c = $('fmScope').getContext('2d')
    sound.spectrum(bars)
    c.clearRect(0, 0, 240, 50)
    c.fillStyle = station().color
    for (let i = 0; i < 40; i++) {
      const j = Math.round(1.126 ** i)
      const h = Math.max(2, (bars[j] / 255) ** 2 * 48)
      c.fillRect(6 * i, 50 - h, 4, h)
    }
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      frame = requestAnimationFrame(meter)
  }
  const open = () => {
    if (mixer.open) return
    mixer.showModal()
    mixer.scrollTop = 0
    if (!available) return
    if (page === 'pause' || status === 'error') tune()
    render()
    meter()
  }
  $('listen').onclick = $('sound').onclick = toggle
  $('liveRadio').onclick = $('mix').onclick = open
  if (available) {
    const icon = (path) =>
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>'
    const star = icon('M12 2l3 6.3 6.9 1-5 4.9 1.2 6.8-6.1-3.2L5.9 21 7 14.2l-5-4.9 7-1Z')
    mixer.classList.add('equipped')
    $('mix').classList.add('radioKey')
    $('mix').innerHTML = icon('M2 10v4m5-8v12m5-15v18m5-14v10m5-7v4') + '<span>Radio</span>'
    $('mix').setAttribute('aria-label', 'Midnight Radio and sound settings')
    $('radio').innerHTML = 'Midnight <i>Radio</i>'
    $('receiver').hidden = false
    $('receiver').innerHTML = `
      <div class="fmDeck">
       <div class="fmPrint">
         <canvas id="fmCover" width="900" height="720" aria-hidden="true"></canvas>
         <div class="fmHead"><b id="fmBand"></b><span id="fmLive"><i></i><span id="fmStatus"></span></span></div>
         <div class="fmTag">
           <canvas id="fmScope" width="240" height="50" aria-hidden="true"></canvas>
           <span id="fmStation"></span>
           <strong id="fmTitle" aria-live="polite"></strong>
         </div>
       </div>
       <div id="fmByline"></div>
       <div class="fmControls">
        <button type="button" id="fmStar">${star}</button>
        <button type="button" id="fmPrev" aria-label="Previous station">${icon('M6 4v16M19 5 9 12l10 7Z')}</button>
        <button type="button" id="fmPlay">${icon('M7 4 20 12 7 20Z')}${icon('M6 5h4v14H6ZM14 5h4v14h-4Z')}</button>
        <button type="button" id="fmNext" aria-label="Next station">${icon('M18 4v16M5 5l10 7L5 19Z')}</button>
        <button type="button" id="fmCut"></button>
       </div>
      </div>
      <div class="fmBank">
        <div class="fmMode"><button type="button" id="fmAuto">Auto</button><button type="button" id="fmOff">Engine only</button></div>
        <div id="fmList" role="group" aria-label="Pin a station">${presets
          .map(
            (s) =>
              '<button type="button" data-station="' +
              s.id +
              '" style="--ink:' +
              s.color +
              '"><span class="fmIndex">' +
              s.frequency +
              '</span><strong>' +
              s.name +
              '</strong><small>' +
              s.genre +
              '</small>' +
              star +
              '</button>'
          )
          .join('')}</div>
      </div>`
    $('credit').hidden = false
    $('fmByline').append($('credit'))
    $('fmAuto').onclick = () => select('auto')
    $('fmOff').onclick = () => select('off')
    $('fmPrev').onclick = () => skip(-1)
    $('fmNext').onclick = () => skip(1)
    $('fmPlay').onclick = () => {
      if (pinned === 'off') select('auto')
      else {
        musicPaused = $('fmPlay').classList.contains('listening')
        tune(undefined, true)
      }
      if (!sound.enabled) toggle()
    }
    $('fmStar').onclick = () => {
      const id = station().id
      saved = saved.includes(id) ? saved.filter((k) => k !== id) : [...saved, id]
      store()
      render()
    }
    $('fmCut').onclick = () => {
      audition = !audition
      musicPaused = false
      tune(undefined, true)
    }
    for (const button of $('fmList').children) button.onclick = () => select(button.dataset.station)
    $('radio').insertAdjacentHTML('afterend', '<span id="fmInfo"></span>')
    mixer.addEventListener('close', () => {
      cancelAnimationFrame(frame)
      if (page === 'pause') tune()
      if (location.hash === '#radio')
        history.replaceState(null, '', location.pathname + location.search)
    })
  } else {
    $('music').parentElement.hidden = true
    $('liveRadio').textContent = 'Sound'
    $('credit').textContent = 'This playtest includes driving sounds and ambience only.'
    $('credit').classList.add('effectsOnly')
    $('credit').hidden = false
  }
  function prepareFinish() {
    if (pinned === 'auto' || pinned === 'sable') sound.prepare('harbor')
  }
  return Object.assign(sound, { open, toggle, scene, workshop, skip, available, prepareFinish })
}
