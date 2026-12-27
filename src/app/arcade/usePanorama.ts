import { useLayoutEffect, useRef, useState, useCallback } from 'react'

// Physical order along the painting. The window is a stop of its own.
export const windowSeat = 2
export const gameAt = (stop: number) =>
  stop === windowSeat ? null : stop < windowSeat ? stop : stop - 1
export const stopAt = (game: number) => (game < windowSeat ? game : game + 1)

export function usePanorama(ready: boolean, still: boolean, landing = windowSeat) {
  const port = useRef<HTMLDivElement>(null)
  const target = useRef<number | null>(null)
  const positions = useRef<number[]>([])
  const [stop, select] = useState(windowSeat)
  const [portrait, setPortrait] = useState(false)
  const current = useRef(windowSeat)

  const [panning, setPanning] = useState(false)
  const visit = useCallback(
    (next: number, instant = false) => {
      const view = port.current
      const left = positions.current[next]
      if (!view || left == null) return
      const animate = !instant && !still && Math.abs(view.scrollLeft - left) > 2
      target.current = animate ? next : null
      setPanning(animate)
      if (!animate) {
        current.current = next
        select(next)
      }
      view.scrollTo({ left, behavior: animate ? 'smooth' : 'instant' })
    },
    [still]
  )

  const lastArrival = useRef(-1)
  useLayoutEffect(() => {
    const view = port.current
    if (!view || !ready) return
    const markers = Array.from(view.querySelectorAll<HTMLElement>('[data-stop]')).sort(
      (a, b) => Number(a.dataset.stop) - Number(b.dataset.stop)
    )
    const newArrival = lastArrival.current !== landing
    lastArrival.current = landing
    if (newArrival) {
      current.current = landing
    }
    let viewport = 0
    let floor = 0
    function measure() {
      if (!view) return
      viewport = view.clientWidth
      floor = view.scrollWidth
      const max = floor - viewport
      const narrow = max > 2
      select(current.current)
      setPortrait(narrow)
      target.current = null
      setPanning(false)
      if (!narrow) {
        positions.current = []
        return
      }
      // Do not sample transformed rectangles during the doorway push.
      positions.current = markers.map((marker) =>
        Math.max(
          0,
          Math.min(max, marker.offsetLeft + marker.offsetWidth / 2 - view.clientWidth / 2)
        )
      )
      view.scrollLeft = positions.current[current.current]
    }
    function follow() {
      if (!view || !positions.current.length) return
      // A resize may re-snap natively before the observer reads the new
      // geometry. Never choose a different stop from the old coordinates.
      if (view.clientWidth !== viewport || view.scrollWidth !== floor) return
      const x = view.scrollLeft
      if (target.current !== null) {
        if (Math.abs(x - positions.current[target.current]) > 2) return
        target.current = null
      }
      let near = 0
      positions.current.forEach((left, i) => {
        if (Math.abs(left - x) < Math.abs(positions.current[near] - x)) near = i
      })
      const moving = Math.abs(positions.current[near] - x) > 2
      setPanning(moving)
      if (!moving) {
        current.current = near
        select(near)
      }
    }
    const release = () => {
      target.current = null
    }
    const settle = () => {
      if (
        target.current !== null &&
        Math.abs(view.scrollLeft - positions.current[target.current]) > 2
      )
        return
      release()
      follow()
    }
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(view)
    resize.observe(view.firstElementChild!)
    view.addEventListener('scroll', follow, { passive: true })
    view.addEventListener('scrollend', settle)
    view.addEventListener('pointerdown', release, { passive: true })
    view.addEventListener('wheel', release, { passive: true })
    return () => {
      resize.disconnect()
      view.removeEventListener('scroll', follow)
      view.removeEventListener('scrollend', settle)
      view.removeEventListener('pointerdown', release)
      view.removeEventListener('wheel', release)
    }
  }, [ready, still, landing])

  return { port, stop, portrait, visit, panning }
}
