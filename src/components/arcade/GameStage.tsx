import './glass.css'
import { PortfolioFooter } from '@/components/portfolio/PortfolioChrome'
import '@/components/portfolio/portfolio.css'
import '@/components/portfolio/portfolio-pages.css'

/** Keep the portfolio exits at the end so play begins at the cabinet. */
export function GameStage({ children }: { children: React.ReactNode }) {
  return (
    <div className="folio folio-archive folio-page game-stage">
      <main
        id="main-content"
        tabIndex={-1}
        style={
          { '--folio-upper-height': '0px', '--folio-primary-height': '0px' } as React.CSSProperties
        }
      >
        {children}
      </main>
      <PortfolioFooter />
    </div>
  )
}
