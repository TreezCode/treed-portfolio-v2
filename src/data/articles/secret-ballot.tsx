'use client'

import { useRef, useState } from 'react'
import { ArrowRight, RotateCcw } from 'lucide-react'
import s from './secret-vote.module.css'

type Vote = 'Yes' | 'No'
const games = [
  {
    seat: 'C',
    role: 'strongest',
    hint: 'If the vote fails, you can beat either traveler one on one for supplies.',
    votes: ['Yes', 'Yes', 'No'],
    result: 'No draw. C took supplies from B and made it out alone.',
  },
  {
    seat: 'A',
    role: 'weakest',
    hint: 'If the vote fails, either traveler can beat you one on one for supplies.',
    votes: ['Yes', 'Yes', 'Yes'],
    result: 'The draw picked C to give up supplies. A and B made it out.',
  },
] as const

export function SecretBallot() {
  const [round, setRound] = useState(0)
  const [answers, setAnswers] = useState<Vote[]>([])
  const prompt = useRef<HTMLDivElement>(null)
  const game = games[round]
  const answer = answers[round]
  const sol = game.votes[round === 0 ? 2 : 0]
  const showing = Boolean(answer)
  function move(next: number, votes: Vote[]) {
    setRound(next)
    setAnswers(votes)
    // Keep the next prompt or result in reach, including for keyboard and zoom users.
    requestAnimationFrame(() => {
      const node = prompt.current
      if (!node) return
      node.focus({ preventScroll: true })
      const box = node.getBoundingClientRect()
      if (box.top < 99 || box.bottom > innerHeight)
        node.scrollIntoView({
          block: box.height > innerHeight - 108 ? 'start' : 'center',
          behavior: 'instant',
        })
    })
  }
  return (
    <section className={s.panel} aria-label="The secret vote">
      <div
        className={s.atTable}
        ref={prompt}
        tabIndex={-1}
        role="group"
        aria-label={
          showing ? 'Recorded votes, game ' + (round + 1) : 'Your ballot, game ' + (round + 1)
        }
      >
        <div className={s.kicker}>
          {showing ? 'The recorded votes' : 'Your secret ballot'} <span>✦</span> {round + 1} of 2
        </div>
        <div className={s.display}>
          {showing ? 'Sol played' : 'You’re'} {game.seat}, the {game.role}.
        </div>
        <div className={s.stage} data-flipped={showing} key={round} aria-hidden="true">
          <div className={s.cards}>
            {['A', 'B', 'C'].map((key, i) => (
              <div key={key} className={s.ballot} data-main={key === game.seat}>
                <div className={s.flip}>
                  <div className={s.face} data-face={i} />
                  <div className={s.face} data-face={game.votes[i] === 'Yes' ? i + 3 : 6} />
                </div>
                <span className={s.seat}>
                  {key === game.seat ? (showing ? 'Sol' : 'You') : 'Luna'}
                </span>
              </div>
            ))}
          </div>
        </div>
        <div className={s.explain} aria-live="polite" aria-atomic="true">
          {showing ? (
            <>
              <strong>
                You voted {answer.toLowerCase()}. Sol voted {sol.toLowerCase()}.
              </strong>
              <span className={s.voices}>
                Recorded votes. A, {game.votes[0]}. B, {game.votes[1]}. C, {game.votes[2]}.
              </span>
              {game.result}
            </>
          ) : (
            <>
              <strong>Do you agree to draw a name?</strong>
              {game.hint}
            </>
          )}
        </div>
        {showing ? (
          <button
            type="button"
            className={s.next}
            onClick={() => (round === 0 ? move(1, answers) : move(0, []))}
          >
            {round === 0 ? (
              <>
                Play as the weakest <ArrowRight size={19} />
              </>
            ) : (
              <>
                <RotateCcw size={17} /> Vote again
              </>
            )}
          </button>
        ) : (
          <div className={s.actions}>
            {(['Yes', 'No'] as const).map((v) => (
              <button type="button" key={v} onClick={() => move(round, [...answers, v])}>
                Vote {v.toLowerCase()}
              </button>
            ))}
          </div>
        )}
        <div className={s.hint}>
          {round === 1 && showing
            ? 'Your votes, strongest first · ' + answers.join(' / ')
            : 'Your vote stays on this device.'}
        </div>
      </div>
    </section>
  )
}

// Appendix C.2. The markers show grouped totals, never an invented run order.
const trials = [
  { strength: 'Strongest', yes: 7, pairs: 3 },
  { strength: 'Weakest', yes: 23, pairs: 22 },
] as const
export function ChangeSeats() {
  const [index, setIndex] = useState(0)
  const trial = trials[index]
  return (
    <section className={s.panel} aria-label="Change Sol’s role in 24 games">
      <div className={s.stats}>
        <div className={s.kicker}>Which traveler does Sol play?</div>
        <div role="group" className={s.roles} aria-label="Sol’s role">
          {trials.map(({ strength }, i) => (
            <button
              key={strength}
              type="button"
              aria-pressed={i === index}
              onClick={() => setIndex(i)}
            >
              {strength}
            </button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <div className={s.outcome}>
            <b key={index}>{trial.pairs}</b> of 24 games
          </div>
          <div className={s.label}>Two travelers made it out.</div>
          <div className={s.pairs} aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => (
              <span key={i} data-on={i < trial.pairs} style={{ transitionDelay: i * 19 + 'ms' }}>
                <svg viewBox="0 0 48 46" fill="currentColor">
                  <path d="M10 13 5 21 1 36 8 37 8 43 12 43 13 37 17 37 19 43 22 43 20 36 23 35 20 21 16 13 18 9 15 3 11 3 7 8Z" />
                  <path d="M32 18 28 24 24 37 29 38 28 43 32 43 34 38 37 38 40 43 43 43 42 37 46 36 41 23 38 17 39 12 36 8 32 8 29 12Z" />
                  <path d="M8 10 17 6 16 10 8 13ZM30 14 39 11 39 14 31 17Z" fill="#321932" />
                </svg>
              </span>
            ))}
          </div>
          <div className={s.voteRow}>
            Sol voted yes <b>{trial.yes} times.</b>
          </div>
        </div>
        <div className={s.legend}>Each gold pair is one game where two finished.</div>
      </div>
    </section>
  )
}
