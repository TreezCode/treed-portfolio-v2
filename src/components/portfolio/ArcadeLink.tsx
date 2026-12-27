'use client'

import Link from 'next/link'
import { useEffect, type ReactNode } from 'react'
import { rememberEntrance, restoreEntrance } from '@/lib/treehouseVisit'
import { decodeArt, doorArt, scout } from '@/lib/treehouseArt'
import { overhang, railLight } from './approach'
import st from './passage.module.css'

// Navigation never waits for the artwork or the animation. The temporary
// proscenium stays outside either page so the real room can appear behind it.
function prepare() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  scout()
  const size = innerWidth <= 700 ? '-small' : ''
  return decodeArt(doorArt + size + '.webp')
}

function enter() {
  rememberEntrance()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  if (motion.matches || !Element.prototype.animate || document.querySelector('[data-passage]'))
    return
  const tree = document.querySelector<HTMLImageElement>('[data-island] img')
  if (tree?.closest('[data-paused]')) return
  const box = tree?.getBoundingClientRect()
  const flying =
    box && box.top < innerHeight * 0.92 && box.bottom > 0 && tree?.naturalWidth && tree.complete
  const oak = prepare()
  if (!oak) return
  const stage = document.createElement('div')
  stage.className = st.passage
  stage.setAttribute('aria-hidden', 'true')
  stage.dataset.passage = ''
  const part = (name: string, parent = stage) => {
    const node = document.createElement('div')
    node.className = name
    parent.appendChild(node)
    return node
  }
  const night = part(st.night)
  const sky = part(st.sky)
  const house = part(st.house)
  let carved = false
  let sharp = false
  function carve(src: string | null, full = false) {
    if (!src || sharp || !stage.isConnected) return
    carved = true
    sharp = full
    stage.style.setProperty('--oak', 'url("' + src + '")')
  }
  void decodeArt(doorArt + '-first.webp').then((src) => carve(src))
  void oak.then((src) => carve(src, true))
  const shade = part(st.shade, house)
  part(st.frame, house)
  const doors = part(st.doors, house)
  const left = part(st.left, doors)
  const right = part(st.right, doors)
  const shine = part(st.shine, house)
  const pool = part(st.pool, house)
  const dusk = part(st.dusk)
  const landingAt = flying ? 1160 : 0
  const total = landingAt + 2180
  const openAt = total - 1390
  const timers = new AbortController()
  const shots: { motion: Animation; from: number; to: number }[] = []
  let startFrame = 0
  function finish() {
    if (timers.signal.aborted) return
    cancelAnimationFrame(startFrame)
    for (const shot of shots) shot.motion.cancel()
    stage.remove()
    document.dispatchEvent(new Event('treehouse:entered'))
    clearTimeout(cutoff)
    timers.abort()
  }
  const cutoff = window.setTimeout(finish, total + 1220)
  const signal = timers.signal
  for (const event of ['pagehide', 'popstate', 'keydown', 'pointerdown', 'wheel']) {
    window.addEventListener(event, finish, { signal, passive: true })
  }
  // A mobile browser can expand its address bar when Next scrolls the new
  // page to the top. Only interrupt for an actual change of framing.
  const width = innerWidth
  const height = innerHeight
  window.addEventListener(
    'resize',
    () => {
      if (innerWidth !== width || Math.abs(innerHeight - height) > height * 0.2) finish()
    },
    { signal }
  )
  document.addEventListener('visibilitychange', finish, { signal })
  motion.addEventListener('change', finish, { signal })
  document.body.appendChild(stage)

  const cue = (
    node: HTMLElement,
    frames: Keyframe[],
    duration: number,
    delay = 0,
    easing = 'linear'
  ) => {
    const shot = node.animate(frames, { duration, delay, easing, fill: 'both' })
    shot.pause()
    shots.push({ motion: shot, from: delay, to: delay + duration })
  }
  if (flying && tree) {
    const island = part(st.island, sky)
    const x = box.left + box.width / 2 - innerWidth / 2
    const y = box.top + box.height / 2 - innerHeight / 2
    // Track three points in the painting: the lowest lamp, the bend in
    // the staircase and the open bay under the telescope.
    const close = Math.max(width * 2.15, height * 1.9)
    island.style.width = box.width + 'px'
    island.style.backgroundImage = 'url("' + tree.currentSrc + '")'
    const pose = (a: number, b: number, side: number, angle: number) =>
      'translate(' +
      (0.5 - a) * side +
      'px,' +
      (0.5 - b) * side +
      'px) rotate(' +
      angle +
      'deg) scale(' +
      side / box.width +
      ')'
    cue(
      island,
      [
        {
          transform: 'translate(' + x + 'px,' + y + 'px) rotate(0deg) scale(1)',
          easing: 'cubic-bezier(.45,0,.67,.51)',
        },
        {
          transform: pose(0.438, 0.552, close * 0.45, -2.3),
          offset: 0.45,
          easing: 'cubic-bezier(.3,.44,.5,.88)',
        },
        {
          transform: pose(0.421, 0.558, close * 0.68, -3),
          offset: 0.7,
          easing: 'cubic-bezier(.35,.2,.56,1)',
        },
        { transform: pose(0.576, 0.49, close, 0) },
      ],
      landingAt + 80
    )
    part(st.gate, island)
    cue(part(st.arch, island), [{ opacity: 0.1 }, { opacity: 0.94 }], 450, landingAt - 490)
    // Save the first pose of the heading while Next swaps the document.
    // This copy has no IDs, focus stops or events.
    const copy = tree.closest('[data-island]')?.previousElementSibling
    if (copy instanceof HTMLElement && copy.querySelector('h1')) {
      const box = copy.getBoundingClientRect()
      const holder = part('folio ' + st.echo, sky)
      holder.inert = true
      const clone = copy.cloneNode(true) as HTMLElement
      for (const node of [clone, ...clone.querySelectorAll('[id]')]) node.removeAttribute('id')
      Object.assign(clone.style, {
        width: box.width + 'px',
        position: 'absolute',
        top: box.top + 'px',
        left: box.left + 'px',
      })
      holder.appendChild(clone)
      cue(
        holder,
        [
          { opacity: 1, transform: 'none' },
          { opacity: 0, transform: 'translateY(-5vh)' },
        ],
        310
      )
    }
    // A single firefly leads the eye from the stairs through the light
    // of the rail lamp and into the carved flower.
    const firefly = part(st.mote)
    firefly.style.top = '50%'
    const path = (dx: number, dy: number, size: number) =>
      'translate(' + dx + 'px,' + dy + 'px) scale(' + size + ')'
    cue(
      firefly,
      [
        { opacity: 0, transform: path(x - box.width * 0.08, y + box.height * 0.115, 1) },
        { opacity: 0.98, transform: path(-width * 0.065, height * 0.118, 1.7), offset: 0.23 },
        { opacity: 1, transform: path(-width * 0.15, -height * 0.013, 1.35), offset: 0.38 },
        { opacity: 0.93, transform: path(width * 0.075, -height * 0.08, 2), offset: 0.56 },
        { opacity: 1, transform: path(width * 0.065, height * 0.025, 1.3), offset: 0.74 },
        { opacity: 1, transform: path(0, -height * 0.01, 2.35), offset: 0.94 },
        { opacity: 0, transform: path(0, -height * 0.01, 3.25) },
      ],
      openAt - 80
    )
    const bough = overhang()
    bough.className = st.bough
    sky.appendChild(bough)
    cue(
      bough,
      [
        { transform: 'translate(-99%,-86%) scale(.46)', opacity: 0 },
        { transform: 'translate(-22%,-17%) scale(.88)', opacity: 0.94, offset: 0.48 },
        { transform: 'translate(-105%,-59%) scale(1.85)', opacity: 1 },
      ],
      760,
      126
    )
    cue(sky, [{ opacity: 1 }, { opacity: 0 }], 115, landingAt - 55)
    // The near lamp passes between the two views. The lens sees its
    // enamel, then the glow of the glass, then the matching brass doors.
    const lantern = part(st.lantern)
    part(st.rail, lantern)
    part(st.rail, lantern)
    lantern.appendChild(railLight())
    cue(
      lantern,
      [
        { transform: 'translate(-26vw,21vh) scale(.28) rotate(-5deg)', opacity: 0 },
        { transform: 'translate(-32vw,13vh) scale(.39) rotate(-4deg)', opacity: 1, offset: 0.26 },
        { transform: 'translate(-23vw,3vh) scale(.87) rotate(-3deg)', opacity: 1, offset: 0.52 },
        { transform: 'translate(0,0) scale(2.9) rotate(-1deg)', opacity: 1, offset: 0.72 },
        { transform: 'translate(158vw,-5vh) scale(4.05) rotate(2deg)', opacity: 0, offset: 1 },
      ],
      840,
      landingAt - 605
    )
    cue(
      part(st.flare),
      [
        { opacity: 0 },
        { opacity: 0.25, offset: 0.29 },
        { opacity: 0.95, offset: 0.51 },
        { opacity: 0 },
      ],
      450,
      landingAt - 233
    )
  } else {
    sky.remove()
  }
  const cut = Math.max(0, landingAt - 65)
  cue(
    night,
    [{ opacity: 1 }, { opacity: 1, offset: 0.86 }, { opacity: 0 }],
    openAt + 110 - cut,
    cut
  )
  cue(house, [{ opacity: 0 }, { opacity: 1 }], 126, cut)
  // The rails pass underfoot first, then the door surrounds the camera.
  // Tall phones see both knockers before the push into the central opening.
  const portrait = width < height
  cue(
    house,
    [
      { transform: 'translateY(-4%) scale(.78)', easing: 'cubic-bezier(.3,.22,.68,.82)' },
      {
        transform: 'translateY(0) scale(1.13)',
        offset: 0.35,
        easing: 'cubic-bezier(.45,.03,.69,.43)',
      },
      { transform: portrait ? 'translateY(0) scale(3.2)' : 'translateY(0) scale(3.75)' },
    ],
    total - cut - 245,
    cut
  )
  // Light from the valley spills between the leaves and casts a fan on
  // the floorboards. The threshold is in shadow until the eyes adjust.
  cue(shade, [{ opacity: 0.94 }, { opacity: 0.4, offset: 0.68 }, { opacity: 0 }], 980, openAt)
  cue(
    pool,
    [
      { opacity: 0, transform: 'scaleX(.05)' },
      { opacity: 0.85, transform: 'scaleX(.33)', offset: 0.5 },
      { opacity: 0, transform: 'scaleX(1)' },
    ],
    810,
    openAt - 310
  )
  for (const [index, leaf] of [left, right].entries()) {
    const delay = openAt + index * 50
    cue(
      leaf,
      [{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(' + (index ? '-' : '') + '105deg)' }],
      985,
      delay,
      'cubic-bezier(.44,0,.22,1)'
    )
    cue(part(st.shadow, leaf), [{ opacity: 0 }, { opacity: 0.85 }], 590, delay + 90)
  }
  cue(
    shine,
    [
      { opacity: 0, transform: 'scale(.2)' },
      { opacity: 1, transform: 'scale(.65)', offset: 0.43 },
      { opacity: 0.6, transform: 'scale(1.25)', offset: 0.65 },
      { opacity: 0, transform: 'scale(1.7)' },
    ],
    880,
    openAt - 390
  )
  // Carry the same six lights through the opening. Each has a different
  // distance to the lens, so the closest ones pass out of frame first.
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + 0.25
    const u = Math.cos(a)
    const v = Math.sin(a)
    const mote = part(st.mote)
    cue(
      mote,
      [
        { opacity: 0, transform: `translate(${u * 30}vmin,${v * 24}vmin) scale(.6)` },
        {
          opacity: 0.95,
          transform: `translate(${u * 4}vmin,${v * 4}vmin) scale(.85)`,
          offset: 0.34,
        },
        {
          opacity: 0.74,
          transform: `translate(${u * 18 - v * 6}vmin,${v * 17 + u * 6}vmin) scale(1.3)`,
          offset: 0.65,
        },
        {
          opacity: 0,
          transform: `translate(${u * 67 - v * 10}vmin,${v * 54 + u * 10}vmin) scale(3)`,
        },
      ],
      1280 + (i % 3) * 145,
      openAt - 425
    )
  }
  cue(
    dusk,
    [{ opacity: 0 }, { opacity: 0.96, offset: 0.2 }, { opacity: 0.7, offset: 0.6 }, { opacity: 0 }],
    total - cut,
    cut
  )
  cue(stage, [{ opacity: 1 }, { opacity: 0 }], 185, total - 185)
  // Use one clock across the route change. A cold graphics pipeline can
  // take longer than the flight itself to draw its first composite. Cap
  // the step, so a slow frame never skips an entire beat. Only seek the
  // layers in motion. The deadline and input handlers remain independent.
  let previous = performance.now()
  let elapsed = 0
  let inside = false
  let held = 0
  function advance(now: number) {
    const before = elapsed
    elapsed += Math.min(64, Math.max(0, now - previous))
    previous = now
    const haveRoom = document.querySelector('[data-pan][data-art] [data-interior]')
    // A slow decode may extend the lantern glow or hold closed doors.
    // Never wait indefinitely or make the route itself depend on artwork.
    if ((!carved && elapsed >= landingAt) || (!haveRoom && elapsed >= openAt - 130)) {
      held += elapsed - before
      if (held > 800 && document.querySelector('main[data-view="cabinets"]')) return finish()
      elapsed = before
    }
    if (elapsed >= total) return finish()
    if (!inside && elapsed > openAt - 150) {
      const painting = haveRoom as HTMLElement | null
      if (painting) {
        inside = true
        cue(
          painting,
          [
            { transform: 'scale(.79) translateY(5%)' },
            { transform: 'scale(.915) translateY(2%)', offset: 0.45 },
            { transform: 'none' },
          ],
          1270,
          total - 1270,
          'cubic-bezier(.37,.04,.27,1)'
        )
      }
    }
    for (const { motion, from, to } of shots) {
      if (elapsed >= from && before <= to) motion.currentTime = elapsed
    }
    startFrame = requestAnimationFrame(advance)
  }
  startFrame = requestAnimationFrame(advance)
}

export default function ArcadeLink({
  children,
  className,
  label,
}: {
  children: ReactNode
  className?: string
  label?: string
}) {
  useEffect(() => {
    const frame = requestAnimationFrame(restoreEntrance)
    const timer = window.setTimeout(() => {
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) scout()
    }, 460)
    return () => {
      cancelAnimationFrame(frame)
      clearTimeout(timer)
    }
  }, [])
  return (
    <Link
      href="/arcade"
      className={className}
      aria-label={label}
      onPointerEnter={prepare}
      onPointerDown={prepare}
      onFocus={prepare}
      onNavigate={enter}
    >
      {children}
    </Link>
  )
}
