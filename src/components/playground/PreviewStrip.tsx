'use client'

import { useEffect, useRef, type ReactNode } from 'react'

// On touch screens, briefly demonstrate each transformation as it comes into
// view. Keep the links native and let a single tap open the destination.
export default function PreviewStrip({ children }: { children: ReactNode }) {
  const strip = useRef<HTMLElement>(null)
  useEffect(() => {
    if (
      !strip.current ||
      !window.matchMedia('(hover: none) and (prefers-reduced-motion: no-preference)').matches
    )
      return
    const timers = new Map<Element, number>()
    const observer = new IntersectionObserver(
      (items) => {
        for (const { target, intersectionRatio } of items) {
          if (intersectionRatio < 0.72) continue
          observer.unobserve(target)
          target.setAttribute('data-playing', '')
          timers.set(
            target,
            window.setTimeout(() => target.removeAttribute('data-playing'), 2000)
          )
        }
      },
      { threshold: 0.72 }
    )
    strip.current.querySelectorAll('.playground-preview').forEach((item) => observer.observe(item))
    return () => {
      observer.disconnect()
      timers.forEach((timer, node) => {
        window.clearTimeout(timer)
        node.removeAttribute('data-playing')
      })
    }
  }, [])

  return (
    <section
      ref={strip}
      className="playground-experiences folio-container"
      aria-label="Choose an experience"
    >
      {children}
    </section>
  )
}
