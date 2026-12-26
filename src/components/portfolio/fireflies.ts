// All points live in the same unit square as the painted island.
const turn = Math.PI * 2
const fraction = (x: number) => x - Math.floor(x)
const ease = (t: number) => t * t * (3 - 2 * t)

function swarm() {
  // Six circles meet at the center, plus a double-length outer orbit.
  return Array.from({ length: 8 * 48 }, (_, index) => {
    const ring = Math.floor(index / 48)
    const theta = (turn * (index % 48)) / 48 + (ring === 7 ? turn / 96 : 0)
    const angle = (turn * ring) / 6
    const radius = ring < 6 ? 0.196 : 0.403
    const offset = ring < 6 ? radius : 0
    const phase = turn * fraction(index * 0.618034)
    const distance = 0.1 + 0.43 * fraction(index * 0.41421)
    return {
      x: 0.5 + distance * Math.cos(phase),
      y: 0.47 + distance * 0.81 * Math.sin(phase),
      u: 0.5 + offset * Math.sin(angle) + radius * Math.cos(theta),
      v: 0.47 - offset * Math.cos(angle) + radius * Math.sin(theta),
      phase,
      speed: 0.45 + 0.6 * fraction(index * 0.73205),
    }
  })
}

function lantern() {
  const sprite = document.createElement('canvas')
  sprite.width = sprite.height = 48
  const ctx = sprite.getContext('2d')!
  const glow = ctx.createRadialGradient(24, 24, 0, 24, 24, 24)
  glow.addColorStop(0, '#ffffdc')
  glow.addColorStop(0.115, '#ffedab')
  glow.addColorStop(0.18, '#ffd56bb0')
  glow.addColorStop(0.4, '#ffb32340')
  glow.addColorStop(1, '#ffb32300')
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, 48, 48)
  return sprite
}

export function mountFireflies(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const points = swarm()
  const light = lantern()
  const island = canvas.closest('[data-island]')
  const doorway = island?.querySelector('a[href="/arcade"]')
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let visible = false
  let paused = false
  let target = 0
  let progress = 0
  let clock = 0
  let frame = 0
  let previous = 0
  let pointer: { x: number; y: number } | undefined
  let attraction = 0
  let hovering = false
  let guiding = false
  let pathLight = 0

  function draw(context: CanvasRenderingContext2D) {
    const side = canvas.width
    context.clearRect(0, 0, side, side)
    const mix = ease(progress)
    if (mix) {
      context.fillStyle = `rgba(2, 15, 22, ${mix * 0.67})`
      context.fillRect(0, 0, side, side)
    }
    context.globalCompositeOperation = 'lighter'
    if (island && mix < 1) {
      // The stream breaks into separate threads as it falls into the fog.
      context.strokeStyle = '#8fffee'
      context.lineCap = 'round'
      for (let i = 0; i < 32; i++) {
        const t = fraction(i * 0.618 + clock * (0.42 + 0.04 * (i % 7)))
        const x = 0.58 + (fraction(i * 0.3761) - 0.5) * (0.031 + 0.019 * t) - t * 0.007
        const y = 0.656 + 0.237 * t * t
        context.globalAlpha = (1 - mix) * (0.035 + 0.13 * Math.sin(Math.PI * t))
        context.beginPath()
        context.lineWidth = side * (0.00075 + 0.0015 * (i % 3))
        context.moveTo(side * x, side * y)
        context.lineTo(side * (x - t * 0.001), side * (y + t * 0.041))
        context.stroke()
      }
      // Guide a handful of lights from the first stair to the lit workshop.
      for (let i = 0; i < 16; i++) {
        const t = fraction(clock * 0.42 + i / 16)
        const x = 0.448 - 0.139 * Math.sin(t * Math.PI) + 0.116 * t
        const y = 0.636 - 0.146 * t - 0.012 * Math.sin(2 * Math.PI * t)
        const w = side * (0.026 + pathLight * 0.015)
        context.globalAlpha = (1 - mix) * (0.12 + pathLight * 0.79) * Math.sin(t * Math.PI)
        context.drawImage(light, side * x - w / 2, side * y - w / 2, w, w)
      }
    }
    for (const [i, point] of points.entries()) {
      // Only the brightest motes stay lit while dispersed.
      if (!mix && i % 5) continue
      const t = clock * point.speed + point.phase
      let x = point.x + Math.sin(t) * 0.038
      let y = point.y + Math.cos(t * 1.7) * 0.026
      if (pointer) {
        const dx = pointer.x - x
        const dy = pointer.y - y
        const pull = attraction * 0.66 * Math.exp(-18 * (dx * dx + dy * dy))
        x += dx * pull
        y += dy * pull
      }
      const arc = Math.sin(mix * Math.PI) * 0.13
      x += (point.u - x) * mix + arc * Math.cos(point.phase)
      y += (point.v - y) * mix + arc * Math.sin(point.phase)
      const flicker = 0.5 + 0.5 * Math.sin(2.4 * t)
      const intensity = i % 5 ? 0 : flicker ** 2
      context.globalAlpha = intensity * (1 - mix) + mix * (0.55 + flicker * 0.4)
      const w = side * (0.014 + point.speed * 0.012 + arc * 0.07)
      context.drawImage(light, x * side - w / 2, y * side - w / 2, w, w)
    }
    context.globalAlpha = 1
    context.globalCompositeOperation = 'source-over'
  }

  function tick(now: number) {
    frame = 0
    const elapsed = now - previous
    if (elapsed >= 1000 / 36) {
      const dt = Math.min(elapsed, 64) / 1000
      clock += dt
      attraction += ((hovering ? 1 : 0) - attraction) * (1 - Math.exp(-dt * 6))
      pathLight += ((guiding ? 1 : 0) - pathLight) * (1 - Math.exp(-dt * 6))
      previous = now
      progress += Math.sign(target - progress) * Math.min(Math.abs(target - progress), dt / 1.35)
      draw(ctx!)
    }
    frame = requestAnimationFrame(tick)
  }
  function sync() {
    cancelAnimationFrame(frame)
    frame = 0
    if (reduced.matches) progress = target
    if (!visible || document.hidden) return
    draw(ctx!)
    if (!paused && !reduced.matches) {
      previous = performance.now()
      frame = requestAnimationFrame(tick)
    }
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    sync()
  })
  const size = new ResizeObserver(() => {
    canvas.width = canvas.height = Math.min(1400, Math.round(canvas.clientWidth * devicePixelRatio))
    sync()
  })
  function move(event: PointerEvent) {
    if (paused || reduced.matches || event.pointerType !== 'mouse') return
    const rect = canvas.getBoundingClientRect()
    hovering = true
    pointer = {
      x: (event.clientX - rect.left) / rect.width,
      y: (event.clientY - rect.top) / rect.height,
    }
  }
  function leave() {
    hovering = false
  }
  const lead = () => {
    guiding = true
  }
  const disperse = () => {
    guiding = false
  }
  doorway?.addEventListener('pointerenter', lead)
  doorway?.addEventListener('focus', lead)
  doorway?.addEventListener('pointerleave', disperse)
  doorway?.addEventListener('blur', disperse)
  observer.observe(canvas)
  size.observe(canvas)
  document.addEventListener('visibilitychange', sync)
  reduced.addEventListener('change', sync)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerleave', leave)
  return {
    update(gathered: boolean, stop: boolean) {
      const next = gathered ? 1 : 0
      if (stop && next !== target) progress = next
      target = next
      paused = stop
      sync()
    },
    destroy() {
      cancelAnimationFrame(frame)
      observer.disconnect()
      size.disconnect()
      document.removeEventListener('visibilitychange', sync)
      reduced.removeEventListener('change', sync)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
      doorway?.removeEventListener('pointerenter', lead)
      doorway?.removeEventListener('focus', lead)
      doorway?.removeEventListener('pointerleave', disperse)
      doorway?.removeEventListener('blur', disperse)
    },
  }
}
