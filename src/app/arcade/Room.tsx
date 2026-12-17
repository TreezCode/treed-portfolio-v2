'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowUpRight, BookOpen, Check, Pause, Play, Users, X } from 'lucide-react'
import ChamberVista from '@/components/portal-keeper/ChamberVista'
import { clubhouse, clubPath, keeperEnabled, openInvitations, raceNight } from '@/lib/midnight'
import { readShelf, empty, chambers } from './keepsakes'
import { illuminate } from './light'
import Keyring from './Keyring'
import st from './room.module.css'

const games = [
  {
    id: 'rooftail',
    name: 'Rooftail',
    short: 'Afterlight',
    genre: 'Platform adventure',
    object: 'The mailbag',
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
    object: 'The mirror',
    hint: 'Turn mirrors to wake six miniature worlds.',
    clue: 'Step through a portal to keep a glimpse of its world in the mirror.',
  },
  ...(clubhouse
    ? [
        {
          id: 'midnight-motor-club',
          name: 'Midnight Motor Club',
          short: '',
          genre: 'Racing',
          object: 'The starter key',
          hint: raceNight ? '' : 'Build a garage and chase five champions.',
          clue: 'Buy your first car in Midnight Motor Club to put its name on the key ring.',
        },
      ]
    : []),
]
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
  const [reading, setReading] = useState(false)
  const hover = useRef<number | null>(null)
  const pane = useRef<HTMLCanvasElement>(null)
  const book = useRef<HTMLDialogElement>(null)
  const resting = paused || reduced || reading
  const { driver, starter } = shelf.keys
  const collection = [shelf.morrow, shelf.lights, !!shelf.vista, !!starter]
  const tally = collection.filter(Boolean).length
  const rewards = [
    'Morrow swims across the window.',
    'Your fireflies are at home in the treehouse.',
    shelf.vista && chambers[shelf.vista] + ' shines in the mirror.',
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
    const initial = requestAnimationFrame(refresh)
    window.addEventListener('pageshow', refresh)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    preference.addEventListener('change', refresh)
    return () => {
      cancelAnimationFrame(initial)
      window.removeEventListener('pageshow', refresh)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
      preference.removeEventListener('change', refresh)
    }
  }, [])
  useEffect(() => {
    hover.current = active
  }, [active])
  useEffect(() => {
    if (!pane.current) return
    return illuminate(pane.current, hover, shelf, resting)
  }, [shelf, resting])

  return (
    <main
      className={st.root}
      id="main-content"
      tabIndex={-1}
      data-clubhouse={clubhouse || undefined}
    >
      <div className={st.stage}>
        <header className={st.header}>
          <Link
            href="/playground"
            prefetch={false}
            className={st.back}
            aria-label="Back to the Playground"
          >
            <ArrowLeft size={18} />
            <span>Playground</span>
          </Link>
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
                setReading(true)
              }}
            >
              <BookOpen size={19} />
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
        <div className={st.workshop} data-active={active ?? 'none'} data-still={resting}>
          <div className={st.panorama}>
            <div className={st.art}>
              <picture>
                <source media="(max-width: 730px)" srcSet="/portfolio/arcade/room-small.webp" />
                {/* The two versions have identical proportions so targets and painted objects align. */}
                <img
                  src="/portfolio/arcade/room.webp"
                  width="1672"
                  height="941"
                  draggable={false}
                  alt={
                    clubhouse
                      ? 'A red mailbag, glowing fireflies, a brass mirror and a set of car keys by the treehouse window.'
                      : 'A fox’s red mailbag, a jar of fireflies and a brass mirror beneath the round treehouse window.'
                  }
                  fetchPriority="high"
                />
              </picture>
              {shelf.vista && (
                <svg
                  className={st.vista}
                  data-room={shelf.vista}
                  viewBox="205 156 350 415"
                  preserveAspectRatio="xMidYMid slice"
                  aria-hidden="true"
                >
                  <defs>
                    <linearGradient id="arcadegold">
                      <stop stopColor="#ffad51" />
                      <stop offset="1" stopColor="#fff4bc" />
                    </linearGradient>
                    <radialGradient id="arcadeglow">
                      <stop stopColor="#ffe9ae" />
                      <stop offset="1" stopColor="#ffdd9e" stopOpacity="0" />
                    </radialGradient>
                    <path
                      id="arcadestar"
                      d="M0-12L3-3 10 0 3 3 0 12 -3 3 -10 0 -3-3Z"
                      fill="#fff6cd"
                    />
                  </defs>
                  {shelf.vista === 'observatory' ? (
                    <>
                      <circle cx="380" cy="342" r="92" fill="url(#arcadeglow)" />
                      <circle cx="380" cy="342" r="23" fill="#fff5b1" />
                      {[0, 60, 120].map((angle) => (
                        <ellipse
                          key={angle}
                          cx="380"
                          cy="342"
                          rx="150"
                          ry="59"
                          fill="none"
                          stroke="url(#arcadegold)"
                          strokeWidth="4"
                          transform={'rotate(' + angle + ' 380 342)'}
                        />
                      ))}
                      <circle cx="530" cy="342" r="13" fill="#9efefe" />
                      <circle cx="305" cy="472" r="19" fill="#ffc478" />
                      <circle cx="305" cy="212" r="11" fill="#fafbff" />
                    </>
                  ) : (
                    <ChamberVista room={shelf.vista} prefix="arcade" />
                  )}
                </svg>
              )}
              <canvas width="1672" height="941" ref={pane} aria-hidden="true" />
            </div>
            {clubhouse && <Keyring {...shelf.keys} />}
          </div>
          <nav className={st.shelf} aria-label="Choose a game">
            {games.map((g, i) => {
              const game = (
                <a
                  className={st.game}
                  key={g.id}
                  href={'/play/' + g.id}
                  aria-label={'Play ' + g.name + (g.short ? ' ' + g.short : '')}
                  onFocus={() => choose(i)}
                  onBlur={() => choose(null)}
                  onPointerEnter={() => choose(i)}
                  onPointerLeave={() => choose(null)}
                >
                  <span className={st.target} aria-hidden="true">
                    <span className={st.spark}>
                      <Jewel />
                    </span>
                  </span>
                  <span className={st.label}>
                    <span className={st.genre}>{g.genre}</span>
                    <span className={st.name}>
                      {g.name}
                      {g.short && <em> {g.short}</em>}
                    </span>
                    {g.hint && <span className={st.hint}>{g.hint}</span>}
                    <span className={st.go}>
                      <ArrowUpRight size={19} />
                    </span>
                  </span>
                </a>
              )
              if (g.id !== 'midnight-motor-club') return game
              return (
                <div key={g.id} className={st.club}>
                  {game}
                  {raceNight && (
                    <a
                      className={st.race}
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
                  )}
                </div>
              )
            })}
          </nav>
        </div>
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
            <button
              aria-label="Close keepsakes"
              type="button"
              onClick={() => book.current?.close()}
            >
              <X size={21} />
            </button>
            <p className={st.overline}>Treehouse Arcade</p>
            <h2 id="ledger">Your keepsakes</h2>
            <ul>
              {games.map((g, i) => (
                <li key={g.id} data-earned={collection[i]}>
                  <span>{collection[i] ? <Check size={21} /> : <Jewel />}</span>
                  <div>
                    <h3>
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
                        <a href={clubPath + '#license'}>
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
            <Link href="/" prefetch={false}>
              Back to Build With Treez <ArrowUpRight size={14} />
            </Link>
          </div>
        </dialog>
      </div>
    </main>
  )
}
