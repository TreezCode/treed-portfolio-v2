'use client'

import Image from 'next/image'
import Link from 'next/link'
import { Suspense, useRef } from 'react'
import { ArrowRight, ChevronDown, Search, X } from 'lucide-react'
import { CollectionLocation, useCollection } from '@/components/portfolio/CollectionNavigation'
import type { Article } from '@/data/articles/types'
import styles from './archive.module.css'

type Story = Pick<Article, 'slug' | 'title' | 'date' | 'topic' | 'description' | 'cover'> & {
  dateLabel: string
  href: string
}

function normalize(text: string) {
  return text
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/(\d),(?=\d)/g, '$1')
}

// Keep the editorial label on each story, but don't split a reader's
// robotics search into separate "AI & robotics" and "Robotics" lists.
function browseTopic(topic: string) {
  if (topic === 'AI & robotics') return 'Robotics'
  if (topic === 'AI memory') return 'AI research'
  return topic
}

export default function ArticleArchive({ stories }: { stories: Story[] }) {
  const { params, setHash, updateHash, remember } = useCollection('articles')
  const search = useRef<HTMLInputElement>(null)
  const topics = [...new Set(stories.map((story) => browseTopic(story.topic)))].sort()
  const topic = topics.find((name) => name === params.get('topic')) ?? ''
  const query = params.get('q') ?? ''
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean)
  const filtered = !!topic || terms.length > 0
  const results = stories.filter((story) => {
    if (topic && browseTopic(story.topic) !== topic) return false
    if (!terms.length) return true
    const text = normalize(
      [
        story.title,
        story.description,
        story.topic,
        browseTopic(story.topic),
        story.dateLabel,
        story.slug,
      ].join(' ')
    )
    return terms.every((term) => text.includes(term))
  })

  function filter(value: string, category: string, typing = false) {
    const next = new URLSearchParams()
    if (value) next.set('q', value)
    if (category) next.set('topic', category)
    updateHash(next, typing)
  }

  function reset() {
    filter('', '')
    search.current?.focus()
  }

  return (
    <div className={`folio-container ${styles.archive}`}>
      <Suspense fallback={null}>
        <CollectionLocation onChange={setHash} />
      </Suspense>
      <header className={styles.heading}>
        <h1>
          Articles<span>.</span>
        </h1>
        <p>
          When something makes me look twice, I like to dig into it. Here’s what I found and what I
          made along the way.
        </p>
      </header>
      <div className={styles.tools} data-article-tools="">
        <div className={styles.search}>
          <Search size={18} aria-hidden="true" />
          <input
            ref={search}
            type="search"
            aria-label="Search articles"
            placeholder="Search articles"
            value={query}
            onChange={(event) => filter(event.target.value, topic, true)}
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => {
                filter('', topic)
                search.current?.focus()
              }}
            >
              <X size={18} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className={styles.topics}>
          <select
            aria-label="Filter by topic"
            value={topic}
            onChange={(event) => filter(query, event.target.value)}
          >
            <option value="">All topics</option>
            {topics.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden="true" />
        </div>
        <div className={styles.status}>
          <span role="status" aria-atomic="true">
            {results.length} {results.length === 1 ? 'article' : 'articles'}
          </span>
          {filtered && results.length > 0 && (
            <button type="button" onClick={reset}>
              Clear filters
            </button>
          )}
        </div>
      </div>
      <noscript>
        <style>{'[data-article-tools] { display: none }'}</style>
      </noscript>
      {results.length === 0 && (
        <div className={styles.empty}>
          <h2>No matching articles</h2>
          <p>Try a different word or choose another topic.</p>
          <button className="folio-button" type="button" onClick={reset}>
            Show all articles
          </button>
        </div>
      )}
      <div className={styles.grid}>
        {results.map((story, index) => {
          const lead = !filtered && index === 0
          return (
            <article key={story.slug} className={lead ? styles.lead : styles.entry}>
              <Image
                src={story.cover.src}
                width={1200}
                height={630}
                alt={story.cover.alt}
                loading={index === 0 ? 'eager' : 'lazy'}
                sizes={
                  lead
                    ? '(max-width: 760px) 100vw, (max-width: 1552px) 52vw, 760px'
                    : '(max-width: 600px) 32vw, (max-width: 1050px) 50vw, (max-width: 1552px) 33vw, 465px'
                }
              />
              <div>
                <div className={styles.facts}>
                  <span>{story.topic}</span>
                  <time dateTime={story.date}>{story.dateLabel}</time>
                </div>
                <h2>
                  <Link
                    href={story.href}
                    id={`article-${story.slug}`}
                    prefetch={false}
                    onNavigate={() => remember(story.slug)}
                  >
                    {story.title}
                  </Link>
                </h2>
                {lead && (
                  <>
                    <p>{story.description}</p>
                    <span className={styles.read} aria-hidden="true">
                      Read article <ArrowRight size={18} />
                    </span>
                  </>
                )}
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
