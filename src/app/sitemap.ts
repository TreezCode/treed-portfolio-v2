import type { MetadataRoute } from 'next'
import { indexablePortfolioProjects } from '@/data/portfolio'
import { articles, articlePath } from '@/data/articles'
import { SITE_URL } from '@/lib/metadata'

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: 'https://buildwithtreez.com',
      lastModified: new Date('2026-11-03'),
      changeFrequency: 'monthly',
      priority: 1,
    },
    ...[
      'work',
      'playground',
      'playground/geometry-bench',
      'play/portal-keeper',
      'about',
      'contact',
      'privacy',
    ].map((path) => ({
      url: `https://buildwithtreez.com/${path}`,
      lastModified: new Date('2026-11-03'),
      changeFrequency: 'monthly' as const,
      priority: path === 'work' ? 0.9 : 0.6,
    })),
    {
      url: 'https://buildwithtreez.com/playground/still-atlas',
      lastModified: new Date('2026-11-14'),
      changeFrequency: 'monthly',
      priority: 0.6,
    },
    {
      url: `${SITE_URL}/articles`,
      lastModified: new Date(articles[0].date),
    },
    ...articles.map((article) => ({
      url: `${SITE_URL}${articlePath(article.slug)}`,
      lastModified: new Date(article.date),
    })),
    ...indexablePortfolioProjects.map((project) => ({
      url: `https://buildwithtreez.com/work/${project.id}`,
      lastModified: new Date('2026-11-03'),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
}
