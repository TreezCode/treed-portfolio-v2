import { Component, useState, useEffect } from 'react'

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
  return supported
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
