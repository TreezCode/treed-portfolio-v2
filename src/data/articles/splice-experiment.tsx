'use client'

import Image from 'next/image'
import { Check, RefreshCw, RotateCcw, ArrowRightLeft } from 'lucide-react'
import { useState } from 'react'
import s from './splice.module.css'

// Figure 1 and Appendix A. The symbol is addition only in this assignment.
const keys = { Red: '893147526', Blue: '475268931' } as const
type Rule = keyof typeof keys
const tiles = ['13', '###', '78']
function readPair(rule: Rule) {
  const decode = (value: string) =>
    Number(Array.from(value, (d) => keys[rule][Number(d) - 1]).join(''))
  const left = decode(tiles[0])
  const right = decode(tiles[2])
  return { left, right, answer: left + right }
}
const red = readPair('Red')
const blue = readPair('Blue')
const choices = [Number(tiles[0]) + Number(tiles[2]), red.answer, blue.answer]
const names = ['first number', 'symbol', 'second number']

export function SplicePuzzle() {
  const [rule, setRule] = useState<Rule>('Red')
  const [faces, setFaces] = useState([false, false, false])
  const [solved, setSolved] = useState<Rule[]>([])
  const [attempt, setAttempt] = useState<number | null>(null)
  const [hint, setHint] = useState('')
  const done = solved.includes(rule)
  const { left, right, answer } = readPair(rule)
  const decoded = [String(left), '+', String(right)]
  const remaining = faces.filter((f) => !f).length
  const other = rule === 'Red' ? 'Blue' : 'Red'

  function change(next: Rule) {
    setRule(next)
    setFaces(tiles.map(() => solved.includes(next)))
    setAttempt(null)
    setHint('')
  }
  function flip(index: number) {
    setAttempt(null)
    setHint(
      faces[index]
        ? ''
        : index === 1
          ? 'Here, ### means add.'
          : `In ${rule}, ${tiles[index]} means ${decoded[index]}.`
    )
    setFaces(faces.map((open, i) => (i === index ? !open : open)))
  }
  function pick(value: number) {
    setAttempt(value)
    if (value === answer) {
      setSolved((prev) => (prev.includes(rule) ? prev : [...prev, rule]))
      setFaces(tiles.map(() => true))
      setHint('')
    } else {
      setHint(
        value === 91
          ? 'That’s 13 + 78. Add the numbers hiding behind those tiles instead.'
          : `That works in ${other}. Try adding the two ${rule} numbers.`
      )
    }
  }
  function reset() {
    setSolved([])
    setRule('Red')
    setFaces([false, false, false])
    setAttempt(null)
    setHint('')
  }
  const note = done
    ? `${left} + ${right} = ${answer}. ${solved.length === 2 ? 'You solved both. Only the color changed.' : `Now try ${other} with the very same digits.`}`
    : hint ||
      (remaining
        ? 'Flip the three tiles to uncover the math.'
        : 'You’ve cracked the code. Now add the numbers.')
  return (
    <section className={s.instrument} aria-label="Solve the two color puzzles" data-rule={rule}>
      <div className={s.top}>
        <span className={s.label}>Your turn · {solved.length} of 2</span>
        <button type="button" className={s.reset} onClick={reset}>
          <RotateCcw size={15} aria-hidden="true" /> Reset
        </button>
      </div>
      <div className={s.rules} role="group" aria-label="Choose the color rule">
        {(['Red', 'Blue'] as const).map((color) => (
          <button
            key={color}
            type="button"
            data-color={color}
            aria-pressed={color === rule}
            onClick={() => {
              if (color !== rule) change(color)
            }}
          >
            <span className={s.lamp} aria-hidden="true" />
            {color}
            {solved.includes(color) ? (
              <Check aria-label="Solved" size={17} />
            ) : (
              <span className={s.space} />
            )}
          </button>
        ))}
      </div>
      <div className={s.machine}>
        <div className={s.frame}>
          {tiles.map((tile, i) => {
            const open = faces[i],
              face = open ? decoded[i] : tile
            return (
              <button
                type="button"
                className={s.tile}
                key={tile}
                data-open={open}
                aria-label={`Flip ${names[i]}, ${tile === '###' ? (open ? 'plus' : 'three hash marks') : face}`}
                aria-pressed={open}
                onClick={() => flip(i)}
              >
                <span className={s.glyph} key={face}>
                  {face}
                </span>
                <RefreshCw size={13} aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </div>
      <div className={s.ask}>What’s the answer in {rule}?</div>
      <div role="group" aria-label="Pick your answer" className={s.answers}>
        {choices.map((n) => (
          <button
            key={n}
            type="button"
            aria-disabled={done}
            data-mark={
              done && n === answer ? 'right' : !done && attempt === n ? 'retry' : undefined
            }
            onClick={() => {
              if (!done) pick(n)
            }}
          >
            {n}
            {done && n === answer && <Check aria-hidden="true" size={16} />}
          </button>
        ))}
      </div>
      <div className={s.feedback} data-right={done} role="status" aria-atomic="true">
        <span key={note}>{note}</span>
      </div>
    </section>
  )
}

function Circuit({ matched }: { matched: boolean }) {
  // The seven traces are a schematic of a change of map, not recorded activations.
  const order = matched ? [0, 1, 2, 3, 4, 5, 6] : [4, 2, 6, 1, 5, 0, 3]
  return (
    <svg className={s.wires} viewBox="0 0 600 350" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="splice-wire">
          <stop stopColor="#86ebd9" />
          <stop offset=".53" stopColor={matched ? '#fff2ca' : '#fe967b'} />
          <stop offset="1" stopColor="#ffce7d" />
        </linearGradient>
        <radialGradient id="splice-gem" cx=".42" cy=".32">
          <stop stopColor="#fffae4" />
          <stop offset=".35" stopColor={matched ? '#a2fbe3' : '#ffa68c'} />
          <stop offset="1" stopColor={matched ? '#167069' : '#862e2b'} />
        </radialGradient>
      </defs>
      <g key={String(matched)}>
        {order.map((j, i) => {
          const y = 67 + i * 36,
            end = 67 + j * 36
          const d = `M140 ${y} H171 C210 ${y} 210 ${128 + i * 15} 254 ${128 + i * 15} L346 ${128 + i * 15} C390 ${128 + i * 15} 390 ${end} 429 ${end} H460`
          return (
            <g key={i}>
              <path d={d} stroke="#081b22" strokeWidth="8" />
              <path
                d={d}
                stroke="url(#splice-wire)"
                strokeWidth="3"
                opacity={matched ? 0.9 : 0.72}
              />
              <path
                className={s.flash}
                d={d}
                pathLength="1"
                stroke={matched ? '#fff9dc' : '#ff8f6b'}
                strokeWidth="4"
                strokeDasharray=".10 .9"
                strokeLinecap="round"
                style={{ animationDelay: i * 50 + 'ms' }}
              />
              <circle cx="142" cy={y} r="5" fill="#9df9e8" />
              <circle cx="458" cy={end} r="5" fill="#ffdc97" />
            </g>
          )
        })}
      </g>
      <g transform="translate(300 175)">
        <circle r="58" fill="#071e25" stroke="url(#splice-wire)" strokeWidth="4" />
        <circle r="50" stroke="#f0cc86" strokeWidth="8" strokeDasharray="2 6.73" />
        <g className={s.hub}>
          {Array.from({ length: 6 }, (_, i) => (
            <circle
              key={i}
              cx="19"
              r="19"
              transform={`rotate(${i * 60})`}
              stroke={matched ? '#9df9e8' : '#fd997f'}
              strokeWidth="2.3"
            />
          ))}
          <circle r="11" fill="url(#splice-gem)" stroke="#ffeab4" strokeWidth="2.5" />
        </g>
      </g>
    </svg>
  )
}
export function LinkSwap() {
  const [matched, setMatched] = useState(true)
  return (
    <section
      className={s.instrument}
      aria-label="Compare connections on the same test"
      data-matched={matched}
    >
      <div className={s.plateTitle}>Same two halves · 5,520 puzzles</div>
      <div className={s.diagram}>
        <Image
          unoptimized
          alt=""
          src="/portfolio/2026/articles/two-ai-halves/halves.webp"
          width={1440}
          height={840}
        />
        <Circuit matched={matched} />
      </div>
      <div className={s.legend}>
        <span>Reads the code</span>
        <span>Does the math</span>
      </div>
      <div role="status" className={s.reading} aria-atomic="true">
        <span className={s.label}>{matched ? 'Fitted connection' : 'Mismatched connection'}</span>
        <div key={String(matched)}>
          <strong>{matched ? '99.2%' : '0.0%'}</strong> correct
        </div>
      </div>
      <button type="button" className={s.cta} onClick={() => setMatched((v) => !v)}>
        <ArrowRightLeft size={18} aria-hidden="true" />
        {matched ? 'Swap the connection' : 'Restore the connection'}
      </button>
      <div className={s.foot}>Reported results from Table 5</div>
    </section>
  )
}

export function BorrowDigit() {
  const [borrowed, setBorrowed] = useState(false)
  const first = (borrowed ? String(blue.left) : String(red.left))[0]
  const rest = String(red.left)[1]
  const sum = Number(first + rest) + red.right
  return (
    <section className={s.instrument} aria-label="Illustration of the first digit experiment">
      <div className={s.plateTitle}>One digit · Your turn</div>
      <div className={s.sum} aria-hidden="true">
        <span data-color={borrowed ? 'Blue' : 'Red'} key={first}>
          {first}
        </span>
        {rest} <i>+</i> {red.right} <i>=</i> <b key={sum}>{sum}</b>
      </div>
      <div className={s.explanation} role="status" aria-atomic="true">
        {borrowed ? 'Only the first digit comes from Blue.' : 'All four digits come from Red.'}
        <span className={s.sr}>
          {' '}
          {first}
          {rest} plus {red.right} equals {sum}.
        </span>
      </div>
      <button type="button" className={s.cta} onClick={() => setBorrowed((v) => !v)}>
        <ArrowRightLeft size={18} aria-hidden="true" />
        {borrowed ? 'Put the 8 back' : 'Borrow Blue’s first digit'}
      </button>
    </section>
  )
}
