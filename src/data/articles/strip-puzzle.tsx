'use client'

import { useEffect, useRef, useState } from 'react'
import s from './strips.module.css'

// Coordinates in the 540 × 432 illustration made for the film. Each window
// frames a different feature. Only the true neighbor continues the whole edge.
type Window = [number, number]
type Match = [Window, Window, Window]
const sets: Match[][] = [
  [
    [[122, 143], [406, 116], [308, 162]],
    [[101, 264], [362, 252], [425, 164]],
    [[287, 196], [221, 183], [342, 184]],
  ],
  [
    [[400, 110], [431, 255], [146, 167]],
    [[331, 258], [109, 263], [401, 162]],
    [[393, 254], [423, 109], [123, 139]],
  ],
]
const letters = ['A', 'B', 'C']
const limit = 12000
const positions = [[1, 0, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0], [2, 0, 1], [0, 1, 2]]
const width = 62
const height = 88

function Strip({ point: [x, y] }: { point: Window }) {
  return <span aria-hidden="true" className={s.strip} style={{
    backgroundSize: (540 / width) * 100 + '% ' + (432 / height) * 100 + '%',
    backgroundPosition: (x / (540 - width)) * 100 + '% ' + (y / (432 - height)) * 100 + '%',
  }} />
}

function Joined({ point: [x, y], show }: { point: Window; show: boolean }) {
  return (
    <span className={s.joined} aria-hidden="true">
      <Strip point={[x - width, y]} />
      {show ? <span className={s.fit}><Strip point={[x, y]} /></span> : <span className={s.blank}>?</span>}
    </span>
  )
}

export function Puzzle() {
  const [loaded, setLoaded] = useState<'loading' | 'ok' | 'error'>('loading')
  const [mode, setMode] = useState<'ready' | 'play' | 'result'>('ready')
  const [run, setRun] = useState(0)
  const [answers, setAnswers] = useState<number[]>([])
  const [round, setRound] = useState(0)
  const [remaining, setRemaining] = useState(limit)
  const [timed, setTimed] = useState(true)
  const panel = useRef<HTMLElement>(null)
  const first = useRef<HTMLButtonElement>(null)
  const startButton = useRef<HTMLButtonElement>(null)
  const deadline = useRef(0)
  const examples = sets[run % sets.length]
  const order = positions[run % positions.length]
  const correct = order[round]
  const [mate, ...options] = examples[round]
  options.splice(correct, 0, mate)
  const revealing = answers.length > round
  const score = answers.filter((answer, i) => answer === order[i]).length
  const finished = mode === 'result'
  const playing = mode === 'play'
  const time = (Math.ceil(remaining / 100) / 10).toFixed(1)

  useEffect(() => {
    const image = new Image()
    image.onload = () => setLoaded('ok')
    image.onerror = () => setLoaded('error')
    image.src = '/portfolio/2027/articles/grok-5-540-strips/lilies.webp'
    return () => { image.onload = image.onerror = null }
  }, [])

  useEffect(() => {
    if (!playing || !timed || answers.length === 3) return
    const clock = window.setInterval(() => {
      const left = Math.max(0, deadline.current - performance.now())
      setRemaining(left)
      if (!left) setMode('result')
    }, 50)
    return () => window.clearInterval(clock)
  }, [playing, timed, answers.length])

  useEffect(() => {
    if (!playing || !revealing) return
    const next = window.setTimeout(() => {
      if (answers.length === 3) setMode('result')
      else setRound(answers.length)
    }, 650)
    return () => window.clearTimeout(next)
  }, [revealing, playing, answers.length])

  useEffect(() => {
    if (playing && round === 0) {
      panel.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
      first.current?.focus({ preventScroll: true })
    } else if (finished) startButton.current?.focus({ preventScroll: true })
  }, [playing, finished, round])

  function start(withTimer: boolean) {
    if (finished) setRun(previous => previous + 1)
    setTimed(withTimer)
    setRemaining(limit)
    setRound(0)
    setAnswers([])
    deadline.current = performance.now() + limit
    setMode('play')
  }

  function choose(index: number, now: number) {
    if (revealing) return
    const left = deadline.current - now
    if (timed) {
      setRemaining(Math.max(0, left))
      if (left <= 0) return setMode('result')
    }
    setAnswers(previous => [...previous, index])
  }

  return (
    <section ref={panel} className={s.panel} aria-label="The 12-second puzzle">
      <div className={s.rail}>
        <span>{playing ? 'Match ' + (round + 1) + ' of 3' : finished ? 'Your matches' : 'The puzzle'}</span>
        <span className={s.time} role="timer" aria-label={timed ? "Time remaining" : "No timer"}>{timed ? time + (finished ? ' s left' : ' s') : 'No timer'}</span>
      </div>
      <div className={s.track} aria-hidden="true"><div style={{ transform: 'scaleX(' + remaining / limit + ')' }} /></div>
      <div className={s.game}>
        {playing ? (
          <>
            <div className={s.head}>Which piece fits on the right?</div>
            <Joined point={mate} show={revealing} />
            <div className={s.choices}>
              {options.map((point, i) =>
                <button type="button" key={i} ref={i === 0 ? first : null}
                  aria-label={'Piece ' + letters[i]} aria-disabled={revealing}
                  className={s.choice} onClick={() => choose(i, performance.now())}
                  data-state={revealing ? i === correct ? 'fit' : answers[round] === i ? 'miss' : 'idle' : undefined}>
                  <Strip point={point} />
                  <span>{letters[i]}{revealing && (i === correct ? ' ✓' : answers[round] === i ? ' ×' : '')}</span>
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            {finished ? (
              <>
                <div className={s.head}>{remaining === 0 ? 'Time’s up. ' : ''}{score} out of 3</div>
                <div className={s.results}>
                  {examples.map(([point], i) => (
                    <div key={i}>
                      <Joined point={point} show />
                      <b>{i + 1} · {letters[order[i]]} fits</b>
                      <span>{answers[i] === undefined ? 'Skipped' : answers[i] === order[i] ? 'Got it ✓' : 'You chose ' + letters[answers[i]]}</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <>
                <div className={s.fan} aria-hidden="true">
                  {([[325, 164], [127, 264], [396, 100], [148, 201], [212, 201]] as Window[]).map((point,i) => <Strip key={i} point={point} />)}
                </div>
                <div className={s.head}>Three matches. One clock.</div>
                <div className={s.hint}>Tap the piece that fits on the right.<br />Each pick takes you to the next one.</div>
              </>
            )}
            {loaded === 'error' ? (
              <div role="alert">The pieces didn’t load. Refresh to try again.</div>
            ) : (
              <div className={s.actions}>
                <button type="button" ref={startButton} className={s.go} onClick={() => start(true)} disabled={loaded !== 'ok'}>
                  {loaded === 'loading' ? 'Loading pieces…' : finished ? 'Try another 12 seconds' : 'Start 12 seconds'}
                </button>
                <button type="button" className={s.free} onClick={() => start(false)} disabled={loaded !== 'ok'}>Play without a timer</button>
              </div>
            )}
          </>
        )}
      </div>
      <span className={s.sr} role="status">{playing ? revealing ? (correct === answers[round] ? 'Correct. ' : 'Miss. ') + letters[correct] + ' fits.' : 'Match ' + (round + 1) + ' of 3. Choose the piece that fits on the right.' : finished ? score + ' out of 3 correct.' : ''}</span>
    </section>
  )
}

// One segment per pair of neighbors. Breaks at every intersection make
// it possible to see three distinct joins along a single horizontal cut.
function seams(cols: number, rows: number, across: boolean) {
  let lines = ''
  const w = 900 / cols
  const h = 720 / rows
  const gap = cols === 3 ? 12 : 1.65
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      if (across && col > 0) lines += 'M' + col * w + ' ' + (row * h + gap) + 'v' + (h - 2 * gap)
      if (!across && row > 0) lines += 'M' + (col * w + gap) + ' ' + row * h + 'h' + (w - 2 * gap)
    }
  }
  return lines
}

export function SeamMap() {
  const [guess, setGuess] = useState<number>()
  const [large, setLarge] = useState(false)
  const [view, setView] = useState(2)
  const counting = guess !== undefined
  const cols = large ? 90 : 3
  const rows = large ? 6 : 2
  const a = rows * (cols - 1)
  const b = cols * (rows - 1)
  const vertical = seams(cols, rows, true)
  const horizontal = seams(cols, rows, false)
  const showA = counting && view !== 1
  const showB = counting && view !== 0
  const action = useRef<HTMLButtonElement>(null)
  const box = useRef<HTMLElement>(null)
  useEffect(() => {
    if (counting) action.current?.focus({ preventScroll: true })
  }, [counting])

  return (
    <section className={s.panel} aria-label="Count the seams" ref={box}>
      <div className={s.rail}>
        <span>{rows * cols} pieces</span><span>{rows} rows of {cols}</span>
      </div>
      <div className={s.map}>
        <div className={s.diagram} data-counting={counting}>
          <svg viewBox="0 0 900 720" role="img"
            aria-label={'A lily pond cut into ' + rows + ' rows of ' + cols + ' pieces each.'}>
            <g fill="none" stroke="#030e18" strokeWidth={large ? 4 : 14} strokeLinecap="square">
              <path d={vertical} />
              <path d={horizontal} />
            </g>
            <path fill="none" d={vertical} stroke={showA ? '#ffce68' : 'none'} strokeWidth={large ? 2.5 : 8} />
            <path fill="none" d={horizontal} stroke={showB ? '#77fff1' : 'none'} strokeWidth={large ? 7 : 8} />
            {!large && counting && (
              <g className={s.markers}>
                {[[300,180],[600,180],[300,540],[600,540],[150,360],[450,360],[750,360]].map(([x,y],i) =>
                  (i < 4 ? showA : showB) && (
                    <g transform={'translate(' + x + ',' + y + ')'} key={i}>
                      <circle r={38} fill={i < 4 ? '#ffce68' : '#77fff1'} />
                      <text fill="#061624" y={15} textAnchor="middle">{i + 1 - (view === 1 ? 4 : 0)}</text>
                    </g>
                  )
                )}
              </g>
            )}
          </svg>
        </div>
        {counting ? (
          <>
            <div className={s.tabs} role="group" aria-label="Highlight seams">
              {['Side by side', 'Top to bottom', 'Both'].map((name,i) =>
                <button type="button" key={name} ref={i === 2 ? action : null}
                  aria-pressed={i === view} onClick={() => setView(i)}>{name}</button>
              )}
            </div>
            <div className={s.total} role="status">
              <div className={s.hint}>{large ? 'My reconstruction' : guess === 7 ? 'You got it!' : 'You picked ' + guess + '. Count each pair.'}</div>
              {view === 2 ? <><span>{a}</span> + <span>{b}</span></> :
                view === 0 ? <span>{rows} × {cols - 1}</span> : <span>{rows - 1} × {cols}</span>
              } = {view === 0 ? a : view === 1 ? b : a + b} seams
            </div>
            <button type="button" className={s.go} onClick={() => {
              setLarge(!large)
              setView(2)
              box.current?.scrollIntoView({ block: 'center', behavior: 'instant' })
            }}>{large ? 'Back to six pieces' : 'Show all 540 pieces'}</button>
          </>
        ) : (
          <>
            <div className={s.head}>How many seams?</div>
            <div className={s.guesses}>
              {[5,6,7,8].map(n =>
                <button type="button" key={n} onClick={() => setGuess(n)} aria-label={n + ' seams'}>{n}</button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  )
}
