'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { phrases, predictions } from './five-phrases-data'
import s from './five-phrases.module.css'

type Phase = 'idle' | 'cross' | 'imagine' | 'one' | 'all'

function Choices({
  value,
  onPick,
  label,
}: {
  value: number
  onPick: (index: number) => void
  label: string
}) {
  return (
    <div className={s.choices} role="group" aria-label={label}>
      {phrases.map((phrase, i) => (
        <button key={phrase} type="button" aria-pressed={value === i} onClick={() => onPick(i)}>
          {phrase}
        </button>
      ))}
    </div>
  )
}

function Seventy({ active }: { active: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 350 20" className={s.marks} data-lit={active}>
      {Array.from({ length: 70 }, (_, i) => (
        <circle key={i} cx={5 + (i % 35) * 10} cy={5 + Math.floor(i / 35) * 10} r="3.3" />
      ))}
    </svg>
  )
}

export function Practice() {
  const [selected, setSelected] = useState(-1)
  const [phase, setPhase] = useState<Phase>('idle')
  const [run, setRun] = useState(0)
  const timers = useRef<number[]>([])
  const phrase = phrases[selected]
  const total = phase === 'all'
  const finished = phase === 'one' || total
  function clear() {
    timers.current.forEach((id) => window.clearTimeout(id))
    timers.current = []
  }
  useEffect(() => {
    function hide() {
      if (document.hidden && timers.current.length) {
        clear()
        setPhase('idle')
        setSelected(-1)
      }
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      clear()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  function start(index: number) {
    clear()
    setRun((n) => n + 1)
    setSelected(index)
    setPhase('cross')
    timers.current = [
      window.setTimeout(() => setPhase('imagine'), 1000),
      window.setTimeout(() => {
        timers.current = []
        setPhase('one')
      }, 3000),
    ]
  }
  function reset() {
    clear()
    setSelected(-1)
    setPhase('idle')
  }

  return (
    <section className={s.panel} aria-label="Try two seconds of imagined speech">
      <div className={s.stage}>
        <Image
          src="/portfolio/2026/articles/ai-five-phrases/dusk.webp"
          alt=""
          width={720}
          height={720}
          unoptimized
          className={s.portrait}
        />
        <div className={s.thought} aria-live="polite" aria-atomic="true">
          <span className={s.eyebrow}>
            {phase === 'idle'
              ? 'Your turn'
              : phase === 'cross'
                ? 'Get ready'
                : phase === 'imagine'
                  ? 'In your head'
                  : total
                    ? 'One person'
                    : 'One phrase'}
          </span>
          <span className={s.word}>
            {phase === 'idle' ? 'Pick a phrase' : !finished ? phrase : total ? '350' : '70'}
          </span>
          <span className={s.detail}>
            {phase === 'idle' && 'Try the two-second exercise.'}
            {phase === 'cross' && (
              <span className={s.cross} aria-label="Wait for the cross to disappear">
                +
              </span>
            )}
            {phase === 'imagine' && (
              <>
                <span className={s.timer} key={run} />
                Say it silently now.
              </>
            )}
            {phase === 'one' && (
              <>
                examples of “{phrase}”<br />2 min 20 sec
              </>
            )}
            {total && (
              <>
                examples in all
                <br />
                11 min 40 sec
              </>
            )}
          </span>
        </div>
      </div>
      <div className={s.practice}>
        <Choices label="Start a round with a phrase" value={selected} onPick={start} />
        {finished ? (
          <>
            <div className={s.examples}>
              {phrases.map((item, i) => (
                <div key={item} hidden={!total && selected !== i}>
                  <span>{item}</span>
                  <Seventy active={selected === i} />
                  <b>70</b>
                </div>
              ))}
            </div>
            <span className={s.hint}>Each dot represents two seconds of imagined speech.</span>
          </>
        ) : (
          <span className={s.hint}>
            When the cross disappears, imagine saying your phrase once.
          </span>
        )}
        <div className={s.controls}>
          <button
            type="button"
            onClick={() => {
              clear()
              setPhase(total ? 'one' : 'all')
            }}
            disabled={!finished}
            hidden={!finished}
          >
            {total ? 'Just my phrase' : 'See all five together'}
          </button>
          <button type="button" onClick={reset} disabled={phase === 'idle'}>
            Reset
          </button>
        </div>
      </div>
      <div className={s.foot}>This is a timer. Nothing is being recorded.</div>
    </section>
  )
}

function Flow({ selected, misses }: { selected: number; misses: boolean }) {
  const counts = predictions[selected]
  const options = phrases.map((_, i) => i).filter((i) => !misses || i !== selected)
  const sum = options.reduce((n, i) => n + counts[i], 0)
  const height = 230
  const band = (i: number) => (counts[i] * 56) / sum
  return (
    <div className={s.flow}>
      <div className={s.from}>
        <span className={s.eyebrow}>Imagined</span>
        <strong>{phrases[selected]}</strong>
        <span>
          {sum.toLocaleString('en-US')} {misses ? 'misses' : 'trials'}
        </span>
      </div>
      <div className={s.streams} aria-hidden="true">
        <svg key={selected + '-' + misses} viewBox={`0 0 140 ${height}`} preserveAspectRatio="none">
          {options.map((i, j) => {
            const y = ((j + 0.5) * height) / options.length
            const top =
              (height - 56 - (options.length - 1) * 3) / 2 +
              options.slice(0, j).reduce((n, k) => n + band(k) + 3, 0)
            const midpoint = top + band(i) / 2
            return (
              <path
                key={i}
                d={`M0 ${midpoint} C62 ${midpoint} 76 ${y} 140 ${y}`}
                fill="none"
                stroke={i === selected ? 'var(--mint)' : 'var(--gold)'}
                strokeWidth={band(i)}
              />
            )
          })}
        </svg>
      </div>
      <div className={s.destinations} aria-label="AI answers">
        {options.map((i) => (
          <div key={i} data-correct={i === selected}>
            <span>{phrases[i]}</span>
            <strong>{counts[i]}</strong>
          </div>
        ))}
      </div>
    </div>
  )
}

export function Answers() {
  const [index, setIndex] = useState(1)
  const [misses, setMisses] = useState(false)
  const correct = predictions[index][index]
  const trialCount = predictions[index].reduce<number>((n, v) => n + v, 0)
  return (
    <section
      className={s.panel}
      aria-label="Explore all five phrases in the separate practice check"
    >
      <div className={s.explore}>
        <span className={s.eyebrow}>What they imagined</span>
        <Choices label="Choose the phrase they imagined" value={index} onPick={setIndex} />
        <div className={s.rightLabel}>What the AI picked</div>
        <Flow selected={index} misses={misses} />
        <div className={s.summary} role="status" aria-atomic="true">
          <span>“{phrases[index]}”</span>
          <b>{correct} right</b>
          <b>{trialCount - correct} wrong</b>
        </div>
        <label className={s.toggle}>
          <input type="checkbox" checked={misses} onChange={(e) => setMisses(e.target.checked)} />
          Show only the mistakes
        </label>
      </div>
      <div className={s.foot}>15 people × 70 tries per phrase · Table S2</div>
    </section>
  )
}
