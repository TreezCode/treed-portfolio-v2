'use client'

import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'

type Collection = 'work' | 'articles'
type Position = { collection: Collection; id: string; top: number; search: string; hash: string }

// A Next link can clear a fragment without a hashchange. Keep this subscription
// inside Suspense so the full unfiltered collection ships in the static HTML.
export function CollectionLocation({ onChange }: { onChange: (hash: string) => void }) {
  const params = useSearchParams()
  useLayoutEffect(() => {
    const sync = () => onChange(location.hash)
    sync()
    window.addEventListener('hashchange', sync)
    window.addEventListener('popstate', sync)
    return () => {
      window.removeEventListener('hashchange', sync)
      window.removeEventListener('popstate', sync)
    }
  }, [onChange, params])
  return null
}

export function useCollection(collection: Collection) {
  const [hash, setHash] = useState('')
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useCollectionPosition(collection, hash)

  // Search stays in the fragment, out of requests and referrers. Batch typing
  // to avoid browser history limits, then flush on navigation via remember.
  function updateHash(next: URLSearchParams, typing = false) {
    const before = location.href
    const url = new URL(before)
    url.hash = next.toString()
    setHash(url.hash)
    const write = () => {
      if (location.href === before) history.replaceState(history.state, '', url)
    }
    window.clearTimeout(timer.current)
    if (typing) timer.current = window.setTimeout(write, 200)
    else write()
  }

  return {
    params: new URLSearchParams(hash.slice(1)),
    setHash,
    updateHash,
    remember: (id: string) => rememberPosition(collection, id, hash),
  }
}

// Only an in-tab Link navigation hands the reading position to the next
// route. A pasted or shared URL starts with no collection context.
let opening: Position | undefined
let returning: Position | undefined

function rememberPosition(collection: Collection, id: string, hash: string) {
  opening = { collection, id, top: window.scrollY, search: location.search, hash }
  history.replaceState(
    { ...history.state, collectionPosition: opening },
    '',
    `/${collection}${location.search}${hash}`
  )
}

function useCollectionPosition(collection: Collection, hash: string) {
  useLayoutEffect(() => {
    const position: Position | undefined = returning ?? history.state?.collectionPosition
    if (position?.collection !== collection || position.hash !== hash) return
    const prefix = collection === 'work' ? 'project' : 'article'
    const link = document.getElementById(`${prefix}-${position.id}`)
    if (!link) return
    returning = undefined
    history.replaceState({ ...history.state, collectionPosition: null }, '')
    window.scrollTo({ top: position.top, behavior: 'instant' })
    link.focus({ preventScroll: true })
    link.scrollIntoView({ block: 'nearest', behavior: 'instant' })
  }, [collection, hash])
}

export function CollectionReturn({
  collection,
  id,
  className,
  children,
}: {
  collection: Collection
  id: string
  className?: string
  children: ReactNode
}) {
  const router = useRouter()
  const origin = useRef<Position | undefined>(undefined)
  useLayoutEffect(() => {
    if (opening?.collection === collection && opening.id === id) {
      history.replaceState({ ...history.state, fromCollection: opening }, '')
    }
    origin.current = history.state?.fromCollection
    opening = undefined
  }, [collection, id])

  return (
    <Link
      href={`/${collection}`}
      className={className}
      onNavigate={(event) => {
        const position = origin.current
        if (position?.collection !== collection || position.id !== id) return
        event.preventDefault()
        returning = position
        if (history.state?.fromCollection?.id === id && !location.hash) {
          router.back()
        } else {
          // The reader has followed a section link within the page.
          router.push(`/${collection}${position.search}${position.hash}`, { scroll: false })
        }
      }}
    >
      {children}
    </Link>
  )
}
