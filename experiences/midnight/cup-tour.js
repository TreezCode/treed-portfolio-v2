// The room owns the schedule, the scores and Ready. This view only reflects them.
window.CupTour = function ({ room, choose, time }) {
  const $ = (id) => document.getElementById(id)
  const order = Invitational.roads
  const vote = $('nightVote').closest('.nightPick')
  const toggle = $('cupToggle'),
    track = $('cupTrack')
  const lamps = order.map(() => {
    const lamp = document.createElement('i')
    track.lastElementChild.append(lamp)
    return lamp
  })
  // Reuse one dialog across rematches and room changes.
  let sheet = $('cupRoute')
  if (!sheet) {
    sheet = document.createElement('dialog')
    sheet.id = 'cupRoute'
    sheet.setAttribute('aria-labelledby', 'routeName')
    $('stage').append(sheet)
  }
  const colors = ['#75e6ff', '#a5edc5', '#ff8166', '#caabff', '#ffe390']
  const places = ['EXPRESSWAY', 'MOUNTAIN', 'PORT', 'RIDGE', 'COAST']
  const marks = [
    'M2 17h28M6 17V7l4-4h11l5 5v9M10 8h12m-11 4h2m6 0h2M8 21l3-4m13 4-3-4',
    'M1 20 10 6l6 8 5-11 10 17ZM10 6l-1 6 3-2m6-1 4 3 1-4',
    'M3 10h26l-5 8H8ZM11 10V5h10v5M14 5V2m-12 19q4-4 9 0 5-4 10 0 4-4 9 0',
    'M1 18Q8 1 26 6 16 7 10 20h15m-8-9q5-4 14-2m-9 3 1 3m5-4 2 5',
    'M1 18h30M6 22h20M9 18a7 7 0 0 1 14 0M16 1v5M5 6l4 4m18-4-4 4M1 13l4 1m26-1-4 1',
  ]
  const stops = order
    .map(
      (id, i) => `<li style="--tone:${colors[i]}">
      <svg viewBox="0 0 32 24" aria-hidden="true"><path d="${marks[i]}"/></svg>
      <span><small>0${i + 1} &nbsp; ${places[i]}</small><b>${Club.tracks[id].name}</b></span>
      <em></em></li>`
    )
    .join('')
  sheet.innerHTML = `<div class="tourPage">
    <div class="tourHeader">
      <div><small>Midnight Motor Club &nbsp; / &nbsp; Race Night</small>
      <h2 id="routeName">The <i>Invitational</i></h2></div>
      <button type="button" id="tourClose" aria-label="Close championship">×</button>
    </div>
    <div class="tourInside">
      <ol id="cupRoads">${stops}</ol>
      <div class="tourMain">
        <div id="tourBrief"><small>Five races &nbsp; / &nbsp; 2–4 drivers</small>
          <p>Race from Glass District to sunrise at Sunbreak. Keep the same drivers for all five roads. You can change cars between races.</p>
        </div>
        <section id="tourSheet" hidden><small>Championship standings</small><ol id="tourTable"></ol></section>
        <div id="cupScale">${Invitational.points.map((points, i) => `<div><small>${['1st', '2nd', '3rd', '4th'][i]}</small><b>${points}</b> ${points === 1 ? 'pt' : 'pts'}</div>`).join('')}</div>
        <p class="tourNotes">A DNF scores zero. Tied on points? Wins decide, then second places and so on. Identical records share the title.</p>
        <p id="tourStatus" role="status"></p>
        <div class="tourActions">
          <button type="button" id="tourSelect" class="tourGo">Choose championship</button>
          <button type="button" id="tourSingle">Single race</button>
        </div>
      </div>
    </div>
  </div>`
  const roadList = [...$('cupRoads').children]
  let data,
    presented = false,
    confirming = ''
  const set = (el, s) => {
    if (el.textContent !== s) el.textContent = s
  }
  const labels = () =>
    data.drivers.map((d, i) => {
      const same =
        data.drivers.filter((o) => o.name.toUpperCase() === d.name.toUpperCase()).length > 1
      return { ...d, label: d.name + (same ? ' · P' + (i + 1) : '') }
    })
  const podium = () => {
    if (!data?.state.cup?.complete) return
    sheet.close()
    window.CupPodium.open({ cup: data.state.cup, drivers: labels(), seat: data.seat })
  }
  const points = (place) => Invitational.points[place - 1] || 0
  const writeSheet = () => {
    const { state, seat, lost } = data
    const cup = state.cup
    const count = cup?.history.length || 0
    const host = !seat
    const table = $('tourTable')
    $('tourSheet').hidden = !count
    $('tourBrief').hidden = !!count
    if (count) {
      const names = labels()
      const rows = Invitational.standings(cup).map((item) => {
        const i = item.seat
        const li = document.createElement('li')
        li.style.setProperty('--paint', names[i].paint)
        const rank = document.createElement('b')
        rank.textContent = String(item.rank).padStart(2, '0')
        const title = document.createElement('span')
        title.textContent = names[i].label + (i === seat ? ' · You' : '')
        const score = document.createElement('strong')
        score.textContent = item.points + ' pts'
        li.append(rank, title, score)
        return li
      })
      if (
        table.childElementCount !== rows.length ||
        rows.some((row, i) => !row.isEqualNode(table.children[i]))
      )
        table.replaceChildren(...rows)
    }
    roadList.forEach((row, i) => {
      const result = cup?.history[i]
      row.dataset.step = result ? 'past' : i === count ? 'next' : 'future'
      const place = result?.places[seat]
      const finish = place
        ? 'P' + place + ' · ' + time(result.times[seat]) + '  +' + points(place)
        : 'DNF'
      set(row.lastElementChild, result ? finish : i === count ? (i ? 'Next' : 'Start') : '')
    })
    const action = $('tourSelect'),
      single = $('tourSingle')
    action.hidden = false
    const disabled = !cup && !state.cupReady
    action.disabled = !!lost || disabled
    single.disabled = !!lost
    single.hidden = !host || !cup
    set(single, count ? 'End championship' : 'Single race')
    set(
      action,
      !cup
        ? 'Choose championship'
        : cup.complete
          ? 'View podium'
          : cup.interrupted && host
            ? 'Start over'
            : 'Back to room'
    )
    let note = disabled
      ? 'All drivers need the latest update. Reopen the invitation to join.'
      : !cup && state.round
        ? 'Starting a championship resets the single-race score.'
        : !cup
          ? 'You’ll start in Glass District. Everyone must choose Ready.'
          : cup.complete
            ? 'All five races are in. Save your card on the podium.'
            : cup.interrupted
              ? 'A driver left the series. The host can start over with a new grid.'
              : count
                ? 'Your results appear beside each road.'
                : 'The first start locks the lineup.'
    if (confirming) {
      set(action, 'Keep standings')
      set(single, confirming === 'restart' ? 'Reset and restart' : 'End and reset')
      note = 'Everyone’s points will be cleared. This cannot be undone.'
    }
    set($('tourStatus'), lost ? 'Reconnecting…' : note)
  }
  function open(reset = false) {
    if (!data) return
    confirming = reset ? 'restart' : ''
    writeSheet()
    if (!sheet.open) sheet.showModal()
    sheet.scrollTop = 0
  }
  function change(format) {
    if (choose({ format })) sheet.close()
  }
  $('tourClose').onclick = () => sheet.close()
  $('tourSelect').onclick = () => {
    if (confirming) {
      confirming = ''
      writeSheet()
      return
    }
    const cup = data.state.cup
    if (!cup) return change('cup')
    if (cup.complete) return podium()
    if (cup.interrupted && !data.seat) return open(true)
    sheet.close()
  }
  $('tourSingle').onclick = () => {
    if (confirming) return change(confirming)
    if (!data.state.cup?.history.length) return change('single')
    confirming = 'cancel'
    writeSheet()
    $('tourSelect').focus()
  }
  toggle.onclick = track.onclick = () => open()
  $('cupReview').onclick = podium
  $('cupAgain').onclick = () => open(true)
  function close() {
    if (sheet.open) sheet.close()
    window.CupPodium?.close()
    presented = false
    confirming = ''
    data = null
    $('cupReturn').hidden = toggle.hidden = true
    delete room.dataset.series
  }
  function sync(info) {
    const { state, seat, lost, full } = info
    const cup = state.cup
    const host = seat === 0
    if (data && (Boolean(cup) !== Boolean(data.state.cup) || state.round !== data.state.round))
      close()
    data = info
    if (sheet.open) writeSheet()
    const count = cup?.history.length || 0
    const over = !!(cup?.complete || cup?.interrupted)
    toggle.hidden = !cup && (!host || state.cupReady === undefined)
    set(toggle.lastElementChild, count ? 'Standings' : cup ? 'Five roads' : 'The Invitational')
    track.hidden = !cup
    vote.hidden = !!cup
    $('cupReturn').hidden = !over
    if (!cup) {
      delete room.dataset.series
      window.CupPodium?.close()
      presented = false
      return
    }
    room.dataset.series = over ? 'end' : 'cup'
    const next = Club.tracks[state.track].name
    if (!count) {
      set($('liveTitle'), 'Invitational')
      set(
        $('liveLabel'),
        state.online.filter(Boolean).length +
          ' of ' +
          state.size +
          ' drivers · ' +
          (host ? 'Host' : 'Guest')
      )
    } else {
      set($('liveLabel'), 'Race ' + count + ' of 5 · ' + Club.tracks[state.raceTrack].name)
    }
    set(track.firstElementChild, 'Race ' + (count + 1) + ' of 5')
    set(track.querySelector('strong'), next)
    lamps.forEach(
      (lamp, i) => (lamp.dataset.step = i < count ? 'past' : i === count ? 'next' : 'future')
    )
    set($('nightLead'), count ? 'The Invitational' : 'Five-road championship')
    set($('nightBallot'), count ? 'Standings updated' : '10 / 6 / 3 / 1 pts')
    const ready = $('liveReady')
    if (over) {
      $('nightSetup').hidden = $('nightGarage').hidden = true
      $('cupReview').hidden = !cup.complete
      $('cupAgain').hidden = !host
      $('cupAgain').disabled = !!lost
      ready.hidden = true
      set(
        $('liveStatus'),
        cup.complete
          ? 'Final standings are in. Save your card on the podium.'
          : host
            ? 'A driver left. Start over to invite a replacement.'
            : 'A driver left. Waiting for the host.'
      )
      if (cup.complete && !presented && !lost) {
        presented = true
        podium()
      }
    } else {
      if (full && !lost && !state.cupReady) {
        ready.disabled = true
        set($('liveStatus'), 'Waiting for each driver to load the championship update.')
      } else if (full && !lost && !state.ready[seat]) {
        set(
          $('liveStatus'),
          count
            ? 'Next up · ' + next + '  /  Choose Ready to continue.'
            : 'Your lineup locks at the first start.'
        )
      }
      if (!state.ready[seat]) set(ready, 'Ready · ' + (count + 1) + '/5')
    }
  }
  return { sync, close }
}
