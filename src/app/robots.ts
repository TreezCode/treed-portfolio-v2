import type { MetadataRoute } from 'next'
import { midnightPreview } from '@/lib/midnight'

export default function robots(): MetadataRoute.Robots {
  if (midnightPreview) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: 'https://buildwithtreez.com/sitemap.xml',
    host: 'https://buildwithtreez.com',
  }
}
