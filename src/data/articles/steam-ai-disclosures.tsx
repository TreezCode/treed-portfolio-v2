import type { Article } from './types'

const pcgame = 'https://www.pcgame.com/steam-ai-statistics'
const valve = 'https://partner.steamgames.com/doc/gettingstarted/contentsurvey'
const powerGridTycoon = 'https://store.steampowered.com/app/5228130/?l=english'
const tryllColony = 'https://store.steampowered.com/app/5486590/?l=english'
const mediaFolder = '/portfolio/2026/articles/steam-ai-disclosures'
const counts = [
  { period: 'January 2024', disclosed: '20', released: '1,137', share: '1.8%' },
  { period: 'All of 2024', disclosed: '2,323', released: '17,387', share: '13.4%' },
  { period: 'November 2026', disclosed: '3,372', released: '6,076', share: '55.5%' },
]

export const steamAiDisclosures = {
  slug: 'steam-ai-disclosures-november-2026',
  title: 'More Steam games disclosed AI use in November 2026 than in all of 2024.',
  topic: 'Games',
  date: '2026-12-05T20:23:42Z',
  description:
    'Generative AI disclosures went from 13.4% of new Steam releases in 2024 to 55.5% in November 2026. I checked the release counts and read what developers disclosed.',
  intro:
    'I drew a line in the film at 2,323 games, a whole year’s worth of disclosures. I thought it was wild watching one month clear that line by 1,049 games.',
  cover: {
    src: mediaFolder + '/steam-disclosure-dots.png',
    alt: 'Each dot marks one Steam game with an AI disclosure. All of 2024 had 2,323 such releases. November 2026 alone had 3,372.',
  },
  media: {
    kind: 'video',
    src: mediaFolder + '/buildwithtreez-steam-window-seat-settle.mp4',
    poster: mediaFolder + '/opening.jpg',
    width: 1080,
    height: 1080,
    caption:
      'Steam AI disclosures from January 2024 through November 2026. A 28-second film set to “Window Seat.”',
  },
  body: (
    <>
      <h2>How busy was November?</h2>
      <p>
        My first question was whether Steam was just releasing a lot more games. It was. Steam
        averaged about 1,449 new games a month in 2024. In November 2026, 6,076 came out. So I
        looked at what share of those releases carried a disclosure.
      </p>
      <figure className="release-chart">
        <figcaption>New Steam releases with a generative AI disclosure</figcaption>
        <dl>
          {counts.map(({ period, disclosed, released, share }) => (
            <div key={period}>
              <dt>{period}</dt>
              <dd>
                <span>
                  {disclosed} of {released}
                </span>
                <strong>{share}</strong>
                <span aria-hidden="true">
                  <i style={{ width: share }} />
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </figure>
      <p>
        I used <a href={pcgame}>PCGame’s data</a> as it stood on December 5, 2026. The{' '}
        <a href={mediaFolder + '/monthly.csv'} download>
          monthly counts from the film (CSV)
        </a>{' '}
        group games by release month and reflect what developers had disclosed when PCGame looked.
        For games released from October 2026 onward, PCGame also read store pages when Steam’s data
        had no AI flag. That extra step picked up disclosures the earlier method could miss.
      </p>
      <p>
        If November’s 6,076 releases had carried disclosures at the 2024 rate, I’d have counted
        about <strong>812 games</strong>. That would have been a busy month and still well short of
        2,323. What got November over the line was that the recorded share had also more than
        quadrupled. More than half the new games that month carried a disclosure.
      </p>
      <h2>What counts as using AI?</h2>
      <p>
        <a href={valve}>Valve’s developer survey</a> asks about things a player can see, read or
        hear. A developer might use AI to make art or translate dialogue before release. A game can
        also generate new material while you play. Even the artwork that gets you to click a game on
        Steam can be the reason it has a disclosure.
      </p>
      <p>
        I found two games that came out a day apart in November. In{' '}
        <a href={tryllColony}>Tryll Colony</a>, a model running on your own PC writes the village
        newspaper and the gossip you hear in the tavern. The developers of{' '}
        <a href={powerGridTycoon}>Power Grid Tycoon</a> say they used AI for some of the images on
        their store page. They made the models and graphics inside the game by hand.
      </p>
      <p>
        Each game moves the bar by one. What I’d like to chart next is where those 3,372 November
        disclosures show up for a player. How many stop at the storefront? How many are still
        generating something after I hit Play?
      </p>
    </>
  ),
  sources: [
    { title: 'PCGame · Steam AI statistics and counting method', href: pcgame },
    { title: 'Valve · Steamworks content survey', href: valve },
    { title: 'Tryll Colony · Developer disclosure on Steam', href: tryllColony },
    { title: 'Power Grid Tycoon · Developer disclosure on Steam', href: powerGridTycoon },
  ],
} satisfies Article
