import { createPageMetadata } from '@/lib/metadata'
import { clubPath, midnightPublished } from '@/lib/midnight'
import {
  AtlasPreview,
  BenchPreview,
  KeeperPreview,
} from '@/components/playground/PlaygroundPreviews'
import PreviewStrip from '@/components/playground/PreviewStrip'
import ArcadeLink from '@/components/portfolio/ArcadeLink'
import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight } from 'lucide-react'
import { PortfolioShell } from '@/components/portfolio/PortfolioShell'
import LegacyBenchRecipe from '@/components/playground/LegacyBenchRecipe'
import KeeperStoryPreview from '@/components/playground/KeeperStoryPreview'
import '@/components/playground/playground-hub.css'

const stillAtlasUrl = '/playground/still-atlas'

export const metadata = createPageMetadata({
  title: 'Playground | Geometry, games and curious worlds',
  description: midnightPublished
    ? 'Play Midnight Motor Club and three more free browser games in Treehouse Arcade. Make a geometric print or spin a gallery of artwork.'
    : 'Explore Treehouse Arcade, make a geometric print or spin a gallery of artwork. Play Rooftail, Wickwing and The Portal Keeper in your browser.',
  path: '/playground',
  image: { url: '/share/playground', alt: 'The Playground, with the Portal Keeper observatory' },
})

export default function PlaygroundPage() {
  return (
    <PortfolioShell active="playground">
      <LegacyBenchRecipe />
      <header className="playground-intro folio-container">
        <h1>
          Follow your
          <br />
          <span>curiosity.</span>
        </h1>
        <svg className="playground-chart" viewBox="0 0 320 150" fill="none" aria-hidden="true">
          <path d="M1 134Q150 -14 319 46M2 91Q134 161 313 5" stroke="currentColor" opacity=".48" />
          <g stroke="currentColor" opacity=".62">
            <circle cx="157" cy="66" r="40" strokeDasharray="2 5" />
            <circle cx="157" cy="66" r="32" />
            <path d="M157 9v114m-55 -57h110" />
          </g>
          <g fill="currentColor">
            <path
              className="chart-star"
              d="M157 42Q159 64 174 66Q159 68 157 90Q155 68 140 66Q155 64 157 42Z"
            />
            <circle cx="51" cy="91" r="3" />
            <circle cx="237" cy="59" r="2.8" />
            <circle cx="276" cy="36" r="2" />
          </g>
          <g stroke="currentColor" strokeWidth="1.25" transform="translate(157 66)">
            <g className="chart-bloom">
              {[0, 60, 120, 180, 240, 300].map((angle) => (
                <circle key={angle} r="10" cy="-10" transform={`rotate(${angle})`} />
              ))}
            </g>
            <g className="chart-door">
              <path d="M-16 17H16M-13 17V-5a13 13 0 0126 0V17M-9 17V-5a9 9 0 0118 0V17" />
              <path d="M0 -9Q1 -1 6 0Q1 1 0 9Q-1 1 -6 0Q-1 -1 0 -9Z" fill="currentColor" />
            </g>
            <g className="chart-world">
              <circle r="15" />
              <ellipse rx="7" ry="15" transform="rotate(14)" />
              <ellipse rx="24" ry="6" transform="rotate(-23)" />
            </g>
          </g>
        </svg>
        <p>
          {midnightPublished ? (
            <>
              I gave a photo gallery gravity and the fireflies a game of their own. The blue cabinet
              in the treehouse takes you to{' '}
              <a className="whitespace-nowrap underline underline-offset-4" href={clubPath}>
                Midnight Motor Club
              </a>
              .
            </>
          ) : (
            'I gave a photo gallery gravity and the fireflies a game of their own. Then a little fox moved into the treehouse.'
          )}
          <ArcadeLink className="folio-text-link playground-arcade">
            Enter Treehouse Arcade <ArrowUpRight size={18} />
          </ArcadeLink>
        </p>
      </header>
      <PreviewStrip>
        <article className="playground-experience">
          <Link
            className="playground-preview playground-preview-flight"
            href="/play/wickwing"
            prefetch={false}
            aria-label="Play Wickwing"
          >
            <Image
              src="/portfolio/wickwing/flight.webp"
              alt="A golden moth flying above a moonlit forest village"
              fill
              sizes="(max-width: 760px) 100vw, (max-width: 1210px) 50vw, 25vw"
            />
          </Link>
          <h2>Wickwing.</h2>
          <p>
            Lead a trail of fireflies home. Dodge the shadows, light the lanterns and try to survive
            Endless Night.
          </p>
          <div className="playground-experience-actions">
            <Link className="folio-button" href="/play/wickwing" prefetch={false}>
              Take flight <ArrowUpRight size={18} />
            </Link>
            <Link className="folio-text-link" href="/play/wickwing#how-to-play" prefetch={false}>
              How to play <ArrowUpRight size={16} />
            </Link>
          </div>
        </article>
        <article className="playground-experience">
          <Link
            className="playground-preview playground-preview-bench"
            href="/playground/geometry-bench"
            prefetch={false}
            aria-label="Open the Geometry Bench"
          >
            <BenchPreview />
          </Link>
          <h2>The Geometry Bench.</h2>
          <p>Turn a circle into a flower. Twist its petals, spin it in 3D and take home a print.</p>
          <div className="playground-experience-actions">
            <Link className="folio-button" href="/playground/geometry-bench" prefetch={false}>
              Make something <ArrowUpRight size={18} />
            </Link>
            <Link
              className="folio-text-link"
              href="/playground/geometry-bench#how-it-works"
              prefetch={false}
            >
              How it works <ArrowUpRight size={16} />
            </Link>
          </div>
        </article>
        <article className="playground-experience">
          <Link
            className="playground-preview playground-preview-keeper"
            href="/play/portal-keeper"
            prefetch={false}
            aria-label="Play The Portal Keeper"
          >
            <KeeperPreview />
          </Link>
          <h2>The Portal Keeper.</h2>
          <p>
            Six rooms, one beam of light. Turn mirrors, split the beam and untangle a garden of
            linked gears.
          </p>
          <div className="playground-experience-actions">
            <Link className="folio-button" href="/play/portal-keeper" prefetch={false}>
              Wake the world <ArrowUpRight size={18} />
            </Link>
            <Link className="folio-text-link" href="/work/portal-keeper">
              Behind the game <ArrowUpRight size={16} />
            </Link>
          </div>
        </article>
        <article className="playground-experience playground-experience-atlas">
          <a className="playground-preview" href={stillAtlasUrl} aria-label="Open Still Atlas">
            <AtlasPreview />
          </a>
          <h2>Still Atlas.</h2>
          <p>
            Spin twelve project stills around a globe. Pull one closer or lay them all out in a
            grid.
          </p>
          <div className="playground-experience-actions">
            <a className="folio-button" href={stillAtlasUrl}>
              Explore the gallery <ArrowUpRight size={18} />
            </a>
          </div>
        </article>
      </PreviewStrip>
      <KeeperStoryPreview />
      <section
        className="playground-outro folio-container"
        aria-labelledby="playground-outro-title"
      >
        <h2 id="playground-outro-title">
          The same curiosity,
          <br />
          out in the world.
        </h2>
        <div>
          <p>
            These little experiments sit alongside the products, websites and creative projects I
            build.
          </p>
          <Link className="folio-text-link" href="/work">
            Explore the selected work <ArrowUpRight size={18} />
          </Link>
        </div>
      </section>
    </PortfolioShell>
  )
}
