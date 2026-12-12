import HomeArchive from '@/components/portfolio/HomeArchive'
import { SITE_URL } from '@/lib/metadata'

export default function Home() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebSite',
            name: 'Build With Treez',
            url: SITE_URL,
            creator: { '@id': `${SITE_URL}/#joey` },
          }),
        }}
      />
      <HomeArchive />
    </>
  )
}
