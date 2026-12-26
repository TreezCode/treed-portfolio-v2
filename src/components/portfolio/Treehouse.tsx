'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Pause, Play, Sparkles } from 'lucide-react'
import ArcadeLink from './ArcadeLink'
import { mountFireflies } from './fireflies'
import styles from './home.module.css'

export default function Treehouse({ arcade = false }: { arcade?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const field = useRef<ReturnType<typeof mountFireflies>>(null)
  const [gathered, setGathered] = useState(false)
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    const element = canvas.current
    if (!element) return
    const session = mountFireflies(element)
    field.current = session
    if (session) element.parentElement?.setAttribute('data-ready', '')
    return () => {
      session?.destroy()
      element.parentElement?.removeAttribute('data-ready')
    }
  }, [])

  useEffect(() => {
    field.current?.update(gathered, paused)
  }, [gathered, paused])

  return (
    <div
      className={styles.world}
      data-island={arcade || undefined}
      data-paused={paused || undefined}
      data-gathered={gathered || undefined}
    >
      <link
        rel="preload"
        as="image"
        type="image/avif"
        media="(max-width: 600px)"
        fetchPriority="high"
        href="/portfolio/treehouse-small.avif"
      />
      <picture>
        <source
          media="(max-width: 600px)"
          srcSet="/portfolio/treehouse-small.avif"
          type="image/avif"
        />
        <source media="(max-width: 600px)" srcSet="/portfolio/treehouse-small.webp" />
        <source srcSet="/portfolio/treehouse.avif" type="image/avif" />
        {/* Both pre-encoded sizes retain the full illustrated sky. */}
        <img
          src="/portfolio/treehouse.webp"
          alt="A candlelit workshop in a giant tree on a floating island, with a waterfall spilling into the night sky."
          width={1254}
          height={1254}
          fetchPriority="high"
          draggable={false}
        />
      </picture>
      <canvas ref={canvas} aria-hidden="true" />
      {arcade && (
        <ArcadeLink className={styles.door} label="Step inside Treehouse Arcade">
          <span>
            Step inside <ArrowUpRight size={15} />
          </span>
        </ArcadeLink>
      )}
      <div className={styles.lights}>
        <button type="button" onClick={() => setGathered(!gathered)}>
          <Sparkles size={16} aria-hidden="true" />
          {gathered ? 'Release fireflies' : 'Gather fireflies'}
        </button>
        <button
          type="button"
          aria-label={paused ? 'Resume fireflies' : 'Pause fireflies'}
          title={paused ? 'Resume fireflies' : 'Pause fireflies'}
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={14} /> : <Pause size={14} />}
        </button>
      </div>
      <span role="status" className="sr-only">
        {gathered ? 'The fireflies form a flower of six overlapping circles.' : ''}
      </span>
      {gathered && (
        <Link className={styles.pattern} href="/articles/radial-symmetry">
          How symmetry works <ArrowUpRight size={16} />
        </Link>
      )}
    </div>
  )
}
