'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  MoonStar,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
  Star,
  Wind,
} from 'lucide-react'
import { SoundControls } from '@/components/arcade/SoundControls'
import { useFlightSound } from '@/components/arcade/useFlightSound'
import { Flight, height, flights, artUrl, pulseDelay, capacity, type Point } from './flight'
import { makeEffects } from './foley'
import { playScene, titleScene } from './art'
import { NightCard, type Receipt } from './NightCard'
import {
  todayKey,
  nightCourse,
  nightDate,
  nightStorage,
  nightRecords,
  saveBest,
  parseChallenge,
  nightLength,
  type Challenge,
  type NightRecords,
} from './night'
import styles from './wickwing.module.css'

type Mode = 'title' | 'playing' | 'paused' | 'complete' | 'lost'
type Mark = { stars: number; time: number; score: number }
type Records = Record<string, Mark>
const dailyTip =
  'Carry fireflies to the 2× lantern for double points. Shadows steal up to two fireflies.'
const storage = 'wickwing:records:v1'
const lastFlight = 'wickwing:last-flight:v1'
const soundscapes = ['wood', 'tide', 'dawn', 'endless'] as const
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
  const [guiding, setGuiding] = useState(false)
  const waiting = useRef(false)
  const introduced = useRef(false)
  function takeOff() {
    if (!waiting.current) return
    waiting.current = false
    introduced.current = true
    setGuiding(false)
  }
  const [calm, setCalm] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const [marks, setMarks] = useState<Records>({})
  const [challenge, setChallenge] = useState<Challenge | null>(null)
  const [dailyMarks, setDailyMarks] = useState<NightRecords>({})
  const [receipt, setReceipt] = useState<Receipt | null>(null)
  const [today, setToday] = useState('')
  const [hud, setHud] = useState(() => snapshot(new Flight(0, 1000)))
  const stage = useRef<HTMLDivElement>(null)
  const screen = useRef<HTMLCanvasElement>(null)
  const primary = useRef<HTMLButtonElement>(null)
  const result = useRef<HTMLHeadingElement>(null)
  const game = useRef<Flight | null>(null)
  const { controls, play, scene, update } = useFlightSound(makeEffects)
  const transition = useCallback(
    (next: Mode, restart = false) => {
      const run = game.current
      if (run && (next === 'playing' || next === 'paused')) {
        scene(run.night ? 'night' : soundscapes[run.id], {
          paused: next === 'paused',
          restart,
          entrance: restart ? 'start' : undefined,
        })
      } else if (next === 'title') scene('title')
      else if (next === 'lost' || next === 'complete') scene(next, { entrance: next })
      setMode(next)
    },
    [scene]
  )
  const held = useRef(new Set<string>())
  const pointer = useRef<Point | null>(null)
  const flight = flights[id]
  const saveId = String(id) + (calm ? '-calm' : '')
  const playing = mode === 'playing'
  const title = mode === 'title'
  const endless = flight.target === 0
  const daily = challenge !== null
  const course = useMemo(() => (challenge ? nightCourse(challenge.key) : null), [challenge])
  const sky = course?.art ?? id
  const dailyResult = daily && mode === 'complete' && receipt
  const dailyBest = challenge ? dailyMarks[challenge.key]?.score : undefined

  useEffect(() => {
    const readLink = () => setChallenge(parseChallenge(location.search))
    const updateDate = () => setToday(todayKey())
    const restore = requestAnimationFrame(() => {
      readLink()
      updateDate()
      try {
        setDailyMarks(nightRecords(localStorage.getItem(nightStorage)))
        const previous = JSON.parse(localStorage.getItem(lastFlight) || 'null')
        if (
          Number.isInteger(previous?.id) &&
          flights[previous.id] &&
          typeof previous.calm === 'boolean'
        ) {
          introduced.current = true
          setId(previous.id)
          setCalm(previous.calm)
        }
      } catch {
        /* A fresh flight is always available. */
      }
    })
    const timer = setInterval(updateDate, 30000)
    return () => {
      cancelAnimationFrame(restore)
      clearInterval(timer)
    }
  }, [])

  function choose(next: Challenge | null) {
    const url = new URL(location.href)
    url.searchParams.delete('score')
    if (next) url.searchParams.set('flight', next.key)
    else url.searchParams.delete('flight')
    history.replaceState(null, '', url)
    setChallenge(next)
  }
  function leave() {
    game.current = null
    setReceipt(null)
    transition('title')
  }
  function start(next = id) {
    const c = screen.current!
    const run = new Flight(
      next,
      (height * c.clientWidth) / c.clientHeight,
      calm,
      course ?? undefined
    )
    game.current = run
    run.onCue = play
    setReceipt(null)
    try {
      if (!course) localStorage.setItem(lastFlight, JSON.stringify({ id: next, calm }))
    } catch {
      /* No storage needed to play. */
    }
    setHud(snapshot(run))
    // The first Lantern Wood lesson is safe until the visitor actually moves.
    // The daily challenge and later courses always keep their original clock.
    const phone = matchMedia('(max-width:760px), (max-height:550px), (pointer: coarse)').matches
    waiting.current = phone && !introduced.current && !course && next === 0
    setGuiding(waiting.current)
    if (phone) setExpanded(true)
    setId(next)
    transition('playing', true)
  }
  function steer(e: PointerEvent<HTMLCanvasElement>) {
    if (!playing || (e.pointerType !== 'mouse' && !e.buttons && e.type !== 'pointerdown')) return
    takeOff()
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
      if (playing && run && !waiting.current) {
        accumulator += dt
        const axis = input()
        while (accumulator >= 1 / 120) {
          run.step(1 / 120, pointer.current, axis)
          accumulator -= 1 / 120
        }
        update(run)
        if (elapsed >= tick || run.phase !== 'flying') {
          setHud(snapshot(run))
          tick = elapsed + 0.08
        }
        if (run.phase !== 'flying') {
          finished = true
          paint()
          if (run.night) {
            const mark = { score: run.points, lit: run.total }
            setReceipt({ course: run.night, route: run.route, ...mark })
            let next = saveBest(dailyMarks, run.night.key, mark)
            try {
              const current = nightRecords(localStorage.getItem(nightStorage))
              next = saveBest(current, run.night.key, next[run.night.key])
              localStorage.setItem(nightStorage, JSON.stringify(next))
            } catch {
              /* Stay playable in private mode. */
            }
            setDailyMarks(next)
          } else if (run.endless || run.phase === 'complete') {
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
          transition(run.phase)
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
      w = !title && run?.night ? run.width : (height * cw) / ch
      run?.resize(w)
      pointer.current = null
      paint()
    }
    function pause() {
      if (playing && !finished) transition('paused')
    }
    // A portrait run rotated into landscape needs the full height, including
    // the area normally occupied by the portfolio's fixed navigation.
    const shortLandscape = matchMedia('(max-height: 550px) and (orientation: landscape)')
    function rotate() {
      if ((playing || mode === 'paused') && shortLandscape.matches) setExpanded(true)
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
      if (e.target instanceof Element && e.target.closest('[data-arcade-mix]')) return
      if (expanded && e.key === 'Tab') {
        const targets = Array.from(
          bounds.querySelectorAll<HTMLElement>('canvas[tabindex="0"],button:enabled,input,a[href]')
        ).filter((item) => item.getClientRects().length)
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
        else transition('playing')
      }
      if (!playing) return
      if (directions.has(e.code)) {
        e.preventDefault()
        pointer.current = null
        takeOff()
        keys.add(e.code)
      }
      if (e.code === 'Space' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault()
        takeOff()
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
    shortLandscape.addEventListener('change', rotate)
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
      shortLandscape.removeEventListener('change', rotate)
      reduce.removeEventListener('change', sync)
    }
  }, [mode, playing, title, expanded, saveId, dailyMarks, transition, update])

  return (
    <div className={styles.page}>
      <header className={styles.head}>
        <Link href="/arcade" prefetch={false}>
          <ArrowLeft size={16} /> Back to the Arcade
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
        data-daily={daily || undefined}
        data-expand={expanded || undefined}
        aria-label="Wickwing flight"
        role={expanded ? 'dialog' : 'region'}
        aria-modal={expanded || undefined}
      >
        <div
          className={styles.scene}
          style={{ backgroundImage: 'url(' + artUrl(sky) + ')' }}
          data-art={flights[sky].art}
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
          {guiding && playing && (
            <div className={styles.lesson}>
              <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
                <path d="M47 52 Q36 31 15 33" />
              </svg>
              <span>Drag through the lights to the lantern</span>
            </div>
          )}
          {title ? (
            <div className={styles.intro}>
              <div className={styles.overline}>
                <span /> {daily ? 'Daily Night Flight' : 'A moonlit flight'} <span />
              </div>
              <h2>
                Wickwing<span>.</span>
              </h2>
              {challenge ? (
                <p>
                  {nightDate(challenge.key)}
                  {challenge.score !== null ? ' · Beat ' + challenge.score + ' pts' : ''}
                  <br />
                  Fly for 60 seconds. Find the 2× lantern.
                </p>
              ) : (
                <p>
                  Gather fireflies. Light the lanterns.
                  <br />
                  Stay ahead of the shadows.
                </p>
              )}
              <div className={styles.launch}>
                <button type="button" ref={primary} className={styles.gold} onClick={() => start()}>
                  <Play size={17} fill="currentColor" />{' '}
                  {daily ? 'Start challenge' : endless ? 'Play endless' : 'Start flight'}
                </button>
                {(!daily || challenge.key !== today) && (
                  <button
                    className={styles.nightButton}
                    type="button"
                    onClick={() => choose({ key: todayKey(), score: null })}
                  >
                    <MoonStar size={18} />
                    {daily ? 'Today’s flight' : 'Daily Night Flight'}
                  </button>
                )}
              </div>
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
                    onClick={() => {
                      if (daily) choose(null)
                      setId(i)
                    }}
                    aria-pressed={!daily && id === i}
                  >
                    <span>{i === 3 ? '∞' : '0' + (i + 1)}</span>
                    {f.name}
                    {entry && (i === 3 ? <small>{entry.score} pts</small> : stars(entry.stars))}
                  </button>
                )
              })}
            </div>
          )}
          {title && <SoundControls {...controls} className={styles.titleSound} />}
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
              {dailyResult ? (
                <NightCard
                  receipt={dailyResult}
                  best={dailyBest ?? 0}
                  target={challenge.score}
                  again={() => start()}
                  leave={leave}
                />
              ) : (
                <div className={styles.summary} role="group" aria-label="Flight options">
                  <div className={styles.overline}>
                    {daily ? 'Daily Night Flight' : flight.name}
                    {!daily && calm ? ' · Calm' : ''}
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
                      ? daily
                        ? dailyTip
                        : flight.tip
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
                          ? transition('playing')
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
                    <button type="button" onClick={leave}>
                      Choose flight
                    </button>
                    {expanded && (
                      <Link prefetch={false} href="/arcade" className={styles.returnLink}>
                        <ArrowLeft size={16} /> Back to the Arcade
                      </Link>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
        {!title && (
          <div className={styles.bar}>
            {daily ? (
              <span className={styles.timer} data-low={hud.tenths >= 500 || undefined}>
                <MoonStar size={16} />
                {((nightLength * 10 - hud.tenths) / 10).toFixed(1)} s
              </span>
            ) : (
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
            )}
            <span aria-live="polite">
              {daily
                ? hud.lit + ' lit'
                : endless
                  ? 'Wave ' + hud.round
                  : hud.lit + ' / ' + flight.lanterns.length + ' lit'}
            </span>
            <span className={styles.counter}>{hud.points} pts</span>
            {!daily && <span className={styles.time}>{(hud.tenths / 10).toFixed(1)} s</span>}
            <SoundControls
              {...controls}
              compact
              onPointerToggle={() => {
                if (playing) screen.current?.focus({ preventScroll: true })
              }}
              onOpen={() => {
                if (playing) transition('paused')
              }}
            />
            <button
              type="button"
              aria-label={mode === 'paused' ? 'Resume flight' : 'Pause flight'}
              disabled={mode === 'complete' || mode === 'lost'}
              onClick={() => transition(playing ? 'paused' : 'playing')}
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
        {!title && !dailyResult && (
          <div className={styles.base}>
            <div className={styles.cargo} aria-label={hud.carrying + ' fireflies carried'}>
              {Array.from({ length: capacity }, (_, i) => (
                <i key={i} data-lit={i < hud.carrying || undefined} />
              ))}
              <span>{hud.carrying === capacity ? 'Full' : hud.carrying + ' / 5'}</span>
            </div>
            <p>
              {daily
                ? '2× doubles your delivery. A full lantern earns 200 more.'
                : hud.tenths < 58
                  ? flight.tip
                  : 'Mouse or drag to steer　·　Click or Space to pulse'}
            </p>
            <button
              type="button"
              className={styles.pulse}
              aria-label="Pulse"
              disabled={!playing || hud.cooldown > 0}
              style={{ backgroundSize: (1 - hud.cooldown / pulseDelay) * 100 + '% 100%' }}
              onClick={() => {
                takeOff()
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
            {daily ? 'Daily Night Flight' : flight.name}
            <span>.</span>
          </h2>
          {daily ? (
            <p>
              {dailyTip} {dailyBest !== undefined ? 'Best score ' + dailyBest + '.' : ''}
            </p>
          ) : (
            <p>
              {flight.tip} {!endless && 'Time goal ' + flight.target + ' s. '}
              {marks[saveId] &&
                (endless
                  ? 'Best score ' + marks[saveId].score + '.'
                  : 'Best time ' + marks[saveId].time.toFixed(1) + ' s.')}
            </p>
          )}
        </div>
        {title && !daily && (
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
            four seconds to recharge.{' '}
            {daily
              ? 'Each delivery earns 50 points per firefly, or 100 at the 2× lantern.'
              : 'A hit costs one heart and up to two fireflies.'}
          </p>
        </div>
        <div>
          <h3>Race the shadows</h3>
          {daily ? (
            <p>
              Every player gets the same course for 60 seconds. A new flight opens at midnight UTC.
              Copy your challenge link at the finish to replay this date with friends.
            </p>
          ) : (
            <p>
              Earn stars for lighting every lantern, keeping all three hearts and beating the target
              time. Calm flight slows the shadows and keeps separate records on this device. Press P
              to pause.
            </p>
          )}
        </div>
      </section>
    </div>
  )
}
