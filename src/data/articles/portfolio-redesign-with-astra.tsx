import Link from 'next/link'
import Treehouse from '@/components/portfolio/Treehouse'
import { GeometryMark } from '@/components/portfolio/PortfolioChrome'
import { PortfolioComparison } from './PortfolioComparison'
import styles from './redesign.module.css'
import type { Article } from './types'

const opening = 'I gave GPT-6.3 Astra my portfolio.'
const payoff = 'It gave me fireflies.'

export const portfolioRedesign: Article = {
  slug: 'portfolio-redesign-with-astra',
  title: opening + ' ' + payoff,
  topic: 'Web design',
  date: '2026-12-11',
  description:
    'Compare five pages of my portfolio before and after an hour with GPT-6.3 Astra in Codex. Then gather 384 fireflies and see what they turn into.',
  intro:
    'We redesigned Build With Treez in about an hour. Compare five pages with the slider, then try my favorite part for yourself.',
  cover: {
    src: '/portfolio/2026/articles/portfolio-redesign-with-astra/cover.png',
    alt: 'I gave Astra my portfolio. It gave me fireflies. Golden lights surround a floating treehouse under a full moon.',
  },
  feature: {
    heading: (
      <>
        {opening.replace('GPT-6.3', 'GPT‑6.3')} <em>{payoff}</em>
      </>
    ),
    content: <PortfolioComparison />,
  },
  body: (
    <>
      <h2>I actually liked the old site.</h2>
      <p>
        I’d shared it on Facebook a few weeks earlier. I liked the green. I liked watching the
        projects drift by. And I still loved the line at the top, “Useful things. Unexpected
        worlds.”
      </p>
      <p>
        Then I got access to{' '}
        <a href="https://openai.com/index/introducing-gpt-6-3-astra/">GPT-6.3 Astra</a> in Codex. I
        wanted to see what it would do with something I’d already spent a lot of time on. My own
        portfolio seemed like a pretty safe place to get a little weird.
      </p>
      <p>
        I asked Astra to study the whole site and gave it access to my local knowledge base, where I
        keep notes on the things I build. I also pointed it to three sets of design instructions
        we’d put together for client sites, cinematic web experiences and motion. Here’s how I ended
        the brief.
      </p>
      <blockquote className={styles.quote}>
        “You have complete freedom to impress the world with your skills. Let’s see what you come up
        with.”
      </blockquote>
      <p>
        I’d given it a portfolio full of software, games and little art experiments. About 32
        minutes later, I was looking at the same four words next to a treehouse floating in the sky.
        Then I noticed a little button in the corner.
      </p>
      <h2>Go ahead. Gather the fireflies.</h2>
      <figure className={styles.demo} aria-label="Try the homepage fireflies">
        <Treehouse />
      </figure>
      <p className={styles.flowermark}>
        <GeometryMark />
        See that flower? It’s hiding in the little gold mark next to “buildwithtreez.” Those six
        overlapping circles have been there since the green version.
      </p>
      <p>
        The treehouse is an AI-generated illustration. The swarm runs in your browser. Astra wrote
        the code that gives each light a place to go. There are 48 lights on each of the six circles
        and another 96 around the outside. All 384 drift into place when you press the button.
      </p>
      <p>
        Here’s the part that got me. Follow{' '}
        <Link href="/articles/radial-symmetry">How symmetry works</Link> and you can take that same
        pattern apart, twist the petals, open it in{' '}
        <Link href="/playground/geometry-bench">The Geometry Bench</Link> and save a print. You came
        here to see what I make. Now you’ve made something.
      </p>
      <h2>Then I found the old green logo.</h2>
      <p>
        I was still excited about the swarm when I opened the Playground. All three thumbnails
        looked familiar. A little too familiar. I clicked into{' '}
        <Link href="/playground/still-atlas">Still Atlas</Link> and there was my old site, right
        down to the green logo.
      </p>
      <p>
        Still Atlas has its own HTML page. Changing the header on the rest of the site left that one
        untouched. I pointed it out and told Astra where I still liked the green, in the artwork you
        could make in the symmetry article.
      </p>
      <p>
        On the second pass, Astra put the gallery in orbit, lit up the brass edges of{' '}
        <Link href="/play/portal-keeper">The Portal Keeper</Link> and gave the drawing tool a new
        palette called Starlight. You can still pick Lichen if you miss the green.
      </p>
      <h2>How long did all of that take?</h2>
      <p>
        I sent the first message at 9:36 p.m. and had the second pass at 10:44. That’s 68 minutes
        including the time I spent clicking around and giving feedback. The projects, the games and
        the original site were already there. That hour was the redesign.
      </p>
      <p>
        I’d put the portfolio at about <strong>1% of my weekly Codex allowance</strong>. I had an
        entire WordPress site building locally at the same time, so that’s my estimate from a shared
        meter. It moved one percentage point during the first pass and three across the whole
        session.
      </p>
      <p>
        I keep going back to the first screenshot. Both versions promise “Unexpected worlds.” This
        time, there’s one right outside the front door.
      </p>
      <p>
        <Link href="/">Visit the treehouse</Link> or{' '}
        <Link href="/playground">explore the Playground</Link>.
      </p>
    </>
  ),
}
