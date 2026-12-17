// The private beta supplies its role after invitation validation.
// Clubhouse builds wait for Race Night. Solo play never opens a socket.
window.LiveRace = (() => {
  const club = window.Clubhouse
  const online = window.openRoads || club
  const guestCode = online
    ? online.code
    : location.port === '4351' && /^\/[A-Z2-9]{8}$/i.test(location.pathname)
      ? location.pathname.slice(1).toUpperCase()
      : ''
  const host = online
    ? online.host
    : location.hostname === '127.0.0.1' && ['4350', '4351'].includes(location.port) && !guestCode
  const seats = CrewKit.seats
  const $ = (id) => document.getElementById(id)
  const key = 'treehouse:midnight:room:' + (guestCode || 'host')

  function invite(info) {
    $('liveAddress').textContent = online ? info.url : info.url.replace('http://', '')
    $('liveCopy').textContent = 'Copy link'
    $('liveCopy').onclick = async () => {
      try {
        await navigator.clipboard.writeText(info.url)
        $('liveCopy').textContent = 'Copied'
      } catch {
        const range = document.createRange()
        range.selectNodeContents($('liveAddress'))
        const selection = getSelection()
        selection.removeAllRanges()
        selection.addRange(range)
        $('liveCopy').textContent = 'Link selected'
      }
    }
    const canvas = $('liveQR')
    canvas.hidden = !info.qr
    if (!info.qr) return
    const unit = 6
    canvas.width = canvas.height = (info.qr.length + 8) * unit
    const g = canvas.getContext('2d')
    g.fillStyle = 'white'
    g.fillRect(0, 0, canvas.width, canvas.height)
    g.fillStyle = '#06091b'
    info.qr.forEach((row, y) => {
      for (let x = 0; x < row.length; x++)
        if (row[x] === '1') g.fillRect(unit * (x + 4), unit * (y + 4), unit, unit)
    })
  }

  function open({ lobby, launch, leave, time, entries, portrait, entry, director }) {
    let ws,
      info,
      state,
      seat = guestCode ? 1 : 0,
      held = false,
      closed = false,
      lost = 0,
      lastMessage = 0
    let retry,
      ping,
      ending,
      endedAt,
      offset = 0,
      best = Infinity,
      round = 0,
      codes = '',
      lastSend = 0,
      lastTick = 0,
      sampled = -1
    let resume,
      timeline,
      previewKey,
      joining,
      proof = entry?.proof,
      inviteOffset = 0
    function choose(settings) {
      return !!(
        state &&
        !lost &&
        !closed &&
        state.phase !== 'running' &&
        send({ type: 'choose', round: state.round, revision: state.revision, ...settings })
      )
    }
    function ready() {
      if (state && !lost) send({ type: 'ready', round: state.round, revision: state.revision })
    }
    const editor = RaceEntry.editor({ entries, portrait, choose })
    const renderLobby = window.NightLobby({
      seats,
      time,
      online: !!online,
      back,
      choose,
      ready,
      edit() {
        if (!state?.byo || lost || closed || state.phase === 'running') return
        if (state.ready[seat]) ready()
        editor.open(state, seat)
      },
    })
    if (!club) {
      try {
        resume = JSON.parse(sessionStorage.getItem(key))
      } catch {}
    }
    function send(msg) {
      if (ws?.readyState !== WebSocket.OPEN || ws.bufferedAmount >= 64000) return false
      ws.send(JSON.stringify(msg))
      return true
    }
    function stop() {
      closed = true
      renderLobby.close()
      clearTimeout(ending)
      ending = null
      editor.dispose()
      clearTimeout(retry)
      clearInterval(ping)
      joining?.abort()
      if (club) {
        club.forget()
        $('liveAddress').textContent = ''
        $('liveCopy').onclick = $('liveRenew').onclick = null
      } else {
        try {
          sessionStorage.removeItem(key)
        } catch {}
      }
      send({ type: 'leave' })
      ws?.close()
    }
    function back() {
      stop()
      $('nightSetup').hidden = true
      $('nightGarage').hidden = true
      $('liveExit').hidden = $('liveRoom').hidden = true
      if (!guestCode) history.replaceState(null, '', location.pathname + location.search)
      leave()
    }
    function show(title, body) {
      $('nightSetup').hidden = true
      $('nightGarage').hidden = true
      $('liveExit').hidden =
        $('liveGrid').hidden =
        $('liveInvite').hidden =
        $('liveReady').hidden =
          true
      $('liveRoom').hidden = false
      $('liveLabel').textContent = 'Midnight Motor Club   /   Race Night'
      $('liveTitle').textContent = title
      $('liveStatus').textContent = body
      $('liveBack').textContent = 'Leave room'
      previewKey = null
      const id = state?.cars?.[seat] || 'vesper'
      lobby(CrewKit.driver(seat, id, state?.kits?.[seat], state?.rule), id, state?.track ?? 3)
    }
    function failed(message, title = 'Room offline') {
      stop()
      show(title, message)
      $('liveBack').textContent = 'Garage'
      if (club && entry?.host) {
        $('liveReady').hidden = $('liveReady').disabled = false
        $('liveReady').textContent = 'Race Night'
        $('liveReady').onclick = () => {
          back()
          document.querySelector('#garage [data-action="live"]')?.click()
        }
      } else if (host && !club) {
        $('liveReady').hidden = $('liveReady').disabled = false
        $('liveReady').textContent = 'New room'
        $('liveReady').onclick = () => location.reload()
      }
    }
    function standings() {
      if (ending) return
      const id = state.cars[seat]
      const kit = state.kits?.[seat]
      const selection = JSON.stringify([seat, id, state.track, kit, state.rule])
      if (previewKey !== selection) {
        previewKey = selection
        lobby(CrewKit.driver(seat, id, kit, state.rule), id, state.track)
      }
      editor.sync(state, !!lost)
      renderLobby({
        state,
        seat,
        info,
        lost,
        incompatible: state.track === 1 && state.blackpine !== GhostTape.version(1),
      })
    }
    function receive(m) {
      if (m.type === 'error') return failed(m.message)
      if (club && m.type === 'invite' && info && !seat) {
        Object.assign(info, { url: m.url, inviteUntil: m.inviteUntil })
        invite(info)
        club.invitation(info, () => send({ type: 'renew' }), inviteOffset)
        return
      }
      if (m.type === 'seat') {
        info = m
        seat = m.seat
        if (club) {
          proof = m.token
          club.remember(proof)
          entry = { host: !seat }
        } else {
          resume = { code: m.code, token: m.token }
          try {
            sessionStorage.setItem(key, JSON.stringify(resume))
          } catch {}
        }
        if (!seat) invite(info)
        best = Infinity
        send({ type: 'capabilities', cup: 1 })
        send({ type: 'ping', sent: performance.now() })
        return
      }
      if (m.type === 'pong') {
        const now = performance.now(),
          rtt = now - m.sent
        if (rtt < best) {
          offset = m.now - (m.sent + now) / 2
          best = rtt
        }
        return
      }
      if (m.type !== 'state' || !info) return
      if (club && !seat && !info.clockSet) {
        inviteOffset = m.now - Date.now()
        club.invitation(info, () => send({ type: 'renew' }), inviteOffset)
        info.clockSet = true
      }
      if (!m.size)
        return failed('This room needs the Race Night update. Open a new Race Night invitation.')
      if (m.phase === 'running' && m.raceTrack === 1 && m.blackpine !== GhostTape.version(1))
        return failed('Blackpine handling changed. Choose another road or update the room.')
      if (!Number.isFinite(best)) offset = m.now - performance.now()
      lost = 0
      const previous = state
      // Car details arrive at the green light and on reconnect. Leave
      // high-frequency position packets small for four-driver rooms.
      if (m.phase === 'running' && m.round === previous?.round) {
        m.raceKits ??= previous.raceKits
        m.cup ??= previous.cup
        m.cupReady ??= previous.cupReady
      }
      if (m.phase === 'running' && m.byo && !m.raceKits) return
      state = m
      if (m.phase === 'lobby') round = m.round
      if (m.phase !== 'running') {
        if (previous?.phase === 'running' && m.phase === 'result') {
          // Keep consuming authoritative packets while the last driver sees
          // their own flag. A changed grid takes precedence over the shot.
          endedAt = performance.now()
          const reveal = () => {
            ending = null
            if (closed || state.phase !== 'result' || state.round !== m.round) return
            show('Finish', '')
            standings()
            if (state.winner === seat) director.celebrate()
          }
          const delay = m.players[seat]?.car.done ? director.delay() : 0
          if (delay > 0) ending = setTimeout(reveal, delay)
          else reveal()
          return
        }
        if (
          ending &&
          (m.phase !== 'result' || previous.size !== m.size || previous.round !== m.round)
        ) {
          clearTimeout(ending)
          ending = null
          show('Race Night', '')
        }
        if (previous?.phase === 'running') show('Finish', '')
        standings()
        return
      }
      if (round !== m.round) {
        clearTimeout(ending)
        ending = endedAt = null
        editor.close()
        renderLobby.close()
        round = m.round
        codes = ''
        sampled = -1
        held = false
        lastTick = 0
        $('liveRoom').hidden = $('liveExit').hidden = true
        const drivers = m.raceCars.map((id, i) =>
          CrewKit.driver(i, id, m.raceKits?.[i], m.raceRule)
        )
        for (const driver of drivers) {
          const same = drivers.filter((d) => d.name.toUpperCase() === driver.name.toUpperCase())
          driver.label = driver.name + (same.length > 1 ? ' · P' + (driver.index + 1) : '')
        }
        timeline = MotorField.live(m.raceTrack, m.raceTraffic)
        launch({
          mode: 'live',
          seat,
          track: m.raceTrack,
          traffic: m.raceTraffic,
          level: 4,
          car: drivers[seat],
          opponents: drivers.filter((d) => d.index !== seat),
          opponentsAtStart: m.players.filter((_, i) => i !== seat).map((v) => v.car),
          lineup: m.players[seat].car,
          timeline,
          cupLeg: m.cup ? m.round : null,
          title: 'Race Night',
        })
      }
    }
    async function connect() {
      if (closed) return
      let ticket
      if (club) {
        joining = new AbortController()
        // A new public host may need the server's full eight-second check.
        const timeout = setTimeout(() => joining.abort(), entry?.verification ? 12000 : 8000)
        try {
          const result = await club.ticket(entry, proof, joining.signal)
          if (closed) return
          if (result.error) {
            if (result.retry && performance.now() - lost < 3500) {
              retry = setTimeout(connect, 700)
              return
            }
            return failed(result.error, result.title)
          }
          ticket = result.ticket
        } catch {
          if (closed) return
          if (proof && performance.now() - lost < 15000) {
            retry = setTimeout(connect, 1300)
            return
          }
          return failed('Cannot reach Race Night. Try again later or play solo.')
        } finally {
          clearTimeout(timeout)
        }
      }
      const target = host ? '127.0.0.1:4351' : location.host
      ws = new WebSocket(
        club
          ? club.socket
          : online
            ? 'wss://' + location.host + (host ? '/live/host' : '/live/guest')
            : 'ws://' + target + '/live'
      )
      lastMessage = performance.now()
      ws.onopen = () => {
        if (club) {
          if (!closed) ws.send(ticket)
          ticket = null
          return
        }
        const entry = resume
          ? { type: 'join', ...resume }
          : guestCode
            ? { type: 'join', code: guestCode }
            : { type: 'create' }
        send({ ...entry, blackpine: GhostTape.version(1), byo: 1, grid: 2 })
      }
      ws.onmessage = (e) => {
        if (closed) return
        lastMessage = performance.now()
        receive(JSON.parse(e.data))
      }
      ws.onclose = () => {
        if (closed) return
        lost ||= performance.now()
        if (performance.now() - lost > (info ? 21000 : 3000))
          return failed(
            online
              ? 'Connection lost. Reload this tab to reconnect or use a fresh invitation.'
              : host
                ? 'Start the local race host with npm run live:midnight, then open a new room.'
                : 'Connect to the same network as the host and scan the latest invite.'
          )
        if (state && state.phase !== 'running') standings()
        retry = setTimeout(connect, 750)
      }
    }

    // A client's controls are tied to the shared green light, including any
    // time spent stationary. Rebase prediction on the referee at every ack.
    function drive(input, sampleSteering) {
      const now = performance.now(),
        elapsed = now + offset - state.startAt
      const mine = state.players[seat]
      const cap = Math.max(0, Math.floor(elapsed / (Pass.dt * 1000)))
      if (codes.length < mine.tick) codes = codes.padEnd(mine.tick, 'B')
      const stopped = mine.dnf || mine.car.done
      if (!stopped && codes.length < cap && codes.length - mine.tick < 720) {
        const end = Math.min(cap, mine.tick + 720)
        if (end - codes.length > 24) codes = codes.padEnd(end - 1, 'B')
        // Sample proportional steering for each simulated tick, even if several
        // ticks share one frame. Every transmitted code is still an A–X input.
        if (sampleSteering) {
          while (codes.length < end)
            codes += GhostTape.encode({ ...input, steering: sampleSteering() })
        } else codes += GhostTape.encode(input).repeat(end - codes.length)
      }
      if (!stopped && now - lastSend > 30 && codes.length > mine.tick) {
        send({ type: 'input', round, start: mine.tick, codes: codes.slice(mine.tick) })
        lastSend = now
      }
      const player = { ...mine.car }
      let gate = null
      const stripe =
        state.raceTrack === 3 ? Lumen.gate : state.raceTrack === 2 ? Club.pierStation : Infinity
      if (!stopped)
        for (let i = mine.tick; i < codes.length && !player.done; i++) {
          const before = player.s
          timeline.step(player, GhostTape.decode(codes.charCodeAt(i) - 65), i)
          if (before < stripe && player.s >= stripe)
            gate = player.time - (Pass.dt * (player.s - stripe)) / (player.s - before)
        }
      const tick = stopped ? mine.tick : codes.length
      const rivals = []
      // Every remote car has its own acknowledged tick. Predict only a short
      // interval so a dropped connection cannot drive past a turn on its own.
      for (let i = 0; i < state.size; i++) {
        if (i === seat) continue
        const remote = state.players[i]
        const car = {
          ...remote.car,
          brake: remote.brake,
          throttle: remote.controls.throttle,
          dnf: remote.dnf,
          connected: state.online[i],
        }
        if (!remote.dnf && state.online[i])
          for (let j = remote.tick; !car.done && j < Math.min(cap, remote.tick + 18); j++)
            timeline.step(car, remote.controls, j)
        rivals.push(car)
      }
      // Scoring freezes each car's clock on the stripe. The road keeps
      // moving for everyone still racing, including a finisher's view.
      timeline.sync(stopped ? cap : tick)
      timeline.hits = player.liveHits || 0
      timeline.passes = player.livePasses || 0
      const count = Math.max(0, -elapsed / 1000)
      const cue = count > 3 ? 'Hold gas' : count ? String(Math.ceil(count)) : 'GO'
      const chime = sampled !== cue && (count || sampled !== -1)
      sampled = cue
      const stillRacing = rivals.filter((c) => !c.done && !c.dnf)
      const message = lost
        ? 'Reconnecting…'
        : mine.dnf
          ? 'Out of time'
          : player.done
            ? stillRacing.length
              ? 'Finished · ' + stillRacing.length + ' still racing'
              : 'Checking times…'
            : count > 0 || tick < 80
              ? cue
              : !stillRacing.length && rivals.every((c) => c.dnf)
                ? 'Finish the race'
                : rivals.some((c) => c.done)
                  ? 'Finish in ' +
                    Math.max(0, Math.ceil((state.deadline - now - offset) / 1000)) +
                    ' s'
                  : ''
      const first = !lastTick && tick > 0
      lastTick = tick
      return {
        player,
        rivals,
        count,
        tick,
        gate,
        message,
        first,
        chime,
        finished: mine.car.done,
        dnf: mine.dnf,
        lost: !!lost,
        remaining: Math.max(0, Math.ceil((state.deadline - now - offset) / 1000)),
        endingAge: endedAt ? Math.max(0, (now - endedAt) / 1000) : 0,
      }
    }
    function exitMenu() {
      held = !held
      $('liveExit').hidden = !held
      $('liveQuit').textContent = seat ? 'Leave race' : 'Close room'
      if (held) $('liveStay').focus()
      else document.activeElement?.blur()
    }
    $('liveQuit').onclick = back
    $('liveStay').onclick = exitMenu

    $('liveCopy').textContent = 'Copy link'
    if (proof) lost = performance.now()
    show(
      'Race Night',
      proof
        ? 'Recovering your seat…'
        : guestCode || entry?.invite
          ? 'Joining the grid…'
          : 'Opening your room…'
    )
    connect()
    ping = setInterval(() => {
      if (club && info && !seat) club.countdown()
      if (performance.now() - lastMessage > 5000 && ws?.readyState < 2) ws.close()
      else if (info && !lost) send({ type: 'ping', sent: performance.now() })
    }, 1000)
    return { drive, back, exitMenu }
  }
  return {
    open,
    available: !!club || host || !!guestCode,
    get auto() {
      return club ? club.auto : !!online || !!guestCode || (host && location.hash === '#live')
    },
  }
})()
