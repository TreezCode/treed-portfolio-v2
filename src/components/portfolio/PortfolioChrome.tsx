import Link from 'next/link'
import { ArrowDownToLine, ArrowUpRight } from 'lucide-react'
import { AnalyticsPreferencesButton } from '@/components/analytics/PortfolioAnalytics'
import { CopyrightYear } from './CopyrightYear'
import { TieredHeader } from './TieredHeader'

export type PortfolioSection = 'work' | 'playground' | 'articles' | 'about' | 'contact'

export function GeometryMark({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 100 100"
      fill="none"
      stroke="currentColor"
      aria-hidden="true"
    >
      <circle cx="50" cy="50" r="43" strokeWidth="1" />
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <circle
          key={angle}
          cx="50"
          cy="29"
          r="21"
          strokeWidth="1"
          transform={`rotate(${angle} 50 50)`}
        />
      ))}
      <path d="M50 8 86 71H14L50 8ZM50 92 14 29H86L50 92Z" strokeWidth=".7" />
    </svg>
  )
}

export function PortfolioHeader({
  direction = 'archive',
  detail = false,
  active,
}: {
  direction?: 'archive' | 'fieldnotes'
  detail?: boolean
  active?: PortfolioSection
}) {
  const home = direction === 'archive' ? '/' : '/directions/fieldnotes'
  return (
    <TieredHeader>
      <div className="folio-header__identity">
        <Link className="folio-brand" href={home} aria-label="buildwithtreez. home">
          <GeometryMark />
          <span>
            buildwithtreez<span className="folio-brand-dot">.</span>
          </span>
        </Link>
        <a className="folio-resume" href="/joey-kubalak-resume.pdf" download>
          Resume <ArrowDownToLine size={15} aria-hidden="true" />
        </a>
      </div>
      <nav className="folio-header__primary" aria-label="Main navigation">
        <Link
          href="/work"
          aria-current={active === 'work' ? (detail ? 'location' : 'page') : undefined}
        >
          Work
        </Link>
        <Link
          href="/playground"
          prefetch={false}
          aria-current={active === 'playground' ? 'page' : undefined}
        >
          Playground
        </Link>
        <Link
          href="/articles"
          aria-current={active === 'articles' ? (detail ? 'location' : 'page') : undefined}
        >
          Articles
        </Link>
        <Link href="/about" aria-current={active === 'about' ? 'page' : undefined}>
          About
        </Link>
        <Link
          className="folio-header__contact"
          href="/contact"
          prefetch={false}
          aria-current={active === 'contact' ? 'page' : undefined}
        >
          Contact <ArrowUpRight size={16} aria-hidden="true" />
        </Link>
      </nav>
    </TieredHeader>
  )
}

export function DirectionSwitch({ direction }: { direction: 'archive' | 'fieldnotes' }) {
  return (
    <nav className="direction-switch" aria-label="Portfolio directions">
      <span>Two ways to explore</span>
      <Link href="/" aria-current={direction === 'archive' ? 'page' : undefined}>
        Treehouse
      </Link>
      <Link
        href="/directions/fieldnotes"
        aria-current={direction === 'fieldnotes' ? 'page' : undefined}
      >
        Fieldnotes
      </Link>
    </nav>
  )
}

export function PortfolioFooter() {
  return (
    <footer className="folio-footer">
      <a className="folio-brand" href="#main-content">
        <GeometryMark />
        <span>Keep making interesting things.</span>
      </a>
      <div>
        <Link href="/work">Work</Link>
        <Link href="/playground" prefetch={false}>
          Playground
        </Link>
        <Link href="/articles">Articles</Link>
        <Link href="/about">About</Link>
        <Link href="/contact" prefetch={false}>
          Contact
        </Link>
        <Link href="/privacy">Privacy</Link>
        <AnalyticsPreferencesButton />
        <a href="https://github.com/TreezCode" target="_blank" rel="noreferrer">
          GitHub <ArrowUpRight size={15} />
        </a>
        <a href="https://www.linkedin.com/in/joey-kubalak/" target="_blank" rel="noreferrer">
          LinkedIn <ArrowUpRight size={15} />
        </a>
        <span>
          © <CopyrightYear />
          Joey Kubalak
        </span>
      </div>
    </footer>
  )
}
