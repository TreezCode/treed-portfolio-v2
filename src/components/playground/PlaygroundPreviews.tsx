import type { CSSProperties } from 'react'
import Image from 'next/image'
import { DEFAULT_CONFIG } from './bench-config'
import styles from './previews.module.css'

const frameSizes =
  '(max-width: 760px) calc(100vw - 40px), (max-width: 1210px) 46vw, (max-width: 1552px) 24vw, 340px'

// The same off-center circle that visitors can edit in the instrument.
// Keep each layer on its own axis so the print unwinds on focus.
export function BenchPreview() {
  const { spread, symmetry, layers, twist, seed } = DEFAULT_CONFIG
  const offset = 145 + spread * 0.6
  const radius = 155 + spread * 0.6
  return (
    <svg className={styles.print} viewBox="-720 -480 1440 960" aria-hidden="true">
      <defs>
        <radialGradient id="bench-glint">
          <stop stopColor="#ffffdd" />
          <stop offset=".13" stopColor="#ffdc8a" />
          <stop offset=".24" stopColor="#ffb746" stopOpacity=".5" />
          <stop offset="1" stopColor="#ffa938" stopOpacity="0" />
        </radialGradient>
        <g id="bench-gem">
          <circle r="43" fill="url(#bench-glint)" />
          <path d="M0 -32Q2 -2 23 0Q2 2 0 32Q-2 2 -23 0Q-2 -2 0 -32Z" fill="#fff6da" />
        </g>
        <g id="bench-bloom" fill="none" stroke="currentColor">
          {Array.from({ length: symmetry }, (_, i) => (
            <circle key={i} cx={offset} r={radius} transform={`rotate(${(i * 360) / symmetry})`} />
          ))}
        </g>
      </defs>
      <g stroke="#78dddc" fill="none" opacity=".52">
        <circle r="426" strokeWidth="14" strokeDasharray="1 10.15" />
        <circle r="442" strokeDasharray="6 5.57" />
        <circle r="322" />
        <circle r="396" />
        <path d="M-690 0H690M0 -480V480" />
      </g>
      <g transform="rotate(-18)" stroke="#ffdb96" fill="none">
        <ellipse rx="757" ry="247" strokeWidth="1.5" opacity=".47" />
        <ellipse rx="755" ry="261" opacity=".34" />
        <circle r="408" opacity=".7" />
        <g fill="#ffcf80">
          <circle cx="567" cy="164" r="6" />
          <circle cx="-567" cy="-164" r="6" />
        </g>
      </g>
      <g className={styles.bloom}>
        {Array.from({ length: layers }, (_, i) => {
          const t = i / (layers - 1)
          const scale = 0.36 + t * 0.64
          return (
            <g key={i} transform={`rotate(${(seed % 360) - 8 + t * twist}) scale(${scale})`}>
              <g
                className={styles.ring}
                style={{ '--turn': `${(t - 0.5) * 92}deg` } as CSSProperties}
              >
                <use
                  href="#bench-bloom"
                  color={i % 2 ? '#89e9dd' : '#ffcf80'}
                  strokeWidth={3.2 / scale}
                  opacity={0.64 + t * 0.36}
                />
                {Array.from({ length: symmetry }, (_, n) => (
                  <g
                    key={n}
                    transform={`rotate(${(n * 360) / symmetry}) translate(${offset + radius} 0)`}
                  >
                    {i === layers - 1 ? (
                      <use href="#bench-gem" />
                    ) : (
                      <circle r={4.8 / scale} fill="#ffebbb" />
                    )}
                  </g>
                ))}
              </g>
            </g>
          )
        })}
      </g>
      <use href="#bench-gem" transform="scale(2.4)" />
      <use href="#bench-gem" x="-552" />
      <use href="#bench-gem" x="552" />
    </svg>
  )
}

export function KeeperPreview() {
  return (
    <span className={styles.keeper} aria-hidden="true">
      {['observatory', 'awake'].map((state) => (
        <Image
          key={state}
          src={`/portfolio/portal-keeper/${state}-starlight.webp`}
          alt=""
          width={960}
          height={641}
          sizes={frameSizes}
          loading="eager"
        />
      ))}
    </span>
  )
}

// Place each full still at a different depth around the sphere. The same
// twelve tiles travel to their catalog positions as the globe unfolds.
const positions = [
  [58, 21, 19],
  [81, 44, 12],
  [62, 81, 12],
  [18, 59, 13],
  [31, 31, 16],
  [67, 52, 23],
  [52, 69, 10],
  [76, 71, 9],
  [33, 76, 14],
  [41, 51, 22],
  [43, 14, 10],
  [24, 46, 8],
]

export function AtlasPreview() {
  return (
    <span className={styles.atlas} aria-hidden="true">
      <svg viewBox="-720 -480 1440 960" fill="none" stroke="#fcd689" className={styles.orbits}>
        <g transform="rotate(19)" strokeWidth="1.8">
          <circle r="422" strokeDasharray="3 8.05" strokeWidth="5" opacity=".62" />
          <circle r="410" />
          <circle r="390" opacity=".4" />
          <ellipse ry="410" rx="206" opacity=".44" />
          <ellipse ry="410" rx="354" opacity=".44" />
          <ellipse ry="110" rx="410" opacity=".58" />
          <ellipse ry="85" rx="330" cy="224" opacity=".47" />
          <ellipse ry="85" rx="330" cy="-224" opacity=".47" />
        </g>
        <g transform="rotate(-18)">
          <ellipse rx="654" ry="158" strokeWidth="2.3" />
          <ellipse rx="675" ry="169" opacity=".65" />
          <circle cx="654" r="10" fill="#fff6de" />
          <circle cx="-632" cy="41" r="5" fill="#fff6de" />
        </g>
      </svg>
      {positions.map(([x, y, width], i) => {
        const col = i % 4
        const row = Math.floor(i / 4)
        return (
          <span
            key={i}
            className={styles.still}
            style={
              {
                '--tx': `${x - (23 + col * 18)}cqi`,
                '--ty': `${(y - (28 + row * 22)) / 1.5}cqi`,
                '--depth': width / 17,
                '--order': width,
                '--delay': `${(row + col) * 22}ms`,
                backgroundPosition: `${(col * 100) / 3}% ${row * 50}%`,
              } as CSSProperties
            }
          />
        )
      })}
    </span>
  )
}
