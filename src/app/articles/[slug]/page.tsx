import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft, ArrowUpRight } from 'lucide-react'
import { PortfolioShell } from '@/components/portfolio/PortfolioShell'
import { articles, articleDate, articlePath } from '@/data/articles'
import { createPageMetadata, SITE_URL } from '@/lib/metadata'
import styles from '../articles.module.css'

type Props = { params: Promise<{ slug: string }> }

const author = { name: 'Joey Kubalak', path: '/about' }

export const dynamicParams = false

export function generateStaticParams() {
  return articles.map(({ slug }) => ({ slug }))
}

function getArticle(slug: string) {
  return articles.find((article) => article.slug === slug) ?? notFound()
}

export async function generateMetadata({ params }: Props) {
  const article = getArticle((await params).slug)
  const metadata = createPageMetadata({
    title: article.title,
    description: article.description,
    path: articlePath(article.slug),
    image: { url: article.cover.src, alt: article.cover.alt },
  })
  return {
    ...metadata,
    keywords: [article.topic],
    openGraph: {
      ...metadata.openGraph,
      type: 'article' as const,
      publishedTime: article.date,
      authors: [author.name],
      section: article.topic,
    },
  }
}

export default async function ArticlePage({ params }: Props) {
  const article = getArticle((await params).slug)
  const media = article.media
  const url = new URL(articlePath(article.slug), SITE_URL).href
  const blogPosting = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    '@id': `${url}#article`,
    mainEntityOfPage: url,
    headline: article.title,
    description: article.description,
    image: new URL(article.cover.src, SITE_URL).href,
    datePublished: article.date,
    articleSection: article.topic,
    author: {
      '@type': 'Person',
      '@id': `${SITE_URL}/#joey`,
      name: author.name,
      url: new URL(author.path, SITE_URL).href,
    },
  }
  return (
    <PortfolioShell active="articles" detail>
      <article
        className={`folio-container ${styles.story}`}
        data-feature={article.feature ? 'true' : undefined}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(blogPosting).replace(/</g, '\\u003c') }}
        />
        <header className={styles.opening} data-media={media ? 'true' : undefined}>
          <div className={styles.openingText}>
            <div className={styles.trail}>
              <Link href="/articles">
                <ArrowLeft size={15} aria-hidden="true" /> Articles
              </Link>
              <span className={styles.topic}>{article.topic}</span>
            </div>
            <h1>{article.feature?.heading ?? article.title}</h1>
            <p className={styles.intro}>{article.intro}</p>
            <div className={styles.facts}>
              <Link href={author.path} rel="author">
                {author.name}
              </Link>
              <time dateTime={article.date}>{articleDate(article.date)}</time>
            </div>
          </div>
          {media && (
            <figure
              className={styles.media}
              data-portrait={
                media.kind === 'video' && media.height > media.width ? 'true' : undefined
              }
            >
              {media.kind === 'video' ? (
                <video
                  controls
                  playsInline
                  preload="none"
                  width={media.width}
                  height={media.height}
                  poster={media.poster}
                  src={media.src}
                  aria-label={media.caption}
                >
                  <a href={media.src}>Open the video file</a>
                </video>
              ) : (
                <Image
                  src={media.src}
                  alt={media.alt}
                  width={media.width}
                  height={media.height}
                  sizes="(max-width: 760px) 100vw, 45vw"
                />
              )}
              <figcaption>{media.caption}</figcaption>
            </figure>
          )}
        </header>
        {article.feature?.content}
        <div className={styles.reading}>
          <div className={styles.body}>{article.body}</div>
          {!!article.sources?.length && (
            <aside className={styles.sources} aria-label="Sources">
              <h2>Sources</h2>
              <ul>
                {article.sources.map(({ title, href }) => (
                  <li key={href}>
                    <a href={href}>
                      {title}
                      <ArrowUpRight size={16} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </div>
        <Link className={`folio-text-link ${styles.back}`} href="/articles">
          <ArrowLeft size={17} aria-hidden="true" /> All articles
        </Link>
      </article>
    </PortfolioShell>
  )
}
