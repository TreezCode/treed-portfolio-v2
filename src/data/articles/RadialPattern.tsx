'use client'

import Link from 'next/link'
import { ArrowRight, Download } from 'lucide-react'
import { useState } from 'react'
import { DEFAULT_CONFIG, PALETTES, configToHash } from '@/components/playground/bench-config'
import { buildPosterSvg } from '@/components/playground/bench-poster'
import styles from './RadialPattern.module.css'

const palette = PALETTES.lichen
const layers = DEFAULT_CONFIG.layers
// Same Bloom construction as the Bench's SVG export, drawn with legible strokes at article size.
const spread = DEFAULT_CONFIG.spread / 100
const offset = 145 + spread * 60
const radius = 155 + spread * 60
const phase = (DEFAULT_CONFIG.seed % 360) - 8

function Ring({ count, tips = false }: { count: number; tips?: boolean }) {
  return Array.from({ length: count }, (_, i) => (
    <g key={i} transform={`rotate(${(360 * i) / count})`}>
      <circle
        cx={offset}
        r={radius}
        fill="none"
        stroke={palette.line}
        vectorEffect="non-scaling-stroke"
      />
      {tips && <circle cx={offset + radius} r={6} fill={palette.node} />}
    </g>
  ))
}

export default function RadialPattern() {
  const [symmetry, setSymmetry] = useState(DEFAULT_CONFIG.symmetry)
  const [twist, setTwist] = useState(DEFAULT_CONFIG.twist)
  const recipe = { ...DEFAULT_CONFIG, palette: 'lichen' as const, symmetry, twist }
  const angle = Number((360 / symmetry).toFixed(1))
  const step = `${360 % symmetry ? '≈ ' : ''}${angle}°`

  return (
    <figure className={styles.figure} id="bloom" aria-label="Build a radial pattern">
      <div className={styles.art} aria-hidden="true">
        <div>
          <svg viewBox="-435 -435 870 870">
            <g transform={`rotate(${phase})`}>
              <circle
                r={offset}
                fill="none"
                stroke={palette.secondary}
                strokeDasharray="14 18"
                strokeWidth="5"
              />
              <Ring count={1} />
              <path d={`M0 0 H${offset}`} stroke={palette.secondary} strokeWidth="6" />
              <circle cx={offset} r="14" fill={palette.secondary} />
              <circle r="18" fill={palette.node} />
            </g>
          </svg>
          One circle
        </div>
        <div>
          <svg viewBox="-435 -435 870 870">
            <g transform={`rotate(${phase})`}>
              <Ring count={symmetry} />
              <circle r="18" fill={palette.node} />
            </g>
          </svg>
          {symmetry} circles, {step} apart
        </div>
        <div className={styles.bloom}>
          <svg viewBox="-465 -465 930 930">
            <circle r={440} fill="none" stroke={palette.line} opacity=".2" strokeWidth="2" />
            {Array.from({ length: layers }, (_, layer) => {
              const progress = layer / (layers - 1)
              return (
                <g
                  key={layer}
                  transform={`rotate(${phase + twist * progress}) scale(${0.36 + 0.64 * progress})`}
                  opacity={0.28 + 0.48 * progress}
                >
                  <Ring count={symmetry} tips={layer === layers - 1} />
                </g>
              )
            })}
            <circle r={36} fill="none" stroke={palette.line} strokeWidth="2" />
            <circle r={6} fill={palette.node} />
          </svg>
          {layers} layers, {layers * symmetry} circles
        </div>
      </div>
      <noscript>
        <p>Here’s the sixfold print with 18° of twist. Turn on JavaScript to adjust it.</p>
      </noscript>
      <div className={styles.controls}>
        <div>
          <label htmlFor="bloom-symmetry">
            Symmetry <span aria-hidden="true">{symmetry}-fold</span>
          </label>
          <input
            id="bloom-symmetry"
            type="range"
            min={3}
            max={12}
            value={symmetry}
            aria-valuetext={`${symmetry} circles per ring`}
            onChange={(event) => setSymmetry(event.target.valueAsNumber)}
          />
        </div>
        <div>
          <label htmlFor="bloom-twist">
            Twist <span aria-hidden="true">{twist}°</span>
          </label>
          <input
            id="bloom-twist"
            type="range"
            min={-90}
            max={90}
            step={3}
            value={twist}
            aria-valuetext={`${twist} degrees`}
            onChange={(event) => setTwist(event.target.valueAsNumber)}
          />
        </div>
      </div>
      <div className={styles.actions}>
        <a
          href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(buildPosterSvg(recipe))}`}
          download={`bloom-${symmetry}-fold-${twist}deg.svg`}
        >
          Save SVG print <Download aria-hidden="true" size={17} />
        </a>
        <Link href={`/playground/geometry-bench${configToHash(recipe)}`} prefetch={false}>
          Open in Geometry Bench <ArrowRight aria-hidden="true" size={17} />
        </Link>
      </div>
      <figcaption className="sr-only">
        One off-center circle repeats {symmetry} times per ring, {step} apart. The flower has{' '}
        {layers} layers with {twist}° of twist from the first to the last.
      </figcaption>
    </figure>
  )
}
