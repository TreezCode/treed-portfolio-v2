'use client'

import { useSyncExternalStore } from 'react'

function subscribe(refresh: () => void) {
  document.addEventListener('visibilitychange', refresh)
  return () => document.removeEventListener('visibilitychange', refresh)
}

// Static pages can outlive their build year. Keep the name visible without JS.
export function CopyrightYear() {
  const year = useSyncExternalStore<number | null>(
    subscribe,
    () => new Date().getFullYear(),
    () => null
  )
  return year ? `${year} ` : null
}
