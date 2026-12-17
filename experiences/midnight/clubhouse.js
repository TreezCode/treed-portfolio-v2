// This file only enters builds configured with an explicit room service.
// No shared secrets in the bundle. Exchange fragments for short-lived tickets.
window.Clubhouse = ((endpoint, sitekey) => {
  const path = '/play/midnight-motor-club'
  const gated = endpoint.startsWith('https:') || !!sitekey
  const local =
    sitekey === 'local' &&
    /^http:\/\/127\.0\.0\.1:\d+$/.test(endpoint) &&
    location.origin.startsWith('http://127.0.0.1:')
  const publicHosting = local || (!!sitekey && sitekey !== 'local' && endpoint.startsWith('https:'))
  const socket = endpoint.replace(/^http/, 'ws') + '/live'
  const storage = 'treehouse:midnight:seat:v1'
  const valid = (s) => typeof s === 'string' && /^[0-9a-f]{48}$/.test(s)
  const $ = (id) => document.getElementById(id)
  let hostPass,
    pending,
    deadline = 0,
    nextRenew = 0
  function forget() {
    try {
      sessionStorage.removeItem(storage)
    } catch {}
  }
  function remember(token) {
    if (!valid(token)) return
    try {
      sessionStorage.setItem(storage, token)
    } catch {}
  }
  function fragment() {
    if (!/^#(?:join|host)=/.test(location.hash)) return
    const hash = location.hash
    history.replaceState(null, '', path + '#live')
    forget()
    if (hash.startsWith('#join=')) pending = { invite: hash.slice(6) }
    else hostPass = hash.slice(6)
  }
  fragment()
  window.addEventListener('hashchange', fragment)
  function tokenFrom(text, role) {
    try {
      const url = new URL(text.trim())
      if (
        url.origin !== location.origin ||
        url.pathname !== path ||
        url.search ||
        !url.hash.startsWith('#' + role + '=')
      )
        return ''
      const value = url.hash.slice(role.length + 2)
      return valid(value) ? value : ''
    } catch {
      return ''
    }
  }
  // Load the verification code only on an explicit public hosting attempt.
  // Solo play, guest invitations and reconnects never depend on this request.
  let loading
  function turnstile() {
    if (window.turnstile?.render) return Promise.resolve(window.turnstile)
    if (loading) return loading
    loading = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      const timer = setTimeout(fail, 15000)
      function fail() {
        clearTimeout(timer)
        script.onload = script.onerror = null
        script.remove()
        loading = null
        reject(new Error('Verification unavailable'))
      }
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.onerror = fail
      script.onload = () => {
        if (!window.turnstile?.render) return fail()
        clearTimeout(timer)
        resolve(window.turnstile)
      }
      document.head.append(script)
    })
    return loading
  }
  function enter(begin) {
    if (pending) {
      const request = pending
      pending = null
      // A pasted guest URL can navigate this same tab during a host check.
      // Close that dialog before claiming the seat or accepting more input.
      if ($('clubEntry').open) $('clubEntry').close()
      return begin(request)
    }
    if (location.hash === '#live') {
      try {
        const proof = sessionStorage.getItem(storage)
        if (valid(proof)) return begin({ proof })
      } catch {}
    }
    const dialog = $('clubEntry')
    if (dialog.open) return
    const needsKey = gated && !publicHosting && !valid(hostPass)
    const verifyHost = publicHosting && !valid(hostPass)
    const hostButton = '<button type="button" id="clubHost">Host a private race</button>'
    dialog.innerHTML = `
      <form id="clubForm" autocomplete="off" class="${publicHosting ? 'clubOpen' : ''}">
        <div class="clubArt">
          <canvas width="900" height="720" id="clubPrint" aria-hidden="true"></canvas>
          <span>Midnight Motor Club</span>
          <h2 id="clubTitle" tabindex="-1" autofocus>Race <i>night</i></h2>
        </div>
        <div class="clubChoices">
          <div class="small">Private lobby &nbsp; / &nbsp; 2–4 players</div>
          <p>Race one track or all five in The Invitational. Bring your car or borrow one.</p>
          ${needsKey ? '' : hostButton}
          <div id="clubCheck" hidden>
            <p id="clubChecking" role="status" tabindex="-1">Checking your browser with Cloudflare…</p>
            <div id="clubWidget"></div>
            <button id="clubCheckBack" type="button">Cancel check</button>
          </div>
          <p id="clubError" role="alert" hidden></p>
          <div id="clubGuest">
            <label for="clubInvite">${publicHosting ? 'Have an invitation?' : 'Invitation from your host'}</label>
            <div class="clubPaste"><input type="text" id="clubInvite" placeholder="Paste race link" spellcheck="false" autocapitalize="none" autocomplete="off"><button type="submit">Join race</button></div>
          </div>
          <div id="clubGate" hidden>
            <label for="clubKey">Private host link</label>
            <input type="password" id="clubKey" autocomplete="off" spellcheck="false">
            <p>Keep your host link private. Send your friends the invitation from inside the room.</p>
          </div>
          ${needsKey ? '<button type="button" id="clubHost" class="clubLocked" aria-controls="clubGate" aria-expanded="false">Host a private race <span>Host link required</span></button>' : ''}
          <button type="button" id="clubSwitch" hidden>Join with an invitation instead</button>
          <p id="clubTerms">${verifyHost && !local ? 'Cloudflare checks hosts. ' : ''}The room receives your controls. Sharing your car and nickname is optional.</p>
          <button type="button" id="clubCancel">Back to garage</button>
        </div>
      </form>`
    function warn(message, field = $('clubGate').hidden ? $('clubInvite') : $('clubKey')) {
      $('clubError').textContent = message
      $('clubError').hidden = false
      field.setAttribute('aria-describedby', 'clubError')
      field.focus({ preventScroll: true })
      $('clubError').scrollIntoView({ block: 'center' })
    }
    function clearWarning() {
      $('clubError').hidden = true
      $('clubKey').removeAttribute('aria-describedby')
      $('clubInvite').removeAttribute('aria-describedby')
      $('clubHost').removeAttribute('aria-describedby')
    }
    $('clubKey').oninput = $('clubInvite').oninput = clearWarning
    function start(action) {
      forget()
      dialog.close()
      begin(action)
    }
    let check
    function cancelCheck() {
      if (!check) return
      const previous = check
      check = null
      clearTimeout(previous.timer)
      if (previous.widget != null) {
        try {
          window.turnstile.remove(previous.widget)
        } catch {
          // A blocked iframe can leave the API partially initialized.
        }
      }
      $('clubWidget').replaceChildren()
      $('clubCheck').hidden = true
      $('clubGuest').hidden = $('clubHost').hidden = false
      if (dialog.open) $('clubHost').focus()
    }
    async function verify() {
      if (check) return
      clearWarning()
      $('clubHost').hidden = $('clubGuest').hidden = true
      $('clubCheck').hidden = false
      $('clubChecking').focus()
      const current = {}
      check = current
      const active = () => dialog.open && check === current
      const failed = () => {
        if (active()) {
          cancelCheck()
          warn('The browser check failed. Try hosting again or join with a link.', $('clubHost'))
        }
        return true
      }
      try {
        const api = await turnstile()
        if (!active()) return
        const container = $('clubWidget')
        current.timer = setTimeout(failed, 120000)
        current.widget = api.render(container, {
          sitekey,
          action: 'host_race',
          theme: 'dark',
          size: container.clientWidth < 300 ? 'compact' : 'flexible',
          'response-field': false,
          retry: 'never',
          callback(token) {
            if (!active()) return
            if (!token || typeof token !== 'string' || token.length > 2048) return failed()
            cancelCheck()
            start({ host: true, verification: token })
          },
          'error-callback': failed,
          'expired-callback': failed,
          'timeout-callback': failed,
          'unsupported-callback': failed,
        })
      } catch {
        failed()
      }
    }
    function hostForm(show) {
      $('clubGuest').hidden = show
      $('clubGate').hidden = $('clubSwitch').hidden = !show
      clearWarning()
      $('clubHost').classList.toggle('clubLocked', !show)
      $('clubHost').setAttribute('aria-expanded', String(show))
      $('clubKey').value = ''
      $(show ? 'clubKey' : 'clubInvite').focus()
    }
    $('clubSwitch').onclick = () => hostForm(false)
    $('clubCheckBack').onclick = cancelCheck
    $('clubHost').onclick = () => {
      if (verifyHost) return local ? start({ host: true, verification: 'local' }) : verify()
      if (gated && !valid(hostPass)) {
        const field = $('clubKey')
        if ($('clubGate').hidden) return hostForm(true)
        hostPass = tokenFrom(field.value, 'host')
        field.value = ''
        if (!hostPass) return warn('Open the private host link or paste it here in full.')
      }
      start({ host: true })
    }
    $('clubCancel').onclick = () => dialog.close()
    $('clubForm').onsubmit = (e) => {
      e.preventDefault()
      if (check) return
      if (!$('clubGate').hidden) return $('clubHost').click()
      const invite = tokenFrom($('clubInvite').value, 'join')
      if (!invite)
        return warn(
          'Paste a full invitation from this arcade. Ask the host to copy the link again.'
        )
      start({ invite })
    }
    dialog.onclose = () => {
      cancelCheck()
      dialog.replaceChildren()
      if (!$('stage').classList.contains('linked') && location.hash === '#live')
        history.replaceState(null, '', path)
    }
    dialog.showModal()
    if (window.RadioArt) window.RadioArt($('clubPrint'), 'glass')
  }
  const invalid = 'This invitation is invalid or expired. Ask the host for a fresh link.'
  async function ticket(entry, proof, signal) {
    const action = proof ? 'resume' : entry.host ? 'host' : 'join'
    const headers = {
      'X-Race-Action': action,
      'X-Race-BYO': '1',
      'X-Race-Grid': '2',
      'X-Blackpine-Version': String(GhostTape.version(1)),
    }
    if (action === 'host') {
      if (gated && valid(hostPass)) headers['X-Clubhouse-Host'] = hostPass
      else if (publicHosting && entry.verification) {
        headers['X-Clubhouse-Turnstile'] = entry.verification
        // Single use. A reconnect uses a seat proof, never a second challenge.
        delete entry.verification
      } else if (gated) return { title: 'Try again', error: 'Open Race Night to host a new room.' }
    } else {
      const key = proof || entry.invite
      if (!valid(key)) return { error: invalid }
      headers.Authorization = 'Bearer ' + key
    }
    const response = await fetch(endpoint + '/ticket', {
      method: 'POST',
      credentials: 'omit',
      cache: 'no-store',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      headers,
      signal,
    })
    if (response.status === 429)
      return { title: 'Pit stop', error: 'Too many attempts. Wait a minute before trying again.' }
    if (response.status === 503) {
      const reason = (await response.json().catch(() => null))?.error
      if (reason === 'paused')
        return {
          title: 'Hosting paused',
          error: 'Join a friend with an invitation or play solo from the garage.',
        }
      if (reason === 'budget')
        return {
          title: 'Daily limit',
          error: 'Try hosting again after midnight UTC. You can still join a friend or play solo.',
        }
      if (reason === 'verification')
        return {
          title: 'Check unavailable',
          error: 'We couldn’t check your browser. Try again later or join with a link.',
        }
      if (reason === 'capacity')
        return {
          title: 'Club full',
          error: 'All rooms are busy. Play solo or try again in a few minutes.',
        }
      return { error: 'Race Night is unavailable. Play solo or try again later.' }
    }
    if (!response.ok) {
      if (headers['X-Clubhouse-Turnstile'])
        return {
          title: 'Check failed',
          error: 'Your browser check didn’t go through. Try hosting again or join with a link.',
        }
      if (action === 'host') hostPass = ''
      return {
        retry: action === 'resume',
        error:
          action === 'resume'
            ? 'Your seat expired. Ask for another invitation.'
            : action === 'host'
              ? 'Hosting is unavailable. Open your latest private host link.'
              : invalid,
      }
    }
    const data = await response.json()
    if (!valid(data.ticket)) return { error: 'Room unavailable. Try again from Race Night.' }
    return data
  }
  function invitation(info, renew, offset) {
    deadline = info.inviteUntil - offset
    nextRenew = performance.now() + 5200
    const button = $('liveRenew')
    button.hidden = false
    button.onclick = () => {
      nextRenew = performance.now() + 5200
      button.disabled = true
      renew()
    }
    countdown()
  }
  function countdown() {
    if (!deadline || !$('liveRenew')) return
    const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
    $('liveRenew').disabled = performance.now() < nextRenew
    $('liveCopy').disabled = !left
    $('liveAddress').hidden = !left
    $('clubExpiry').textContent = left
      ? 'Link expires in ' + Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0')
      : 'Link expired. Create a new one.'
  }
  return {
    socket,
    enter,
    ticket,
    remember,
    forget,
    invitation,
    countdown,
    get auto() {
      return !!pending || location.hash === '#live'
    },
  }
})(
  ...[
    /*clubhouse-service*/
  ],
  ...[
    /*clubhouse-key*/
  ]
)
