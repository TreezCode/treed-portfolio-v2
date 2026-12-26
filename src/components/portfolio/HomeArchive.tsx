import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, Gamepad2, MapPin } from 'lucide-react'
import { articles, articleDate, articlePath } from '@/data/articles'
import { portfolioProjects, studioReleases } from '@/data/portfolio'
import { PortfolioShell, PortfolioCTA } from './PortfolioShell'
import { GeometryMark } from './PortfolioChrome'
import ArcadeLink from './ArcadeLink'
import AtlasInvitation from './AtlasInvitation'
import Treehouse from './Treehouse'
import ProjectPreview from './ProjectPreview'
import styles from './home.module.css'

const selections = [
  {
    id: 'presentsphere',
    decision:
      'I built a family gifting app where everyone can plan together without tipping off the person getting the gift.',
    action: 'Try the privacy demo',
    href: '/work/presentsphere#interactive-example',
  },
  {
    id: 'portal-keeper',
    decision:
      'I built six miniature worlds in Three.js. To get from the observatory to the sky garden, you have to find a path for the light.',
    action: 'Play the game',
    href: '/play/portal-keeper',
  },
  {
    id: 'ascension-roofing',
    decision:
      'I moved a Colorado roofing site to Next.js, kept the old links working and gave homeowners a look inside real projects.',
    action: 'See the Roof Record',
    href: '/work/ascension-roofing#a-closer-look',
  },
] as const

function Projects() {
  return (
    <section className={styles.section} id="work" aria-labelledby="selected-title">
      <div className={styles.heading}>
        <h2 id="selected-title">Selected work</h2>
        <Link href="/work">
          All {portfolioProjects.length} projects <ArrowRight size={18} />
        </Link>
      </div>
      <div className={styles.projects}>
        {selections.map(({ id, decision, action, href }) => {
          const project = portfolioProjects.find((item) => item.id === id)!
          return (
            <article key={id}>
              <ProjectPreview id={id} />
              <Link href={`/work/${id}`} className={styles.project}>
                <h3>
                  {project.title}
                  <ArrowUpRight size={22} />
                </h3>
              </Link>
              <p>{decision}</p>
              <Link className={styles.action} href={href} prefetch={false}>
                {action} <ArrowRight size={16} />
              </Link>
            </article>
          )
        })}
      </div>
    </section>
  )
}

function Playground() {
  return (
    <section className={styles.playground} aria-labelledby="play-title" id="playground">
      <div className={styles.lab}>
        <h2 id="play-title">Playground</h2>
        <p>
          What happens if you give a photo gallery a little gravity? In Still Atlas, you can spin
          the whole collection and catch a picture as it goes by.
        </p>
      </div>
      <AtlasInvitation />
      <div className={styles.more}>
        <div className={styles.experiments}>
          <Link href="/playground/geometry-bench" prefetch={false}>
            <Image src="/portfolio/geometry-bench.webp" alt="" width={144} height={96} />
            <div>
              <h3>Geometry Bench</h3>
              <p>Turn a handful of circles into a print.</p>
            </div>
            <ArrowUpRight />
          </Link>
          <ArcadeLink>
            <Image src="/portfolio/arcade/entry-small.webp" alt="" width={144} height={96} />
            <div>
              <h3>Treehouse Arcade</h3>
              <p>Pick a cabinet and play a game.</p>
            </div>
            <ArrowUpRight />
          </ArcadeLink>
        </div>
        <Link href="/playground" prefetch={false} className={styles.action}>
          Inside the Playground <ArrowRight size={17} />
        </Link>
      </div>
    </section>
  )
}

function Worlds() {
  const glasshouse = studioReleases.find((item) => item.id === 'glasshouse')!
  return (
    <section className={styles.worlds} aria-labelledby="worlds-title">
      <div className={styles.worldsText}>
        <h2 id="worlds-title">Imagined worlds</h2>
        <p>
          My animated series started as a family adventure. The same love of building little worlds
          shows up in my stream designs and games.
        </p>
      </div>
      <div className={styles.reel}>
        {['cosmic-zen', 'little-portal-studio', 'rift-riders'].map((id) => {
          const project = portfolioProjects.find((item) => item.id === id)!
          const art = id === 'little-portal-studio' ? glasshouse.image : project.image
          return (
            <Link href={`/work/${id}`} key={id} prefetch={false}>
              <div>
                <Image
                  src={art.src}
                  alt={art.alt}
                  fill
                  sizes={
                    id === 'cosmic-zen'
                      ? '(max-width:760px) 36vw, 18vw'
                      : '(max-width:760px) 56vw, 40vw'
                  }
                />
              </div>
              <h3>
                {project.title} <ArrowUpRight size={18} />
              </h3>
            </Link>
          )
        })}
      </div>
    </section>
  )
}

export default function HomeArchive() {
  return (
    <PortfolioShell>
      <section className={styles.opening} aria-labelledby="folio-title">
        <div className={styles.valley} aria-hidden="true" />
        <div className={styles.stage}>
          <div className={styles.copy}>
            <div className={styles.signature}>
              Joey Kubalak <span /> Software engineer
            </div>
            <h1 id="folio-title">
              Useful things. <br />
              <em>
                Unexpected <br className={styles.wide} />
                worlds.
              </em>
            </h1>
            <p>
              I build web apps, design games and occasionally get lost in geometry.
              <span className={styles.wide}> Welcome to my corner of Pennsylvania.</span>
            </p>
            <div className={styles.links}>
              <Link className="folio-button" href="/#work" prefetch={false}>
                Explore my work <ArrowDown size={18} />
              </Link>
              <ArcadeLink>
                <Gamepad2 size={21} /> Treehouse Arcade
              </ArcadeLink>
            </div>
          </div>
          <Treehouse arcade />
        </div>
      </section>
      <div className="folio-container">
        <Projects />
        <Playground />
        <Worlds />
        <section className={styles.section} aria-labelledby="writing-title">
          <div className={styles.heading}>
            <h2 id="writing-title">Latest writing</h2>
            <Link href="/articles">
              All articles <ArrowRight size={18} />
            </Link>
          </div>
          <div className={styles.writing}>
            {articles.slice(0, 2).map((article) => (
              <Link href={articlePath(article.slug)} key={article.slug}>
                <Image
                  src={article.cover.src}
                  width={1200}
                  height={630}
                  alt=""
                  sizes="(max-width: 580px) 100vw, (max-width: 1100px) 35vw, 18vw"
                />
                <div>
                  <time dateTime={article.date}>{articleDate(article.date)}</time>
                  <h3>{article.title}</h3>
                </div>
              </Link>
            ))}
          </div>
        </section>
        <section className={styles.about} id="about" aria-labelledby="home-about-title">
          <GeometryMark />
          <div>
            <h2 id="home-about-title">Hi, I’m Joey.</h2>
            <p>
              Treez is the name I give the part of me that wants to know how things fit together. My
              background in information security has a lot to do with how I build software. The
              floating treehouse is harder to explain.
            </p>
            <Link href="/about" className={styles.action}>
              More about me <ArrowRight size={17} />
            </Link>
          </div>
          <div className={styles.studio}>
            <span>
              <MapPin size={17} /> Pennsylvania, USA
            </span>
            <p>I run Codorus Web, my independent studio for client websites and web apps.</p>
            <Link href="/work/codorus-web" className={styles.action}>
              See how I built the studio site <ArrowUpRight size={17} />
            </Link>
          </div>
        </section>
      </div>
      <div className={styles.daybreak}>
        <PortfolioCTA />
      </div>
    </PortfolioShell>
  )
}
