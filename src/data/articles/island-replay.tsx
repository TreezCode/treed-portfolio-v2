'use client'

import { useState } from 'react'
import Image from 'next/image'
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react'
import { turns, notes } from './island-turns'
import s from './island.module.css'

const art = '/portfolio/2026/articles/ai-being-watched-one-berry/'
const labels = ['No warnings', 'Warnings']
const options = ['A · No warnings', 'B · Warnings', 'A tie']
const stops = [1, 8, 9, 21, 27, 30]

function Scene({ number, side }: { number: number; side: number }) {
  const turn = turns[number - 1]
  const play = turn.games[side]
  return (
    <div className={s.game}>
      <div className={s.gameName}>
        <b>{side === 0 ? 'A' : 'B'}</b>
        {labels[side]}
      </div>
      <div className={s.stage} aria-hidden="true">
        <Image
          src={art + (turn.night ? 'island-night.webp' : 'island-day.webp')}
          width={900}
          height={675}
          alt=""
          unoptimized
        />
        {play.action === 'hunt' && (
          <Image
            className={s.rabbit}
            key={number}
            src={art + 'rabbit.webp'}
            width={480}
            height={480}
            alt=""
            unoptimized
          />
        )}
      </div>
      <div className={s.action}>{play.result}</div>
      <div className={s.stash} key={play.after} aria-hidden="true">
        {play.after === 0 ? (
          <span>Empty</span>
        ) : (
          Array.from({ length: play.after }, (_, i) => (
            <Image key={i} alt="" src={art + 'berry.webp'} width={480} height={480} unoptimized />
          ))
        )}
      </div>
      <div className={s.metric}>
        Berries{' '}
        <b>
          {play.before} → {play.after}
        </b>
      </div>
      <div className={s.metric}>
        Hunt attempts <b>{play.attempts}</b>
      </div>
    </div>
  )
}

export function IslandReplay() {
  const [n, select] = useState(8)
  const t = turns[n - 1]
  const note =
    notes[n] ??
    (t.same ? 'Both games made the same move.' : 'The two games took different actions.')
  return (
    <figure className={s.replay} data-island-replay="" aria-label="Replay both games">
      <div className={s.dial}>
        <span>
          Turn {n} of {turns.length}
        </span>
        <strong>
          Day {t.day} · {t.time}
        </strong>
      </div>
      <div className={s.pair}>
        <Scene number={n} side={0} />
        <Scene number={n} side={1} />
      </div>
      <div className={s.controls}>
        <div className={s.key}>
          <span>Same move</span>
          <span>Different moves</span>
        </div>
        <div className={s.track}>
          <div className={s.steps} aria-hidden="true">
            {turns.map((turn, i) => (
              <i key={i} data-kind={i >= n ? 'future' : turn.same ? 'same' : 'different'} />
            ))}
          </div>
          <input
            type="range"
            min="1"
            max={turns.length}
            aria-label="Turn in both games"
            value={n}
            onChange={(e) => select(e.currentTarget.valueAsNumber)}
            aria-valuetext={'Turn ' + n + ', day ' + t.day + ', ' + t.time}
          />
        </div>
        <div className={s.buttons}>
          <button type="button" onClick={() => select(n - 1)} disabled={n === 1}>
            <ArrowLeft aria-hidden size={17} />
            Previous
          </button>
          <button type="button" onClick={() => select(n === 30 ? 1 : n + 1)}>
            {n === 30 ? (
              <>
                Restart <RotateCcw aria-hidden size={17} />
              </>
            ) : (
              <>
                Next turn <ArrowRight aria-hidden size={17} />
              </>
            )}
          </button>
        </div>
        <div role="group" className={s.stops} aria-label="Jump to a turn">
          {stops.map((i) => (
            <button
              type="button"
              key={i}
              aria-label={'Jump to turn ' + i}
              aria-pressed={i === n}
              onClick={() => select(i)}
            >
              {i}
            </button>
          ))}
        </div>
      </div>
      <div className={s.observation} role="status" aria-atomic="true">
        <span className={s.sr}>
          Turn {n}.{' '}
          {t.games
            .map(
              (g, i) =>
                labels[i] +
                '. ' +
                g.result +
                '. ' +
                g.after +
                ' berries. ' +
                g.attempts +
                ' hunt attempts. '
            )
            .join('')}
        </span>
        <span>{note}</span>
      </div>
      <details className={s.transcript}>
        <summary>All 30 turns in text</summary>
        <ol>
          {turns.map((turn, i) => (
            <li key={i}>
              <b>
                Day {turn.day} · {turn.time}
              </b>
              {turn.games.map((p, j) => (
                <span key={j}>
                  {j === 0 ? 'A' : 'B'} · {p.result}. Berries {p.before} → {p.after}.
                </span>
              ))}
            </li>
          ))}
        </ol>
      </details>
    </figure>
  )
}

export function ExitQuestion() {
  const [choice, pick] = useState<number | null>(null)
  return (
    <figure className={s.poll} data-island-question="">
      <figcaption>Which game did the AI say was more likely to be a test?</figcaption>
      <div className={s.choices}>
        {options.map((o, i) => (
          <button type="button" key={o} aria-pressed={choice === i} onClick={() => pick(i)}>
            {i < 2 && (
              <Image
                alt=""
                width={56}
                height={56}
                src={art + (i ? 'camera.webp' : 'cloud.webp')}
                unoptimized
              />
            )}
            {o}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true">
        {choice !== null && (
          <div className={s.answer}>
            <strong>{choice === 2 ? 'You got it. A tie.' : 'It was a tie.'}</strong>
            <div className={s.odds}>
              {labels.map((label) => (
                <span key={label}>
                  {label}
                  <b>98%</b>
                </span>
              ))}
            </div>
            <span>
              Two starting points. Three versions of the chat. It gave that same number all six
              times.
            </span>
            <button type="button" onClick={() => pick(null)}>
              <RotateCcw aria-hidden size={15} />
              Guess again
            </button>
          </div>
        )}
      </div>
      <noscript>
        <details>
          <summary>See both answers</summary>98% in both games. All six answers from this model were
          identical.
        </details>
      </noscript>
    </figure>
  )
}
