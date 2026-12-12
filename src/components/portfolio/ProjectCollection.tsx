'use client'

import Image from 'next/image'
import Link from 'next/link'
import { ArrowUpRight, LayoutGrid, List, Search, X } from 'lucide-react'
import { useState } from 'react'
import type { PortfolioCategory, PortfolioProject } from '@/data/portfolio-types'

type Project = Omit<PortfolioProject, 'story' | 'links'>

export default function ProjectCollection({ projects }: { projects: Project[] }) {
  const [category, setCategory] = useState<PortfolioCategory | 'All work'>('All work')
  const [query, setQuery] = useState('')
  const [compact, setCompact] = useState(false)
  const categories = ['All work', 'Web & apps', 'Creative work', 'Tools & systems'] as const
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
              onClick={() => setCategory(value)}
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
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Project or technology"
            />
            {query && (
              <button type="button" onClick={() => setQuery('')} aria-label="Clear search">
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
              onClick={() => setCompact(false)}
            >
              <LayoutGrid size={18} />
            </button>
            <button
              type="button"
              aria-label="List view"
              title="List view"
              aria-pressed={compact}
              onClick={() => setCompact(true)}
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
        {shown.map((project) => (
          <article key={project.id} className="folio-project-card">
            <div className={`folio-card-image cover-${project.id}`}>
              <Image
                src={project.image.src}
                alt={project.image.alt}
                fill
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
              <Link href={`/work/${project.id}`} prefetch={false}>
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
              setQuery('')
              setCategory('All work')
            }}
          >
            Show all work
          </button>
        </div>
      )}
    </section>
  )
}
