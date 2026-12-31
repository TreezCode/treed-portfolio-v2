import { PortfolioShell } from '@/components/portfolio/PortfolioShell'
import { articles, articleDate, articlePath } from '@/data/articles'
import { createPageMetadata } from '@/lib/metadata'
import ArticleArchive from './ArticleArchive'

export const metadata = createPageMetadata({
  title: 'Articles on AI, robotics and creative coding',
  description:
    'Explore AI experiments, robotics research and creative coding with Joey Kubalak. Try the interactive examples and follow the links to the original research.',
  path: '/articles',
  image: { url: '/share/articles', alt: 'Articles by Joey Kubalak on Build With Treez' },
})

export default function ArticlesPage() {
  // Keep story bodies, sources and interactive experiments out of the archive bundle.
  const stories = articles.map(({ slug, title, date, topic, description, cover }) => ({
    slug,
    title,
    date,
    topic,
    description,
    cover,
    href: articlePath(slug),
    dateLabel: articleDate(date),
  }))
  return (
    <PortfolioShell active="articles">
      <ArticleArchive stories={stories} />
    </PortfolioShell>
  )
}
