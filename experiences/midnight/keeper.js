// Safe Keeping. One portable Midnight garage per optional Treehouse account.
window.Keeper = (() => {
  const sync = window.GarageSync
  const { sitekey } = window.keeperConfig
  const local = sitekey === 'local'
  const el = document.createElement('dialog')
  el.id = 'keeper'
  el.setAttribute('aria-labelledby', 'keeperTitle')
  const files = () => window.DriverFiles
  const q = (s) => el.querySelector(s)
  const title = (code) =>
    ({
      saved: 'Saved',
      syncing: 'Saving…',
      offline: 'Offline · pending',
      conflict: 'Compare saves',
      newer: 'Update available',
      storage: 'Check storage',
      guest: 'Connect',
      missing: 'Disconnected',
      empty: 'No driver',
      limit: 'Waiting for space',
    })[code] || 'Check backup'
  const messages = {
    key: 'Enter the entire private key, starting with TA1-.',
    linked: 'That driver or slot is already linked. Open its account to disconnect it first.',
    missing: 'No garage found. Check your private key and the site you are using.',
    storage: 'Device storage is unavailable. Keep a driver file before closing.',
    slot: 'Restore to the original linked slot.',
    offline: 'Could not connect. Keep playing here and retry when you’re online.',
    changed: 'This driver changed. Reopen the account to check the newest version.',
    limit: 'The free service is at capacity. Your local save stays here. Try again later.',
    size: 'This save is too large. Keep a local file.',
    empty: 'Save your license or start a career first.',
    invalid: 'This version cannot open that save. Keep your existing driver file.',
    unavailable: 'The backup service is unavailable. Try again later.',
    verify: 'Verification expired. Start a new key and try again.',
    conflict: 'This garage changed on another device. Review both saves before continuing.',
  }
  const date = (when) =>
    new Date(when).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  const money = (n) => Club.cash(n)
  const digits = (n) => String(n).padStart(2, '0')
  const esc = (s) =>
    String(s)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
  const button = (id, name, cls = '') =>
    '<button type="button" data-do="' + id + '" class="' + cls + '">' + name + '</button>'
  const back = () => button('home', '‹ Back', 'minor')
  let slot,
    ticket = 0,
    widget,
    remote,
    link,
    confirmed,
    pendingKey,
    busy = false
  const art = `<svg class="keyArt" viewBox="0 0 246 135" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ka-metal" x2=".3" y2="1"><stop stop-color="#fff5dc"/><stop offset=".26" stop-color="#8593b1"/><stop offset=".53" stop-color="#edf1f8"/><stop offset="1" stop-color="#61647d"/></linearGradient>
      <linearGradient id="ka-tab" x2=".8" y2="1"><stop stop-color="#373b58"/><stop offset="1" stop-color="#070a18"/></linearGradient>
    </defs>
    <g stroke="currentColor" opacity=".42"><path d="M3 47H61L95 13H212M4 120H143L181 82H244"/><path stroke-dasharray="2 5" d="M1 52H61L95 18H245M12 126H143L181 88H242"/></g>
    <g transform="rotate(-19 121 65)">
      <path fill="url(#ka-metal)" d="M108 52H207L221 65 207 77H198L191 70 184 77H174L166 68 158 77H147L139 71 134 77H108Z"/>
      <path d="M115 60H210M116 64H172" stroke="#485269" stroke-width="3"/>
      <path d="M53 27H111L132 46V84L111 104H53Q34 104 34 85V46Q34 27 53 27Z" fill="url(#ka-tab)" stroke="url(#ka-metal)" stroke-width="3"/>
      <path d="M57 35H108L123 50V80L108 95H57Q43 95 43 81V49Q43 35 57 35Z" stroke="currentColor" stroke-width="2"/>
      <path fill="currentColor" d="M65 77L78 52H85L72 77ZM76 77L89 52H96L83 77ZM87 77L100 52H107L94 77Z"/>
      <circle cx="52" cy="65" r="6" fill="#080912" stroke="#797f96" stroke-width="2"/>
      <path d="M52 65C52 39 7 39 7 66C7 83 21 88 33 86" stroke="url(#ka-metal)" stroke-width="5"/>
    </g>
  </svg>`
  function clearWidget() {
    if (widget != null) window.turnstile?.remove(widget)
    widget = null
  }
  async function refresh() {
    const nudge = document.querySelector('#garage .homeLinks .driver')
    if (nudge && files()) {
      const issue = sync.status(files().slot)
      const needsReview = [
        'newer',
        'conflict',
        'missing',
        'offline',
        'limit',
        'unavailable',
      ].includes(issue)
      nudge.classList.toggle('updatePending', needsReview)
      if (needsReview) {
        nudge.setAttribute('title', title(issue))
        nudge.setAttribute('aria-label', nudge.innerText + ' · ' + title(issue))
      } else {
        nudge.removeAttribute('title')
        nudge.removeAttribute('aria-label')
      }
    }
    const mark = document.querySelector('[data-keeper-status]')
    if (!mark || !files()) return
    const i = files().slot
    try {
      const data = await sync.read(i)
      if (mark.isConnected) mark.textContent = data ? title(sync.status(i) || 'saved') : 'Connect'
    } catch {
      mark.textContent = 'Device only'
    }
  }
  function show(heading, html, info) {
    clearWidget()
    const data = info ?? files().snapshot(slot)
    const profile = data?.profile
    const driver = profile ? Club.driverName(profile, slot) : 'New driver'
    const style = profile?.identity?.color
    el.style.setProperty('--ink', /^#[0-9a-f]{6}$/i.test(style) ? style : '#9deffd')
    el.innerHTML = `<header class="safeHead"><span>Treehouse Arcade &nbsp; / &nbsp; ${local ? 'Local test' : 'Account'}</span>${button('exit', '×')}</header>
      <div class="safeBody">
        <div class="safePass">
          <div><span>Midnight Motor Club</span><b>#${esc(profile?.identity?.number || digits(slot + 1))}</b></div>
          ${art}
          <strong>${esc(driver)}</strong>
          <div class="safeTotals"><span><b>${profile?.races ?? 0}</b>Races</span><span><b>${Object.keys(profile?.garage || {}).length}</b>Cars</span><span><b>${esc(money(profile?.money ?? 0))}</b>Wallet</span></div>
        </div>
        <section><h2 id="keeperTitle" tabindex="-1">${heading}</h2>${html}
        <p id="keeperError" role="alert"></p></section>
      </div>`
    q('[data-do=exit]').setAttribute('aria-label', 'Close account')
    if (el.open) q('h2').focus({ preventScroll: true })
    el.scrollTop = 0
  }
  function feedback(e) {
    const error = q('#keeperError')
    if (error)
      error.textContent =
        messages[e?.code] || 'Could not complete that action. Check your driver and retry.'
  }
  function guest() {
    const ready = files().snapshot(slot)
    show(
      'Safe Keeping',
      `<p>${local ? 'Test this garage on this computer. Saves here stay separate from the public arcade.' : 'Take your garage to another device with a private Treehouse key.'}</p>
      <p>${ready ? 'Back up this driver, cars, upgrades, records and first race memory. Other ghosts stay here.' : 'Create a driver’s license to start a backup, or bring a garage from another device.'}</p>
      ${ready ? button('new', 'Create account', 'primary') : button('license', 'Create driver’s license', 'primary')}
      ${button('join', 'I have a garage key')}
      <small>One account per driver. Guest play is always available.</small>`
    )
  }
  function join() {
    show(
      'Bring your garage',
      `<label for="keeperInput">Private garage key</label>
      <input id="keeperInput" type="password" placeholder="TA1-…" spellcheck="false" autocomplete="off" autocapitalize="off" maxlength="80">
      <p>Use a trusted device. You’ll review the garage before linking it. This browser will stay signed in.</p>
      ${button('find', 'Find my garage', 'primary')}${back()}`
    )
    q('#keeperInput').focus()
  }
  function setup() {
    confirmed = files().snapshot(slot)
    pendingKey = sync.key()
    show(
      'Keep your key',
      `<p>This key signs you in on other devices. Anyone with it can access or delete your garage. No email reset is available.</p>
      <input id="keeperNew" type="password" readonly value="${pendingKey}" aria-label="Private garage key" autocomplete="off">
      <div class="safeRow">${button('show', 'Reveal')}${button('copy', 'Copy key')}${button('file', 'Save key')}</div>
      <label class="safeCheck"><input type="checkbox" id="keeperSaved">I saved my key. Keep me signed in on this device.</label>
      <div id="keeperChallenge"></div>
      ${button('create', 'Back up driver', 'primary')}${back()}`
    )
    const action = q('[data-do=create]')
    const saved = q('#keeperSaved')
    const update = () => {
      action.disabled = !saved.checked || (!local && !action.dataset.proof)
    }
    saved.onchange = update
    update()
    if (!local) void verify(action, update).catch(feedback)
  }
  async function verify(action, update) {
    if (!window.turnstile?.render) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script')
        script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
        script.onload = resolve
        script.onerror = () => reject({ code: 'verify' })
        document.head.append(script)
      })
    }
    if (!action.isConnected || !el.open) return
    const clear = () => {
      delete action.dataset.proof
      update()
    }
    widget = window.turnstile.render(q('#keeperChallenge'), {
      sitekey,
      action: 'keeper_signup',
      theme: 'dark',
      size: 'flexible',
      callback: (token) => {
        action.dataset.proof = token
        update()
      },
      'expired-callback': clear,
      'error-callback': () => {
        clear()
        feedback({ code: 'verify' })
      },
    })
  }
  const clock = (time) => {
    const cs = Math.floor(time * 100)
    return Math.floor(cs / 6000) + ':' + digits(Math.floor(cs / 100) % 60) + '.' + digits(cs % 100)
  }
  function legendsChanges(profile, other) {
    const a = profile.legends
    const b = other.legends
    if (!a && !b) return []
    if (!a) return ['Club Legends · No runs']
    const rows = []
    function compare(label, run, rival) {
      if (run?.time === rival?.time && run?.met === rival?.met) return
      const mark = run
        ? TrackMastery.format(run.time) + (run.met ? ' · Cleared' : ' · Open')
        : 'No time'
      rows.push(label + ' · ' + mark)
    }
    const weeks = new Set([...Object.keys(a.weeks), ...Object.keys(b?.weeks || {})])
    for (const week of [...weeks].sort((x, y) => y - x)) {
      const monday = new Date(Date.UTC(1970, 0, 5 + Number(week) * 7))
      const date = monday.toLocaleDateString(undefined, {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
      for (let i = 0; i < 3; i++) {
        const stage = LegendRuns.weekly(Number(week), i)
        compare(
          date + ' · ' + Club.tracks[stage.track].name,
          a.weeks[week]?.[i],
          b?.weeks[week]?.[i]
        )
      }
    }
    for (const { id, name } of Club.cars)
      compare(name + ' signature', a.signatures[id], b?.signatures[id])
    if (!rows.length) return []
    return [PortableDriver.legendsLabel(Club.legendsSummary(profile)), ...rows]
  }
  function undergroundChanges(profile, other) {
    const a = profile.underground
    const b = other.underground
    if (JSON.stringify(a) === JSON.stringify(b)) return []
    if (!a) return ['Underground · Unopened']
    const sponsor = { apex: 'Apex Rubber', voltage: 'Voltage' }[a.sponsor] || 'No sponsor'
    const changes = ['Underground · ' + Club.rep(profile) + ' REP · ' + sponsor]
    for (const [i, run] of a.runs.entries()) {
      const otherRun = b?.runs[i] ?? null
      if (JSON.stringify(run) === JSON.stringify(otherRun)) continue
      const title = UndergroundRuns.names[i]
      if (!run) {
        changes.push(title + ' · No attempts')
        continue
      }
      const details = [title]
      if (run.time) details.push(clock(run.time))
      if (!run.time || run.attempts > 1) details.push(run.wins + '/' + run.attempts + ' won')
      if (run.marks & 1) details.push('Apex stamp')
      if (run.marks & 2) details.push('Voltage stamp')
      if (otherRun) {
        if (run.car !== otherRun.car) details.push(Club.getCar(run.car).name)
        if (run.lane !== otherRun.lane) details.push(run.lane ? 'Right fork' : 'Left fork')
        if (run.lastWon !== otherRun.lastWon)
          details.push(run.lastWon ? 'Won last race' : 'Lost last race')
        if (run.lastCar !== otherRun.lastCar)
          details.push('Last car ' + Club.getCar(run.lastCar).name)
        if (run.lastLane !== otherRun.lastLane)
          details.push(run.lastLane ? 'Last fork right' : 'Last fork left')
        if (run.lastLinks !== otherRun.lastLinks) details.push('Last chain ×' + run.lastLinks)
        if (run.lastImpacts !== otherRun.lastImpacts) details.push('Hits ' + run.lastImpacts)
      }
      changes.push(details.join(' · '))
    }
    return changes
  }
  function buildChanges(profile, other) {
    const rows = []
    if (!profile.builds && !other.builds) return rows
    for (const { id, name } of Club.roster) {
      const owned = !!profile.garage[id]
      const previous = !!other.garage[id]
      if (!owned && !previous) continue
      const details = []
      if (owned !== previous) details.push(owned ? 'Owned' : 'Not owned')
      if (owned) {
        for (const part of Club.buildParts) {
          const stage = Club.partLevel(profile, id, part.id)
          if (previous ? stage !== Club.partLevel(other, id, part.id) : stage)
            details.push(part.name + ' ' + ['stock', 'I', 'II', 'III'][stage])
        }
        if (!!profile.builds?.proven?.includes(id) !== !!other.builds?.proven?.includes(id))
          details.push(profile.builds?.proven?.includes(id) ? 'Works test passed' : 'No Works test')
      }
      if (details.length) rows.push(name + ' · ' + details.join(' · '))
    }
    return rows
  }
  // A faster split or a new road test need not change the balance or race count.
  // Compare the same events on both devices, in chapter order.
  function roadChanges(profile, other) {
    const changes = [
      ...buildChanges(profile, other),
      ...legendsChanges(profile, other),
      ...undergroundChanges(profile, other),
    ]
    for (const id of ['rookery', ...Object.keys(Club.trips)]) {
      const pine = id === 'rookery'
      const a = pine ? profile.second : profile.journey?.[id]
      const b = pine ? other.second : other.journey?.[id]
      if (!a && !b) continue
      const car = Club.getCar(id).name
      const events = pine ? SecondRuns.events : LongRuns.events[id]
      const times = (run, key) => (pine ? run?.[key]?.time : run?.times[key])
      const before = changes.length
      for (const [i, key] of (pine ? ['cold', 'line', 'mill'] : Club.trips[id]).entries()) {
        const time = times(a, key)
        if (time === times(b, key)) continue
        changes.push(events[i].title + ' · ' + (time ? clock(time) : 'No time'))
      }
      if (before === changes.length && !!a !== !!b)
        changes.push(car + (a ? ' · Discovered' : ' · Unopened'))
      if (!profile.builds && !other.builds && !!profile.garage[id] !== !!other.garage[id])
        changes.push(car + (profile.garage[id] ? ' · Owned' : ' · Not owned'))
    }
    return changes
  }
  function summary(label, data, other) {
    const d = files().describe(data)
    const changes = other ? roadChanges(data.profile, other.profile) : []
    const rows = changes.map((line) => '<small class="safeRun">' + esc(line) + '</small>')
    const more =
      rows.length > 1
        ? '<details><summary>' +
          (rows.length - 1) +
          ' more</summary>' +
          rows.slice(1).join('') +
          '</details>'
        : ''
    return (
      '<div class="versionLine"><strong>' +
      label +
      ' · ' +
      esc(d.name) +
      '</strong><small>' +
      d.races +
      (d.races === 1 ? ' race' : ' races') +
      ' · ' +
      d.cars +
      (d.cars === 1 ? ' car' : ' cars') +
      ' · ' +
      money(d.money) +
      '</small>' +
      (rows[0] || '') +
      more +
      '</div>'
    )
  }
  function compare(latest) {
    remote = latest
    const localDriver = files().snapshot(slot)
    show(
      'Compare saves',
      `<p>Choose the garage to keep. Progress and wallets stay separate.</p>
      ${summary('This device', localDriver, latest.snapshot)}
      ${summary('Backup ' + latest.revision, latest.snapshot, localDriver)}
      ${button('pull', 'Review backup', 'primary')}${button('push', 'Keep this device’s save')}${button('exit', 'Decide later', 'minor')}`
    )
  }
  function dashboard(current, notice = '') {
    remote = current
    const history = current.history.slice(1)
    show(
      'Garage saved',
      `<strong class="safeStamp">✓ Backup ${current.revision} · ${esc(date(current.updatedAt))}</strong>
      <p>${notice || 'Changes to this driver back up automatically. Check for updates when switching devices.'}</p>
      ${button('home', 'Check for updates', 'primary')}
      ${history.length ? '<small>Earlier versions</small><div class="safeHistory">' + history.map((h) => button('revision-' + Number(h.revision), '#' + Number(h.revision) + ' · ' + esc(date(h.updatedAt)) + ' ↗')).join('') + '</div>' : ''}
      <div class="safeRow">${button('unlink', 'Sign out', 'minor')}${button('delete', 'Delete account', 'minor')}</div>`
    )
  }
  async function home() {
    pendingKey = null
    remote = link = confirmed = null
    const seq = ++ticket
    let entry
    try {
      entry = await sync.read(slot)
      if (seq !== ticket) return
      if (!entry) return guest()
      link = sync.marker(entry)
      show('Safe Keeping', '<p>Checking your garage…</p>')
      let latest
      try {
        latest = await sync.check(slot, true, link)
      } catch (e) {
        if (e.code !== 'conflict') throw e
        latest = await sync.fetchVersion(slot, undefined, link)
      }
      if (seq !== ticket || !latest) return
      if (['newer', 'conflict'].includes(sync.status(slot))) return compare(latest)
      dashboard(latest)
    } catch (e) {
      if (seq !== ticket) return
      show(
        'On this device',
        '<p>' +
          (entry ? 'Last confirmed backup · ' + esc(date(entry.at)) : 'Sign-in is unavailable.') +
          '</p>' +
          button('home', 'Retry', 'primary') +
          (entry ? button('unlink', 'Sign out', 'minor') : '')
      )
      feedback(e)
    }
  }
  async function open() {
    if (el.open) return
    slot = files().slot
    if (!el.isConnected) document.getElementById('stage').append(el)
    show('Safe Keeping', '<p>Checking this device…</p>')
    el.showModal()
    await home()
  }
  async function restore(item, secret) {
    const destination = await sync.restore(item, {
      slot: secret ? undefined : slot,
      secret,
      head: secret ? null : remote,
      expected: link,
    })
    if (destination == null) return
    slot = destination
    await home()
  }
  async function act(id, target) {
    if (id === 'exit') return el.close()
    if (id === 'home') return home()
    if (id === 'new') return setup()
    if (id === 'license') {
      el.close()
      const license = document.getElementById('license')
      license.addEventListener('close', () => void open(), { once: true })
      document.querySelector('#garage [data-action="license"]').click()
      return
    }
    if (id === 'join') return join()
    if (id === 'show') {
      const show = q('#keeperNew').type === 'password'
      q('#keeperNew').type = show ? 'text' : 'password'
      target.textContent = show ? 'Hide' : 'Reveal'
      return
    }
    if (id === 'copy') {
      try {
        await navigator.clipboard.writeText(pendingKey)
        target.textContent = 'Copied'
      } catch {
        q('#keeperNew').type = 'text'
        q('#keeperNew').select()
        target.textContent = 'Selected'
      }
      return
    }
    if (id === 'file') {
      const a = document.createElement('a')
      a.href = URL.createObjectURL(new Blob([pendingKey + '\n'], { type: 'text/plain' }))
      a.download = 'Private-Treehouse-Key-' + digits(slot + 1) + '.txt'
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 30000)
      return
    }
    if (id === 'create') {
      if (!q('#keeperSaved').checked) return
      const latest = await sync.create(slot, pendingKey, target.dataset.proof, confirmed)
      pendingKey = null
      link = latest.link
      dashboard(
        latest,
        'Key linked. Use it in Treehouse account on your next device. Keep the key private.'
      )
      return
    }
    if (id === 'find') {
      const data = await sync.lookup(q('#keeperInput').value.trim())
      q('#keeperInput').value = ''
      return restore(data.remote, data.secret)
    }
    if (id === 'pull') return restore(remote)
    if (id === 'push') {
      confirmed = files().snapshot(slot)
      show(
        'Keep this save?',
        summary('This device', confirmed) +
          '<p>This replaces the current online save. The service keeps the three most recent versions.</p>' +
          button('publish', 'Use this save', 'primary') +
          back()
      )
      return
    }
    if (id === 'publish') return dashboard(await sync.publish(slot, remote, link, confirmed))
    if (id.startsWith('revision-')) {
      const item = await sync.fetchVersion(slot, Number(id.slice(9)), link)
      return restore(item)
    }
    if (id === 'unlink' || id === 'delete') {
      const erase = id === 'delete'
      show(
        erase ? 'Delete account?' : 'Sign out?',
        '<p>' +
          (erase
            ? 'This deletes the online versions for this key. Linked devices will lose access.'
            : 'Automatic backups will stop here. You’ll need the key to reconnect. Unsynced changes stay on this device.') +
          '</p><p>Your local driver stays playable.</p>' +
          button(
            erase ? 'erase' : 'leave',
            erase ? 'Delete all online saves' : 'Sign out here',
            erase ? 'danger' : 'primary'
          ) +
          back()
      )
      return
    }
    if (id === 'erase' || id === 'leave') {
      await sync.disconnect(slot, id === 'erase' ? remote.revision : null, link)
      await home()
    }
  }
  el.addEventListener('cancel', (e) => {
    if (busy) e.preventDefault()
  })
  el.addEventListener('close', () => {
    ticket++
    clearWidget()
    pendingKey = null
    remote = link = confirmed = null
    el.replaceChildren()
    refresh()
  })
  el.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.target.id === 'keeperInput') q('[data-do=find]').click()
  })
  el.onclick = async (e) => {
    const target = e.target.closest('[data-do]')
    if (!target || busy) return
    busy = true
    el.setAttribute('aria-busy', 'true')
    q('#keeperError').textContent = ''
    try {
      await act(target.dataset.do, target)
    } catch (error) {
      if (target.dataset.do === 'create' && widget != null) window.turnstile.reset(widget)
      if (error.code === 'conflict') await home()
      else feedback(error)
    } finally {
      busy = false
      el.removeAttribute('aria-busy')
    }
  }
  return { open, refresh }
})()
