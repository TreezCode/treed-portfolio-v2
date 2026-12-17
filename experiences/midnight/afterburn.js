// Only the car and traffic simulations award a link, boost or clean pass.
// Sample encounters at the simulation rate, then paint once per rendered frame.
globalThis.Afterburn = {
  // Fixed loaners. Each run has to meet the skill target AND win on the road.
  events: [
    {
      id: 'crossfire',
      title: 'Crossfire',
      track: 0,
      level: 1,
      chain: 3,
      tip: 'Link opposite drifts. Release on green before time runs out.',
      car: 'tr33z',
      setup: 'Short gears',
      parts: ['gears'],
      plate: 'CROSSF',
      paint: '#ff6331',
      style: { livery: 1, accent: 1, wheels: 2, rim: 2, glow: 2, aero: 2 },
    },
    {
      id: 'needlepoint',
      title: 'Needlepoint',
      track: 3,
      level: 2,
      near: 3,
      traffic: 'rush',
      grid: true,
      tip: 'Clear traffic by 65 cm or less. Drift passes count.',
      car: 'kestrel',
      setup: 'Engine + sport tires',
      parts: ['engine', 'grip'],
      plate: 'THREAD',
      paint: '#0d426c',
      style: { livery: 2, accent: 3, wheels: 3, rim: 1, glow: 1, aero: 2 },
    },
    {
      id: 'redline',
      title: 'Redline',
      track: 4,
      level: 4,
      chain: 5,
      near: 2,
      traffic: 'busy',
      tip: 'Beat Astra at sunrise. Get both targets in one race.',
      car: 'solstice',
      setup: 'Track brakes',
      parts: ['brake'],
      plate: 'REDLINE',
      paint: '#eb214d',
      style: { finish: 2, livery: 1, accent: 0, wheels: 1, rim: 3, glow: 4, aero: 1 },
    },
  ],
  race(event) {
    return {
      mode: 'afterburn',
      event,
      title: event.title,
      track: event.track,
      level: event.level,
      traffic: event.traffic || false,
      grid: !!event.grid,
      car: Club.spec(event.car, event),
    }
  },
  key(slot, event) {
    return 'treehouse:midnight:afterburn:v1:' + slot + ':' + event.id
  },
  objective(event, links, near) {
    const goals = []
    if (event.chain)
      goals.push(
        links == null
          ? event.chain + '× chain'
          : Math.min(links, event.chain) + '/' + event.chain + ' links'
      )
    if (event.near)
      goals.push(
        near == null
          ? event.near + ' near misses'
          : Math.min(near, event.near) + '/' + event.near + ' near'
      )
    return goals.join(' · ')
  },
  met(event, links, near) {
    return links >= (event.chain || 0) && near >= (event.near || 0)
  },
  create({ $, text, reduced }) {
    const strip = $('boost')
    const call = $('closeCall')
    const meter = $('charge').firstElementChild
    const windowBar = $('linkWindow').lastElementChild
    const pedal = document.querySelector('#pedals .drift')
    let observer, last, until, total, closest, previousTime
    function reset() {
      observer = ClosePass.create()
      last = null
      total = until = previousTime = 0
      closest = Infinity
      strip.hidden = call.hidden = true
      strip.dataset.state = ''
      pedal.classList.remove('charged')
    }
    function observe(p, field, tick) {
      const move = observer.observe(p, field, tick)
      if (!move) return
      last = move
      until = p.time + 1.45
      total++
      closest = Math.min(closest, move.clearance)
    }
    function cm(clearance) {
      return (clearance < 0.01 ? '<1' : Math.round(clearance * 100)) + ' cm'
    }
    function pop(panel, x) {
      if (reduced.matches) return
      panel.getAnimations().forEach((anim) => anim.cancel())
      panel.animate(
        [
          { translate: x + 'px 0', opacity: 0.55 },
          { translate: '0 0', opacity: 1 },
        ],
        { duration: 180, easing: 'cubic-bezier(.16,1,.3,1)' }
      )
    }
    function paint(p, touch, needsGo) {
      call.hidden = !last || until <= p.time
      if (!call.hidden && last) {
        if (call.dataset.count !== String(total)) {
          call.dataset.count = total
          call.dataset.drift = last.drift
          text('passMove', last.drift ? 'Drift pass' : 'Near miss')
          text('passGap', cm(last.clearance))
          pop(call, last.side * 18)
        }
      } else delete call.dataset.count
      const link = p.links && p.linkTime > 0
      const ready = p.heat > 0.23
      const building = p.heat > 0
      const warning = p.scrape ? 'Barrier' : p.scrub > 0.15 ? 'Losing grip' : ''
      const tip = p.s > 102 && p.s < 256
      const state = warning
        ? 'danger'
        : ready
          ? 'ready'
          : building
            ? 'charge'
            : p.boost
              ? 'boost'
              : link
                ? 'link'
                : tip
                  ? 'tip'
                  : ''
      pedal.classList.toggle('charged', touch && !needsGo && ready)
      strip.hidden = !state || needsGo
      if (strip.hidden) {
        strip.dataset.state = ''
        previousTime = 0
        return
      }
      const linked = !!link && p.lastSide !== 0
      const label =
        warning ||
        (ready
          ? 'Release'
          : building
            ? 'Drift'
            : p.boost
              ? 'Boost'
              : link
                ? 'Drift'
                : touch
                  ? 'Turn + drift'
                  : 'Turn + space')
      text('moveName', label)
      text(
        'moveStat',
        !warning && building ? Math.round(p.combo) + ' m' : !warning && p.boost ? '»»' : ''
      )
      $('chain').hidden = !link
      if (link) text('chainCount', p.links + '×')
      $('chain').classList.toggle('hot', p.links >= 3)
      $('charge').hidden = !!warning || !building
      // Keep the extra boost available past the release mark visible.
      if (building) meter.style.transform = 'scaleX(' + p.heat + ')'
      $('linkWindow').hidden = !linked
      if (linked) {
        const next = p.lastSide > 0 ? '‹ LEFT' : 'RIGHT ›'
        // The exit side comes from accumulated slide, not the current steering key.
        const matched = building && Math.sign(p.side) === -p.lastSide
        text('linkCue', matched && ready ? 'LINK READY' : 'LINK ' + next)
        windowBar.style.transform = 'scaleX(' + p.linkTime / 2.5 + ')'
      }
      const paid = p.linkTime > previousTime && p.boost > 0
      if (paid || (state === 'ready' && strip.dataset.state !== state)) {
        pop(strip, paid ? 12 * p.lastSide : -8)
      }
      previousTime = p.linkTime
      if (strip.dataset.state !== state) strip.dataset.state = state
    }
    function summary() {
      if (!total) return ''
      const gap = cm(closest).replace('<', '&lt;')
      return total + (total === 1 ? ' near miss' : ' near misses') + ' · ' + gap + ' closest'
    }
    return {
      reset,
      observe,
      paint,
      summary,
      get near() {
        return total
      },
    }
  },
}
