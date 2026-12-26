'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Users,
  X,
  Heart,
  Gamepad2,
  Armchair,
} from 'lucide-react'
import { clubhouse, clubPath, keeperEnabled, openInvitations, raceNight } from '@/lib/midnight'
import { decodeArt, hallArt as painting } from '@/lib/treehouseArt'
import { comeHome, entrance, freshVisit, leaveArcade, rememberCabinet } from '@/lib/treehouseVisit'
import { readShelf, empty, chambers } from './keepsakes'
import { Heirlooms, KeepsakeArt } from './Heirlooms'
import { usePanorama, gameAt, stopAt, windowSeat } from './usePanorama'
import CabinetLights from './CabinetLights'
import hall from './hall.module.css'
import st from './room.module.css'

const games = [
  {
    id: 'rooftail',
    name: 'Rooftail',
    short: 'Afterlight',
    genre: 'Platform adventure',
    object: 'Morrow’s mailbag',
    hint: 'Carry a letter to the whale who brings the dawn.',
    clue: 'Light all three lamps in the Last Belfry to bring Morrow to the window.',
  },
  {
    id: 'wickwing',
    name: 'Wickwing',
    short: '',
    genre: 'Arcade flight',
    object: 'The fireflies',
    hint: 'Gather fireflies and outrun the shadows.',
    clue: 'Finish a Wickwing course or light a lantern in the Daily Night Flight.',
  },
  {
    id: 'portal-keeper',
    name: 'The Portal Keeper',
    short: '',
    genre: 'Light puzzles',
    object: 'The crystal',
    hint: 'Turn mirrors to wake six miniature worlds.',
    clue: 'Step through a portal to catch its world in the crystal.',
  },
  ...(clubhouse
    ? [
        {
          id: 'midnight-motor-club',
          name: 'Midnight Motor Club',
          short: '',
          genre: 'Racing',
          object: 'The starter key',
          hint: 'Build a garage and chase five champions.',
          clue: 'Buy your first car in Midnight Motor Club to put its name on the key ring.',
        },
      ]
    : []),
]
const stops = [
  'Rooftail',
  'Wickwing',
  'Window seat',
  'Portal Keeper',
  ...(clubhouse ? ['Motor Club'] : []),
]

function RaceNight() {
  return (
    <a
      className={hall.race}
      href={clubPath + '#live'}
      aria-label={
        openInvitations
          ? 'Race Night · Host or join a private race in Midnight Motor Club'
          : 'Race Night · Join friends in Midnight Motor Club'
      }
    >
      <Users size={16} aria-hidden="true" /> Race Night
      <span>· {openInvitations ? 'Host or join' : 'Join friends'}</span>
      <ArrowUpRight size={15} aria-hidden="true" />
    </a>
  )
}

function Jewel() {
  return (
    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24">
      <path fill="currentColor" d="M12 0Q13 10 21 12Q13 14 12 24Q11 14 3 12Q11 10 12 0" />
    </svg>
  )
}

export default function Room() {
  const [shelf, setShelf] = useState(empty)
  const [paused, setPaused] = useState(false)
  const [reduced, setReduced] = useState(false)
  const [active, choose] = useState<number | null>(null)
  const [broken, setBroken] = useState(false)
  const [pet, setPet] = useState(false)
  const [ready, setReady] = useState(false)
  const [reading, setReading] = useState(false)
  const [art, setArt] = useState('')
  const [trip, setTrip] = useState(freshVisit)
  const [origin, setOrigin] = useState('/')
  const [arrived, setArrived] = useState(false)
  const landing = trip.game < 0 ? windowSeat : stopAt(trip.game)
  const book = useRef<HTMLDialogElement>(null)
  const resting = paused || reduced || reading
  const { port, stop, visit, portrait, panning } = usePanorama(ready && !broken, resting, landing)
  const machine = gameAt(stop)
  const illuminated =
    portrait && !broken ? machine : (active ?? (trip.game >= 0 ? trip.game : null))
  const game = machine === null ? null : games[machine]
  const { driver, starter } = shelf.keys
  const collection = [shelf.morrow, shelf.lights, !!shelf.vista, !!starter]
  const tally = collection.filter(Boolean).length
  const rewards = [
    'Morrow swims across the window.',
    'Your fireflies have made a home in the rafters.',
    shelf.vista && chambers[shelf.vista] + ' shines in the crystal.',
    starter &&
      (starter.medal
        ? 'You beat Astra in the ' +
          starter.name +
          '. Pip left the spare key to Bay 01 on your ring.'
        : 'The ' +
          starter.name +
          ' was your first car. Bring it back to Sable Pass for one last race with Astra.'),
  ]
  useEffect(() => {
    const preference = matchMedia('(prefers-reduced-motion: reduce)')
    function refresh() {
      setShelf(readShelf())
      setReduced(preference.matches)
    }
    let disposed = false
    function arrive() {
      const now = readShelf()
      setShelf(now)
      setOrigin(entrance().path)
      const arrival = comeHome(now, games.length)
      setTrip(arrival)
      setReduced(preference.matches)
      setReady(!!window.ResizeObserver)
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) arrive()
    }
    const initial = requestAnimationFrame(arrive)
    let sharp = false
    const preview = decodeArt(painting + '-first.webp').then((path) => {
      if (!disposed && path && !sharp) setArt(path)
      return path
    })
    const full = decodeArt(painting + '.webp').then((path) => {
      if (!disposed && path) {
        sharp = true
        setArt(path)
      }
      return path
    })
    void Promise.all([preview, full]).then(([small, large]) => {
      if (!disposed && !small && !large) setBroken(true)
    })
    window.addEventListener('pageshow', restore)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    preference.addEventListener('change', refresh)
    return () => {
      cancelAnimationFrame(initial)
      disposed = true
      window.removeEventListener('pageshow', restore)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
      preference.removeEventListener('change', refresh)
    }
  }, [])
  useEffect(() => {
    if (!pet) return
    const timer = window.setTimeout(() => setPet(false), 3700)
    return () => clearTimeout(timer)
  }, [pet])

  useEffect(() => {
    if (!art || !ready) return
    const reveal = () => setArrived(true)
    if (!document.querySelector('[data-passage]')) {
      const frame = requestAnimationFrame(reveal)
      return () => cancelAnimationFrame(frame)
    }
    document.addEventListener('treehouse:entered', reveal)
    return () => document.removeEventListener('treehouse:entered', reveal)
  }, [art, ready])

  const next = Math.min(stops.length - 1, stop + 1)
  const previous = Math.max(0, stop - 1)
  const earning = trip.earned && trip.game === machine
  const line =
    trip.game === 2 && shelf.vista
      ? 'Your crystal holds ' + chambers[shelf.vista] + '.'
      : trip.game === 3 && starter
        ? 'Your ' + starter.name + ' key is on the wheel.'
        : trip.game === 1
          ? 'Your fireflies have found the rafters.'
          : 'Morrow is at the window seat.'

  return (
    <main
      className={st.root + ' ' + hall.scene}
      id="main-content"
      tabIndex={-1}
      data-clubhouse={clubhouse || undefined}
      data-view="cabinets"
      data-art={art ? 'ready' : undefined}
      data-arrived={arrived || undefined}
      data-panning={panning || undefined}
      data-award={arrived && trip.earned ? trip.game : undefined}
      data-cabinet={trip.game >= 0 ? trip.game : undefined}
      style={art ? ({ '--room': 'url("' + art + '")' } as CSSProperties) : undefined}
      onClick={(event) => {
        if (
          event.defaultPrevented ||
          event.ctrlKey ||
          event.altKey ||
          event.shiftKey ||
          event.metaKey
        )
          return
        const link = (event.target as Element).closest('a')
        if (!link) return
        const index = games.findIndex((g) => link.pathname === '/play/' + g.id)
        if (index >= 0) rememberCabinet(index, shelf)
      }}
      data-still={resting}
      data-ready={ready || undefined}
      data-pan={(ready && !broken) || undefined}
      data-broken={broken || undefined}
      onKeyDown={(event) => {
        if (!portrait || reading || event.altKey || event.ctrlKey || event.metaKey) return
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
        event.preventDefault()
        const to = event.key === 'ArrowRight' ? next : previous
        if (to === stop) return
        visit(to)
        if (port.current?.contains(document.activeElement)) {
          const marker = port.current.querySelector<HTMLElement>('[data-stop="' + to + '"]')
          const control = marker?.closest('a,button') as HTMLElement | null
          control?.focus({ preventScroll: true })
        }
      }}
    >
      <div className={st.stage}>
        <header className={st.header}>
          <div className={st.exits}>
            <Link
              href={origin}
              onNavigate={leaveArcade}
              prefetch={false}
              className={st.back}
              aria-label={origin === '/' ? 'Back to the portfolio' : 'Return to Playground'}
            >
              <ArrowLeft size={18} />
              <span>{origin === '/' ? 'Portfolio' : 'Playground'}</span>
            </Link>
            <Link
              href={origin === '/' ? '/playground' : '/'}
              prefetch={false}
              className={st.back}
              aria-label={origin === '/' ? 'Back to the Playground' : 'Back to the portfolio'}
            >
              <Gamepad2 size={18} />
              <span>{origin === '/' ? 'Playground' : 'Portfolio'}</span>
            </Link>
          </div>
          <h1>
            <Jewel /> Treehouse <em>Arcade</em> <Jewel />
          </h1>
          <div className={st.tools}>
            <button
              type="button"
              aria-label={'Keepsakes, ' + tally + ' of ' + games.length}
              title="Keepsakes"
              onClick={() => {
                book.current?.showModal()
                book.current?.scrollTo(0, 0)
                setReading(true)
              }}
            >
              <BookOpen size={19} />
              {tally > 0 && <i className={st.bookmark} aria-hidden="true" />}
              <span>Keepsakes</span>
              <b>
                {tally}/{games.length}
              </b>
            </button>
            {!reduced && (
              <button
                type="button"
                aria-label={paused ? 'Resume motion' : 'Pause motion'}
                title={paused ? 'Resume motion' : 'Pause motion'}
                onClick={() => setPaused(!paused)}
              >
                {paused ? <Play size={16} /> : <Pause size={16} />}
              </button>
            )}
          </div>
        </header>
        <div className={hall.dolly}>
          <div className={hall.port} ref={port} tabIndex={-1}>
            <div className={hall.floor}>
              <div className={hall.painting} data-interior="">
                <Image
                  unoptimized
                  loading="eager"
                  src={painting + '.webp'}
                  width="1672"
                  height="941"
                  alt="Handmade arcade cabinets in the branches of an oak. A ginger cat sleeps by the round window."
                  draggable={false}
                  fetchPriority="auto"
                />
                <Heirlooms
                  shelf={shelf}
                  active={illuminated}
                  still={resting}
                  clubhouse={clubhouse}
                />
                {art && (
                  <CabinetLights
                    trip={trip}
                    arrived={arrived}
                    active={illuminated}
                    still={resting}
                    clubhouse={clubhouse}
                    cat={pet}
                    shelf={shelf}
                  />
                )}
              </div>
              {ready && !broken && (
                <button
                  type="button"
                  className={hall.cat}
                  data-stop={windowSeat}
                  aria-label="Pet the sleeping cat"
                  onClick={() => setPet(true)}
                  onFocus={(e) => {
                    if (e.currentTarget.matches(':focus-visible')) visit(windowSeat, true)
                  }}
                  data-pet={pet}
                >
                  <Heart size={18} fill={pet ? 'currentColor' : 'none'} />
                  <span role="status" className="sr-only">
                    {pet ? 'The cat purrs.' : ''}
                  </span>
                </button>
              )}
              <nav className={hall.lineup} aria-label="Choose a game">
                {games.map((g, i) => {
                  const link = (
                    <a
                      className={hall.game}
                      data-game={g.id}
                      data-lit={illuminated === i}
                      data-stop={stopAt(i)}
                      key={g.id}
                      href={'/play/' + g.id}
                      aria-label={'Play ' + g.name + (g.short ? ' ' + g.short : '')}
                      onFocus={(e) => {
                        choose(i)
                        if (e.currentTarget.matches(':focus-visible')) visit(stopAt(i), true)
                      }}
                      onBlur={() => choose(null)}
                      onPointerEnter={(e) => {
                        if (e.pointerType === 'mouse') choose(i)
                      }}
                      onPointerLeave={(e) => {
                        if (e.currentTarget !== document.activeElement) choose(null)
                      }}
                      onClick={(e) => {
                        if (
                          portrait &&
                          !broken &&
                          machine !== i &&
                          e.detail &&
                          !e.ctrlKey &&
                          !e.metaKey &&
                          !e.shiftKey
                        ) {
                          e.preventDefault()
                          visit(stopAt(i))
                        }
                      }}
                    >
                      <span className={hall.cabinet} aria-hidden="true" />
                      <span className={hall.caption}>
                        <span className={hall.icon} aria-hidden="true">
                          <Play fill="currentColor" />
                        </span>
                        <span className={hall.genre}>{g.genre}</span>
                        <span className={hall.name}>{g.name}</span>
                        <span className={hall.hint}>{g.hint}</span>
                      </span>
                    </a>
                  )
                  return i === 3 ? (
                    <div key={g.id} className={hall.club}>
                      {link}
                      {raceNight && <RaceNight />}
                    </div>
                  ) : (
                    link
                  )
                })}
              </nav>
            </div>
          </div>
        </div>

        {ready && !broken && (
          <div className={hall.controls}>
            <div className={hall.center} data-window={!game}>
              <button
                type="button"
                className={hall.arrow}
                disabled={previous === stop}
                aria-label={'Look left toward ' + stops[previous]}
                onClick={() => visit(previous)}
              >
                <ChevronLeft size={23} />
              </button>
              <div aria-live="polite" aria-atomic="true">
                <div className={hall.detail} key={stop}>
                  {game ? (
                    <>
                      <p className={hall.genre}>{earning ? 'Keepsake found' : game.genre}</p>
                      <h2>{game.name}</h2>
                      <p className={hall.hint}>{earning ? line : game.hint}</p>
                    </>
                  ) : (
                    <>
                      <h2>Choose a game</h2>
                      <p className={hall.invite}>Swipe to look around</p>
                    </>
                  )}
                </div>
              </div>
              <button
                type="button"
                className={hall.arrow}
                disabled={next === stop}
                aria-label={'Look right toward ' + stops[next]}
                onClick={() => visit(next)}
              >
                <ChevronRight size={23} />
              </button>
            </div>
            {game && (
              <div className={hall.actions}>
                <a
                  className={hall.start}
                  href={panning ? undefined : '/play/' + game.id}
                  aria-disabled={panning}
                  aria-label={'Start ' + game.name}
                >
                  <Play size={15} fill="currentColor" /> Start
                </a>
                {machine === 3 && raceNight && <RaceNight />}
              </div>
            )}
            <div role="group" aria-label="Look around the arcade" className={hall.coins}>
              {stops.map((name, i) => (
                <button
                  type="button"
                  key={name}
                  aria-label={name}
                  aria-pressed={stop === i}
                  onClick={() => visit(i)}
                >
                  {i === windowSeat ? (
                    <span className={hall.seatMark} aria-hidden="true">
                      <Armchair size={24} />
                    </span>
                  ) : (
                    <span className={hall.crest} aria-hidden="true" />
                  )}
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
        <dialog
          ref={book}
          className={st.journal}
          aria-labelledby="ledger"
          onClose={() => setReading(false)}
          onClick={(e) => {
            if (e.target === book.current) book.current?.close()
          }}
        >
          <div>
            <div className={st.journalTop}>
              <p className={st.overline}>
                Treehouse Arcade · {tally}/{games.length}
              </p>
              <button
                aria-label="Close keepsakes"
                type="button"
                onClick={() => book.current?.close()}
              >
                <X size={21} />
              </button>
            </div>
            <h2 id="ledger">Your keepsakes</h2>
            <ul>
              {games.map((g, i) => (
                <li key={g.id} data-earned={collection[i]}>
                  <span className={st.token} aria-hidden="true">
                    {!collection[i] ? (
                      <Jewel />
                    ) : i < 2 ? (
                      <span className={st.souvenir} />
                    ) : (
                      <KeepsakeArt shelf={shelf} index={i} />
                    )}
                  </span>
                  <div>
                    <h3>
                      <span className="sr-only">{collection[i] ? 'Earned. ' : 'Clue. '}</span>
                      {g.id === 'midnight-motor-club' && starter
                        ? starter.medal
                          ? 'Midnight Society · Bay 01'
                          : 'Your first key · ' + starter.name
                        : g.object}
                    </h3>
                    <p>{collection[i] ? rewards[i] : g.clue}</p>
                    {g.id === 'midnight-motor-club' && (
                      <div className={st.driverLinks}>
                        <a href={clubPath + (starter ? '#society' : '#first-night')}>
                          {starter?.medal
                            ? 'Revisit the overlook'
                            : starter?.final
                              ? 'Answer Astra'
                              : starter
                                ? 'Continue career'
                                : 'Visit Pip’s workshop'}{' '}
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </a>
                        <a
                          href={clubPath + '#license'}
                          aria-label={
                            driver
                              ? 'Edit driver’s license for ' +
                                driver.name +
                                ', number ' +
                                driver.number
                              : undefined
                          }
                        >
                          {driver && (
                            <span style={{ color: driver.color }}>
                              {driver.name} #{driver.number}
                            </span>
                          )}
                          {driver ? 'Edit driver’s license' : 'Create driver’s license'}{' '}
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </a>
                        {keeperEnabled && (
                          <a href={clubPath + '#account'}>
                            Treehouse account <ArrowUpRight size={14} aria-hidden="true" />
                          </a>
                        )}
                        <a href={clubPath + '#drivers'}>
                          {starter ? 'Save or load a driver' : 'Bring a driver file'}{' '}
                          <ArrowUpRight size={14} aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ul>
            <p>
              {shelf.blocked
                ? clubhouse
                  ? 'Storage is off. You can still play all four games.'
                  : 'Storage is off. You can still play all three games.'
                : 'The treehouse remembers what you’ve earned in this browser.'}
            </p>
            <footer>
              <Link
                href="/playground"
                onNavigate={origin === '/playground' ? leaveArcade : undefined}
                prefetch={false}
              >
                Playground <ArrowUpRight size={14} />
              </Link>
              <Link href="/" onNavigate={origin === '/' ? leaveArcade : undefined} prefetch={false}>
                Back to Build With Treez <ArrowUpRight size={14} />
              </Link>
            </footer>
          </div>
        </dialog>
      </div>
    </main>
  )
}
