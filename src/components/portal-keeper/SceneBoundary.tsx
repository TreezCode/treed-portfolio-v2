import { Component, useState, useEffect, useRef } from 'react'

// Probe once before attempting to create a renderer. Each mounted scene also
// handles a lost context so the puzzle survives a GPU reset.
let available = false
export function useWebGL(onFailure: () => void) {
  const [supported, setSupported] = useState(available)
  useEffect(() => {
    if (available) return
    const frame = requestAnimationFrame(() => {
      const probe = document.createElement('canvas')
      probe.width = probe.height = 1
      try {
        const context = probe.getContext('webgl2', {
          antialias: true,
          alpha: false,
          powerPreference: 'low-power',
        })
        if (!context) {
          onFailure()
          return
        }
        context.getExtension('WEBGL_lose_context')?.loseContext()
        available = true
        setSupported(true)
      } catch {
        onFailure()
      }
    })
    return () => cancelAnimationFrame(frame)
  }, [onFailure])

  // WebKit can keep displaying a transparent layer after the drawing buffer
  // resizes, even when WebGL reports valid pixels. Recreate only the renderer
  // after its measured box settles. The board uses svh, so mobile browser
  // chrome sliding in and out does not cause a stream of new contexts.
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [canvasKey, setCanvasKey] = useState(0)
  useEffect(() => {
    const box = canvasRef.current?.parentElement
    if (!supported || !box || navigator.vendor !== 'Apple Computer, Inc.') return
    let initial = true
    let timer: number
    const observer = new ResizeObserver(() => {
      if (initial) {
        initial = false
        return
      }
      window.clearTimeout(timer)
      timer = window.setTimeout(() => setCanvasKey((key) => key + 1), 180)
    })
    observer.observe(box)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [supported, canvasKey])
  return { supported, canvasRef, canvasKey }
}

export class SceneBoundary extends Component<
  { children: React.ReactNode; onFailure: () => void },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  componentDidCatch() {
    this.props.onFailure()
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}
