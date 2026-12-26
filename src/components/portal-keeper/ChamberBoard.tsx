'use client'

import { useId, useLayoutEffect, useRef } from 'react'
import type { Chamber, Instrument, Point, Trace } from './chambers'
import ChamberVista from './ChamberVista'
import { paintChamber } from './chamber-paint'
import { beltPath, pos } from './chamber-layout'
import './chamber-board.css'

export type BoardProps = {
  room: Chamber
  turns: number[]
  trace: Trace
  onTurn: (index: number) => void
  selected: number | null
  paused: boolean
  reducedMotion: boolean
  entered: boolean
}

const at = ({ x, y }: Point) => `translate(${pos(x)} ${pos(y)})`
const angles = { right: 0, down: 90, left: 180, up: 270 }

function Sky({ room }: { room: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const el = canvas.current
    const context = el?.getContext('2d')
    if (!el || !context) return
    const observer = new ResizeObserver(() => {
      if (!el.clientWidth || !el.clientHeight) return
      const scale = Math.min(2, window.devicePixelRatio, 2200 / el.clientWidth)
      el.width = Math.round(el.clientWidth * scale)
      el.height = Math.round(el.clientHeight * scale)
      paintChamber(context, room)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [room])
  return <canvas ref={canvas} aria-hidden="true" />
}

const colors = {
  gold: ['#9e5825', '#fff9c3', '#d0842d', '#ffdc8a', '#87501f', '#ffe3a1'],
  mirror: ['#376f9b', '#b3efff', '#548eb4', '#f1ffff', '#83c6ec', '#327799'],
  prism: ['#7042b3', '#ddd1ff', '#a480fa', '#ffffff', '#cb9cff', '#8948bd'],
  enamel: ['#184258', '#0c2435', '#040d19'],
  lamp: ['#8e4c1e', '#fff4bb', '#efa544', '#99511f', '#5e2913'],
}

function Materials({ prefix }: { prefix: string }) {
  return (
    <defs>
      {Object.entries(colors).map(([id, stops]) => (
        <linearGradient
          key={id}
          id={prefix + id}
          x2={id === 'lamp' ? 0 : 1}
          y2={id === 'mirror' || id === 'prism' ? 0.24 : 1}
        >
          {stops.map((color, i) => (
            <stop key={color} offset={i / (stops.length - 1)} stopColor={color} />
          ))}
        </linearGradient>
      ))}
      <radialGradient id={prefix + 'glow'}>
        <stop stopColor="#fff8ac" />
        <stop offset=".2" stopColor="#ffc642" stopOpacity=".75" />
        <stop offset=".55" stopColor="#ff8b12" stopOpacity=".25" />
        <stop offset="1" stopColor="#ff9512" stopOpacity="0" />
      </radialGradient>
      <radialGradient id={prefix + 'gem'} cx=".38" cy=".28" r=".75">
        <stop stopColor="white" />
        <stop offset=".47" stopColor="#fff6ab" />
        <stop offset=".86" stopColor="#ffaf28" />
        <stop offset="1" stopColor="#cc631c" />
      </radialGradient>
      <radialGradient id={prefix + 'shade'}>
        <stop offset=".53" stopColor="#000613" stopOpacity=".95" />
        <stop offset="1" stopColor="#00050c" stopOpacity="0" />
      </radialGradient>
      <path
        id={prefix + 'star'}
        d="M0 -16 Q2 -2 12 0 Q2 2 0 16 Q-2 2 -12 0 Q-2 -2 0 -16Z"
        fill="#fffad3"
      />
      <g id={prefix + 'foot'}>
        <ellipse cy="6" rx="59" ry="55" fill={`url(#${prefix}shade)`} />
        <circle cy="5" r="37" fill="#030a11" stroke="#88542a" strokeWidth="3" />
        <circle cy="2" r="37" fill="#352517" stroke={`url(#${prefix}gold)`} strokeWidth="2" />
        <circle
          r="37"
          fill={`url(#${prefix}enamel)`}
          stroke={`url(#${prefix}gold)`}
          strokeWidth="3"
        />
        <circle r="32" stroke="#f5c97e" strokeDasharray="1.6 4.683" strokeWidth="2" fill="none" />
        <circle r="28" fill="#031721" stroke="#8d9389" strokeWidth="1" />
      </g>
    </defs>
  )
}

function Belt({
  room,
  from,
  to,
  active,
}: {
  room: string
  from: Instrument
  to: Instrument
  active: boolean
}) {
  const { d, x, y, angle } = beltPath(room, from, to)
  const ink = active ? '#afffff' : '#62dfe9'
  return (
    <g fill="none" opacity={active ? 1 : 0.89}>
      <path d={d} stroke="#041c2c" strokeWidth="8" />
      <path
        d={d}
        stroke={ink}
        strokeWidth={active ? 5 : 3.5}
        strokeDasharray="8 7"
        strokeLinecap="round"
        className={active ? 'chamber-drive' : undefined}
      />
      <path
        d="M-13 -13 13 0 -13 13 -8 0Z"
        transform={`translate(${x} ${y}) rotate(${angle})`}
        fill={ink}
        stroke="#042032"
        strokeWidth="3"
        strokeLinejoin="round"
      />
    </g>
  )
}

function Ray({ from, to }: { from: Point; to: Point }) {
  const d = `M${pos(from.x)} ${pos(from.y)} L${pos(to.x)} ${pos(to.y)}`
  return (
    <g fill="none" strokeLinecap="round">
      <path d={d} stroke="#ff7b00" strokeWidth="28" opacity=".08" />
      <path d={d} stroke="#ffb320" strokeWidth="15" opacity=".24" />
      <path d={d} stroke="#ffcf5d" strokeWidth="7" />
      <path d={d} stroke="#ffffd5" strokeWidth="3.5" />
      <path d={d} className="chamber-ray" stroke="white" strokeDasharray="2 60" strokeWidth="7" />
    </g>
  )
}

function Lamp({ source, prefix }: { source: Chamber['source']; prefix: string }) {
  return (
    <g transform={at(source)}>
      <use href={'#' + prefix + 'foot'} />
      <g transform={`rotate(${angles[source.direction]})`}>
        <rect
          x="-31"
          y="-17"
          width="50"
          height="34"
          rx="7"
          fill={`url(#${prefix}lamp)`}
          stroke="#f8c667"
          strokeWidth="2"
        />
        {[-24, -15, -6].map((x) => (
          <path key={x} d={`M${x} -16v32`} stroke="#704020" strokeWidth="3" />
        ))}
        <path
          d="M0 -16 19 -25 19 25 0 16Z"
          fill={`url(#${prefix}lamp)`}
          stroke="#ffd371"
          strokeWidth="2"
        />
        <circle cx="23" r="66" fill={`url(#${prefix}glow)`} />
        <ellipse
          cx="22"
          rx="11"
          ry="24"
          fill={`url(#${prefix}gem)`}
          stroke="#fff8cf"
          strokeWidth="3"
        />
        <use x="27" href={'#' + prefix + 'star'} />
      </g>
    </g>
  )
}

function ObservatoryGate({ prefix, socket, lit }: { prefix: string; socket: Point; lit: boolean }) {
  const gold = `url(#${prefix}gold)`
  const bezel = 'M-72 0V-61A72 72 0 0 1 72 -61V0'
  return (
    <g transform={at(socket)}>
      <path d={bezel} fill={lit ? '#197065' : '#052038'} stroke="#291e1b" strokeWidth="20" />
      <path d={bezel} fill="none" stroke={gold} strokeWidth="13" />
      <path d={bezel} fill="none" stroke="#70421c" strokeWidth="5" strokeDasharray="2 8" />
      <path d="M-81 -8H81L89 8H-89Z" fill="#154348" stroke={gold} strokeWidth="4" />
      <g
        transform="translate(0 -79)"
        stroke={lit ? '#fff7bf' : '#e7c27c'}
        strokeWidth="2"
        fill="none"
      >
        <circle r="38" />
        {[0, 60, 120, 180, 240, 300].map((angle) => (
          <circle key={angle} transform={`rotate(${angle})`} cx="18" r="18" />
        ))}
        {lit && <circle r="86" fill={`url(#${prefix}glow)`} stroke="none" />}
      </g>
      <use href={'#' + prefix + 'star'} y="-133" />
    </g>
  )
}

function Socket({
  socket,
  index,
  lit,
  prefix,
}: {
  socket: Point
  index: number
  lit: boolean
  prefix: string
}) {
  const gold = `url(#${prefix}gold)`
  return (
    <g transform={at(socket)}>
      <circle r="59" fill={`url(#${prefix}shade)`} />
      {lit && <circle r="86" fill={`url(#${prefix}glow)`} className="chamber-lit" />}
      <g className="chamber-petals" data-lit={lit}>
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <path
            key={a}
            d="M-14 -18 Q-16 -31 0 -44 Q16 -31 14 -18"
            transform={`rotate(${a})`}
            fill={lit ? `url(#${prefix}gem)` : '#253446'}
            stroke={lit ? '#fff4b4' : gold}
            strokeWidth="2.5"
          />
        ))}
      </g>
      <circle r="26" stroke={gold} fill={lit ? '#fff5b1' : '#040f20'} strokeWidth="4" />
      <text
        y="11"
        textAnchor="middle"
        fontSize="32"
        fontWeight="650"
        fill={lit ? '#4a2506' : '#ffda92'}
      >
        {index + 1}
      </text>
      {lit && <use x="26" y="-27" href={'#' + prefix + 'star'} />}
    </g>
  )
}

function Optic({
  prefix,
  piece,
  turn,
  selected,
  lit,
}: {
  prefix: string
  piece: Instrument
  turn: number
  selected: boolean
  lit: boolean
}) {
  const split = piece.kind === 'splitter'
  const gold = `url(#${prefix}gold)`
  const edge = split ? '#dfb8ff' : gold
  return (
    <g transform={at(piece)}>
      {lit && <circle r="49" fill={`url(#${prefix}glow)`} opacity=".82" />}
      {split && (
        <>
          <circle r="36" fill="#8138b35e" stroke="#e2a4ff" strokeWidth="4" />
          <circle r="30" fill="none" stroke="#e8caff" strokeWidth="2" />
        </>
      )}
      {turn === 2 ? (
        <g fill="none" stroke={gold} strokeWidth="4" strokeLinecap="round">
          <path d="M-26 -16H-17V-25 M17 -25V-16H26 M-26 16H-17V25 M17 25V16H26" />
        </g>
      ) : (
        <g className="chamber-glass" style={{ transform: `rotate(${turn === 1 ? 45 : -45}deg)` }}>
          <rect x="-36" y="-9" width="72" height="22" rx="4" fill="#050c11" />
          {split ? (
            <g fill={`url(#${prefix}prism)`} stroke={edge} strokeWidth="2">
              <path d="M-37 0 -27 -12 -3 -7 -3 7 -27 12Z" />
              <path d="M37 0 27 -12 3 -7 3 7 27 12Z" />
              <path d="M-29 -9 -12 4 -26 9 M29 9 12 -4 26 -9" fill="#914be0" stroke="none" />
            </g>
          ) : (
            <g>
              <rect
                x="-36"
                y="-10"
                width="72"
                height="20"
                rx="3"
                fill={`url(#${prefix}mirror)`}
                stroke={edge}
                strokeWidth="3"
              />
              <path
                d="M-17 -8 -6 -8 -16 8 -27 8Z M-3 -8 1 -8 -9 8 -13 8Z"
                fill="white"
                opacity=".56"
              />
              <path d="M-36 -9h72" stroke="#ffedab" strokeWidth="2" />
              <path d="M-35 -8V8M35 -8V8" stroke="#ffd678" strokeWidth="5" />
            </g>
          )}
        </g>
      )}
      {lit && turn !== 2 && <use href={'#' + prefix + 'star'} />}
      {selected && (
        <circle r="44" fill="none" stroke="#fff3bf" strokeDasharray="7 6" strokeWidth="2.4" />
      )}
      <g transform="translate(32 -31)">
        <circle
          r="16.8"
          fill={selected ? '#ffda8f' : split ? '#411b67' : '#061624'}
          stroke={selected ? '#fff6ce' : split ? '#e3a9ff' : '#efc584'}
          strokeWidth="2"
        />
        <text
          textAnchor="middle"
          y="8.5"
          fontWeight="650"
          fontSize="24"
          fill={selected ? '#051c28' : '#fff7df'}
        >
          {piece.id}
        </text>
      </g>
    </g>
  )
}

export function ChamberDials({
  room,
  turns,
  entered,
  selected,
  onTurn,
  model,
}: Pick<BoardProps, 'room' | 'turns' | 'entered' | 'selected' | 'onTurn'> & { model?: boolean }) {
  return room.instruments.map(({ id, x, y, links, kind }, index) => {
    const stop = ['rising diagonal', 'falling diagonal', 'open'][turns[index]]
    const coupled = links.length ? ' Also turns ' + links.join(' and ') + '.' : ''
    return (
      <button
        type="button"
        key={id}
        className="chamber-tap"
        disabled={entered}
        aria-label={`Turn ${kind} ${id}, ${stop}.${coupled}`}
        style={model ? undefined : { left: pos(x) / 7.6 + '%', top: pos(y) / 7.6 + '%' }}
        data-selected={selected === index}
        data-kind={kind}
        onClick={() => onTurn(index)}
      >
        {model && <span aria-hidden="true">{id}</span>}
      </button>
    )
  })
}

export default function ChamberBoard({
  room,
  turns,
  trace,
  onTurn,
  selected,
  paused,
  reducedMotion,
  entered,
}: BoardProps) {
  const prefix = 'optics' + useId().replace(/[^\w-]/g, '')
  return (
    <div className="keeper-chamber-art">
      <div
        className="keeper-chamber-board"
        data-frozen={paused || reducedMotion}
        data-open={entered}
      >
        <Sky room={room.id} />
        <div className="keeper-chamber-field">
          <svg viewBox="0 0 760 760" aria-hidden="true">
            <Materials prefix={prefix} />
            {entered ? (
              <ChamberVista room={room.id} prefix={prefix} />
            ) : (
              <>
                {room.id === 'observatory' && (
                  <ObservatoryGate prefix={prefix} socket={room.targets[0]} lit={trace.solved} />
                )}
                {room.instruments.map((piece, index) =>
                  piece.links.map((id) => (
                    <Belt
                      key={piece.id + id}
                      room={room.id}
                      from={piece}
                      to={room.instruments.find((p) => p.id === id)!}
                      active={selected === index}
                    />
                  ))
                )}
                {room.instruments.map((piece) => (
                  <use key={piece.id} href={'#' + prefix + 'foot'} transform={at(piece)} />
                ))}
                {trace.segments.map(({ from, to }, i) => (
                  <Ray key={i} from={from} to={to} />
                ))}
                {trace.segments.map(({ to }, i) => (
                  <circle key={i} transform={at(to)} r="25" fill={`url(#${prefix}glow)`} />
                ))}
                <Lamp source={room.source} prefix={prefix} />
                {room.targets.map((socket, i) => (
                  <Socket
                    key={i}
                    index={i}
                    socket={socket}
                    lit={trace.lit.includes(i)}
                    prefix={prefix}
                  />
                ))}
                {room.instruments.map((piece, i) => (
                  <Optic
                    key={piece.id}
                    prefix={prefix}
                    piece={piece}
                    turn={turns[i]}
                    selected={i === selected}
                    lit={trace.segments.some(({ to }) => to.x === piece.x && to.y === piece.y)}
                  />
                ))}
              </>
            )}
          </svg>
          <ChamberDials {...{ room, turns, entered, selected, onTurn }} />
        </div>
      </div>
    </div>
  )
}
