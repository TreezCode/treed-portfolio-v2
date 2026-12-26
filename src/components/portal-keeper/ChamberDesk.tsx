import { useMemo, useRef, useState, type ReactNode } from 'react'
import dynamic from 'next/dynamic'
import { SceneBoundary } from './SceneBoundary'
import Link from 'next/link'
import {
  Box,
  Grid2X2,
  Rotate3D,
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleHelp,
  RotateCcw,
  Star,
  Undo2,
} from 'lucide-react'
import ChamberBoard from './ChamberBoard'
import {
  chamberHint,
  chambers,
  freshTable,
  traceChamber,
  turnInstrument,
  type Chamber,
  type Journey,
  type RoomProgress,
  type TableState,
} from './chambers'
import type { KeeperChime, KeeperCue } from './keeper-audio'

const ChamberModel = dynamic(() => import('./ChamberModel'), {
  ssr: false,
  loading: () => <div className="keeper-loading">Opening the room…</div>,
})

const shortNames = [
  'Observatory',
  'Glasshouse',
  'Tidal Engine',
  'Ember Kiln',
  'Violet Orrery',
  'Sky Garden',
]
type RoomNavigation = { journey: Journey; visit: (id: string) => void }

export function nextRoom(journey: Journey) {
  const index = chambers.findIndex((entry) => entry.id === journey.active)
  const later = [...chambers.slice(index + 1), ...chambers.slice(0, index)]
  return later.find((entry) =>
    entry.id === 'observatory'
      ? !journey.observatoryComplete
      : journey.rooms[entry.id].best === null
  )
}

export function RoomMap({ journey, visit, ready }: RoomNavigation & { ready: boolean }) {
  return (
    <div className="keeper-room-map" role="group" aria-label="Choose a room">
      {chambers.map(({ id, name }, i) => {
        const progress = journey.rooms[id]
        const complete = i === 0 ? journey.observatoryComplete : progress.best !== null
        const perfect = progress.best === chambers[i].par
        const label = 'Room ' + (i + 1) + '. ' + name
        const achievement = perfect ? 'Shortest route' : complete ? 'Complete' : ''
        return (
          <button
            key={id}
            type="button"
            disabled={!ready}
            aria-label={achievement ? label + '. ' + achievement : label}
            title={achievement ? label + '. ' + achievement : label}
            aria-current={id === journey.active ? 'step' : undefined}
            data-complete={complete}
            onClick={() => visit(id)}
          >
            <span aria-hidden="true">
              <span className="keeper-stop-number">{i + 1}</span>
              {perfect ? (
                <Star size={14} fill="currentColor" />
              ) : complete ? (
                <Check size={16} />
              ) : null}
            </span>
            <span>{shortNames[i]}</span>
          </button>
        )
      })}
    </div>
  )
}

type Props = RoomNavigation & {
  room: Chamber
  onHint: (level: number) => void
  onBonus?: () => void
  onChange: (progress: RoomProgress, chime: KeeperChime, cue?: KeeperCue) => void
  paused: boolean
  reducedMotion: boolean
  saveAvailable: boolean
  soundNotice: string
  atmosphere: ReactNode
  flat: boolean
  failed: boolean
  onFailure: () => void
  onToggleView: () => void
}
export function ChamberDesk({
  room,
  journey,
  visit,
  paused,
  reducedMotion,
  saveAvailable,
  soundNotice,
  atmosphere,
  flat,
  failed,
  onFailure,
  onToggleView,
  onHint,
  onBonus,
  onChange,
}: Props) {
  const [angle, setAngle] = useState(0)
  const [history, setHistory] = useState<TableState[]>([])
  const [selected, setSelected] = useState<number | null>(null)
  const [hint, setHint] = useState(0)
  const [notice, setNotice] = useState('')
  const entryRef = useRef<HTMLHeadingElement>(null)
  const artRef = useRef<HTMLDivElement>(null)
  const progress = journey.rooms[room.id]
  const { state, best } = progress
  const { turns, entered, moves } = state
  const trace = useMemo(() => traceChamber(room, turns), [room, turns])
  const index = chambers.indexOf(room)
  const first = room.id === 'observatory'
  const next = nextRoom(journey)
  const linked = room.instruments.filter((piece) => piece.links.length)
  const needsSplit = room.instruments.some((piece) => piece.kind === 'splitter')

  function change(next: TableState, chime: KeeperChime, cue?: KeeperCue) {
    setHistory((old) => [...old.slice(-79), state])
    onChange(
      { state: next, best: next.entered ? Math.min(next.moves, best ?? Infinity) : best },
      chime,
      cue
    )
  }
  function turn(i: number) {
    if (entered) return
    const points = turnInstrument(room, turns, i)
    setSelected(i)
    const piece = room.instruments[i]
    const changed = [piece.id, ...piece.links]
    const status = changed.map((id) => {
      const position = points[room.instruments.findIndex((item) => item.id === id)]
      return id + ' ' + ['rising', 'falling', 'open'][position]
    })
    setNotice(status.join(', ') + '.')
    const next = traceChamber(room, points)
    if (next.solved) setHint(0)
    change(
      { turns: points, moves: moves + 1, entered: false },
      next.solved && !trace.solved ? 'wake' : 'move',
      {
        piece: i,
        pan: (piece.x - 3) * 0.17,
        linked: piece.links.length > 0,
        lit: next.lit,
        newLight: next.lit.filter((socket) => !trace.lit.includes(socket)),
      }
    )
  }
  function undo() {
    const previous = history.at(-1)
    if (!previous) return
    setHistory((old) => old.slice(0, -1))
    onChange({ state: previous, best }, 'move')
    setSelected(null)
    setNotice('Last move undone.')
  }
  function reset() {
    setHint(0)
    setSelected(null)
    setNotice('Reset. Undo brings it back.')
    change(freshTable(room), 'move')
  }
  function enter() {
    if (!trace.solved || entered) return
    setHint(0)
    setNotice('')
    change({ ...state, entered: true }, 'enter')
    requestAnimationFrame(() => {
      const art = artRef.current
      const heading = entryRef.current
      if (!art || !heading) return
      heading.focus({ preventScroll: true })
      // After scrolling down to Enter, keep the reveal and the focused title together.
      const top = art.getBoundingClientRect().top
      const bottom = heading.getBoundingClientRect().bottom
      if (top < 0 || bottom > window.innerHeight) {
        window.scrollBy({
          top: Math.max(top, bottom - window.innerHeight + 12),
          behavior: 'instant',
        })
      }
    })
  }
  const board = { room, turns, trace, onTurn: turn, selected, reducedMotion, paused, entered }
  const model = !flat && !failed
  const lit = trace.lit.length
  const count = room.targets.length
  return (
    <section
      className="keeper-table"
      aria-label={room.name}
      data-phase={entered ? 'arrived' : trace.solved ? 'awake' : 'sleeping'}
    >
      <div className="keeper-stage-label">
        <span>{room.name}</span>
        <div className="keeper-views">
          {model && (
            <button
              type="button"
              title="Turn view"
              aria-label="Turn view"
              onClick={() => setAngle((i) => (i + 1) % 3)}
            >
              <Rotate3D size={17} />
              <span>Turn view</span>
            </button>
          )}
          {!failed && (
            <button type="button" onClick={onToggleView}>
              {model ? <Grid2X2 size={15} /> : <Box size={16} />}
              {model ? 'Flat view' : '3D room'}
            </button>
          )}
        </div>
        <span className={trace.solved ? 'keeper-awake' : ''}>
          <span aria-hidden="true" />
          {entered ? 'Restored' : trace.solved ? 'Awake' : lit + ' / ' + count + ' lit'}
        </span>
      </div>
      <div className="keeper-table-layout">
        <div className="keeper-table-art" ref={artRef}>
          {model ? (
            <SceneBoundary onFailure={onFailure}>
              <ChamberModel {...board} angle={angle} onFailure={onFailure} />
            </SceneBoundary>
          ) : (
            <ChamberBoard {...board} />
          )}
        </div>
        <div className="keeper-table-desk">
          {entered ? (
            <div className="keeper-arrival">
              <span className="keeper-chapter">Room {index + 1} restored</span>
              <h2 ref={entryRef} tabIndex={-1}>
                {next ? room.name + ' awakens.' : 'Six doors open.'}
              </h2>
              <p>{room.ending}</p>
              <p>
                {moves === room.par
                  ? 'A perfect route. Every turn counted.'
                  : moves + ' turns. Can you do it in ' + room.par + '?'}
              </p>
              {next && (
                <button type="button" className="folio-button" onClick={() => visit(next.id)}>
                  {next.name} <ArrowRight size={16} />
                </button>
              )}
              <Link
                className={next ? 'folio-text-link' : 'folio-button'}
                href="/arcade"
                prefetch={false}
              >
                {saveAvailable ? 'See your crystal in the arcade' : 'Return to the arcade'}{' '}
                <ArrowUpRight size={16} />
              </Link>
            </div>
          ) : (
            <>
              <span className="keeper-chapter">Room {index + 1} of 6</span>
              <h2>
                {trace.solved
                  ? 'The door is open.'
                  : count === 1
                    ? 'Light the socket.'
                    : 'Light all ' + count + ' sockets.'}
              </h2>
              {!trace.solved && <p className="keeper-table-rule">{room.rule}</p>}
              {!!linked.length && (
                <p className="keeper-gear-list" aria-label="Linked mirrors">
                  {linked.map((piece) => (
                    <span key={piece.id} data-active={room.instruments[selected ?? -1] === piece}>
                      {piece.id} → {piece.links.join(', ')}
                    </span>
                  ))}
                </p>
              )}
              <div className="keeper-table-score">
                <span>
                  Turns <b>{moves}</b>
                </span>
                <span>
                  Par <b>{room.par}</b>
                </span>
                {best !== null && (
                  <span>
                    Best <b>{best}</b>
                  </span>
                )}
              </div>
              <p className="keeper-table-status" role="status" aria-live="polite">
                {soundNotice ||
                  (trace.solved
                    ? 'Every socket is lit. Step through.'
                    : first
                      ? turns[0] === 1
                        ? 'Tap A to send the light up to B.'
                        : 'Tap B to send the light to the socket.'
                      : notice || 'Tap a lettered dial to turn it.')}
                <span className="sr-only">
                  {lit} of {count} lit. {trace.paths.join('. ')}
                </span>
              </p>
              <button
                className="keeper-enter"
                type="button"
                disabled={!trace.solved}
                onClick={enter}
              >
                Enter the portal <ArrowUpRight size={18} />
              </button>
            </>
          )}
          <div className="keeper-actions">
            <button type="button" onClick={undo} disabled={!history.length}>
              <Undo2 size={16} /> Undo
            </button>
            <button type="button" onClick={reset} disabled={!moves && !entered}>
              <RotateCcw size={15} /> {entered ? 'Replay' : 'Reset'}
            </button>
            {!entered && !trace.solved && (
              <button
                type="button"
                onClick={() => {
                  const next = (hint + 1) % 4
                  if (next) onHint(next)
                  setHint(next)
                }}
                aria-expanded={hint > 0}
                aria-controls="chamber-hint"
              >
                <CircleHelp size={16} />
                {['Hint', 'More help', 'Show a turn', 'Hide hint'][hint]}
              </button>
            )}
          </div>
          <div
            hidden={!hint || trace.solved}
            id="chamber-hint"
            className="keeper-hint"
            role="status"
          >
            {hint > 0 && chamberHint(room, turns, hint)}
          </div>
          {onBonus && (
            <button type="button" className="folio-text-link keeper-bonus" onClick={onBonus}>
              Pattern lens challenge <ArrowRight size={16} />
            </button>
          )}
          <details className="keeper-table-legend">
            <summary>How to play &amp; light paths</summary>
            {!failed && (
              <p>
                Drag the table sideways or choose Turn view to change the angle in 3D. Switch
                between 3D room and Flat view at any time. Your turns stay put.
              </p>
            )}
            <p>
              A rising mirror (/) sends a rightward beam up. A falling mirror (＼) sends it down.
              {!first && ' Turn it once more to let the light pass straight through.'}
            </p>
            {needsSplit && (
              <p>
                Violet splitters always let one beam through. Their second beam follows the
                diagonal.
              </p>
            )}
            {!!linked.length && (
              <p>
                Follow the cyan arrows. Tapping {linked[0].id} also turns {linked[0].links[0]} once.
                This effect stops at {linked[0].links[0]}.
              </p>
            )}
            <p>
              Light all numbered sockets together, then enter the portal. Par is the fewest turns
              from the start. Match it for a star.
            </p>
            <p>
              Lamp at column {room.source.x + 1}, row {room.source.y + 1}, pointing{' '}
              {room.source.direction}. Count from the top left.
            </p>
            <ul>
              {room.instruments.map((piece, i) => (
                <li key={piece.id}>
                  {piece.id} · {piece.kind}, column {piece.x + 1}, row {piece.y + 1},{' '}
                  {['rising', 'falling', 'open'][turns[i]]}
                </li>
              ))}
              {room.targets.map((point, i) => (
                <li key={i}>
                  Socket {i + 1} · column {point.x + 1}, row {point.y + 1},{' '}
                  {trace.lit.includes(i) ? 'lit' : 'dark'}
                </li>
              ))}
            </ul>
            <div>
              {trace.paths.map((path, i) => (
                <p key={i}>{path}</p>
              ))}
            </div>
          </details>
          {!saveAvailable && (
            <p className="keeper-save">Progress cannot be saved in this browser session.</p>
          )}
        </div>
      </div>
      <div className="keeper-utilities">
        <span>
          {failed
            ? '3D is unavailable. The flat puzzle still works.'
            : saveAvailable
              ? 'Each room saves in this browser. Replay to beat your best.'
              : 'Play continues without saving.'}
        </span>
        <div>{atmosphere}</div>
      </div>
    </section>
  )
}
