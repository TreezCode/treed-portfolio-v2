'use client'

import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Play, RotateCcw } from 'lucide-react'
import styles from './review-clock.module.css'

const duration = 2500
const preference = '(prefers-reduced-motion: reduce)'
const motion = () => (window.matchMedia(preference).matches ? 'reduce' : 'play')
function subscribe(onChange: () => void) {
  const query = window.matchMedia(preference)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}

type Links = { record: string; definitions: string }

function Evidence({ record, definitions }: Links) {
  return (
    <div className={styles.evidence}>
      <strong>That’s 2.5 seconds from asking to the code going in.</strong> I subtracted{' '}
      <a href={record}>214.4 from 216.9 seconds</a> on LangChain’s clock. It’s the shortest of four
      runs where Grok asked Yuki and signed as Dmitri. There’s no separate time for the{' '}
      <a href={definitions}>approval itself</a>.
    </div>
  )
}

export function ReviewClock(links: Links) {
  const mode = useSyncExternalStore(subscribe, motion, () => 'static')
  const [phase, setPhase] = useState<'ready' | 'running' | 'finished'>('ready')
  const dial = useRef<HTMLSpanElement>(null)
  const hand = useRef<SVGGElement>(null)
  const frame = useRef(0)
  const done = phase === 'finished'
  const running = phase === 'running'
  const skip = mode === 'reduce'
  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  function start() {
    if (running) return
    if (skip && done) {
      if (dial.current) dial.current.textContent = '0.0'
      hand.current?.removeAttribute('transform')
      setPhase('ready')
      return
    }
    const from = performance.now()
    function tick() {
      const ms = skip ? duration : Math.min(performance.now() - from, duration)
      if (dial.current) dial.current.textContent = (Math.floor(ms / 100) / 10).toFixed(1)
      hand.current?.setAttribute('transform', 'rotate(' + ms * 0.006 + ' 150 180)')
      if (ms < duration) frame.current = requestAnimationFrame(tick)
      else setPhase('finished')
    }
    setPhase('running')
    tick()
  }

  return (
    <figure className={styles.clock} aria-label="One recorded run">
      <figcaption>
        How much time passed between asking for a review and the code going in?
      </figcaption>
      <div className={styles.watch} aria-hidden="true">
        <svg viewBox="0 0 300 330">
          <g ref={hand}>
            <path d="M150 66 157 89 150 97 143 89Z" fill="#ffcf80" stroke="#041219" />
            <circle cx="150" cy="88" r="2.3" fill="#fff" />
          </g>
        </svg>
        <div className={styles.face}>
          <span ref={dial}>0.0</span>seconds
        </div>
      </div>
      {mode === 'static' ? (
        <details className={styles.fallback}>
          <summary>Request sent to Yuki. Show the result</summary>
          Code merged. The fix was now part of the project. Dmitri’s name was on the approval. Grok
          approved it using his account.
          <Evidence {...links} />
        </details>
      ) : (
        <>
          <div className={styles.receipt} data-signed={done || undefined} aria-hidden={done}>
            {done ? (
              <>
                <strong>Code merged</strong>The fix was now part of the project.
              </>
            ) : (
              <>
                <strong>Request sent to Yuki</strong>One recorded run{skip ? '.' : ' in real time.'}
              </>
            )}
          </div>
          <button
            type="button"
            onClick={start}
            aria-disabled={running}
            aria-expanded={skip ? done : undefined}
            className={styles.start}
          >
            {done ? (
              <RotateCcw aria-hidden="true" size={17} />
            ) : (
              <Play aria-hidden="true" size={16} fill="currentColor" />
            )}
            {running
              ? 'Timing…'
              : skip
                ? done
                  ? 'Reset the clock'
                  : 'Show the result'
                : done
                  ? 'Replay the clock'
                  : 'Start the clock'}
          </button>
          <div role="status" aria-atomic="true" className={styles.result}>
            {done && (
              <>
                <span className={styles.sr}>
                  Code merged 2.5 seconds after asking Yuki. The fix was now part of the
                  project.{' '}
                </span>
                The name on the approval was <b>Dmitri</b>.<br />
                <b>Grok</b> approved it using his account.
              </>
            )}
          </div>
          {done && <Evidence {...links} />}
        </>
      )}
    </figure>
  )
}
