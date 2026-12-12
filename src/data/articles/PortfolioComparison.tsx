'use client'

import { useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import { ArrowUpRight, ChevronsLeftRight, ChevronDown } from 'lucide-react'
import styles from './redesign.module.css'

const views = [
  {
    id: 'home',
    label: 'Home',
    href: '/',
    caption:
      'The headline stayed. A wall of project thumbnails gave way to a workshop in the trees.',
    before: 'A lime and white headline beside a tilted grid of projects.',
    after: 'The same words in cream and gold next to a moonlit treehouse.',
  },
  {
    id: 'playground',
    label: 'Playground',
    href: '/playground',
    caption:
      'All three previews now show the new artwork you’ll see when you open each experiment.',
    before: 'Three dark green previews of a drawing tool, a light puzzle and a gallery.',
    after: 'A luminous flower, an observatory and a sphere of artwork in a blue night sky.',
  },
  {
    id: 'atlas',
    label: 'Still Atlas',
    href: '/playground/still-atlas',
    caption: 'The same twelve images orbit in a sky of their own. Look closely at the logo, too.',
    before: 'A green logo and a sphere of pictures on charcoal.',
    after: 'A gold logo, a star chart and luminous orbits behind the sphere.',
  },
  {
    id: 'bench',
    label: 'Geometry Bench',
    href: '/playground/geometry-bench',
    caption:
      'Starlight became the first palette. You can still draw with the original green in Lichen.',
    before: 'A fine green flower on a flat black drawing surface.',
    after: 'A glowing blue and gold flower with 3D view, print controls and four palettes.',
  },
  {
    id: 'keeper',
    label: 'Portal Keeper',
    href: '/play/portal-keeper',
    caption: 'Light from the puzzle now spills across the little observatory and its brass rim.',
    before: 'A dark green tabletop holds two mirrors, a lens and a door.',
    after: 'A brass-edged observatory floats among stars with light reflecting off its surface.',
  },
]

const root = '/portfolio/2026/articles/portfolio-redesign-with-astra'
const phone = '(max-width: 600px)'
function watchSize(update: () => void) {
  const media = window.matchMedia(phone)
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

export function PortfolioComparison() {
  const [view, setView] = useState(views[0])
  const small = useSyncExternalStore(
    watchSize,
    () => window.matchMedia(phone).matches,
    () => false
  )
  // A cut through the single column of text on a phone obscures both headlines.
  const [position, setSplit] = useState<number>()
  const split = position ?? (small ? 0 : 46)
  const dragStart = useRef(split)
  const before = root + '/' + view.id + '-before'
  const after = root + '/' + view.id + '-after'
  return (
    <figure className={styles.compare} aria-label="Portfolio before and after">
      <div className={styles.toolbar}>
        <div className={styles.pages} role="group" aria-label="Choose a page to compare">
          {views.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={item === view}
              onClick={() => setView(item)}
            >
              {item.label}
            </button>
          ))}
        </div>
        <label className={styles.picker}>
          <select
            aria-label="Choose a page to compare"
            value={view.id}
            onChange={(event) => setView(views.find((item) => item.id === event.target.value)!)}
          >
            {views.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </label>
        <div className={styles.mode} role="group" aria-label="Comparison view">
          <button type="button" aria-pressed={split === 100} onClick={() => setSplit(100)}>
            Before
          </button>
          <button
            type="button"
            aria-pressed={split > 0 && split < 100}
            onClick={() => setSplit(50)}
          >
            Split
          </button>
          <button type="button" aria-pressed={split === 0} onClick={() => setSplit(0)}>
            After
          </button>
        </div>
      </div>
      <div className={styles.frame}>
        <picture key={before}>
          <source media={phone} srcSet={before + '-phone.webp'} />
          {/* Both viewport sizes are captures of the actual pages, with different compositions. */}
          <img
            src={before + '-desktop.webp'}
            alt={'Before. ' + view.before}
            width="1440"
            height="900"
            draggable={false}
          />
        </picture>
        <picture key={after} style={{ clipPath: 'inset(0 0 0 ' + split + '%)' }}>
          <source media={phone} srcSet={after + '-phone.webp'} />
          <img
            src={after + '-desktop.webp'}
            alt={'After. ' + view.after}
            width="1440"
            height="900"
            draggable={false}
          />
        </picture>
        <input
          type="range"
          aria-label={'Compare ' + view.label + ' before and after'}
          aria-valuetext={split + '% before, ' + (100 - split) + '% after'}
          min="0"
          max="100"
          value={split}
          onPointerDown={() => {
            dragStart.current = split
          }}
          onPointerCancel={() => setSplit(dragStart.current)}
          onChange={(event) => setSplit(event.target.valueAsNumber)}
        />
        <span className={styles.seam} aria-hidden="true" style={{ left: split + '%' }}>
          <ChevronsLeftRight size={24} />
        </span>
      </div>
      <figcaption>
        <span aria-live="polite">{view.caption}</span>
        <Link href={view.href}>
          Visit {view.label} <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </figcaption>
    </figure>
  )
}
