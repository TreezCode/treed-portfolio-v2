'use client'

import { ArrowLeft, ArrowRight, RotateCcw, Shuffle } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import { matches, runs } from './firefly-counts'
import s from './firefly.module.css'

const models = ['Qwen3', 'Mistral', 'Qwen3.5']
const versions = ['Qwen3-0.6B', 'Mistral-7B', 'Qwen3.5-27B']

// These are count markers. Their flight paths don't represent individual agents.
const flies = Array.from({ length: 50 }, (_, i) => {
  const a = (i * Math.PI) / 25
  const loose = ((((i * 17) % 50) + 0.18) * Math.PI) / 25
  const dist = 42.8 + ((i * 11) % 5) * 0.98
  const pc = (x: number) => x.toFixed(3) + '%'
  return {
    '--x': pc(50 + 31 * Math.sin(a)),
    '--y': pc(50 - 31 * Math.cos(a)),
    '--u': pc(50 + dist * Math.sin(loose)),
    '--v': pc(50 - dist * Math.cos(loose)),
    '--wait': ((i * 43) % 213) + 'ms',
    '--turn': i * 7.2 + 'deg',
  } as CSSProperties
})
function Dial({
  n,
  label,
  onTap,
  action,
}: {
  n: number
  label: string
  onTap: () => void
  action: string
}) {
  return (
    <button type="button" className={s.dial} onClick={onTap} aria-label={action}>
      <span aria-hidden="true">
        {flies.map((style, i) => (
          <span key={i} style={style} className={s.slot}>
            <span className={s.fly} data-lit={i < n}>
              <i />
            </span>
          </span>
        ))}
        <span className={s.face}>
          <span>{label}</span>
          <b>{n}</b>
          <span>of 50</span>
        </span>
      </span>
    </button>
  )
}
export function TimestampWatch() {
  const [model, setModel] = useState(0)
  const [scrambled, change] = useState(false)
  const [seen, remember] = useState<number[]>([])
  const [before, after] = matches[model]
  const count = scrambled ? after : before
  const toggle = () => {
    if (!scrambled && !seen.includes(model)) remember([...seen, model])
    change(!scrambled)
  }
  const action = scrambled ? 'Restore real times' : 'Scramble timestamps'
  const shown = seen.includes(model)
  return (
    <section className={s.panel} aria-label="Change the timestamps">
      <div className={s.choices} role="group" aria-label="Choose an AI model">
        {models.map((name, i) => (
          <button
            key={name}
            type="button"
            aria-pressed={model === i}
            onClick={() => {
              setModel(i)
              change(false)
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className={s.experiment}>
        <Dial
          n={count}
          label={scrambled ? 'Scrambled' : 'Real times'}
          onTap={toggle}
          action={action + ' on the watch'}
        />
        <div className={s.action}>
          <div className={s.key}>{versions[model]} · Average at one minute</div>
          <div className={s.stamps} aria-hidden="true">
            <span>
              Your post<b>09:18</b>
            </span>
            <span>
              Sam’s<b key={String(scrambled)}>{scrambled ? '14:46' : '10:00'}</b>
            </span>
            <span>
              Jo’s<b key={String(scrambled)}>{scrambled ? '08:12' : '10:00'}</b>
            </span>
          </div>
          <div className={s.hint}>Example posts. Your time stays put.</div>
          <button type="button" className={s.go} onClick={toggle}>
            {scrambled ? <RotateCcw size={17} aria-hidden /> : <Shuffle size={18} aria-hidden />}
            {action}
          </button>
          <div className={s.result} role="status" aria-atomic="true">
            <span className={s.sr}>
              {versions[model]}. {scrambled ? 'Showing scrambled times. ' : 'Showing real times. '}
              Average agents at the busiest minute.{' '}
            </span>
            <span data-active={!scrambled}>
              Real <strong>{before}</strong>
            </span>
            <ArrowRight size={18} aria-hidden />
            <span data-active={scrambled}>
              Scrambled <strong>{shown ? after : '?'}</strong>
            </span>
          </div>
        </div>
      </div>
    </section>
  )
}

const starts = [11, 13, 41]
export function ScrambledDays() {
  const [run, select] = useState(1)
  const [day, setDay] = useState(starts[1])
  const n = runs[run][day - 11]
  const forward = () => setDay(day === 60 ? 11 : day + 1)
  return (
    <section className={s.panel} aria-label="Mistral with scrambled timestamps, day by day">
      <div className={s.choices} role="group" aria-label="Choose one of three Mistral runs">
        {runs.map((_, i) => (
          <button
            type="button"
            key={i}
            aria-pressed={i === run}
            onClick={() => {
              select(i)
              setDay(starts[i])
            }}
          >
            Run {i + 1}
          </button>
        ))}
      </div>
      <div className={s.experiment}>
        <Dial
          n={n}
          label={'Day ' + day}
          onTap={forward}
          action={day === 60 ? 'Return to day 11' : 'Advance the watch one day'}
        />
        <div className={s.action}>
          <div className={s.key}>Mistral · Scrambled times</div>
          <div role="status" className={s.live} aria-atomic="true" data-full={n === 50}>
            <span className={s.sr}>
              Run {run + 1}, day {day}.{' '}
            </span>
            {n === 50 ? 'All 50 chose 10:00 a.m.' : n + ' chose the same minute.'}
          </div>
          <div className={s.graph}>
            <div aria-hidden="true" className={s.bars}>
              {runs[run].map((value, i) => (
                <span data-on={i + 11 === day} key={i} style={{ height: value * 2 + '%' }} />
              ))}
            </div>
            <input
              aria-label="Simulated day"
              aria-valuetext={'Day ' + day + ' of 60'}
              type="range"
              min={11}
              max={60}
              step={1}
              value={day}
              onChange={(e) => setDay(Number(e.currentTarget.value))}
            />
          </div>
          <div className={s.ticks}>
            <span>Day 11</span>
            <span>Day 60</span>
          </div>
          <div className={s.steps}>
            <button
              type="button"
              className={s.prev}
              aria-label="Previous day"
              disabled={day === 11}
              onClick={() => setDay(day - 1)}
            >
              <ArrowLeft size={19} aria-hidden />
            </button>
            <button type="button" className={s.go} onClick={forward}>
              {day === 60 ? 'Back to day 11' : 'Next day'} <ArrowRight size={18} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
