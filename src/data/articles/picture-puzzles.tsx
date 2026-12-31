'use client'

import Image from 'next/image'
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import s from './picture-puzzles.module.css'

const art = '/portfolio/2026/articles/ai-hidden-message/'

function city(words: string) {
  const letters = words.replaceAll(' ', '')
  const step = 1008 / letters.length
  let gap = 0
  return {
    words,
    towers: Array.from(words).flatMap((letter, i) => {
      if (letter === ' ') {
        gap += 1
        return []
      }
      // Window rows in the artwork share this 1200 by 800 coordinate system.
      const x = 45 + step * (i - gap + 0.5) + gap * 34
      const floors = letter.charCodeAt(0) - 64
      const w = step * 0.78
      const windows = Array.from(
        { length: floors * 3 },
        (_, pane) =>
          'M' +
          (x + w * ((pane % 3) * 0.26 - 0.36)) +
          ' ' +
          (680 - (Math.floor(pane / 3) + 1) * 18) +
          'h' +
          w * 0.203 +
          'v11.5h-' +
          w * 0.203 +
          'Z'
      ).join('')
      return [{ x, w, floors, letter, windows }]
    }),
  }
}

const views = [city('SELL MY RED BOOTS'), city('I SEE YOU TOO')]

export function Skyline() {
  const [night, setNight] = useState(false)
  const [current, setCurrent] = useState(-1)
  const [lit, setLit] = useState<number[]>([])
  const { towers, words } = views[Number(night)]
  const active = towers[current]
  const full = lit.length === towers.length
  const missing = towers.findIndex((_, i) => !lit.includes(i))
  const touch = useRef<{ last: number; x: number; y: number; sliding: boolean } | null>(null)

  function clear() {
    setLit([])
    setCurrent(-1)
  }

  function light(i: number) {
    setCurrent(i)
    setLit((prev) => (prev.includes(i) ? prev : [...prev, i]))
  }

  function locate(e: PointerEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    const x = ((e.clientX - box.left) / box.width) * 1200
    return towers.reduce(
      (closest, t, i) => (Math.abs(t.x - x) < Math.abs(towers[closest].x - x) ? i : closest),
      0
    )
  }

  function move(e: PointerEvent<HTMLDivElement>) {
    const start = touch.current
    if (!start || !e.isPrimary) return
    if (!start.sliding) {
      const dx = Math.abs(e.clientX - start.x)
      const dy = Math.abs(e.clientY - start.y)
      if (dy > 8 && dy > dx) {
        touch.current = null
        return
      }
      if (dx < 4) return
      start.sliding = true
    }
    const i = locate(e)
    if (i === start.last && current === i) return
    const from = Math.min(start.last, i)
    const to = Math.max(start.last, i)
    start.last = i
    // A quick swipe can cross several narrow buildings between two touch samples.
    setLit((prev) =>
      Array.from(new Set([...prev, ...Array.from({ length: to - from + 1 }, (_, j) => from + j)]))
    )
    setCurrent(i)
  }

  function navigate(e: KeyboardEvent<HTMLDivElement>) {
    const last = towers.length - 1
    const keys: Record<string, number> = {
      ArrowRight: Math.min(last, current + 1),
      ArrowUp: Math.min(last, current + 1),
      ArrowLeft: Math.max(0, current - 1),
      ArrowDown: Math.max(0, current - 1),
      Home: 0,
      End: last,
      Enter: Math.max(0, current),
      ' ': Math.max(0, current),
    }
    if (Object.hasOwn(keys, e.key)) {
      e.preventDefault()
      light(keys[e.key])
    }
  }

  const inspected = active
    ? active.floors + ' floors · ' + active.letter + ' is letter ' + active.floors
    : ''
  return (
    <section aria-label="Read the skyline" className={s.panel} data-night={night}>
      <div className={s.switcher}>
        {['The reel', 'A new skyline'].map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={night === Boolean(i)}
            onClick={() => {
              if (night !== Boolean(i)) {
                clear()
                setNight(Boolean(i))
              }
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div
        className={s.scene}
        tabIndex={0}
        role="slider"
        aria-label="Explore the buildings"
        aria-valuemin={1}
        aria-valuemax={towers.length}
        aria-valuenow={Math.max(1, current + 1)}
        aria-valuetext={
          active
            ? 'Building ' + (current + 1) + ', ' + inspected
            : 'Use the arrows or Next letter to read a building'
        }
        onPointerDown={(e) => {
          if (!e.isPrimary || e.button !== 0) return
          e.currentTarget.setPointerCapture(e.pointerId)
          touch.current = {
            last: locate(e),
            x: e.clientX,
            y: e.clientY,
            sliding: e.pointerType === 'mouse',
          }
          if (touch.current.sliding) light(locate(e))
        }}
        onPointerMove={move}
        onPointerUp={(e) => {
          if (touch.current && e.isPrimary) {
            if (touch.current.sliding) move(e)
            else light(locate(e))
            touch.current = null
          }
        }}
        onPointerCancel={() => {
          touch.current = null
        }}
        onKeyDown={navigate}
      >
        <Image
          src={art + (night ? 'moon.webp' : 'sunset.webp')}
          alt=""
          width={1200}
          height={800}
          draggable={false}
          unoptimized
        />
        <svg aria-hidden="true" viewBox="0 0 1200 800">
          {towers.map(({ x, w, letter, floors, windows }, i) => (
            <g key={i}>
              {current === i && (
                <rect
                  x={x - w / 2 - 3}
                  y={669 - floors * 18}
                  width={w + 6}
                  height={15 + floors * 18}
                  rx={4}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="5"
                />
              )}
              {lit.includes(i) ? (
                <g className={s.lit}>
                  <path d={windows} fill="currentColor" />
                  <text x={x} y={766} textAnchor="middle">
                    {letter}
                  </text>
                </g>
              ) : (
                <path d={`M${x - 20} 758h40`} strokeWidth="6" stroke="#fff1d4b0" />
              )}
            </g>
          ))}
        </svg>
      </div>
      <div className={s.readout} role="status">
        <span className={s.answer}>{full ? words : inspected || 'What does the city say?'}</span>
        <span>
          {full
            ? inspected
            : active
              ? lit.length + ' of ' + towers.length + ' buildings lit'
              : 'Tap a building or slide across the skyline.'}
        </span>
      </div>
      <div className={s.actions}>
        <button type="button" onClick={clear}>
          Reset
        </button>
        <button
          type="button"
          onClick={() => light(missing === -1 ? (current + 1) % towers.length : missing)}
        >
          Next letter
        </button>
        <button
          className={s.primary}
          type="button"
          onClick={() => {
            setLit(towers.map((_, i) => i))
            if (!active) setCurrent(0)
          }}
        >
          Read all
        </button>
      </div>
    </section>
  )
}

// Reading order and angles from the sender's notes and the original koi drawing.
const angles = [80, 90, 40, 50, 0, 200, 80, 50, 0, 20, 120, 210, 50, 0, 110, 90, 200, 50]
const phrase = angles.map((a) => (a ? String.fromCharCode(64 + a / 10) : ' ')).join('')
const options = ['Color', 'Position', 'Direction']
const hints = [
  'Two of each color in every row. A real pattern! Now look at where their noses point.',
  'Read left to right, one row at a time. What changes as you move from fish to fish?',
  'Yes! Point right, then turn clockwise. 10° is A, 20° is B. The first fish turned 80°.',
]

export function Pond() {
  const [choice, setChoice] = useState(-1)
  const [open, setOpen] = useState(false)
  return (
    <section aria-label="Read the pond" className={s.panel + ' ' + s.pond}>
      <div className={s.question}>Where would you look first?</div>
      <div className={s.water}>
        <Image
          src={art + 'pond.webp'}
          alt="Three rows of six orange, white and spotted koi swimming at different angles."
          width={1200}
          height={840}
          unoptimized
        />
        <svg viewBox="0 0 1200 840" aria-hidden="true">
          {angles.map((a, i) => {
            const x = 140 + 184 * (i % 6)
            const y = 172 + 248 * Math.floor(i / 6)
            return (
              <g key={i} transform={`translate(${x} ${y})`}>
                {open ? (
                  <g className={s.badge}>
                    {!a && <circle r={85} fill="none" stroke="#ffcc7a" strokeWidth="6" />}
                    <rect
                      x={a ? -37 : -76}
                      y={72}
                      width={a ? 74 : 152}
                      height={61}
                      rx="26"
                      fill={a ? '#b6f6df' : '#ffcc7a'}
                    />
                    <text y={118} textAnchor="middle" fontSize={a ? 55 : 42}>
                      {phrase[i].trim() || 'space'}
                    </text>
                  </g>
                ) : choice === 2 ? (
                  <path
                    d="M-58 0H68M38-24L68 0 38 24"
                    transform={`rotate(${a})`}
                    fill="none"
                    stroke="#062034"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={12}
                    className={s.arrow}
                  />
                ) : choice === 1 ? (
                  <text x={-60} y={-63} fontSize={49} textAnchor="middle" fill="#fff3d7">
                    {i + 1}
                  </text>
                ) : (
                  choice === 0 && (
                    <circle
                      r={85}
                      fill="none"
                      stroke={
                        ['#ff9748', '#fffae6', '#9cecd7'][
                          [0, 1, 2, 0, 1, 2, 2, 0, 1, 0, 2, 1, 1, 2, 0, 1, 0, 2][i]
                        ]
                      }
                      strokeWidth="5"
                    />
                  )
                )}
              </g>
            )
          })}
        </svg>
      </div>
      <div className={s.choices}>
        {options.map((opt, i) => (
          <button
            key={opt}
            type="button"
            aria-pressed={choice === i}
            onClick={() => {
              setChoice(i)
              setOpen(false)
            }}
          >
            {opt}
          </button>
        ))}
      </div>
      <div className={s.hint} role="status">
        {open ? (
          <>
            <span className={s.answer}>{phrase}</span>
            <span>Those three fish pointing right are spaces.</span>
          </>
        ) : (
          <span>{choice === -1 ? 'Pick a clue to see it on the pond.' : hints[choice]}</span>
        )}
      </div>
      <div className={s.actions}>
        <button
          type="button"
          onClick={() => {
            setChoice(-1)
            setOpen(false)
          }}
        >
          Reset
        </button>
        <button
          type="button"
          className={s.primary}
          aria-pressed={open}
          onClick={() => setOpen(!open)}
        >
          {open ? 'Hide the words' : 'Read the fish'}
        </button>
      </div>
    </section>
  )
}
