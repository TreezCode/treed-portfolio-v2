'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { SlidersHorizontal, Volume2, VolumeX, X } from 'lucide-react'
import css from './sound.module.css'

export type MixLevels = { music: number; effects: number; ambience: number }
export type MixChannel = keyof MixLevels
const defaults: MixLevels = { music: 72, effects: 84, ambience: 53 }
const channels = Object.keys(defaults) as MixChannel[]
const storageKey = 'treehouse:mix:v1'

export function useMixLevels() {
  const [levels, change] = useState(defaults)
  const latest = useRef(defaults)
  useEffect(() => {
    function read() {
      try {
        const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
        const next = { ...defaults }
        for (const name of channels) {
          const n = saved?.[name]
          if (Number.isInteger(n) && n >= 0 && n <= 100) next[name] = n
        }
        latest.current = next
        change(next)
      } catch {
        /* Storage is optional. */
      }
    }
    read()
    window.addEventListener('storage', read)
    window.addEventListener('pageshow', read)
    return () => {
      window.removeEventListener('storage', read)
      window.removeEventListener('pageshow', read)
    }
  }, [])
  const setLevel = useCallback((name: MixChannel, value: number) => {
    if (!Number.isFinite(value)) return
    const next = { ...latest.current, [name]: Math.max(0, Math.min(100, Math.round(value))) }
    latest.current = next
    change(next)
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
    } catch {
      /* Use session mix. */
    }
  }, [])
  return { levels, setLevel }
}

type Props = ReturnType<typeof useMixLevels> & {
  enabled: boolean
  onToggle: () => void
  onPointerToggle?: () => void
  compact?: boolean
  className?: string
  credit?: string
  onOpen?: () => void
  notice?: string
}

export function SoundControls({
  enabled,
  onToggle,
  onPointerToggle,
  compact = false,
  className,
  levels,
  setLevel,
  credit,
  onOpen,
  notice,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, show] = useState(false)
  const id = useId()
  const label = 'Sound ' + (enabled ? 'on' : 'off')
  const Icon = enabled ? Volume2 : VolumeX
  useEffect(() => {
    if (!open) return
    const panel = dialog.current
    if (!panel?.open) panel?.showModal()
  }, [open])
  return (
    <span data-arcade-sound="" className={[css.group, className].filter(Boolean).join(' ')}>
      <button
        type="button"
        onClick={(event) => {
          onToggle()
          if (event.detail > 0) onPointerToggle?.()
        }}
        aria-label={label}
        aria-pressed={enabled}
        title={enabled ? 'Mute sound' : 'Turn sound on'}
      >
        <Icon size={17} aria-hidden="true" />
        {!compact && <span>{label}</span>}
      </button>
      <button
        type="button"
        title="Sound settings"
        onClick={() => {
          onOpen?.()
          show(true)
        }}
        aria-label="Sound settings"
        aria-haspopup="dialog"
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
      </button>
      {notice && !open && (
        <span className={css.message} role="status">
          {notice}
        </span>
      )}
      {open &&
        createPortal(
          <dialog
            ref={dialog}
            data-arcade-mix=""
            className={css.mixer}
            aria-labelledby={id}
            onClose={() => show(false)}
            onClick={(e) => {
              if (e.target === dialog.current) dialog.current?.close()
            }}
          >
            <form method="dialog">
              <div className={css.title}>
                <h2 id={id}>Sound</h2>
                <button className={css.close} aria-label="Close sound settings">
                  <X size={18} />
                </button>
              </div>
              {channels.map((name) => (
                <label key={name}>
                  <span>{name}</span>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={levels[name]}
                    aria-label={name[0].toUpperCase() + name.slice(1)}
                    aria-valuetext={levels[name] + '%'}
                    onChange={(e) => setLevel(name, e.currentTarget.valueAsNumber)}
                  />
                  <output>{levels[name]}%</output>
                </label>
              ))}
              {credit && <p>{credit}</p>}
              {notice && <div role="status">{notice}</div>}
              <div className={css.actions}>
                <button type="button" onClick={onToggle}>
                  {enabled ? 'Mute sound' : 'Turn sound on'}
                </button>
                <button>Done</button>
              </div>
            </form>
          </dialog>,
          document.body
        )}
    </span>
  )
}
