import Image from 'next/image'
import Link from 'next/link'
import { ArrowDown, ArrowRight, ArrowUpRight, Gamepad2, MapPin } from 'lucide-react'
import { articles, articleDate, articlePath } from '@/data/articles'
import { portfolioProjects, studioReleases } from '@/data/portfolio'
import { PortfolioShell, PortfolioCTA } from './PortfolioShell'
import { GeometryMark } from './PortfolioChrome'
import Treehouse from './Treehouse'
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
      'I built six light puzzles. A miniature observatory in Three.js opens the way to five rooms of mirrors, split beams and linked gears.',
    action: 'Play the game',
    href: '/play/portal-keeper',
  },
  {
    id: 'ascension-roofing',
    decision:
      'I rebuilt a Colorado roofing site in Next.js, preserving its old WordPress links and the path from a project photo to an estimate.',
    action: 'See the rebuild',
    href: '/work/ascension-roofing',
  },
]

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
              <Link href={`/work/${id}`} className={styles.project} data-project={id}>
                <div className={styles.frame}>
                  <Image
                    src={project.image.src}
                    alt={project.image.alt}
                    fill
                    sizes="(max-width: 760px) 95vw, (max-width: 1600px) 30vw, 464px"
                  />
                </div>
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
      <div>
        <h2 id="play-title">Playground</h2>
        <p>
          Sometimes I follow a question just to see where it goes. What happens if you give a photo
          gallery a little gravity?
        </p>
        <Link href="/playground" prefetch={false} className={styles.action}>
          Inside the Playground <ArrowRight size={17} />
        </Link>
      </div>
      <div className={styles.experiments}>
        <Link href="/play/wickwing" prefetch={false}>
          <Image src="/portfolio/wickwing/flight.webp" alt="" width={144} height={96} />
          <div>
            <h3>Wickwing</h3>
            <p>Lead a trail of fireflies through the night.</p>
          </div>
          <ArrowUpRight />
        </Link>
        <a href="/playground/still-atlas">
          <Image src="/portfolio/still-atlas-celestial.webp" alt="" width={144} height={96} />
          <div>
            <h3>Still Atlas</h3>
            <p>Spin a sphere of photographs and illustrations.</p>
          </div>
          <ArrowUpRight />
        </a>
        <Link href="/playground/geometry-bench" prefetch={false}>
          <Image src="/portfolio/geometry-bench.webp" alt="" width={144} height={96} />
          <div>
            <h3>Geometry Bench</h3>
            <p>Turn a handful of circles into a print.</p>
          </div>
          <ArrowUpRight />
        </Link>
        <Link href="/play/portal-keeper" prefetch={false}>
          <Image
            src="/portfolio/portal-keeper/awake-starlight.webp"
            alt=""
            width={144}
            height={96}
          />
          <div>
            <h3>The Portal Keeper</h3>
            <p>Steer a beam of light through six puzzle rooms.</p>
          </div>
          <ArrowUpRight />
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
        <div className={styles.stage}>
          <div className={styles.copy}>
            <h1 id="folio-title">
              Useful things. <br />
              <em>
                Unexpected <br />
                worlds.
              </em>
            </h1>
            <p>
              I’m <strong>Joey Kubalak</strong>, a software engineer and creative maker in
              Pennsylvania. I build web apps, design games and occasionally get lost in geometry.
            </p>
            <div className={styles.links}>
              <a className="folio-button" href="#work">
                Explore my work <ArrowDown size={18} />
              </a>
              <Link href="/arcade" prefetch={false}>
                <Gamepad2 size={21} /> Treehouse Arcade
              </Link>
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
      <PortfolioCTA />
    </PortfolioShell>
  )
}
