// This file only enters builds configured with an explicit room service.
// No shared secrets in the bundle. Exchange fragments for short-lived tickets.
window.Clubhouse = ((endpoint) => {
  const path = '/play/midnight-motor-club'
  const gated = endpoint.startsWith('https:')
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
  function enter(begin) {
    if (pending) {
      const request = pending
      pending = null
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
    const needsKey = gated && !valid(hostPass)
    const hostButton = '<button type="button" id="clubHost">Host a private race</button>'
    dialog.innerHTML = `
      <form id="clubForm" autocomplete="off">
        <div class="clubArt">
          <canvas width="900" height="720" id="clubPrint" aria-hidden="true"></canvas>
          <span>Midnight Motor Club &nbsp; / &nbsp; 02–04</span>
          <h2 id="clubTitle" ${needsKey ? 'tabindex="-1" autofocus' : ''}>Race <i>night</i></h2>
        </div>
        <div class="clubChoices">
          <div class="small">Private lobby &nbsp; / &nbsp; 2–4 players</div>
          <p>Race all five roads in The Invitational or vote on a single track. Bring your career car or borrow one.</p>
          ${needsKey ? '' : hostButton}
          <p id="clubError" role="alert" hidden></p>
          <div id="clubGuest">
            <label for="clubInvite">Invitation from your host</label>
            <div class="clubPaste"><input type="text" id="clubInvite" placeholder="Paste the race link" spellcheck="false" autocapitalize="none" autocomplete="off"><button type="submit">Join race</button></div>
          </div>
          <div id="clubGate" hidden>
            <label for="clubKey">Private host link</label>
            <input type="password" id="clubKey" autocomplete="off" spellcheck="false">
            <p>Keep your host link private. Send your friends the invitation from inside the room.</p>
          </div>
          ${needsKey ? '<button type="button" id="clubHost" class="clubLocked" aria-controls="clubGate" aria-expanded="false">Host a private race <span>Host link required</span></button>' : ''}
          <button type="button" id="clubSwitch" hidden>Join with an invitation instead</button>
          <p id="clubTerms">You start with a seat name. Share your car and nickname only if you choose. Racing sends your controls to the room.</p>
          <button type="button" id="clubCancel">Back to garage</button>
        </div>
      </form>`
    function warn(message) {
      $('clubError').textContent = message
      $('clubError').hidden = false
      const field = $('clubGate').hidden ? $('clubInvite') : $('clubKey')
      field.setAttribute('aria-describedby', 'clubError')
      field.focus({ preventScroll: true })
      $('clubError').scrollIntoView({ block: 'center' })
    }
    function clearWarning() {
      $('clubError').hidden = true
      $('clubKey').removeAttribute('aria-describedby')
      $('clubInvite').removeAttribute('aria-describedby')
    }
    $('clubKey').oninput = $('clubInvite').oninput = clearWarning
    function start(action) {
      forget()
      dialog.close()
      begin(action)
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
    $('clubHost').onclick = () => {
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
      if (!$('clubGate').hidden) return $('clubHost').click()
      const invite = tokenFrom($('clubInvite').value, 'join')
      if (!invite)
        return warn(
          'Paste a full invitation from this arcade. Ask the host to copy the link again.'
        )
      start({ invite })
    }
    dialog.onclose = () => {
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
      'X-Blackpine-Version': String(GhostTape.version(1)),
    }
    if (action === 'host') {
      if (gated) headers['X-Clubhouse-Host'] = hostPass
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
      return { error: 'Too many attempts. Wait a minute before trying again.' }
    if (response.status === 503)
      return { error: 'All rooms are busy. Play solo or try again in a few minutes.' }
    if (!response.ok) {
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
})(/*clubhouse-service*/)
