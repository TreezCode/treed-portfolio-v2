import type { MetadataRoute } from 'next'
import { indexablePortfolioProjects } from '@/data/portfolio'
import { articles, articlePath } from '@/data/articles'
import { SITE_URL } from '@/lib/metadata'
import { clubPath, midnightPublished } from '@/lib/midnight'

export default function sitemap(): MetadataRoute.Sitemap {
  const arcadeUpdated = midnightPublished ? '2026-12-13' : '2026-12-12'
  const updated: Record<string, string> = {
    work: '2026-12-31',
    'work/codorus-web': '2026-12-31',
    'work/portal-keeper': '2026-12-11',
    about: '2026-12-31',
    'playground/geometry-bench': '2026-12-11',
    playground: arcadeUpdated,
    arcade: arcadeUpdated,
    privacy: arcadeUpdated,
    'play/rooftail': '2026-12-12',
    'play/portal-keeper': '2026-12-12',
    'play/wickwing': '2026-12-12',
  }
  return [
    {
      url: SITE_URL,
      // The first two stories on the homepage change with the article registry.
      lastModified: new Date(articles[0].date),
      priority: 1,
    },
    ...(midnightPublished
      ? [
          {
            url: SITE_URL + clubPath,
            lastModified: new Date(arcadeUpdated),
            changeFrequency: 'monthly' as const,
            priority: 0.7,
          },
        ]
      : []),
    ...[
      'work',
      'playground',
      'arcade',
      'play/rooftail',
      'playground/geometry-bench',
      'play/portal-keeper',
      'play/wickwing',
      'about',
      'contact',
      'privacy',
    ].map((path) => ({
      url: `https://buildwithtreez.com/${path}`,
      lastModified: new Date(updated[path] ?? '2026-11-03'),
      changeFrequency: 'monthly' as const,
      priority: path === 'work' ? 0.9 : 0.6,
    })),
    {
      url: 'https://buildwithtreez.com/playground/still-atlas',
      lastModified: new Date('2026-12-11'),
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
      lastModified: new Date(updated[`work/${project.id}`] ?? '2026-11-03'),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
  ]
}
