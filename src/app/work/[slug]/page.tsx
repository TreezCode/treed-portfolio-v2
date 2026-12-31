import type { Metadata } from 'next'
import { createPageMetadata } from '@/lib/metadata'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import {
  allPortfolioProjects,
  portfolioProjects,
  indexablePortfolioProjects,
  studioReleases,
  getProject,
} from '@/data/portfolio'
import { PortfolioFooter, PortfolioHeader } from '@/components/portfolio/PortfolioChrome'
import { PortfolioCTA } from '@/components/portfolio/PortfolioShell'
import { CollectionReturn } from '@/components/portfolio/CollectionNavigation'
import CaseStudyBody from '@/components/portfolio/CaseStudyBody'
import { getCaseStudy } from '@/data/portfolio-case-studies'
import '@/components/portfolio/portfolio.css'

type Props = { params: Promise<{ slug: string }> }

function projectLinkKind(href: string) {
  if (/^https:\/\/(?:www\.)?github\.com\//i.test(href)) return 'source'
  if (/^https:\/\/(?:www\.)?(?:youtube\.com|youtu\.be)\//i.test(href)) return 'video'
  if (/^https:\/\/(?:www\.)?etsy\.com\//i.test(href)) return 'product'
  if (/^https:\/\/(?:www\.)?codorusweb\.com\/work(?:\/|$)/i.test(href)) return 'case_study'
  return 'site'
}

export function generateStaticParams() {
  // Portal Keeper owns a dedicated, interactive case-study route.
  return allPortfolioProjects
    .filter((project) => project.id !== 'portal-keeper')
    .map((project) => ({ slug: project.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const project = getProject((await params).slug)
  if (!project) return { title: 'Project not found' }
  return createPageMetadata({
    title: project.title,
    description: project.description,
    noIndex: !indexablePortfolioProjects.some((item) => item.id === project.id),
    path: `/work/${project.id}`,
    image: { url: `/share/project-${project.id}`, alt: `${project.title}. ${project.image.alt}` },
  })
}

export default async function ProjectPage({ params }: Props) {
  const project = getProject((await params).slug)
  if (!project) notFound()
  const isStudio = project.id === 'little-portal-studio'
  const study = getCaseStudy(project.id)
  const creative = ['cosmic-zen', 'little-portal-studio', 'rift-riders'].includes(project.id)
  const isStudioRelease = studioReleases.some((item) => item.id === project.id)
  const related = (
    isStudioRelease ? [getProject('little-portal-studio')!, ...studioReleases] : portfolioProjects
  )
    .filter(
      (other) =>
        other.id !== project.id &&
        (project.group && !isStudio
          ? other.group === project.group || other.title === project.group
          : other.category === project.category)
    )
    .slice(0, 3)
  const video = project.links.find((link) => link.href.endsWith('.mp4'))
  const audio = project.links.find((link) => link.href.endsWith('.mp3'))
  return (
    <div
      className={`folio folio-archive ${study ? 'folio-case-page' : ''} ${creative ? 'folio-case-creative' : ''} case-${project.id}`}
    >
      <PortfolioHeader detail active="work" />
      <main id="main-content" tabIndex={-1}>
        <div className="folio-case-opening">
          <header className="folio-detail-header folio-container">
            {isStudioRelease ? (
              <Link
                className="folio-text-link folio-detail-back"
                href="/work/little-portal-studio#collections"
              >
                <ArrowLeft size={17} /> Little Portal Studio collections
              </Link>
            ) : (
              <CollectionReturn
                collection="work"
                id={project.id}
                className="folio-text-link folio-detail-back"
              >
                <ArrowLeft size={17} /> Selected work
              </CollectionReturn>
            )}
            <h1>{project.title}</h1>
            <p className="folio-detail-summary">{project.description}</p>
            <dl className="folio-detail-facts">
              <div>
                <dt>The work</dt>
                <dd>{project.kind}</dd>
              </div>
              <div>
                <dt>My role</dt>
                <dd>{project.role}</dd>
              </div>
              <div>
                <dt>Year</dt>
                <dd>{project.year}</dd>
              </div>
            </dl>
            {study && project.links.length > 0 && (
              <div className="folio-case-opening-links">
                {project.links
                  .filter((link) => link.href.startsWith('http'))
                  .slice(0, 2)
                  .map((link) => (
                    <a
                      className="folio-text-link"
                      key={link.href}
                      href={link.href}
                      data-analytics-event="project_link_click"
                      data-project-id={project.id}
                      data-link-kind={projectLinkKind(link.href)}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {link.label} <ArrowUpRight size={17} />
                    </a>
                  ))}
              </div>
            )}
            {study && project.id === 'vanilla-portfolio' && (
              <div className="folio-case-opening-links">
                <a
                  className="folio-text-link"
                  href="/archive/first-portfolio/index.html"
                  data-analytics-event="project_link_click"
                  data-project-id={project.id}
                  data-link-kind="archive"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open the restored portfolio <ArrowUpRight size={17} />
                </a>
              </div>
            )}
          </header>
          <div className={`folio-container folio-detail-cover cover-${project.id}`}>
            <Image
              src={project.image.src}
              alt={project.image.alt}
              fill
              sizes="(max-width: 960px) 100vw, (max-width: 1552px) 54vw, 800px"
              preload
            />
          </div>
        </div>
        {study ? (
          <CaseStudyBody study={study} />
        ) : (
          <section className="folio-detail-body folio-container" aria-labelledby="project-story">
            <div>
              <h2 id="project-story">Inside the project.</h2>
              <div className="folio-tags">
                {project.tags.map((tag) => (
                  <span key={tag}>{tag}</span>
                ))}
              </div>
            </div>
            <div>
              {project.story.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
              {video && (
                <video
                  controls
                  playsInline
                  preload="none"
                  poster={project.image.src}
                  aria-label={`${project.title} film`}
                >
                  <source src={video.href} type="video/mp4" />
                  Your browser cannot play this video. <a href={video.href}>Download the film</a>.
                </video>
              )}
              {audio && (
                <audio controls preload="none" aria-label={`${project.title} recording`}>
                  <source src={audio.href} type="audio/mpeg" />
                  Your browser cannot play this recording.{' '}
                  <a href={audio.href}>Download the recording</a>.
                </audio>
              )}
              {project.links.length > 0 && (
                <div className="folio-detail-links">
                  {project.links
                    .filter((link) => link !== video && link !== audio)
                    .map((link) => (
                      <a
                        className="folio-button"
                        href={link.href}
                        data-analytics-event="project_link_click"
                        data-project-id={project.id}
                        data-link-kind={projectLinkKind(link.href)}
                        key={link.href}
                        target={link.href.startsWith('http') ? '_blank' : undefined}
                        rel={link.href.startsWith('http') ? 'noreferrer' : undefined}
                      >
                        {link.label}
                        <ArrowUpRight size={18} />
                      </a>
                    ))}
                </div>
              )}
            </div>
          </section>
        )}
        {isStudio && (
          <section
            className="folio-studio-collection folio-container"
            id="collections"
            aria-labelledby="studio-collections-title"
          >
            <div className="folio-section-heading">
              <h2 id="studio-collections-title">
                Step inside the collection<span>.</span>
              </h2>
              <p>
                Eight released products, each with its own atmosphere and a practical place in a
                live stream.
              </p>
            </div>
            <div className="folio-studio-grid">
              {studioReleases.map((release) => (
                <article key={release.id}>
                  <Link className="folio-card-image" href={`/work/${release.id}`}>
                    <Image
                      src={release.image.src}
                      alt={release.image.alt}
                      fill
                      sizes="(max-width: 760px) 100vw, 50vw"
                    />
                  </Link>
                  <h3>
                    <Link href={`/work/${release.id}`}>{release.title}</Link>
                  </h3>
                  <p>{release.description}</p>
                  <div className="folio-studio-links">
                    <Link className="folio-text-link" href={`/work/${release.id}`}>
                      Inside the release <ArrowUpRight size={16} />
                    </Link>
                    {release.links.slice(0, 2).map((link) => (
                      <a
                        className="folio-text-link"
                        key={link.href}
                        href={link.href}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {link.label} <ArrowUpRight size={16} />
                      </a>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <div className="folio-studio-studies">
              <h3>On the workbench.</h3>
              <p>Material and motion studies from the studio.</p>
              <Link className="folio-text-link" href="/work/paper-garden">
                Paper Garden <ArrowUpRight size={16} />
              </Link>
              <Link className="folio-text-link" href="/work/tinsel-tonight">
                Tinsel Tonight <ArrowUpRight size={16} />
              </Link>
            </div>
          </section>
        )}
        {related.length > 0 && (
          <section className="folio-related folio-container" aria-labelledby="related-title">
            <h2 id="related-title">Keep exploring.</h2>
            <div className="folio-related-grid">
              {related.map((item) => (
                <article key={item.id}>
                  <Link className="folio-card-image" href={`/work/${item.id}`}>
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      fill
                      sizes="(max-width: 600px) 100vw, 33vw"
                    />
                  </Link>
                  <h3>
                    <Link href={`/work/${item.id}`}>{item.title}</Link>
                  </h3>
                </article>
              ))}
            </div>
          </section>
        )}
        <PortfolioCTA />
      </main>
      <PortfolioFooter />
    </div>
  )
}
