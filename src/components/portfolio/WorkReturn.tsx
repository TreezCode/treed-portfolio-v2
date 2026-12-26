'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useLayoutEffect, useRef, type ReactNode } from 'react'

type Position = { id: string; top: number; search: string; hash: string }

// Only an in-tab Link navigation hands the reading position to the next
// route. A pasted or shared case URL starts with no collection context.
let opening: Position | undefined
let returning: Position | undefined

export function rememberProject(id: string, hash: string) {
  opening = { id, top: window.scrollY, search: location.search, hash }
  history.replaceState(
    { ...history.state, workPosition: opening },
    '',
    `/work${location.search}${hash}`
  )
}

export function useWorkPosition(hash: string) {
  useLayoutEffect(() => {
    const position: Position | undefined = returning ?? history.state?.workPosition
    if (!position || position.hash !== hash) return
    const project = document.getElementById(`project-${position.id}`)
    if (!project) return
    returning = undefined
    history.replaceState({ ...history.state, workPosition: null }, '')
    window.scrollTo({ top: position.top, behavior: 'instant' })
    project.focus({ preventScroll: true })
    project.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [hash])
}

export function WorkReturn({
  id,
  className,
  children,
}: {
  id: string
  className: string
  children: ReactNode
}) {
  const router = useRouter()
  const origin = useRef<Position | undefined>(undefined)
  useLayoutEffect(() => {
    if (opening?.id === id) {
      history.replaceState({ ...history.state, fromCollection: opening }, '')
    }
    origin.current = history.state?.fromCollection
    opening = undefined
  }, [id])

  return (
    <Link
      href="/work"
      className={className}
      onNavigate={(event) => {
        const position = origin.current
        if (position?.id !== id) return
        event.preventDefault()
        returning = position
        if (history.state?.fromCollection?.id === id && !location.hash) {
          router.back()
        } else {
          // The reader has followed a section link within the case study.
          router.push(`/work${position.search}${position.hash}`, { scroll: false })
        }
      }}
    >
      {children}
    </Link>
  )
}
