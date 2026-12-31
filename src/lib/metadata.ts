import type { Metadata } from 'next'

export const SITE_URL = 'https://buildwithtreez.com'
export const SITE_NAME = 'Build With Treez'

type PageMetadata = {
  title: string
  description: string
  path: string
  image?: { url: string; alt: string }
  noIndex?: boolean
}

// Set both social formats explicitly. Nested metadata does not merge field by field.
export function createPageMetadata({
  title,
  description,
  path,
  image = {
    url: '/opengraph-image',
    alt: 'A glowing treehouse floats beside the name Joey Kubalak, software engineer and creative maker.',
  },
  noIndex = false,
}: PageMetadata): Metadata {
  const socialTitle = title.includes('Joey Kubalak') ? title : `${title} | Joey Kubalak`
  const version =
    image.url === '/share/project-codorus-web' ? 'studio-20261231' : 'treehouse-20261211'
  const socialImage = {
    url:
      image.url.startsWith('/share/') || image.url === '/opengraph-image'
        ? `${image.url}?v=${version}`
        : image.url,
    width: 1200,
    height: 630,
    type: 'image/png',
    alt: image.alt,
  }
  return {
    title,
    description,
    alternates: { canonical: path },
    ...(noIndex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: 'website',
      locale: 'en_US',
      siteName: SITE_NAME,
      title: socialTitle,
      description,
      url: path,
      images: [socialImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description,
      images: [socialImage],
    },
  }
}
