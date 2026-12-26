'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import styles from './AtlasInvitation.module.css'

// The same twelve icosahedron vertices as Still Atlas. Tilt one face toward
// the reader. The CSS projection works in hundredths of the invitation width.
const prints = Array.from({ length: 12 }, (_, i) => {
  const lon = (i % 5) * 72 + (i >= 5 ? 36 : 0) + 5
  const rad = Math.PI / 180
  const lat = (i < 10 ? Math.atan(0.5) : Math.PI / 2) * (i < 5 || i === 10 ? 1 : -1)
  const a = 28 * Math.cos(lat) * Math.sin(lon * rad)
  const b = 28 * Math.sin(lat)
  const c = 28 * Math.cos(lat) * Math.cos(lon * rad)
  const tilt = 23 * rad
  const roll = -18 * rad
  const y = b * Math.cos(tilt) - c * Math.sin(tilt)
  const z = b * Math.sin(tilt) + c * Math.cos(tilt)
  const col = i % 4
  const row = Math.floor(i / 4)
  return {
    '--x': (a * Math.cos(roll) - y * Math.sin(roll)).toFixed(3),
    '--y': (a * Math.sin(roll) + y * Math.cos(roll)).toFixed(3),
    '--z': z.toFixed(3),
    '--twist': `${((i * 7) % 11) - 5}deg`,
    '--row-x': `${(col - 1.5) * 22 + (row === 1 ? 2 : -2)}cqi`,
    '--row-y': `${(row - 1) * 17}cqi`,
    '--delay': `${i * 12}ms`,
    backgroundPosition: `${(col * 100) / 3}% ${row * 50}%`,
  } as CSSProperties
})

export default function AtlasInvitation() {
  const atlas = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const link = atlas.current
    if (!link) return
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const entry = new IntersectionObserver(
      ([item]) => {
        if (item.intersectionRatio < 0.28 && !reduced.matches) {
          link.dataset.rows = ''
        } else {
          link.removeAttribute('data-rows')
          entry.disconnect()
        }
      },
      { threshold: 0.28 }
    )
    entry.observe(link)

    const reset = () => {
      link.style.removeProperty('--yaw')
      link.style.removeProperty('--pitch')
    }
    const turn = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse' || reduced.matches) return
      const box = link.getBoundingClientRect()
      link.style.setProperty('--yaw', `${((event.clientX - box.left) / box.width - 0.5) * 78}deg`)
      link.style.setProperty('--pitch', `${(0.5 - (event.clientY - box.top) / box.height) * 44}deg`)
    }
    link.addEventListener('pointermove', turn)
    link.addEventListener('pointerleave', reset)
    reduced.addEventListener('change', reset)
    return () => {
      entry.disconnect()
      link.removeEventListener('pointermove', turn)
      link.removeEventListener('pointerleave', reset)
      reduced.removeEventListener('change', reset)
    }
  }, [])

  return (
    <a href="/playground/still-atlas" ref={atlas} className={styles.invitation}>
      <span className={styles.sky} aria-hidden="true">
        <svg viewBox="-500 -380 1000 760" fill="none" stroke="currentColor">
          <g transform="rotate(18)">
            <circle r="316" strokeWidth="1.5" />
            <circle r="329" strokeWidth="6" strokeDasharray="1 8" opacity=".7" />
            <g opacity=".48">
              <ellipse rx="152" ry="316" />
              <ellipse rx="274" ry="316" />
              <ellipse rx="316" ry="96" />
              <ellipse rx="259" ry="79" cy="172" />
              <ellipse rx="259" ry="79" cy="-172" />
            </g>
          </g>
          <g transform="rotate(-18)">
            <ellipse rx="495" ry="103" strokeWidth="1.5" />
            <ellipse rx="478" ry="94" opacity=".6" />
            <circle r="6" cx="-495" fill="currentColor" />
            <circle r="4" cx="477" fill="currentColor" />
          </g>
          <path d="M128 176q1 22 15 24-14 2-15 24-1-22-15-24 14-2 15-24Z" fill="currentColor" />
        </svg>
        <span className={styles.globe}>
          {prints.map((print, i) => (
            <span className={styles.print} key={i} style={print} />
          ))}
        </span>
      </span>
      <span className={styles.caption}>
        Open Still Atlas <ArrowUpRight aria-hidden="true" size={18} />
      </span>
    </a>
  )
}
