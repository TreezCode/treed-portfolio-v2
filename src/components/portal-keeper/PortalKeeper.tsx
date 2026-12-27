'use client'

import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useCallback, useEffect, useReducer, useRef, useState, useSyncExternalStore } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleHelp,
  Pause,
  Play,
  RotateCcw,
  Undo2,
} from 'lucide-react'
import { SoundControls, useMixLevels } from '@/components/arcade/SoundControls'
import {
  applyMove,
  describeState,
  getHint,
  INITIAL_STATE,
  parseSavedState,
  serializeState,
  traceLight,
  type Mechanism,
  type PuzzleState,
} from './puzzle'
import { ObservatoryDiagram } from './ObservatoryDiagram'
import { SceneBoundary } from './SceneBoundary'
import { KeeperAudio } from './keeper-audio'
import { trackAnalytics } from '@/lib/analytics'
import { chambers, newJourney, parseJourney, serializeJourney } from './chambers'
import { ChamberDesk, RoomMap, nextRoom } from './ChamberDesk'

const ObservatoryCanvas = dynamic(() => import('./ObservatoryCanvas'), {
  ssr: false,
  loading: () => null,
})
const SAVE_KEY = 'portal-keeper:observatory:v1'
const JOURNEY_KEY = 'portal-keeper:journey:v1'
const motionQuery = '(prefers-reduced-motion: reduce)'
const subscribeMotion = (callback: () => void) => {
  const query = window.matchMedia(motionQuery)
  query.addEventListener('change', callback)
  return () => query.removeEventListener('change', callback)
}
const subscribeVisibility = (callback: () => void) => {
  document.addEventListener('visibilitychange', callback)
  return () => document.removeEventListener('visibilitychange', callback)
}
const motionSnapshot = () => window.matchMedia(motionQuery).matches
const visibleSnapshot = () => !document.hidden
const serverSnapshot = () => true

type Session = { state: PuzzleState; history: PuzzleState[]; hydrated: boolean }
type SessionAction =
  | { type: 'restore'; state: PuzzleState }
  | { type: 'change'; state: PuzzleState }
  | { type: 'undo' }
function sessionReducer(session: Session, action: SessionAction): Session {
  if (action.type === 'restore') return { state: action.state, history: [], hydrated: true }
  if (action.type === 'undo') {
    const previous = session.history.at(-1)
    return previous
      ? { ...session, state: previous, history: session.history.slice(0, -1) }
      : session
  }
  if (JSON.stringify(action.state) === JSON.stringify(session.state)) return session
  return {
    ...session,
    state: action.state,
    history: [...session.history.slice(-79), session.state],
  }
}

const mechanisms: { id: Mechanism; label: string; detail: string; mark: string }[] = [
  { id: 'mirrorA', label: 'Mirror A', detail: 'By the lantern', mark: 'A' },
  { id: 'mirrorB', label: 'Mirror B', detail: 'Toward the portal', mark: 'B' },
  { id: 'lens', label: 'Pattern lens', detail: 'The final piece', mark: '◒' },
]

export default function PortalKeeper() {
  const [session, dispatch] = useReducer(sessionReducer, {
    state: INITIAL_STATE,
    history: [],
    hydrated: false,
  })
  const { state } = session
  const [journey, setJourney] = useState(newJourney)
  const [lensAvailable, setLensAvailable] = useState(false)
  const room = journey.bonus ? undefined : chambers.find((entry) => entry.id === journey.active)
  const nextStop = nextRoom(journey)
  const mapRef = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState<Mechanism>('mirrorA')
  const [paused, setPaused] = useState(false)
  const [flat, setFlat] = useState(false)
  const [failed, setFailed] = useState(false)
  const [visible, setVisible] = useState(true)
  const [hintLevel, setHintLevel] = useState(0)
  const [sound, setSound] = useState(false)
  const { levels, setLevel } = useMixLevels()
  const [notice, setNotice] = useState('')
  const [saveAvailable, setSaveAvailable] = useState(true)
  const audioRef = useRef<KeeperAudio | null>(null)
  const sectionRef = useRef<HTMLDivElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const completionRef = useRef<HTMLHeadingElement>(null)
  const startReported = useRef(false)
  const completionReported = useRef(false)
  const reducedMotion = useSyncExternalStore(subscribeMotion, motionSnapshot, serverSnapshot)
  const documentVisible = useSyncExternalStore(subscribeVisibility, visibleSnapshot, serverSnapshot)
  const light = traceLight(state)
  const active = !paused && !reducedMotion && visible && documentVisible
  const current = mechanisms.find((item) => item.id === selected)!
  const failedScene = useCallback(() => setFailed(true), [])
  const selectMechanism = useCallback((mechanism: Mechanism) => {
    if (!startReported.current) startReported.current = trackAnalytics('game_start')
    setSelected(mechanism)
    setNotice('')
  }, [])

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      let restored: PuzzleState | null = null
      try {
        const raw = localStorage.getItem(SAVE_KEY)
        restored = raw ? parseSavedState(raw) : null
        if (raw && !restored)
          setNotice('That saved room could not be opened. A fresh observatory is ready.')
        if (restored) {
          const lens = restored
          setLensAvailable(
            (Object.keys(INITIAL_STATE) as (keyof PuzzleState)[]).some(
              (key) => lens[key] !== INITIAL_STATE[key]
            )
          )
        }
        const saved = localStorage.getItem(JOURNEY_KEY)
        const progress = parseJourney(saved)
        if (saved && !progress)
          setNotice('The room map could not be restored. Your observatory has its own save.')
        const restoredJourney = progress ?? newJourney()
        if (restored?.entered) restoredJourney.observatoryComplete = true
        completionReported.current = restoredJourney.observatoryComplete
        setJourney(restoredJourney)
      } catch {
        setSaveAvailable(false)
      }
      dispatch({ type: 'restore', state: restored ?? INITIAL_STATE })
    })
    return () => cancelAnimationFrame(frame)
  }, [])

  useEffect(() => {
    if (!session.hydrated || !saveAvailable || !journey.bonus) return
    try {
      localStorage.setItem(SAVE_KEY, serializeState(state))
    } catch {
      const frame = requestAnimationFrame(() => setSaveAvailable(false))
      return () => cancelAnimationFrame(frame)
    }
  }, [state, session.hydrated, saveAvailable, journey.bonus])

  useEffect(() => {
    if (!session.hydrated || !saveAvailable) return
    try {
      localStorage.setItem(JOURNEY_KEY, serializeJourney(journey))
    } catch {
      const frame = requestAnimationFrame(() => setSaveAvailable(false))
      return () => cancelAnimationFrame(frame)
    }
  }, [journey, session.hydrated, saveAvailable])

  useEffect(() => {
    const stage = stageRef.current
    if (!stage) return
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting))
    observer.observe(stage)
    const measure = () => {
      sectionRef.current?.style.setProperty(
        '--keeper-stage-height',
        `${stage.getBoundingClientRect().height}px`
      )
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(stage)
    return () => {
      observer.disconnect()
      resize.disconnect()
    }
  }, [journey.active, journey.bonus])

  useEffect(() => {
    // Feedback belongs to explicit play, not the visual scene's motion loop.
    // Do not automatically resume audio outside a user gesture on return.
    if (!documentVisible) audioRef.current?.quiet()
  }, [documentVisible])
  useEffect(() => {
    audioRef.current?.setLevels(levels)
  }, [levels])
  useEffect(() => {
    const quiet = () => audioRef.current?.quiet()
    window.addEventListener('pagehide', quiet)
    return () => {
      window.removeEventListener('pagehide', quiet)
      audioRef.current?.dispose()
      audioRef.current = null
    }
  }, [])
  useEffect(() => {
    if (!state.entered || room) return
    const frame = requestAnimationFrame(() => completionRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [state.entered, room])

  function toggleSound() {
    setNotice('')
    if (!audioRef.current) {
      audioRef.current = new KeeperAudio({
        onUnavailable: () => {
          setSound(false)
          setNotice(
            'Sound could not start. Tap the sound button to try again. Every clue is also visible.'
          )
        },
      })
    }
    setSound(!sound)
    audioRef.current.setLevels(levels)
    audioRef.current.setEnabled(!sound, journey.active)
  }

  function change(next: PuzzleState) {
    if (next.entered && !state.entered)
      setJourney((current) => ({ ...current, observatoryComplete: true, last: 'observatory' }))
    if (session.hydrated && JSON.stringify(next) !== JSON.stringify(state)) {
      if (!startReported.current) startReported.current = trackAnalytics('game_start')
      if (
        next.entered &&
        !state.entered &&
        traceLight(next).solved &&
        !completionReported.current
      ) {
        completionReported.current = trackAnalytics('game_complete')
      }
    }
    dispatch({ type: 'change', state: next })
    setNotice('')
    if (sound) {
      const trace = traceLight(next)
      const sockets = (beam: typeof light) =>
        [beam.hits.includes('mirrorB'), beam.receiverLit, beam.hits.includes('lens')].flatMap(
          (hit, i) => (hit ? [i] : [])
        )
      const lit = sockets(trace)
      const before = sockets(light)
      const piece = mechanisms.findIndex(({ id }) => id === selected)
      audioRef.current?.play(
        next.entered ? 'enter' : trace.solved && !light.solved ? 'wake' : 'move',
        { piece, pan: (piece - 1) * 0.4, lit, newLight: lit.filter((i) => !before.includes(i)) }
      )
    }
  }
  function rotate(delta: 1 | -1) {
    change(applyMove(state, { type: 'rotate', target: selected, delta }))
  }
  const readyToTurn = selected !== 'lens' || state.lensPlaced

  function showHint(level: number) {
    if (!startReported.current) startReported.current = trackAnalytics('game_start')
    trackAnalytics('game_hint', { hint_level: level })
  }

  function visit(id: string, bonus = false) {
    if (!session.hydrated || (id === journey.active && bonus === Boolean(journey.bonus))) return
    setJourney((current) => ({ ...current, active: id, bonus }))
    setNotice('')
    if (sound) audioRef.current?.play('visit', { room: id })
    requestAnimationFrame(() => {
      const map = mapRef.current
      map
        ?.querySelector<HTMLButtonElement>('[aria-current="step"], .keeper-bonus')
        ?.focus({ preventScroll: true })
      if (!map) return
      if (map.getBoundingClientRect().top < 0) {
        map.scrollIntoView({ block: 'start', behavior: 'instant' })
      }
    })
  }

  const atmosphere = (
    <>
      <button
        type="button"
        onClick={() => setPaused(!paused)}
        aria-pressed={paused}
        disabled={reducedMotion}
        aria-label={paused ? 'Play ambient motion' : 'Pause ambient motion'}
      >
        {paused || reducedMotion ? <Play size={15} /> : <Pause size={15} />}
        <span>{reducedMotion ? 'Still' : paused ? 'Play' : 'Pause'}</span>
      </button>
      <SoundControls
        enabled={sound}
        onToggle={toggleSound}
        levels={levels}
        setLevel={setLevel}
        credit="Six Doors of Glass"
      />
    </>
  )

  return (
    <div
      className="portal-keeper"
      ref={sectionRef}
      data-room={journey.active}
      data-phase={
        room ? undefined : state.entered ? 'arrived' : light.solved ? 'awake' : 'sleeping'
      }
    >
      <div className="keeper-route" ref={mapRef}>
        {journey.bonus ? (
          <button
            type="button"
            className="folio-text-link keeper-bonus"
            onClick={() => visit('observatory')}
          >
            <ArrowLeft size={16} /> Return to Observatory
          </button>
        ) : (
          <RoomMap journey={journey} visit={visit} ready={session.hydrated} />
        )}
      </div>
      {room ? (
        <div ref={stageRef}>
          <ChamberDesk
            key={room.id}
            room={room}
            journey={journey}
            visit={visit}
            atmosphere={atmosphere}
            flat={flat}
            failed={failed}
            onFailure={failedScene}
            onToggleView={() => setFlat(!flat)}
            paused={!active}
            reducedMotion={reducedMotion}
            saveAvailable={saveAvailable}
            soundNotice={notice.startsWith('Sound') ? notice : ''}
            onHint={showHint}
            onBonus={
              room.id === 'observatory' && (journey.observatoryComplete || lensAvailable)
                ? () => visit('observatory', true)
                : undefined
            }
            onChange={(progress, chime, cue) => {
              if (!session.hydrated) return
              if (!startReported.current) startReported.current = trackAnalytics('game_start')
              const restored = room.id === 'observatory' && progress.state.entered
              if (restored && !completionReported.current)
                completionReported.current = trackAnalytics('game_complete')
              setJourney((current) => ({
                ...current,
                observatoryComplete: current.observatoryComplete || restored,
                last: progress.state.entered ? room.id : current.last,
                rooms: { ...current.rooms, [room.id]: progress },
              }))
              if (sound) audioRef.current?.play(chime, { ...cue, room: room.id })
            }}
          />
        </div>
      ) : (
        <div className="keeper-workspace">
          <div className="keeper-stage" ref={stageRef}>
            <div className="keeper-stage-label">
              <span>{state.entered ? 'The garden beyond' : 'Bonus · Pattern lens challenge'}</span>
              <span className={light.solved ? 'keeper-awake' : ''}>
                <span aria-hidden="true" />
                {state.entered
                  ? 'A world remembered'
                  : light.solved
                    ? 'Awake'
                    : 'Waiting for light'}
              </span>
            </div>
            <div
              className="keeper-scene"
              data-diagram={flat || failed || undefined}
              role="img"
              aria-label={
                state.entered
                  ? 'An impossible floating garden revealed through the restored portal.'
                  : `An optical observatory with two mirrors, a lens and a sleeping portal. ${describeState(state)}`
              }
            >
              {flat || failed ? (
                <ObservatoryDiagram state={state} selected={selected} onSelect={selectMechanism} />
              ) : (
                session.hydrated && (
                  <SceneBoundary onFailure={failedScene}>
                    <ObservatoryCanvas
                      state={state}
                      selected={selected}
                      onSelect={selectMechanism}
                      active={active}
                      reducedMotion={reducedMotion}
                      onFailure={failedScene}
                    />
                  </SceneBoundary>
                )
              )}
            </div>
          </div>
          <div className="keeper-utilities">
            <span className={!failed && !flat ? 'keeper-overview' : undefined}>
              {failed
                ? '3D is unavailable. The flat puzzle still works.'
                : flat
                  ? 'Same puzzle. A different perspective.'
                  : 'Select an instrument in the room or below.'}
            </span>
            <div>
              <button
                type="button"
                onClick={() => setFlat(!flat)}
                aria-pressed={flat || failed}
                disabled={failed}
              >
                {flat || failed ? '3D room' : 'Flat view'}
              </button>
              {atmosphere}
            </div>
          </div>
          <div className="keeper-desk">
            {state.entered ? (
              <div className="keeper-completion">
                <h2 ref={completionRef} tabIndex={-1}>
                  Some worlds just need
                  <br />
                  <span>a little light.</span>
                </h2>
                <p>
                  {nextStop
                    ? 'You woke the observatory. Beyond its door, something is growing again.'
                    : 'Six doors open. Even here in the observatory, you can smell the flowers of the sky garden.'}
                </p>
                <div className="keeper-completion-actions">
                  {nextStop && (
                    <button
                      className="folio-button"
                      type="button"
                      onClick={() => visit(nextStop.id)}
                    >
                      {nextStop.name} <ArrowRight size={17} />
                    </button>
                  )}
                  <button
                    className="folio-text-link"
                    type="button"
                    onClick={() => change({ ...state, entered: false })}
                  >
                    Adjust the lens <ArrowLeft size={17} />
                  </button>
                  <Link
                    className={nextStop ? 'folio-text-link' : 'folio-button'}
                    href="/arcade"
                    prefetch={false}
                  >
                    {saveAvailable ? 'See your crystal in the arcade' : 'Return to the arcade'}{' '}
                    <ArrowUpRight size={17} />
                  </Link>
                </div>
              </div>
            ) : (
              <div className="keeper-instruments">
                <div className="keeper-selectors" role="group" aria-label="Choose an instrument">
                  {mechanisms.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={selected === item.id}
                      onClick={() => selectMechanism(item.id)}
                    >
                      <span className="keeper-instrument-mark" aria-hidden="true">
                        {item.id === 'lens' ? (
                          <svg viewBox="0 0 24 24" fill="none">
                            <circle cx="12" cy="12" r="8" />
                            <path d="M12 4v5M8 12h8M12 9v7" />
                          </svg>
                        ) : (
                          item.mark
                        )}
                      </span>
                      <span>
                        <strong>{item.label}</strong>
                        <small>{item.detail}</small>
                      </span>
                    </button>
                  ))}
                </div>
                <div className="keeper-instrument-controls">
                  <div>
                    <h2>{current.label}</h2>
                    <p>
                      {selected === 'lens'
                        ? state.lensPlaced
                          ? 'Match the notch to the receiver: point it left.'
                          : 'The empty holder sits in front of the receiver.'
                        : 'Turn to guide the light.'}
                    </p>
                  </div>
                  {selected === 'lens' && !state.lensPlaced ? (
                    <button
                      className="folio-button"
                      type="button"
                      disabled={!session.hydrated}
                      onClick={() => change(applyMove(state, { type: 'place-lens' }))}
                    >
                      Place the lens <ArrowRight size={17} />
                    </button>
                  ) : (
                    <div
                      className="keeper-turn-controls"
                      role="group"
                      aria-label={`Rotate ${current.label}`}
                    >
                      <button
                        type="button"
                        onClick={() => rotate(-1)}
                        disabled={!session.hydrated || !readyToTurn}
                        aria-label={`Turn ${current.label} left`}
                      >
                        <ArrowLeft size={18} />
                        <span>Left</span>
                      </button>
                      <span
                        className="keeper-angle"
                        aria-label={
                          selected === 'lens'
                            ? `Notch points ${['up', 'right', 'down', 'left'][state.lensStep]}`
                            : `Angle ${state[selected] * 22.5} degrees`
                        }
                      >
                        {selected === 'lens'
                          ? ['Up', 'Right', 'Down', 'Left'][state.lensStep]
                          : `${state[selected] * 22.5}°`}
                      </span>
                      <button
                        type="button"
                        onClick={() => rotate(1)}
                        disabled={!session.hydrated || !readyToTurn}
                        aria-label={`Turn ${current.label} right`}
                      >
                        <span>Right</span>
                        <ArrowRight size={18} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}
            <div className="keeper-field-notes">
              <div className="keeper-progress" aria-label="Room progress">
                <span data-complete={light.receiverLit}>
                  {light.receiverLit ? <Check size={15} /> : <span aria-hidden="true">1</span>}Route
                  the light
                </span>
                <span data-complete={light.solved}>
                  {light.solved ? <Check size={15} /> : <span aria-hidden="true">2</span>}Align the
                  pattern
                </span>
              </div>
              <p className="keeper-state" role="status" aria-live="polite" aria-atomic="true">
                {notice || describeState(state)}
              </p>
              {!state.entered && (
                <button
                  className="keeper-enter"
                  type="button"
                  disabled={!light.solved}
                  onClick={() => change(applyMove(state, { type: 'enter' }))}
                >
                  Enter the portal <ArrowUpRight size={18} />
                </button>
              )}
              <div className="keeper-actions">
                <button
                  type="button"
                  disabled={!session.history.length}
                  onClick={() => {
                    dispatch({ type: 'undo' })
                    if (sound) audioRef.current?.play('move')
                    setNotice('Last move undone.')
                  }}
                >
                  <Undo2 size={16} />
                  Undo
                </button>
                <button
                  type="button"
                  disabled={!session.hydrated}
                  onClick={() => {
                    change({ ...INITIAL_STATE })
                    setHintLevel(0)
                    setSelected('mirrorA')
                    setNotice('A fresh start. You can undo this reset.')
                  }}
                >
                  <RotateCcw size={15} />
                  Reset
                </button>
                <button
                  type="button"
                  aria-expanded={hintLevel > 0}
                  aria-controls="keeper-hint"
                  onClick={() => {
                    const next = hintLevel === 3 ? 0 : hintLevel + 1
                    if (next) showHint(next)
                    setHintLevel(next)
                  }}
                >
                  <CircleHelp size={16} />
                  {hintLevel === 0
                    ? 'A little nudge'
                    : hintLevel === 3
                      ? 'Hide hint'
                      : 'Another nudge'}
                </button>
              </div>
              {hintLevel > 0 && (
                <p className="keeper-hint" id="keeper-hint" role="status">
                  {getHint(state, hintLevel)}
                </p>
              )}
              <small className="keeper-save">
                {saveAvailable
                  ? 'Progress stays in this browser.'
                  : 'Progress cannot be saved in this browser session.'}{' '}
                No timer. Take your time.
              </small>
            </div>
          </div>
        </div>
      )}
      <noscript>
        <p className="keeper-nojs">
          This room needs JavaScript to play. You can still{' '}
          <Link href="/work">explore the portfolio</Link>.
        </p>
        <style>{'.keeper-route, .keeper-utilities, .keeper-desk { display: none; }'}</style>
      </noscript>
    </div>
  )
}
