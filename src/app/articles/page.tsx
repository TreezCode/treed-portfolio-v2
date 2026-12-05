import Image from 'next/image'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { PortfolioShell } from '@/components/portfolio/PortfolioShell'
import { articles, articleDate, articlePath } from '@/data/articles'
import { createPageMetadata } from '@/lib/metadata'
import styles from './articles.module.css'

export const metadata = createPageMetadata({
  title: 'Articles',
  description:
    'First-person stories from Joey Kubalak about the questions he follows, what he makes, and what he finds along the way.',
  path: '/articles',
  image: { url: '/share/articles', alt: 'Articles by Joey Kubalak on Build With Treez' },
})

export default function ArticlesPage() {
  return (
    <PortfolioShell active="articles">
      <div className={`folio-container ${styles.index}`}>
        <header className={styles.indexLead}>
          <h1>
            Articles<span>.</span>
          </h1>
          <p>
            When something makes me look twice, I like to dig into it. Here’s what I found and what
            I made along the way.
          </p>
        </header>
        {articles.map((article) => (
          <article key={article.slug} className={styles.entry}>
            <Image
              src={article.cover.src}
              width={1200}
              height={630}
              alt={article.cover.alt}
              sizes="(max-width: 760px) 100vw, 52vw"
              className={styles.cover}
            />
            <div className={styles.entryText}>
              <div className={styles.facts}>
                <span className={styles.topic}>{article.topic}</span>
                <time dateTime={article.date}>{articleDate(article.date)}</time>
              </div>
              <h2>
                <Link href={articlePath(article.slug)}>{article.title}</Link>
              </h2>
              <p>{article.description}</p>
              <span className={styles.readLink} aria-hidden="true">
                Read article <ArrowRight size={18} />
              </span>
            </div>
          </article>
        ))}
      </div>
    </PortfolioShell>
  )
}
