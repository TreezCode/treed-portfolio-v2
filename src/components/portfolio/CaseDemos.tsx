'use client'

import { useRef, useState } from 'react'
import { Check, LockKeyhole, ArrowRight, Users, FileImage } from 'lucide-react'
import styles from './proof.module.css'

const sharingModes = [
  {
    id: 'profile',
    label: 'Shared profile',
    title: 'Everyone in Sam’s circle can see the interest.',
    body: 'Sam chose to share a love of stargazing. The circle can use that clue without sharing any gift ideas.',
    audience: 'You and the circle',
    people: ['You', 'Chosen circle', 'Adult recipient'],
    visible: [true, true, true],
  },
  {
    id: 'idea',
    label: 'Private idea',
    title: 'Only you can see the telescope.',
    body: 'You can save a gift idea privately before you decide who to invite. Even friends in Sam’s circle can’t see it.',
    audience: 'Only you',
    people: ['You', 'Chosen circle', 'Adult recipient'],
    visible: [true, false, false],
  },
  {
    id: 'plan',
    label: 'Gift plan',
    title: 'The surprise stays secret.',
    body: 'Only you and the people who accepted your invitation can see this plan. Your private notes stay yours.',
    audience: 'You and a friend',
    people: ['You', 'Accepted collaborators', 'Adult recipient'],
    visible: [true, true, false],
  },
] as const

function Stargazing({ art }: { art: 'sky' | 'scope' | 'lock' }) {
  return (
    <svg
      viewBox="0 0 104 66"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path
        stroke="#efd3ff"
        d="M20 8v9m-4.5-4.5h9M90 40v6m-3-3h6M10 44h.4M79 56h.5M58 6h.5M35 52h.3"
      />
      {art === 'sky' && (
        <>
          <path d="M9 56L27 42L38 49L61 31L79 47L88 43L98 56Z" fill="#28414e" />
          <path d="M51 8a12 12 0 1 0 7 18A13 13 0 0 1 51 8Z" fill="#ffcf80" />
          <path strokeWidth=".85" d="M67 12L77 21L90 13" />
          {[67, 77, 90].map((cx, i) => (
            <circle key={cx} cx={cx} cy={[12, 21, 13][i]} r={1.4} fill="currentColor" />
          ))}
        </>
      )}
      {art === 'scope' && (
        <>
          <path d="M50 36L36 61M50 35L67 61M50 35V61M30 35L22 38L24 43L33 40M41 29L30 33L34 42L46 37" />
          <path d="M37 26L73 10L81 28L45 44Z" fill="#53406e" />
          <path d="M43 24L51 41M67 13L75 30M73 10L77 8L85 26L81 28" />
        </>
      )}
      {art === 'lock' && (
        <>
          <path d="M42 29V23a9 9 0 0 1 18 0v6" />
          <rect x="35" y="29" width="32" height="24" rx="6" fill="#2d2644" />
          <path d="M51 40V45" />
        </>
      )}
    </svg>
  )
}

export function SharingExample() {
  const [selected, setSelected] = useState(0)
  const comparison = useRef<HTMLDivElement>(null)
  const mode = sharingModes[selected]
  return (
    <section
      className={`case-demo sharing-demo ${styles.sharing}`}
      id="interactive-example"
      aria-labelledby="sharing-example-title"
    >
      <div className="case-demo-heading">
        <h2 id="sharing-example-title">Can Sam see the gift?</h2>
        <p>Sam shared a love of stargazing. You and a friend are planning a surprise.</p>
      </div>
      <div className="case-demo-controls" role="group" aria-label="Choose a sharing example">
        {sharingModes.map((item, index) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={selected === index}
            aria-controls="sharing-result"
            onClick={() => {
              setSelected(index)
              // When a visitor taps just as the choices come into view, the
              // result can still be below the fold. Keep the buttons in reach.
              const result = comparison.current
              if (result && result.getBoundingClientRect().bottom > innerHeight) {
                result.scrollIntoView({ block: 'nearest', behavior: 'instant' })
              }
            }}
          >
            {item.id === 'profile' ? 'Profile' : item.label}
          </button>
        ))}
      </div>
      <div className="sharing-stage" id="sharing-result" aria-live="polite" aria-atomic="true">
        <div ref={comparison} className={styles.comparison}>
          <div>
            <span>{mode.audience}</span>
            <Stargazing
              key={selected === 0 ? 'sky' : 'scope'}
              art={selected === 0 ? 'sky' : 'scope'}
            />
            <b>{selected === 0 ? 'Stargazing' : 'A telescope'}</b>
          </div>
          <div>
            <span>Sam’s view</span>
            <Stargazing
              key={selected === 0 ? 'sky' : 'lock'}
              art={selected === 0 ? 'sky' : 'lock'}
            />
            <b>{selected === 0 ? 'Stargazing' : 'Gift hidden'}</b>
          </div>
        </div>
        <ul className="sharing-people" aria-label={mode.label}>
          {mode.people.map((person, i) => (
            <li key={person} data-visible={mode.visible[i]}>
              <span>
                {i === 0 ? (
                  <Users size={18} />
                ) : mode.visible[i] ? (
                  <Check size={18} />
                ) : (
                  <LockKeyhole size={18} />
                )}
                {person}
              </span>
              <strong>{mode.visible[i] ? 'Can see it' : 'Private'}</strong>
            </li>
          ))}
        </ul>
        <div className="sharing-explanation">
          <h3>{mode.title}</h3>
          <p>{mode.body}</p>
        </div>
      </div>
      <noscript>
        <p className="case-demo-note">
          Private ideas are creator-only. Shared gift plans include accepted collaborators, exclude
          the recipient, and keep private notes with their author.
        </p>
      </noscript>
    </section>
  )
}

export function RoofRecord() {
  const [outside, setOutside] = useState(false)
  return (
    <div className={styles.roof}>
      <small>Crestone, Colorado</small>
      <h3>Where did the bathroom air go?</h3>
      <svg
        viewBox="0 0 340 137"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M16 81L170 19L324 81V134H16Z" fill="#071b21" />
        <path d="M25 80H315M44 82V130M296 82V130" stroke="#52706e" strokeWidth="1.4" />
        <path d="M10 82L170 17L330 82" stroke={outside ? '#df785c' : '#9eafae'} strokeWidth="8" />
        <path d="M10 77L170 12L330 77" stroke={outside ? '#fbae8f' : '#dde5df'} strokeWidth="1.8" />
        <path d="M98 80V59M118 80V59M93 82H123" stroke="#84a69d" strokeWidth="3" />
        <path
          d="M66 118C82 118 108 111 108 87V64"
          stroke="#ffcc85"
          strokeWidth="2"
          strokeDasharray="3 5"
        />
        <g
          className={styles.stream}
          key={String(outside)}
          stroke={outside ? '#b4f7de' : '#ffcc85'}
          strokeWidth="2.5"
        >
          {outside ? (
            <>
              <path d="M98 59V24H118V59M94 24H122" stroke="#84a69d" />
              <path d="M108 65V22Q108 9 79 9H63M71 3L63 9L71 15" />
            </>
          ) : (
            <>
              <path d="M108 64Q114 49 155 57T159 70M164 62L159 70L168 73" />
              <path d="M128 47Q152 36 184 47" strokeDasharray="3 6" opacity=".6" />
            </>
          )}
        </g>
        <g fontSize="12" fill="#e7e9dc">
          <text x="131" y="106">
            Bathroom fan
          </text>
          <text x={outside ? 8 : 190} y={outside ? 27 : 69} fill={outside ? '#b4f7de' : '#ffcc85'}>
            {outside ? 'Outdoors' : 'Trapped air'}
          </text>
        </g>
      </svg>
      <div className="case-demo-controls" role="group" aria-label="Trace the exhaust path">
        {[false, true].map((after) => (
          <button
            type="button"
            key={String(after)}
            onClick={() => setOutside(after)}
            aria-pressed={after === outside}
            aria-controls="roof-result"
          >
            {after ? 'After the fix' : 'Before the fix'}
          </button>
        ))}
      </div>
      <p role="status" id="roof-result">
        {outside
          ? 'Ascension routed the bathroom exhaust outdoors before installing the barn-red standing-seam roof.'
          : 'Bathroom fans vented into the spaces between the rafters. Warm, damp air collected under the old roof.'}
      </p>
    </div>
  )
}

function filenamePart(value: string, separator: string) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, separator)
    .replace(/^[-_]+|[-_]+$/g, '')
}

export function FilenameExample() {
  const [sku, setSku] = useState('Studio Lamp 08')
  const [view, setView] = useState('Front view')
  const [separator, setSeparator] = useState('-')
  const stem = [filenamePart(sku, separator), filenamePart(view, separator)]
    .filter(Boolean)
    .join(separator)
  const filename = stem ? `${stem}.jpg` : 'Add a product name or view'
  return (
    <section
      className="case-demo filename-demo"
      id="interactive-example"
      aria-labelledby="filename-example-title"
    >
      <div className="case-demo-heading">
        <h2 id="filename-example-title">A name you can predict.</h2>
        <p>Try a small, local example of the product-and-view naming pattern.</p>
      </div>
      <div className="filename-controls">
        <label>
          Product or SKU
          <input
            value={sku}
            maxLength={48}
            onChange={(e) => setSku(e.target.value)}
            autoComplete="off"
          />
        </label>
        <label>
          Image view
          <select value={view} onChange={(e) => setView(e.target.value)}>
            <option>Front view</option>
            <option>Side detail</option>
            <option>In the room</option>
          </select>
        </label>
        <label>
          Separator
          <select value={separator} onChange={(e) => setSeparator(e.target.value)}>
            <option value="-">Hyphen</option>
            <option value="_">Underscore</option>
          </select>
        </label>
      </div>
      <div className="filename-result">
        <span>
          <FileImage size={24} /> DSC_0042.JPG
        </span>
        <ArrowRight aria-hidden="true" />
        <output aria-live="polite">{filename}</output>
      </div>
      <p className="case-demo-note">
        This interactive example previews text only. Your files stay on your device. The full
        Renamerly app handles templates, previews and batch exports.
      </p>
    </section>
  )
}
