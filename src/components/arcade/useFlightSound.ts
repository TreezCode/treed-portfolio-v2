'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import '../../../experiences/arcade/audio.js'
import { useMixLevels, type MixChannel } from './SoundControls'
import { score, scenes } from './wickwingScore'

type FlightScene = keyof typeof scenes
type Options = { paused?: boolean; restart?: boolean; entrance?: string }
type Effects<S> = (
  c: AudioContext,
  effects: GainNode,
  ambience: GainNode
) => {
  play: (event: string, strength?: number) => void
  update?: (state: S) => void
  dispose: () => void
}
type Mixer<S> = {
  readonly enabled: boolean
  enable: (active: boolean) => void
  destroy: () => void
  setLevel: (name: MixChannel, value: number) => void
  play: (name: string, strength?: number) => void
  update: (state: S) => void
  setScene: (area: string, track: string, options: Options & { musicTrim: number }) => void
}
type Create = <S>(params: {
  tracks: typeof score
  makeEffects: Effects<S>
  report: (note: string) => void
  onChange: (enabled: boolean) => void
  effectsTrim: number
  ambienceTrim: number
  wind: boolean
}) => Mixer<S>

export function useFlightSound<S>(makeEffects: Effects<S>) {
  const { levels, setLevel } = useMixLevels()
  const [enabled, change] = useState(false)
  const [notice, report] = useState('')
  const device = useRef<Mixer<S> | null>(null)
  const current = useRef<{ name: FlightScene; paused: boolean }>({ name: 'title', paused: false })
  const scene = useCallback((name: FlightScene, options: Options = {}) => {
    current.current = { name, paused: !!options.paused }
    device.current?.setScene(name, scenes[name], {
      ...options,
      musicTrim: name === 'title' || name === 'complete' ? 1 : 0.85,
    })
  }, [])
  const play = useCallback(
    (event: string, strength?: number) => device.current?.play(event, strength),
    []
  )
  const update = useCallback((state: S) => device.current?.update(state), [])
  useEffect(() => {
    const create = (window as typeof window & { createArcadeSound: Create }).createArcadeSound
    let live = true
    const sound = create({
      tracks: score,
      makeEffects,
      wind: false,
      effectsTrim: 1.32,
      ambienceTrim: 1.15,
      report: (note) => {
        if (live) report(note)
      },
      onChange: (on) => {
        if (live) change(on)
      },
    })
    device.current = sound
    const { name, paused } = current.current
    scene(name, { paused })
    return () => {
      live = false
      device.current = null
      sound.destroy()
    }
  }, [makeEffects, scene])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => report(''), 4200)
    return () => clearTimeout(timer)
  }, [notice])
  const changeLevel = useCallback(
    (key: MixChannel, n: number) => {
      if (device.current) device.current.setLevel(key, n)
      setLevel(key, n)
    },
    [setLevel]
  )
  const onToggle = useCallback(() => {
    report('')
    if (device.current) device.current.enable(!device.current.enabled)
  }, [])
  return {
    scene,
    play,
    update,
    controls: {
      enabled,
      levels,
      setLevel: changeLevel,
      onToggle,
      notice,
      credit: 'A Pocketful of Dusk',
    },
  }
}
