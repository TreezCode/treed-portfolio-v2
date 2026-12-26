'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { ArrowUpRight, LayoutGrid, List, Search, X } from 'lucide-react'
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { PortfolioCategory, PortfolioProject } from '@/data/portfolio-types'
import { rememberProject, useWorkPosition } from './WorkReturn'

type Project = Omit<PortfolioProject, 'story' | 'links'>
const filters = {
  'All work': '',
  'Web & apps': 'web',
  'Creative work': 'creative',
  'Tools & systems': 'tools',
} satisfies Record<PortfolioCategory | 'All work', string>
const categories = Object.keys(filters) as (keyof typeof filters)[]

// Next's links to /work can remove the fragment without a native hashchange.
// Isolate the URL subscription so the entire gallery still renders statically.
function WorkNavigation({ onChange }: { onChange: (hash: string) => void }) {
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

export default function ProjectCollection({ projects }: { projects: Project[] }) {
  const search = useRef<HTMLInputElement>(null)
  const [hash, setHash] = useState('')
  const timer = useRef(0)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  useWorkPosition(hash)
  const params = new URLSearchParams(hash.slice(1))
  const category = categories.find((key) => filters[key] === params.get('category')) ?? 'All work'
  const query = params.get('q') ?? ''
  const compact = params.get('view') === 'list'

  function update(changes: { category?: keyof typeof filters; query?: string; compact?: boolean }) {
    const next = new URLSearchParams()
    const filter = filters[changes.category ?? category]
    const value = changes.query ?? query
    if (filter) next.set('category', filter)
    if (value) next.set('q', value)
    if (changes.compact ?? compact) next.set('view', 'list')
    // Keep search text in the fragment, out of request URLs and referrers.
    // Filter immediately, but batch typing to stay within browser history limits.
    const before = location.href
    const url = new URL(before)
    url.hash = next.toString()
    setHash(url.hash)
    const write = () => {
      if (location.href === before) history.replaceState(history.state, '', url)
    }
    window.clearTimeout(timer.current)
    if (changes.query) timer.current = window.setTimeout(write, 200)
    else write()
  }

  const terms = query.toLowerCase().trim().split(/\s+/)
  const matches = projects.filter((project) => {
    const text = [
      project.title,
      project.kind,
      project.description,
      project.category,
      project.group,
      project.year,
      project.role,
      ...project.tags,
    ]
      .join(' ')
      .toLowerCase()
    return terms.every((word) => text.includes(word))
  })
  const shown = matches.filter(
    (project) => category === 'All work' || project.category === category
  )
  return (
    <section
      className="folio-collection folio-container"
      id="archive"
      aria-labelledby="archive-title"
    >
      <Suspense fallback={null}>
        <WorkNavigation onChange={setHash} />
      </Suspense>
      <h2 id="archive-title" className="sr-only">
        Selected projects
      </h2>
      <div className="folio-archive-tools">
        <div className="folio-filters" role="group" aria-label="Filter projects">
          {categories.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={category === value}
              onClick={() => update({ category: value })}
            >
              {value}
              <span>
                {value === 'All work'
                  ? matches.length
                  : matches.filter((project) => project.category === value).length}
              </span>
            </button>
          ))}
        </div>
        <div className="folio-view-tools">
          <div className="folio-search">
            <Search size={18} />
            <label htmlFor="project-search" className="sr-only">
              Search projects
            </label>
            <input
              id="project-search"
              type="search"
              ref={search}
              value={query}
              onChange={(event) => update({ query: event.target.value })}
              placeholder="Search projects"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  update({ query: '' })
                  search.current?.focus()
                }}
                aria-label="Clear search"
              >
                <X size={16} />
              </button>
            )}
          </div>
          <div className="folio-view" role="group" aria-label="Project layout">
            <button
              type="button"
              aria-label="Grid view"
              title="Grid view"
              aria-pressed={!compact}
              onClick={() => update({ compact: false })}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              type="button"
              aria-label="List view"
              title="List view"
              aria-pressed={compact}
              onClick={() => update({ compact: true })}
            >
              <List size={21} />
            </button>
          </div>
        </div>
      </div>
      <noscript>
        <style>{'.folio-archive-tools { display: none; }'}</style>
      </noscript>
      <p className="folio-results" aria-live="polite" aria-atomic="true">
        {shown.length} {shown.length === 1 ? 'project' : 'projects'}
        {query && ` matching “${query}”`}
      </p>
      <div className={compact ? 'folio-project-list' : 'folio-project-grid'}>
        {shown.map((project, index) => (
          <article key={project.id} className="folio-project-card">
            <div className={`folio-card-image cover-${project.id}`}>
              <Image
                src={project.image.src}
                alt={project.image.alt}
                fill
                loading={index < 3 ? 'eager' : 'lazy'}
                sizes={
                  compact ? '110px' : '(max-width: 600px) 100vw, (max-width: 1100px) 50vw, 33vw'
                }
              />
            </div>
            <div className="folio-project-meta">
              <span>{project.kind}</span>
              <span>{project.year}</span>
            </div>
            <h3>
              <Link
                id={`project-${project.id}`}
                href={`/work/${project.id}`}
                prefetch={false}
                onNavigate={() => rememberProject(project.id, hash)}
              >
                {project.title}
                <ArrowUpRight size={19} />
              </Link>
            </h3>
            <p>{compact ? project.role : project.description}</p>
            <span className="folio-project-kind">{project.tags.slice(0, 3).join(' / ')}</span>
          </article>
        ))}
      </div>
      {shown.length === 0 && (
        <div className="folio-empty">
          <h3>No projects found.</h3>
          <p>Try a project name, a medium, or a technology.</p>
          <button
            className="folio-button"
            type="button"
            onClick={() => {
              update({ query: '', category: 'All work' })
              search.current?.focus()
            }}
          >
            Show all work
          </button>
        </div>
      )}
    </section>
  )
}
