'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Wind,
} from 'lucide-react'
import { Flight, height, flights, artUrl, pulseDelay, capacity, type Point } from './flight'
import { playScene, titleScene } from './art'
import styles from './wickwing.module.css'

type Mode = 'title' | 'playing' | 'paused' | 'complete' | 'lost'
type Mark = { stars: number; time: number; score: number }
type Records = Record<string, Mark>
const storage = 'wickwing:records:v1'
const lastFlight = 'wickwing:last-flight:v1'
const directions = new Set([
  'KeyW',
  'KeyS',
  'KeyA',
  'KeyD',
  'ArrowLeft',
  'ArrowUp',
  'ArrowRight',
  'ArrowDown',
])
const snapshot = (run: Flight) => ({
  hp: run.hp,
  stars: run.stars,
  lit: run.total,
  points: run.points,
  carrying: run.carrying,
  tenths: Math.round(run.clock * 10),
  cooldown: Math.ceil(run.cooldown * 10) / 10,
  round: run.round,
})

function readRecords(): Records {
  const marks: Records = {}
  try {
    const saved = JSON.parse(localStorage.getItem(storage) || '{}')
    for (const id of flights.keys()) {
      for (const key of [String(id), id + '-calm']) {
        const m = saved?.[key]
        if (
          m &&
          Number.isInteger(m.stars) &&
          m.stars >= 0 &&
          m.stars <= 3 &&
          Number.isFinite(m.time) &&
          m.time > 0 &&
          Number.isSafeInteger(m.score) &&
          m.score >= 0
        )
          marks[key] = m
      }
    }
  } catch {
    /* Records are optional. */
  }
  return marks
}
function stars(count: number) {
  return (
    <span className={styles.stars} aria-label={count + ' of 3 stars'}>
      {[1, 2, 3].map((i) => (
        <Star key={i} size={16} fill={i <= count ? 'currentColor' : 'none'} aria-hidden="true" />
      ))}
    </span>
  )
}

export default function Wickwing() {
  const [mode, setMode] = useState<Mode>('title')
  const [id, setId] = useState(0)
  const [calm, setCalm] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [marks, setMarks] = useState<Records>({})
  const [hud, setHud] = useState(() => snapshot(new Flight(0, 1000)))
  const stage = useRef<HTMLDivElement>(null)
  const screen = useRef<HTMLCanvasElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const result = useRef<HTMLHeadingElement>(null)
  const game = useRef<Flight | null>(null)
  const held = useRef(new Set<string>())
  const pointer = useRef<Point | null>(null)
  const flight = flights[id]
  const saveId = String(id) + (calm ? '-calm' : '')
  const playing = mode === 'playing'
  const title = mode === 'title'
  const endless = flight.target === 0

  useEffect(() => {
    const restore = requestAnimationFrame(() => {
      try {
        const previous = JSON.parse(localStorage.getItem(lastFlight) || 'null')
        if (
          Number.isInteger(previous?.id) &&
          flights[previous.id] &&
          typeof previous.calm === 'boolean'
        ) {
          setId(previous.id)
          setCalm(previous.calm)
        }
      } catch {
        /* A fresh flight is always available. */
      }
    })
    return () => cancelAnimationFrame(restore)
  }, [])

  function start(next = id) {
    const c = screen.current!
    const run = new Flight(next, (height * c.clientWidth) / c.clientHeight, calm)
    game.current = run
    try {
      localStorage.setItem(lastFlight, JSON.stringify({ id: next, calm }))
    } catch {
      /* No storage needed to play. */
    }
    setHud(snapshot(run))
    if (window.innerHeight < 550) setExpanded(true)
    setId(next)
    setMode('playing')
  }
  function steer(e: PointerEvent<HTMLCanvasElement>) {
    if (!playing || (e.pointerType !== 'mouse' && !e.buttons && e.type !== 'pointerdown')) return
    const box = e.currentTarget.getBoundingClientRect()
    const unit = height / box.height
    pointer.current = { x: (e.clientX - box.left) * unit, y: (e.clientY - box.top) * unit }
  }

  useEffect(() => {
    const c = screen.current!
    const ctx = c.getContext('2d')
    if (!ctx) return
    const bounds = stage.current!
    const keys = held.current
    const reduce = matchMedia('(prefers-reduced-motion: reduce)')
    let raf = 0
    let w = 0
    let last = 0
    let elapsed = 0
    let accumulator = 0
    let tick = 0
    let finished = false
    const run = game.current
    const visible = () =>
      !document.hidden &&
      bounds.getBoundingClientRect().bottom > 0 &&
      bounds.getBoundingClientRect().top < innerHeight

    function input() {
      const key = (a: string, b: string) => Number(keys.has(a) || keys.has(b))
      return {
        x: key('ArrowRight', 'KeyD') - key('ArrowLeft', 'KeyA'),
        y: key('ArrowDown', 'KeyS') - key('ArrowUp', 'KeyW'),
      }
    }
    function paint() {
      if (!w || !ctx) return
      ctx.setTransform(c.width / w, 0, 0, c.height / height, 0, 0)
      ctx.clearRect(0, 0, w, height)
      if (title) titleScene(ctx, w, reduce.matches ? 0 : elapsed)
      else if (run) playScene(ctx, run, reduce.matches, pointer.current)
    }
    function frame(ms: number) {
      raf = 0
      const dt = last ? Math.min(0.075, (ms - last) / 1000) : 0
      last = ms
      elapsed += dt
      if (playing && run) {
        accumulator += dt
        const axis = input()
        while (accumulator >= 1 / 120) {
          run.step(1 / 120, pointer.current, axis)
          accumulator -= 1 / 120
        }
        if (elapsed >= tick || run.phase !== 'flying') {
          setHud(snapshot(run))
          tick = elapsed + 0.08
        }
        if (run.phase !== 'flying') {
          finished = true
          paint()
          if (run.endless || run.phase === 'complete') {
            const old = readRecords()
            const best = old[saveId]
            const next = {
              ...old,
              [saveId]: {
                score: Math.max(run.points, best?.score || 0),
                stars: Math.max(run.stars, best?.stars || 0),
                time: Math.min(run.clock, best?.time ?? Infinity),
              },
            }
            setMarks(next)
            try {
              localStorage.setItem(storage, JSON.stringify(next))
            } catch {
              /* Private browsing. */
            }
          }
          setMode(run.phase)
          return
        }
      }
      paint()
      // The title settles after its short entrance. An active flight always responds to input.
      if (playing || (title && !reduce.matches && elapsed < 4.8)) raf = requestAnimationFrame(frame)
    }
    function resize() {
      const cw = c.clientWidth,
        ch = c.clientHeight
      if (!cw || !ch) return
      const dpr = Math.min(2, devicePixelRatio, 2048 / cw)
      c.width = Math.round(cw * dpr)
      c.height = Math.round(ch * dpr)
      w = (height * cw) / ch
      run?.resize(w)
      pointer.current = null
      paint()
    }
    function pause() {
      if (playing && !finished) setMode('paused')
    }
    function sync() {
      cancelAnimationFrame(raf)
      if (!visible()) {
        pause()
        return
      }
      last = 0
      raf = requestAnimationFrame(frame)
    }
    function keydown(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey) return
      if (expanded && e.key === 'Tab') {
        const targets = bounds.querySelectorAll<HTMLElement>('canvas[tabindex="0"],button:enabled')
        const first = targets[0]
        const last = targets[targets.length - 1]
        if (
          (!e.shiftKey && document.activeElement === last) ||
          (e.shiftKey && document.activeElement === first)
        ) {
          e.preventDefault()
          ;(e.shiftKey ? last : first)?.focus()
        }
      }
      if (e.code === 'Escape') {
        if (playing) pause()
        else if (expanded) setExpanded(false)
        return
      }
      if (e.code === 'KeyP' && (playing || mode === 'paused') && !e.repeat) {
        if (playing) pause()
        else setMode('playing')
      }
      if (!playing) return
      if (directions.has(e.code)) {
        e.preventDefault()
        pointer.current = null
        keys.add(e.code)
      }
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        if (!e.repeat) run?.pulse()
      }
    }
    function keyup(e: KeyboardEvent) {
      keys.delete(e.code)
    }
    const size = new ResizeObserver(resize)
    size.observe(c)
    const inView = new IntersectionObserver(sync)
    inView.observe(bounds)
    const setup = requestAnimationFrame(() => {
      resize()
      if (title) {
        setMarks(readRecords())
        if (expanded) primary.current?.focus({ preventScroll: true })
      }
      if (playing) {
        if (!expanded) bounds.scrollIntoView({ block: 'center', behavior: 'instant' })
        c.focus({ preventScroll: true })
      } else if (mode === 'paused') primary.current?.focus({ preventScroll: true })
      // A late Space press intended for Pulse must not skip the results.
      else if (!title) result.current?.focus({ preventScroll: true })
      sync()
    })
    window.addEventListener('keydown', keydown)
    window.addEventListener('keyup', keyup)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', sync)
    reduce.addEventListener('change', sync)
    return () => {
      cancelAnimationFrame(setup)
      cancelAnimationFrame(raf)
      size.disconnect()
      inView.disconnect()
      keys.clear()
      pointer.current = null
      window.removeEventListener('keydown', keydown)
      window.removeEventListener('keyup', keyup)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', sync)
      reduce.removeEventListener('change', sync)
    }
  }, [mode, playing, title, expanded, saveId])

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <Link href="/playground" prefetch={false}>
          <ArrowLeft size={16} /> Back to the Playground
        </Link>
        <h1 className="sr-only">Wickwing</h1>
        <button type="button" onClick={() => setExpanded(true)}>
          <Maximize size={16} />
          Expand
        </button>
      </header>
      <div
        className={styles.stage}
        ref={stage}
        data-mode={mode}
        data-expand={expanded || undefined}
        aria-label="Wickwing flight"
        role={expanded ? 'dialog' : 'region'}
        aria-modal={expanded || undefined}
      >
        <div
          className={styles.scene}
          style={{ backgroundImage: 'url(' + artUrl(id) + ')' }}
          data-art={flight.art}
        >
          <canvas
            ref={screen}
            className={styles.canvas}
            tabIndex={playing ? 0 : -1}
            aria-label="Wickwing. Steer with arrow keys or W A S D. Space to pulse. P to pause."
            onPointerMove={steer}
            onPointerDown={(e) => {
              if (!playing) return
              e.currentTarget.focus({ preventScroll: true })
              e.currentTarget.setPointerCapture(e.pointerId)
              steer(e)
              if (e.pointerType === 'mouse' && e.button === 0) game.current?.pulse()
            }}
            onPointerCancel={() => {
              pointer.current = null
            }}
          />
          {title ? (
            <div className={styles.intro}>
              <div className={styles.overline}>
                <span /> A moonlit flight <span />
              </div>
              <h2>
                Wickwing<span>.</span>
              </h2>
              <p>
                Gather fireflies. Light the lanterns.
                <br />
                Stay ahead of the shadows.
              </p>
              <button type="button" ref={primary} className={styles.gold} onClick={() => start()}>
                <Play size={17} fill="currentColor" /> {endless ? 'Play endless' : 'Start flight'}
              </button>
            </div>
          ) : null}
          {title && (
            <div role="group" aria-label="Choose a flight" className={styles.choices}>
              {flights.map((f, i) => {
                const entry = marks[String(i) + (calm ? '-calm' : '')]
                return (
                  <button
                    key={f.art + i}
                    type="button"
                    onClick={() => setId(i)}
                    aria-pressed={id === i}
                  >
                    <span>{i === 3 ? '∞' : '0' + (i + 1)}</span>
                    {f.name}
                    {entry && (i === 3 ? <small>{entry.score} pts</small> : stars(entry.stars))}
                  </button>
                )
              })}
            </div>
          )}
          {expanded && title && (
            <button
              className={styles.shrink}
              aria-label="Exit expanded view"
              type="button"
              onClick={() => setExpanded(false)}
            >
              <Minimize size={21} />
            </button>
          )}
          {!title && !playing && (
            <div className={styles.veil}>
              <div className={styles.summary} role="group" aria-label="Flight options">
                <div className={styles.overline}>
                  {flight.name}
                  {calm ? ' · Calm' : ''}
                </div>
                <h2 ref={result} tabIndex={-1}>
                  {mode === 'paused'
                    ? 'Wings at rest.'
                    : mode === 'complete'
                      ? id === 2
                        ? 'Dawn breaks.'
                        : 'Lanterns alight.'
                      : endless
                        ? 'Night falls.'
                        : 'Out of light.'}
                </h2>
                {mode === 'complete' && stars(hud.stars)}
                <p>
                  {mode === 'paused'
                    ? flight.tip
                    : mode === 'complete'
                      ? 'One star for finishing, one for full health and one for finishing in ' +
                        flight.target +
                        ' seconds.'
                      : endless
                        ? 'You lit ' +
                          hud.lit +
                          ' lanterns. Best score ' +
                          (marks[saveId]?.score ?? 0) +
                          '.'
                        : 'A pulse clears nearby shadows. You can also drop off a few fireflies at a time.'}
                </p>
                <strong>
                  {hud.points} pts　·　{(hud.tenths / 10).toFixed(1)} s
                </strong>
                <div className={styles.actions}>
                  <button
                    type="button"
                    className={styles.gold}
                    ref={primary}
                    onClick={() =>
                      mode === 'paused'
                        ? setMode('playing')
                        : start(mode === 'complete' ? id + 1 : id)
                    }
                  >
                    {mode === 'paused'
                      ? 'Resume'
                      : mode === 'complete'
                        ? id === 2
                          ? 'Play endless'
                          : 'Next flight'
                        : 'Try again'}{' '}
                    <ArrowRight size={17} />
                  </button>
                  {mode !== 'lost' && (
                    <button type="button" onClick={() => start()}>
                      <RotateCcw size={16} />
                      Restart
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      game.current = null
                      setMode('title')
                    }}
                  >
                    Choose flight
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
        {!title && (
          <div className={styles.bar}>
            <div className={styles.health} aria-label={hud.hp + ' hearts'}>
              {[1, 2, 3].map((i) => (
                <Heart
                  size={16}
                  key={i}
                  fill={i <= hud.hp ? 'currentColor' : 'transparent'}
                  aria-hidden="true"
                />
              ))}
            </div>
            <span aria-live="polite">
              {endless ? 'Wave ' + hud.round : hud.lit + ' / ' + flight.lanterns.length + ' lit'}
            </span>
            <span className={styles.counter}>{hud.points} pts</span>
            <span className={styles.time}>{(hud.tenths / 10).toFixed(1)} s</span>
            <button
              type="button"
              aria-label={mode === 'paused' ? 'Resume flight' : 'Pause flight'}
              disabled={mode === 'complete' || mode === 'lost'}
              onClick={() => setMode(playing ? 'paused' : 'playing')}
            >
              {playing ? <Pause size={17} /> : <Play size={17} />}
            </button>
            {expanded && (
              <button
                type="button"
                aria-label="Exit expanded view"
                onClick={() => setExpanded(false)}
              >
                <Minimize size={18} />
              </button>
            )}
          </div>
        )}
        {!title && (
          <div className={styles.base}>
            <div className={styles.cargo} aria-label={hud.carrying + ' fireflies carried'}>
              {Array.from({ length: capacity }, (_, i) => (
                <i key={i} data-lit={i < hud.carrying || undefined} />
              ))}
              <span>{hud.carrying === capacity ? 'Full' : hud.carrying + ' / 5'}</span>
            </div>
            <p>
              {hud.tenths < 58 ? flight.tip : 'Mouse or drag to steer　·　Click or Space to pulse'}
            </p>
            <button
              type="button"
              className={styles.pulse}
              aria-label="Pulse"
              disabled={!playing || hud.cooldown > 0}
              style={{ backgroundSize: (1 - hud.cooldown / pulseDelay) * 100 + '% 100%' }}
              onClick={() => {
                game.current?.pulse()
                screen.current?.focus({ preventScroll: true })
              }}
            >
              <Sparkles size={17} />
              {hud.cooldown > 0 ? hud.cooldown.toFixed(1) + ' s' : 'Pulse'}
            </button>
          </div>
        )}
      </div>
      <div className={styles.note}>
        <div>
          <h2>
            {flight.name}
            <span>.</span>
          </h2>
          <p>
            {flight.tip} {!endless && 'Time goal ' + flight.target + ' s. '}
            {marks[saveId] &&
              (endless
                ? 'Best score ' + marks[saveId].score + '.'
                : 'Best time ' + marks[saveId].time.toFixed(1) + ' s.')}
          </p>
        </div>
        {title && (
          <button type="button" aria-pressed={calm} onClick={() => setCalm(!calm)}>
            <Wind size={18} />
            Calm flight <b>{calm ? 'On' : 'Off'}</b>
          </button>
        )}
      </div>
      <section id="how-to-play" className={styles.rules} aria-label="How to play Wickwing">
        <div>
          <h3>Follow the gold</h3>
          <p>
            Move your mouse, drag a finger or use the arrow keys or WASD to fly. Collect up to five
            golden fireflies. Fly to any lantern to drop them off.
          </p>
        </div>
        <div>
          <h3>Send out a pulse</h3>
          <p>
            Click, press Space or tap Pulse to gather lights and scatter nearby shadows. It takes
            four seconds to recharge. A hit costs one heart and up to two fireflies.
          </p>
        </div>
        <div>
          <h3>Race the shadows</h3>
          <p>
            Earn stars for lighting every lantern, keeping all three hearts and beating the target
            time. Calm flight slows the shadows and keeps separate records on this device. Press P
            to pause.
          </p>
        </div>
      </section>
    </div>
  )
}
