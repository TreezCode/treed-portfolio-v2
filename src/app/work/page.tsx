import { createPageMetadata } from '@/lib/metadata'
import { PortfolioShell, PortfolioCTA } from '@/components/portfolio/PortfolioShell'
import ProjectCollection from '@/components/portfolio/ProjectCollection'
import KeeperStoryPreview from '@/components/playground/KeeperStoryPreview'
import { portfolioProjects } from '@/data/portfolio'

export const metadata = createPageMetadata({
  title: 'Selected Work',
  description:
    'Explore software products, client websites and original creative work by Joey Kubalak, with the decisions and implementation behind each project.',
  path: '/work',
  image: { url: '/share/work', alt: 'Selected software and creative work by Joey Kubalak' },
})

export default function WorkPage() {
  return (
    <PortfolioShell active="work">
      <header className="folio-work-heading folio-container">
        <h1>Selected work</h1>
        <p>
          From a family gifting app to a puzzle in a sleeping observatory, here’s what I built and
          how it works.
        </p>
      </header>
      <ProjectCollection
        projects={portfolioProjects.map(
          ({ id, title, category, description, image, group, tags, year, kind, role }) => ({
            id,
            title,
            category,
            description,
            image,
            group,
            tags,
            year,
            kind,
            role,
          })
        )}
      />
      <KeeperStoryPreview />
      <PortfolioCTA />
    </PortfolioShell>
  )
}
