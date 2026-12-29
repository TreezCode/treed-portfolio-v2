'use client'

import { useState, type KeyboardEvent } from 'react'
import { complete, passes } from './wedding-model'
import styles from './wedding.module.css'

// OpenAI, EIM-1 report, §1.5. These are four of the topic labels, not the entire dataset.
const themes = [
  { label: 'Love and feelings', conversations: 116558, passages: 164 },
  { label: 'Song and sound', conversations: 135613, passages: 250 },
  { label: 'Time and memory', conversations: 300169, passages: 419 },
  { label: 'Nature and seasons', conversations: 115076, passages: 300 },
]
const winner = themes.reduce((a, b) => (a.conversations > b.conversations ? a : b))
const number = new Intl.NumberFormat('en-US')

export function ConversationGuess() {
  const [guess, setGuess] = useState('')
  const [input, setInput] = useState(false)
  const key = input ? 'passages' : 'conversations'
  const total = input ? 1689 : 1048576
  return (
    <figure data-wedding-guess="" className={styles.panel}>
      <figcaption>Which topic came up the most?</figcaption>
      <div className={styles.answers}>
        {themes.map((theme, i) => (
          <button
            key={theme.label}
            type="button"
            aria-pressed={guess === theme.label}
            onClick={() => {
              setGuess(theme.label)
              setInput(false)
            }}
          >
            <span aria-hidden="true">{'ABCD'[i]}</span>
            {theme.label}
          </button>
        ))}
      </div>
      <div aria-live="polite" aria-atomic="true" className={styles.verdict}>
        {guess &&
          (guess === winner.label
            ? 'You got it. Time and memory came first.'
            : 'Time and memory came first.')}
      </div>
      {guess && (
        <div className={styles.comparison}>
          <div className={styles.tabs} role="group" aria-label="Compare themes">
            <button type="button" aria-pressed={!input} onClick={() => setInput(false)}>
              What it said
            </button>
            <button type="button" aria-pressed={input} onClick={() => setInput(true)}>
              What it read
            </button>
          </div>
          <div aria-live="polite" aria-atomic="true">
            <div className={styles.sub}>
              {number.format(total)} {input ? 'training passages' : 'short conversations'}
            </div>
            {[...themes]
              .sort((a, b) => b[key] - a[key])
              .map((theme) => (
                <div className={styles.row} key={theme.label} data-lead={theme === winner}>
                  <div>
                    <span>{theme.label}</span> <strong>{number.format(theme[key])}</strong>
                  </div>
                  <div className={styles.rail}>
                    <i style={{ width: (theme[key] / total) * 100 + '%' }} />
                  </div>
                </div>
              ))}
          </div>
          <small>
            Each track is the whole set. These are the four most common themes across the
            conversations.
          </small>
          <button
            className={styles.reset}
            type="button"
            onClick={() => {
              setGuess('')
              setInput(false)
            }}
          >
            Guess again
          </button>
        </div>
      )}
      <noscript>
        OpenAI counted 300,169 exchanges about time and memory, 135,613 about song and sound,
        116,558 about love and feelings and 115,076 about nature and seasons.
      </noscript>
    </figure>
  )
}

const beginnings = ['Her', 'My', 'Your']
function arrow(
  event: KeyboardEvent<HTMLDivElement>,
  current: number,
  length: number,
  choose: (n: number) => void
) {
  const target = (
    {
      ArrowRight: (current + 1) % length,
      ArrowLeft: (current - 1 + length) % length,
      Home: 0,
      End: length - 1,
    } as Record<string, number>
  )[event.key]
  if (typeof target !== 'number') return
  event.preventDefault()
  choose(target)
  event.currentTarget.querySelectorAll('button')[target].focus()
}

export function FiveAges() {
  const [age, setAge] = useState(0)
  const [word, setWord] = useState(0)
  const beginning = beginnings[word] + ' name is '
  const { result, chance } = complete(age, beginning)
  return (
    <figure className={styles.garden} data-five-ages="">
      <div className={styles.kicker}>My two-sentence experiment</div>
      <figcaption>Try the same line at five ages.</figcaption>
      <div
        className={styles.choices}
        role="group"
        aria-label="First word"
        onKeyDown={(e) => arrow(e, word, beginnings.length, setWord)}
      >
        {beginnings.map((w, i) => (
          <button type="button" key={w} aria-pressed={word === i} onClick={() => setWord(i)}>
            {w}
          </button>
        ))}
      </div>
      <div
        className={styles.beds}
        role="group"
        aria-label="Training age"
        onKeyDown={(e) => arrow(e, age, passes.length, setAge)}
      >
        {passes.map((count, i) => (
          <button
            key={count}
            type="button"
            aria-pressed={age === i}
            aria-label={`Age ${i + 1}, ${count} ${count === 1 ? 'pass' : 'passes'}`}
            onClick={() => setAge(i)}
          >
            <span
              className={styles.flower}
              style={{ backgroundPosition: i * 25 + '% 50%' }}
              aria-hidden="true"
            />
            <span>{i + 1}</span>
          </button>
        ))}
      </div>
      <div className={styles.output} aria-live="polite" aria-atomic="true">
        <div className={styles.stage}>
          Age {age + 1} <span>·</span> {passes[age]} {age === 0 ? 'pass' : 'passes'} through both
          lines
        </div>
        <div className={styles.line}>
          {beginning}
          <em key={word + '-' + age}>{result}</em>
        </div>
        <div className={styles.odds}>
          Chance of starting with <b>“{result[0]}”</b> <strong>{chance}%</strong>
        </div>
        <div className={styles.rail}>
          <i style={{ width: chance + '%' }} />
        </div>
      </div>
      <small>Tap a flower to change ages. Switch the first word to try another line.</small>
      <details className={styles.notes}>
        <summary>How does this work?</summary>
        <div>
          My little model runs right here in your browser. It looks back up to 13 characters and
          guesses the next one. After each guess in training, it adjusts the weight it gives each
          letter in each position. I saved it after 1, 4, 16, 32 and 128 trips through both
          sentences.
        </div>
        <div>
          Here it always picks the likeliest next character and keeps going until it hits a period
          or nine characters. The percentage is for the first character alone. These are my model’s
          guesses, separate from OpenAI’s wedding model.
        </div>
        <table>
          <caption>All five saved versions</caption>
          <thead>
            <tr>
              <th>Age</th>
              {beginnings.map((b) => (
                <th key={b}>{b}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {passes.map((n, i) => (
              <tr key={n}>
                <th scope="row">{i + 1}</th>
                {beginnings.map((b) => (
                  <td key={b}>{complete(i, b + ' name is ').result}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </figure>
  )
}
