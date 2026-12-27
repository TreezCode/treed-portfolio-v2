'use client'

import { useEffect, useRef } from 'react'
import styles from './practice-clocks.module.css'

const ticks = Array.from({ length: 60 }, (_, index) => (
  <path
    key={index}
    transform={`rotate(${index * 6} 100 100)`}
    d={index % 5 === 0 ? 'M100 17v9' : 'M100 18v4'}
    stroke="currentColor"
    strokeOpacity={index % 5 === 0 ? 1 : 0.53}
    strokeWidth={index % 5 === 0 ? 1.8 : 1.15}
  />
))

function Dial({ fleet }: { fleet: boolean }) {
  const portion = fleet ? 1 / 9 : 1 / 60
  return (
    <div className={styles.watch}>
      <div className={styles.label}>
        {fleet ? 'Practice across 400 robots' : 'Time on the wall'}
      </div>
      <svg viewBox="0 0 200 200" aria-hidden="true">
        <g fill="none" stroke="currentColor">
          <circle cx="100" cy="100" r="96" opacity=".26" strokeWidth=".8" />
          <circle cx="100" cy="100" r="89" opacity=".4" strokeWidth="2" />
          <circle cx="100" cy="100" r="70" opacity=".26" strokeWidth=".75" />
          {ticks}
          {fleet &&
            [83, 80, 77, 74].map((r) => (
              <circle
                key={r}
                cx="100"
                cy="100"
                r={r}
                pathLength="100"
                strokeDasharray=".08 .92"
                strokeLinecap="round"
                strokeWidth="1.3"
                opacity=".57"
              />
            ))}
          <circle
            data-sweep=""
            cx="100"
            cy="100"
            r="89"
            transform="rotate(-90 100 100)"
            pathLength="1"
            strokeWidth="3"
            strokeDasharray="1"
            strokeDashoffset={1 - portion}
          />
        </g>
        <g data-hand="" transform={`rotate(${360 * portion} 100 100)`} fill="currentColor">
          <circle cx="100" cy="11" r="7.5" opacity=".2" />
          <path d="M100 1Q101 10 110 11Q101 12 100 21Q99 12 90 11Q99 10 100 1Z" />
          <circle cx="100" cy="11" r="2.5" fill="white" />
        </g>
        <text className={styles.digits} data-time="" x="100" y="107" textAnchor="middle">
          {fleet ? '0:06:40' : '1.00'}
        </text>
        <text className={styles.unit} x="100" y="132" textAnchor="middle">
          {fleet ? 'HR   MIN   SEC' : 'SECONDS'}
        </text>
      </svg>
    </div>
  )
}

function connectClocks(figure: HTMLElement) {
  const button = figure.querySelector('button')!
  const label = button.querySelector('span')!
  const status = figure.querySelector('[role="status"]')!
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const hands = figure.querySelectorAll('[data-hand]')
  const sweeps = figure.querySelectorAll('[data-sweep]')
  const digits = figure.querySelectorAll('[data-time]')
  const pad = (n: number) => String(n).padStart(2, '0')
  const duration = 9000
  let frame = 0
  let running = false
  let start = 0
  let elapsed = 0

  function show(ms: number) {
    // Both displays use the same hundredth of a second, as in the film.
    const ticks = Math.floor(ms / 10)
    const seconds = ticks * 4
    digits[0].textContent = (ticks / 100).toFixed(2)
    digits[1].textContent =
      Math.floor(seconds / 3600) +
      ':' +
      pad(Math.floor(seconds / 60) % 60) +
      ':' +
      pad(seconds % 60)
    const portions = [ticks / 6000, seconds / 3600]
    portions.forEach((part, i) => {
      hands[i].setAttribute('transform', 'rotate(' + part * 360 + ' 100 100)')
      sweeps[i].setAttribute('stroke-dashoffset', String(1 - part))
    })
  }

  function stop() {
    running = false
    cancelAnimationFrame(frame)
  }

  function update(now: number) {
    elapsed = Math.min(duration, Math.max(0, now - start))
    show(elapsed)
    if (elapsed === duration) {
      stop()
      label.textContent = 'Run again'
      button.dataset.action = 'replay'
      status.textContent = 'Nine seconds on the wall. One hour of practice across 400 robots.'
    } else {
      frame = requestAnimationFrame(update)
    }
  }

  function pause() {
    if (!running) return
    stop()
    label.textContent = 'Continue'
    button.dataset.action = 'play'
    status.textContent =
      'Paused at ' +
      digits[0].textContent +
      ' seconds. Combined practice in hours, minutes and seconds, ' +
      digits[1].textContent
  }

  function toggle() {
    if (running) return pause()
    if (motion.matches) return
    if (elapsed >= duration) elapsed = 0
    running = true
    label.textContent = 'Pause'
    button.dataset.action = 'pause'
    status.textContent = 'Clocks running at real speed.'
    start = performance.now() - elapsed
    update(start + elapsed)
  }

  function reset() {
    stop()
    elapsed = 0
    show(1000)
    button.hidden = motion.matches
    label.textContent = 'Run for 9 seconds'
    button.dataset.action = 'play'
    status.textContent = ''
  }

  function hide() {
    if (document.hidden) pause()
  }

  reset()
  button.addEventListener('click', toggle)
  document.addEventListener('visibilitychange', hide)
  motion.addEventListener('change', reset)
  return () => {
    stop()
    button.removeEventListener('click', toggle)
    document.removeEventListener('visibilitychange', hide)
    motion.removeEventListener('change', reset)
  }
}

export function PracticeClocks() {
  const figure = useRef<HTMLElement>(null)
  useEffect(() => connectClocks(figure.current!), [])
  return (
    <figure className={styles.clocks} ref={figure} data-practice-clocks="">
      <div className={styles.faces} aria-hidden="true">
        <Dial fleet={false} />
        <Dial fleet />
      </div>
      <figcaption>
        <span className={styles.announcement}>Time on the wall and practice across 400 robots</span>
        <span className={styles.comparison}>
          <b>1 second</b>
          <i aria-hidden="true">→</i>
          <strong>6 min 40 sec</strong>
        </span>
        <span className={styles.comparison}>
          <b>9 seconds</b>
          <i aria-hidden="true">→</i>
          <strong>1 hour</strong>
        </span>
      </figcaption>
      <button type="button" hidden>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path fill="currentColor" d="M3 1.5v13L14 8Z" />
          <path fill="currentColor" d="M3 2h3v12H3zM10 2h3v12h-3z" />
          <path
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            d="M2 7a6 6 0 1 1 .4 3.6M2 2v5h5"
          />
        </svg>
        <span>Run for 9 seconds</span>
      </button>
      <span className={styles.announcement} role="status" aria-atomic="true" />
    </figure>
  )
}
