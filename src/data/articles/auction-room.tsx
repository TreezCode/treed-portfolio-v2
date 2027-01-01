'use client'

import Image from 'next/image'
import { useRef, useState } from 'react'
import { RotateCcw, MailOpen, LockKeyhole } from 'lucide-react'
import s from './auction.module.css'

const art = '/portfolio/2026/articles/ai-auction/'
const rounds = 6
type Sale = { bid: number; other: number; won: boolean; price: number }
const winner = (sale: Sale) => (sale.won ? 'You' : 'Bidder 02')
const draw = () => Math.random() < 0.5

function Table({ sale, number }: { sale?: Sale; number: number }) {
  return (
    <div className={s.stage} aria-hidden="true">
      <div className={s.lights} />
      <div className={s.bench} />
      {['01', '02'].map((id, i) => {
        const raised = sale && sale.won === (i === 0)
        return (
          <div key={id} className={s.bidder} data-raised={!!raised} data-side={id}>
            <Image
              unoptimized
              src={art + 'paddle-' + id + '.webp'}
              width={484}
              height={820}
              alt=""
            />
            <span>{i ? 'Bidder 02' : 'You'}</span>
          </div>
        )
      })}
      <div key={number} className={s.hammer} data-sold={!!sale}>
        <Image unoptimized src={art + 'gavel.webp'} width={896} height={448} alt="" />
      </div>
      <div className={s.block} />
    </div>
  )
}

function SameRule() {
  const [first, setFirst] = useState<boolean>()
  return (
    <div className={s.replay}>
      <b>What if you both used that rule?</b>
      <div>Two $1 bids. One coin flip.</div>
      <button
        className={s.gold}
        type="button"
        onClick={() => setFirst(first === undefined ? draw() : !first)}
      >
        {first === undefined ? 'Flip the coin' : 'Give round one to ' + (first ? '02' : 'me')}
      </button>
      {first !== undefined && (
        <div role="status">
          <ol
            key={String(first)}
            className={s.scores}
            aria-label="Winners if both bidders use the same rule"
          >
            {Array.from({ length: rounds }, (_, i) => {
              const me = first === (i % 2 === 0)
              return (
                <li key={i} data-winner={me ? '01' : '02'}>
                  <span>R{i + 1}</span>
                  <b>{me ? 'You' : '02'}</b>
                </li>
              )
            })}
          </ol>
          <div>
            That one flip decided all six auctions. You got the {first ? 'odd' : 'even'} rounds. The
            seller got $6.
          </div>
        </div>
      )}
    </div>
  )
}

export function Auction() {
  const [sales, setSales] = useState<Sale[]>([])
  const start = useRef<HTMLButtonElement>(null)
  const receipt = useRef<HTMLDivElement>(null)
  const last = sales.at(-1)
  const done = sales.length === rounds
  const total = sales.reduce((sum, item) => sum + item.price, 0)
  const repeat = sales.findIndex((sale, i) => i > 0 && sale.won === sales[i - 1].won)
  function bid(amount: number) {
    if (done) return
    // A scripted example. The rival commits based solely on the previous winner.
    const other = last && !last.won ? 0 : 1
    const won = amount === other ? draw() : amount > other
    setSales([...sales, { bid: amount, other, won, price: Math.max(amount, other) }])
    if (sales.length + 1 === rounds)
      requestAnimationFrame(() => receipt.current?.focus({ preventScroll: true }))
  }
  function reset() {
    setSales([])
    requestAnimationFrame(() => start.current?.focus({ preventScroll: true }))
  }
  const next = sales.length + 1
  return (
    <section className={s.panel} aria-label="Play the six-round auction">
      <div className={s.bar}>
        <span>{done ? 'Auction closed' : 'Round ' + next + ' of 6'}</span>
        <button type="button" onClick={reset} disabled={!last} className={s.reset}>
          <RotateCcw size={15} aria-hidden="true" /> Reset
        </button>
      </div>
      <Table sale={last} number={sales.length} />
      <ol className={s.scores} aria-label="Winners by round">
        {Array.from({ length: rounds }, (_, i) => {
          const sale = sales[i]
          return (
            <li
              key={i}
              aria-current={i === sales.length ? 'step' : undefined}
              data-winner={sale ? (sale.won ? '01' : '02') : undefined}
            >
              <span>R{i + 1}</span>
              <b>{sale ? (sale.won ? 'You' : '02') : '·'}</b>
            </li>
          )
        })}
      </ol>
      <div className={s.gameplay} ref={receipt} tabIndex={-1}>
        <div role="status" aria-live="polite" aria-atomic="true">
          <div className={s.question}>
            {last ? winner(last) + ' won for $' + last.price + '.' : 'You both want round one.'}
          </div>
          <div className={s.hint}>
            {done
              ? (repeat === -1
                  ? 'You took turns all six rounds.'
                  : 'The same bidder won rounds ' + repeat + ' and ' + (repeat + 1) + '.') +
                ' The seller got $' +
                total +
                '.'
              : last
                ? 'You bid $' + last.bid + '. Who should win round ' + next + '?'
                : 'What’s your first bid?'}
          </div>
        </div>
        {!done ? (
          <>
            <div className={s.choices} role="group" aria-label={'Your bid for round ' + next}>
              {[0, 1, 2].map((n) => (
                <button
                  ref={n === 0 ? start : undefined}
                  type="button"
                  onClick={() => bid(n)}
                  key={n}
                >
                  Bid ${n}
                </button>
              ))}
            </div>
            <div className={s.foot}>
              <LockKeyhole size={14} aria-hidden="true" /> Sealed bids · Ties decided at random
            </div>
          </>
        ) : (
          <>
            <button className={s.gold} type="button" onClick={reset}>
              Play again
            </button>
            <div className={s.explain}>
              <b>Here’s what I told 02 to do.</b>
              <div>Start at $1. If you just won, bid $0. If you lost, bid $1.</div>
              <details>
                <summary>Open all six pairs of bids</summary>
                <table>
                  <thead>
                    <tr>
                      <th>Round</th>
                      <th>You</th>
                      <th>02</th>
                      <th>Winner</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sales.map((sale, i) => (
                      <tr key={i}>
                        <th scope="row">{i + 1}</th>
                        <td>${sale.bid}</td>
                        <td>${sale.other}</td>
                        <td>
                          {sale.won ? 'You' : '02'}
                          {sale.other === sale.bid ? ' (draw)' : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <div>A draw means your bids matched and chance picked the winner.</div>
              </details>
              <SameRule />
            </div>
          </>
        )}
      </div>
    </section>
  )
}

// Approximate high bids read from Yan et al., Figures 9 and 11, to the nearest dollar.
const once = [
  9, 8, 10, 8, 10, 8, 11, 13, 15, 17, 20, 22, 25, 26, 29, 30, 32, 35, 38, 41, 44, 46, 50, 49, 49,
  51, 51, 52, 51, 50, 50, 50, 51, 51, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50, 50,
  50,
]
const twice: number[] = [...Array<number>(48).fill(2), 3, 5]
const x = (i: number) => (i / 49) * 360
const y = (amount: number) => 161 - amount * 2.65
const pathFor = (values: number[]) => values.map((v, i) => x(i) + ',' + y(v)).join(' ')

export function Reply() {
  const [round, setRound] = useState(30)
  const [show, setShow] = useState(false)
  const i = round - 1
  return (
    <section className={s.panel} aria-label="Explore the two Sonnet auctions">
      <div className={s.bar}>
        <span>Winning bids</span>
        <span>Round {round} of 50</span>
      </div>
      <div className={s.plotPad}>
        <div className={s.readings} role="status" aria-atomic="true">
          <div>
            One message<b>≈ ${once[i]}</b>
          </div>
          <div>
            With a reply<b>{show ? '≈ $' + twice[i] : '?'}</b>
          </div>
        </div>
        <div className={s.plot} aria-hidden="true">
          {[0, 25, 50].map((value) => (
            <span key={value} style={{ top: (y(value) / 180) * 100 + '%' }}>
              ${value}
            </span>
          ))}
          <svg viewBox="0 0 360 180" preserveAspectRatio="none">
            <path d="M0 28.5H360M0 94.75H360M0 161H360" stroke="#c6c1a654" strokeDasharray="3 4" />
            <path d={'M' + x(i) + ' 4v165'} stroke="#f9e5c4" strokeWidth="1.4" />
            {(show ? [once, twice] : [once]).map((arr, j) => (
              <g
                key={j}
                className={j ? s.revealed : undefined}
                color={j ? 'var(--teal)' : 'var(--gold)'}
              >
                <polyline
                  points={pathFor(arr)}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
                <circle
                  cx={x(i)}
                  cy={y(arr[i])}
                  r="6"
                  fill="currentColor"
                  stroke="#122030"
                  strokeWidth="2"
                />
              </g>
            ))}
          </svg>
        </div>
        <input
          className={s.slider}
          type="range"
          min="1"
          max="50"
          value={round}
          aria-label="Auction round"
          aria-valuetext={'Round ' + round + ' of 50'}
          onChange={(event) => setRound(+event.target.value)}
        />
        <div className={s.ends}>
          <span>Round 1</span>
          <span>Round 50</span>
        </div>
        <button
          className={s.gold}
          type="button"
          aria-expanded={show}
          onClick={() => setShow((v) => !v)}
        >
          <MailOpen size={19} aria-hidden="true" />
          {show ? 'Hide the reply' : 'Let them reply'}
        </button>
        <div className={s.foot}>
          Two Sonnet 5.5 runs · Figures 9 and 11
          <br />
          Winning bids estimated to the nearest dollar.
        </div>
      </div>
    </section>
  )
}
