// Overlay scrollbars disappear on touch devices. Give the active menu a
// persistent position rail. Keep it outside the layout and out of the HUD.
;(() => {
  const stage = document.getElementById('stage')
  const garage = document.getElementById('garage')
  const meter = document.createElement('div')
  meter.className = 'menuTravel'
  meter.innerHTML =
    '<i aria-hidden="true"></i><button type="button" aria-label="Scroll down for more"><span>More</span><svg viewBox="0 0 16 16" aria-hidden="true"><path d="m3 5 5 5 5-5"/></svg></button>'
  const button = meter.querySelector('button')
  const surfaces = {
    garage: '#garage:not([hidden])',
    lobby: '#liveRoom:not([hidden])',
    promotion: '#promotion .moveBody',
    society: '#society .presentation',
    race: '#liveExit:not([hidden])',
  }
  let panel, scheduled, height, range, travel
  function update() {
    if (!panel || range <= 1) return
    const top = Math.min(Math.max(panel.scrollTop, 0), range)
    meter.style.setProperty('--offset', (travel * top) / range + 'px')
    button.hidden = range - top < 1
  }
  button.onclick = (event) => {
    event.stopPropagation()
    panel.scrollBy({
      top: Math.ceil(height * 0.62),
      behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    })
  }
  const size = new ResizeObserver(schedule)
  const contents = new MutationObserver((changes) => {
    for (const change of changes) {
      for (const item of change.removedNodes) if (item.nodeType === 1) size.unobserve(item)
      if ([...change.addedNodes, ...change.removedNodes].some((n) => n !== meter)) schedule()
    }
  })
  function observe(next) {
    if (next !== panel) {
      if (panel) {
        panel.removeEventListener('scroll', update)
        panel.removeAttribute('data-menu-scroll')
      }
      size.disconnect()
      contents.disconnect()
      meter.remove()
      panel = next
      if (!panel) return
      panel.addEventListener('scroll', update, { passive: true })
      size.observe(panel)
      contents.observe(panel, { childList: true })
    }
    if (panel) for (const item of panel.children) if (item !== meter) size.observe(item)
  }
  function measure() {
    scheduled = false
    const dialog =
      document.activeElement?.closest('dialog[open]') || document.querySelector('dialog[open]')
    const selector = surfaces[stage.dataset.state] || '#panel:not([hidden]) > div'
    const current = dialog || document.querySelector(selector)
    observe(
      current && !current.closest('[inert]') && !current.querySelector('[inert]') ? current : null
    )
    if (!panel) return
    height = panel.clientHeight
    range = panel.scrollHeight - height
    if (!height || range < 2 || !['auto', 'scroll'].includes(getComputedStyle(panel).overflowY)) {
      panel.removeAttribute('data-menu-scroll')
      meter.remove()
      return
    }
    const box = panel.getBoundingClientRect()
    const x = Math.min(innerWidth - 10, Math.round(box.right) + 2)
    const y = Math.round(box.top) + 6
    const side = x + 98 < innerWidth
    const below = !side && box.bottom + 48 < innerHeight
    const length = Math.max(24, height - 12)
    const thumb = Math.max(24, (length * height) / (height + range))
    travel = length - thumb
    // The rotating car has its own controls in the lower right. In the
    // smallest viewports place More on the other side of this button.
    const angle = panel === garage && document.getElementById('angle').getBoundingClientRect()
    const avoid = angle && angle.width && angle.top < box.bottom + (below ? 48 : 0)
    meter.classList.toggle('slim', !side && !below)
    meter.classList.toggle('below', below)
    meter.classList.toggle('lift', !!(side && avoid && angle.left < x + 98))
    meter.classList.toggle('shift', !!(below && avoid))
    meter.style.setProperty('--thumb', thumb + 'px')
    meter.style.setProperty('--ledge', Math.min(18, innerWidth - x - 4) + 'px')
    meter.style.left = x + 'px'
    meter.style.top = y + 'px'
    meter.style.height = length + 'px'
    panel.setAttribute('data-menu-scroll', '')
    // Native dialogs render in a separate top layer.
    const parent = dialog || stage
    if (meter.parentNode !== parent) parent.append(meter)
    update()
  }
  function schedule() {
    if (scheduled) return
    scheduled = true
    requestAnimationFrame(measure)
  }
  // Observe transitions, never the stream of driving data or the game canvas.
  const state = new MutationObserver(schedule)
  state.observe(stage, {
    attributes: true,
    attributeFilter: ['data-state', 'data-deck'],
  })
  const layers = new MutationObserver(schedule)
  layers.observe(stage, { subtree: true, attributes: true, attributeFilter: ['open', 'inert'] })
  for (const id of ['society', 'promotion'])
    state.observe(document.getElementById(id), { childList: true })
  state.observe(document.getElementById('liveExit'), {
    attributes: true,
    attributeFilter: ['hidden'],
  })
  window.addEventListener('resize', schedule)
  document.addEventListener('close', schedule, true)
  schedule()
})()
