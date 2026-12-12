import type { ReactNode } from 'react'

type ArticleMedia = {
  src: string
  width: number
  height: number
  caption: string
} & ({ kind: 'video'; poster: string } | { kind: 'image'; alt: string })

export type Article = {
  slug: string
  title: string
  topic: string
  date: string
  description: string
  intro: string
  cover: { src: string; alt: string }
  feature?: { heading: ReactNode; content: ReactNode }
  media?: ArticleMedia
  body: ReactNode
  sources?: { title: string; href: string }[]
}
