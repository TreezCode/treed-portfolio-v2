'use client'

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { DieTable, type Action } from './die-table'
import s from './die.module.css'

const responses = {
  side: 'It slid. One dot is still on top. Try pressing somewhere else.',
  top: 'Four! Now move the die. Will the exact same motion still work?',
  move: 'I reset it to one and moved it left. The cross marks where you pressed before.',
  repeat: 'You hit the table. The move was right, but the die wasn’t there anymore.',
  look: 'Four again. Same idea, different spot. The arm looked for the die before pressing.',
}

export function PracticeTable() {
  const [action, setAction] = useState<Action | null>(null)
  const [time, setTime] = useState(1)
  const [previous, setPrevious] = useState<Action | null>(null)
  const tick = useRef<number | null>(null)
  useEffect(
    () => () => {
      if (tick.current !== null) cancelAnimationFrame(tick.current)
    },
    []
  )
  const busy = time < 1
  const moved = action === 'move' || action === 'repeat' || action === 'look'
  const won = action === 'top' || action === 'look'
  const show = busy ? previous : action
  function start(next: Action | null) {
    if (tick.current !== null) cancelAnimationFrame(tick.current)
    setPrevious(action)
    setAction(next)
    if (!next || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTime(1)
      return
    }
    setTime(0)
    const duration = next === 'move' ? 750 : next === 'look' ? 1700 : 1400
    const origin = performance.now()
    const draw = (now: number) => {
      const amount = Math.max(0, Math.min(1, (now - origin) / duration))
      setTime(amount)
      tick.current = amount < 1 ? requestAnimationFrame(draw) : null
    }
    tick.current = requestAnimationFrame(draw)
  }
  const second = show === 'move' || show === 'repeat' || show === 'look'
  const solved = show === 'top' || show === 'look'
  return (
    <div className={s.experiment} role="group" aria-label="Roll a four on purpose">
      <div className={s.mast}>
        <span>{moved ? '02 / A different table' : '01 / Practice world'}</span>
        <button type="button" className={s.reset} onClick={() => start(null)}>
          Start over
        </button>
      </div>
      <div className={s.goal}>Get four dots on top</div>
      <DieTable action={action} time={time} moved={moved} previous={previous} onPress={start} />
      <div className={s.row}>
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => {
            if (!busy) start(solved ? (second ? null : 'move') : second ? 'repeat' : 'side')
          }}
        >
          {solved
            ? second
              ? 'Try again'
              : 'Move the die'
            : second
              ? 'Replay the move'
              : 'Push the side'}
        </button>
        <button
          type="button"
          aria-disabled={busy}
          onClick={() => {
            if (!busy) start(solved ? (second ? 'repeat' : 'side') : second ? 'look' : 'top')
          }}
        >
          {solved
            ? second
              ? 'Test the old spot'
              : 'Try the side'
            : second
              ? 'Look first'
              : 'Press the top'}
        </button>
      </div>
      <div
        className={s.status}
        role="status"
        aria-atomic="true"
        aria-busy={busy}
        data-won={!busy && won}
      >
        {show
          ? responses[show]
          : 'Tap the top or side of the die, or choose a move above. It starts with one dot facing up.'}
      </div>
    </div>
  )
}

const jobs = [
  ['cups', 'Find a pair', 5],
  ['fruit', 'Sort fruit', 4],
  ['pens', 'Put pens away', 5],
] as const
export function WhichTask({ art }: { art: string }) {
  const [choice, set] = useState<string | null>(null)
  return (
    <div className={s.experiment} role="group" aria-label="Which task accounted for the only miss?">
      <div className={s.mast}>
        <span>Seven tasks / 35 tries</span>
        <button type="button" className={s.reset} onClick={() => set(null)}>
          Reset
        </button>
      </div>
      <div className={s.goal}>Which one did it miss?</div>
      <div className={s.jobs}>
        {jobs.map(([file, label, score]) => (
          <button type="button" key={file} aria-pressed={choice === file} onClick={() => set(file)}>
            <Image src={art + '/' + file + '.webp'} width={320} height={320} unoptimized alt="" />
            <span>{label}</span>
            {choice && <b>{score} of 5</b>}
          </button>
        ))}
      </div>
      <div className={s.status} role="status" aria-atomic="true">
        {choice ? (
          <>
            {choice === 'fruit' ? 'You got it!' : 'That one went five for five.'} The arm got the
            fruit out and left the vegetables behind in four of five tries. The paper doesn’t say
            what went wrong on the one it missed.
          </>
        ) : (
          'Pick one to see how the three tasks went.'
        )}
      </div>
    </div>
  )
}
