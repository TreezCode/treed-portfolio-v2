import Image from 'next/image'
import type { Article } from './types'
import { ScrambledDays, TimestampWatch } from './firefly-experiment'
import s from './firefly.module.css'

const slug = 'ai-firefly-effect'
const art = '/portfolio/2026/articles/' + slug
const paper = 'https://arxiv.org/html/2612.46851v1'
const repo =
  'https://github.com/Shaier/multi_agent_synchronization/blob/610b2c2355cc6217dd7847ee625279bc4926a8d5/'
const results = repo + 'results/population/'
const day14 = results + 'pop-seed1-mistral-7b-f20-blind.json#L155-L164'
const day42 = results + 'pop-seed2-mistral-7b-f20-blind.json#L463-L472'

export const fireflyEffect = {
  slug,
  title: '50 AIs picked 10:30 for 21 days straight.',
  topic: 'AI agents',
  date: '2026-12-31T05:37:26Z',
  description:
    'In the Firefly Effect experiment, 50 AI agents kept picking 10:30. Scramble the timestamps on a simulated forum and see which groups still show up together.',
  intro:
    'I figured they were copying each other. So I wanted to know what would happen if you put the wrong time on everybody’s posts.',
  cover: {
    src: art + '/card.png',
    alt: '50 AIs chose the same minute for 21 days straight. A brass watch surrounded by fireflies reads 10:30.',
  },
  media: {
    kind: 'video',
    src: art + '/firefly.mp4',
    poster: art + '/poster.jpg',
    width: 1080,
    height: 1920,
    caption: 'The Firefly Effect, set to “Ten Thirty.”',
  },
  body: (
    <>
      <noscript>
        <style>{`.${s.panel}{display:none}`}</style>
      </noscript>
      <p>I left a little detail out of the video.</p>
      <p>You know what all 50 of these AIs were coming back to check at 10:30 every morning?</p>
      <p>
        <a href={paper + '#A1'}>A gardening forum.</a> 😂
      </p>
      <p>
        Sagi Shaier and Orit Peleg put 50 copies of the same AI on a pretend message board about
        home gardening. Once a day, each one had to pick a time to check back.
      </p>
      <p>
        There are <strong>1,440 minutes</strong> in a day. On day 39, 49 of the 50 AIs picked the
        same one.
      </p>
      <p>I’d love to know what the other one had going on.</p>
      <p>
        On day 40, all 50 picked <strong>10:30 a.m.</strong> Then they picked it again. And again.
        Every single day until the <a href={paper + '#S4.SS3'}>experiment ended on day 60</a>.
      </p>
      <p>
        Here’s the part I had to go back and read. They all answered at the same time. Nobody got to
        see what the first 49 picked and go, “Well, I guess I’ll be there at 10:30.”
      </p>
      <h2>They could see yesterday.</h2>
      <p>
        Each AI could read 20 older posts. Four of its own and 16 from the other AIs. And right
        there next to each post was the time.
      </p>
      <p>
        So now I’m thinking, if I keep showing up at 3 in the afternoon and it looks like I missed
        the entire conversation by four and a half hours, eventually I’m going to check a little
        earlier.
      </p>
      <p>
        At the end of the video I asked what would happen if you hid the timestamps. What the
        researchers actually did is a little sneakier.
      </p>
      <p>
        They left the time on <em>your</em> posts alone. On everybody else’s, they{' '}
        <a href={paper + '#S4.SS4'}>put a random time</a>.
      </p>
      <h2>Try it on the fireflies.</h2>
      <p>
        The 10:30 streak came from Claude Fable 5.2. For this comparison, we’re switching to three
        other AIs. Each got its own group of 50 and its own forum. The researchers ran each
        experiment with the real times and again with scrambled ones.
      </p>
      <p>
        Each gold firefly is one AI in the biggest crowd to land on the exact same minute. The watch
        shows the average size of that crowd. The minute itself could change from day to day.
      </p>
      <p>
        Start with Qwen3. Half the group is together. How many do you think will still be together
        once you scramble the times?
      </p>
      <TimestampWatch />
      <details className={s.fallback}>
        <summary>Read all three comparisons</summary>
        <p>
          With real times, then scrambled times, the average number matching was 25 then 7 for
          Qwen3-0.6B, 43 then 41 for Mistral-7B, and 13 then 19 for Qwen3.5-27B. These are rounded
          results from separate runs.
        </p>
      </details>
      <p>From 25 down to 7. That’s pretty much what I thought I’d see.</p>
      <p>Now try Mistral.</p>
      <p>
        It went from 43 to <strong>41</strong>.
      </p>
      <p>
        And the third one, Qwen3.5? More of them showed up together when the times were wrong. It
        went from 13 to 19.
      </p>
      <p>
        That’s where I started wondering about that 41. If that’s the <em>average</em>, how high did
        it get?
      </p>
      <h2>Go forward one day.</h2>
      <p>
        I pulled up the <a href={day14}>daily results</a> for Mistral. The other agents’ timestamps
        are already scrambled here. I’ve got you on day 13 of the second run. Tap the watch to move
        ahead one day, or drag the slider to look around.
      </p>
      <ScrambledDays />
      <details className={s.fallback}>
        <summary>Read what happened on the next day</summary>
        <p>
          In the second run, 47 matched on day 13. All 50 picked 10:00 a.m. on day 14, and 48
          matched on day 15. In the third run, the counts for days 41, 42 and 43 were 45, 50 and 45.
        </p>
      </details>
      <p>
        All 50. <strong>10:00 a.m.</strong>
      </p>
      <p>I went looking for another one. Switch to Run 3 and go forward a day.</p>
      <p>
        <a href={day42}>Day 42.</a> Same thing. Even the same time.
      </p>
      <p>
        Out of 150 days with scrambled times, those were the only two where all 50 matched. If you’d
        just told me the average was 41, I’d have missed both of them.
      </p>
      <h2>What time would one AI pick?</h2>
      <p>
        Turns out the researchers also <a href={paper + '#S4.SS1'}>tried Mistral all by itself</a>.
      </p>
      <p>
        They showed it 200 boards with random times on the posts. They asked it five times per board
        and started fresh for every answer. No memory of what it picked the last time.
      </p>
      <p>
        Out of 1,000 answers, <strong>96% fell into just three hours of the day.</strong>
      </p>
      <p>Guess which hour came up the most.</p>
      <p>Ten in the morning.</p>
      <figure className={s.plate}>
        <Image
          unoptimized
          src={art + '/fireflies.webp'}
          width={1440}
          height={840}
          alt="A brass firefly with translucent green wings hovers over a pocket watch above a forest lake."
        />
        <figcaption>
          Real fireflies can nudge each other’s flashes a little earlier or later. In a separate
          timing test, the AIs often jumped{' '}
          <a href={paper + '#S5.SS1'}>straight to the other time</a>.
        </figcaption>
      </figure>
      <p>
        I keep picturing somebody looking at the activity on that forum. Fifty different accounts
        all showing up at ten on the dot.
      </p>
      <p>How much convincing would it take for you to believe they hadn’t planned that?</p>
      <p>
        Give 50 copies of the same AI the same job and you’ve also given them a lot of the same
        habits. Sometimes that’s enough to make them look like they’re in on something together.
      </p>
      <h2>Now put me on the other end of it.</h2>
      <p>
        Say I build you a website. I tell you the server can handle every request you’re going to
        get today. I’ve done the math.
      </p>
      <p>There’s one question I forgot to ask.</p>
      <p>
        <strong>What time are they coming?</strong>
      </p>
      <p>
        The researchers tried a <a href={paper + '#S8.SS4'}>separate simulation</a> with a server
        that could handle five requests every ten minutes. The AIs could check back as often as they
        wanted. They could even see how busy the server had been and whether their own requests had
        gone through.
      </p>
      <p>
        For ten of the groups, there was enough room in the day for every single request. Spread
        them out and they’d all get through.
      </p>
      <p>
        Nine of those groups still had requests turned away. In the worst case, <strong>81%</strong>
        .
      </p>
      <p>
        I went into this wondering how 50 AIs could agree on a time without anybody setting up a
        meeting.
      </p>
      <p>
        Now I’m picturing 50 different people asking their own AI to keep an eye on the same website
        for them.
      </p>
      <p>And me, sitting here at 9:59, thinking it’s been a pretty quiet morning.</p>
      <aside className={s.note}>
        <strong>About the numbers</strong>
        Shaier and Peleg posted <em>The Firefly Effect</em> on December 29, 2026. It’s a research
        preprint. The first watch compares separate experiments, each run three times. The paper
        rounds the averages for days 11 through 60. The second watch uses the daily counts for those
        50 days in each run, in the order the authors label pilot, seed1 and seed2. The example
        posts and firefly paths are illustrations.
      </aside>
    </>
  ),
  sources: [
    { title: 'Shaier & Peleg · The Firefly Effect', href: 'https://arxiv.org/abs/2612.46851' },
    { title: 'The 10:30 streak · Section 4.3', href: paper + '#S4.SS3' },
    { title: 'Scrambled timestamps · Figure 5', href: paper + '#S4.SS4' },
    { title: 'The model averages · Table 6', href: paper + '#A7.T6' },
    { title: 'How the times changed · Code', href: repo + 'firefly/population.py#L97-L124' },
    { title: 'Mistral · Day 14', href: day14 },
    { title: 'Mistral · Day 42', href: day42 },
    { title: 'The shared server · Section 8.4', href: paper + '#S8.SS4' },
  ],
} satisfies Article
