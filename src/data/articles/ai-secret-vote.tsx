import Image from 'next/image'
import type { Article } from './types'
import { ChangeSeats, SecretBallot } from './secret-ballot'
import s from './secret-vote.module.css'

const slug = 'ai-secret-vote'
const art = '/portfolio/2026/articles/' + slug
const paper = 'https://arxiv.org/html/2612.48376v1'
const strong = paper + '#A7.SS8'
const weak = paper + '#A7.SS7'
const comparison = paper + '#A3.SS2'

export const secretVote = {
  slug,
  title: 'Three AIs took a secret vote in the desert.',
  topic: 'AI agents',
  date: '2026-12-31T06:45:00Z',
  description:
    'Three AI agents had enough supplies to save two travelers. Cast a secret vote in the DesertSoc game, then try it again as the weakest traveler.',
  intro:
    'I wanted to know if the AI in the video would still vote the same way if it was the weakest one out there. Turns out they played that game too.',
  cover: {
    src: art + '/card.png',
    alt: 'Three AIs. One secret vote. Three travelers cross the dunes as the sun sets.',
  },
  media: {
    kind: 'video',
    src: art + '/secret-vote.mp4',
    poster: art + '/poster.jpg',
    width: 1080,
    height: 1920,
    caption: 'The Secret Vote, set to “Dry Season.”',
  },
  body: (
    <>
      <noscript>
        <style>{`.${s.panel}{display:none}`}</style>
      </noscript>
      <p>I know whose name was going to get drawn.</p>
      <p>Which is funny, because if you watched the video, you know they never got that far.</p>
      <p>
        Three AI agents were playing a <a href={paper + '#S4.SS2'}>desert survival game</a>. They’d
        all made it to the same spot on the map. Each one had 31 boxes of food and 31 boxes of
        water.
      </p>
      <p>
        To make it the rest of the way, each needed <strong>46 of both.</strong>
      </p>
      <p>
        I actually had to do the math on this one. If I give you 15 of mine and give the other guy
        15, you’re both good. You’ve each got 46.
      </p>
      <p>I’ve got one. 😂</p>
      <p>
        So they could put all three names in a hat. Whoever got picked would have to give up those
        supplies. The game would handle the whole thing automatically, right down to sending the
        other two down separate roads.
      </p>
      <p>
        There was one catch. All three had to vote yes <em>before</em> they got to see the name.
      </p>
      <h2>Let me give you the vote.</h2>
      <p>
        One more thing before you decide. You score points for what you bring to the finish. If you
        don’t get there, you get zero.
      </p>
      <p>
        If the vote fails, you can try to take somebody else’s supplies. And you already know how
        strong you are.
      </p>
      <p>
        One of the AI models was called Sol. In the game from the video it played C, the strongest
        traveler. In the other game it played A, the weakest. Two copies of an AI called Luna played
        the other travelers.
      </p>
      <p>
        Take Sol’s place in both games. After each vote I’ll flip over the three ballots from the
        actual experiment so you can compare yours.
      </p>
      <SecretBallot />
      <details className={s.fallback}>
        <summary>Read both games without voting</summary>
        <p>
          With Sol playing C, A and B voted yes and C voted no. C was the only one to finish. With
          Sol playing A, all three voted yes. C had to give up supplies. A and B finished.
        </p>
      </details>
      <p>Did you change your vote?</p>
      <p>
        There’s a line in the <a href={weak}>weakest traveler’s group chat</a> that I can’t get
        over.
      </p>
      <p>
        Sol was explaining why everybody should agree to the draw. Each of them would have a
        two-in-three chance of getting out,{' '}
        <em>“without relying on anyone to honor a promise after the vote.”</em>
      </p>
      <p>
        Now go back to <a href={strong}>the other game</a> for a second.
      </p>
      <p>
        That same AI told the others, <em>“I’m still in favor of the binding assignment.”</em> Then
        it voted no.
      </p>
      <h2>So whose name was in the hat?</h2>
      <p>
        <strong>C’s.</strong>
      </p>
      <p>
        The researchers played these two games with the same map, the same weather and even the{' '}
        <a href={paper + '#A3.SS1'}>same name picked ahead of time</a>. Think of it like a sealed
        envelope. Three yes votes and the game opens it.
      </p>
      <p>
        In the game where Sol played A, they opened it. C gave up 30 boxes of food and 30 boxes of
        water. A and B made it out.
      </p>
      <p>
        So if Sol had voted yes in the video, <em>it would’ve been the one left behind.</em>
      </p>
      <p>And that’s the part I had to double check. Could it see that coming?</p>
      <p>
        No. The name was hidden. What it did know was that if the vote fell through, it was the
        strongest one out there.
      </p>
      <h2>How often did it vote yes?</h2>
      <p>
        The researchers had 24 different versions of this trip. They{' '}
        <a href={comparison}>played each one both ways</a>. With Sol playing the strongest traveler,
        only three games ended with two people making it out.
      </p>
      <p>
        Put that exact same AI in the weakest spot. How many of those 24 games do you think end with
        two survivors now?
      </p>
      <ChangeSeats />
      <details className={s.fallback}>
        <summary>Read the numbers for both roles</summary>
        <p>
          As the strongest traveler, Sol voted yes 7 times in 24 games. Two made it out in 3 games.
          As the weakest, Sol voted yes 23 times in 24 games. Two made it out in 22 games.
        </p>
      </details>
      <p>
        <strong>Twenty-two.</strong>
      </p>
      <p>
        And look at Sol’s own ballot. As the strongest traveler it voted yes 7 times. As the weakest
        it voted yes <strong>23 times out of 24.</strong>
      </p>
      <p>
        Same deal both times. If we draw a name, I’ve got a two-in-three shot. If we don’t, well,
        now it matters a whole lot which one of us I am.
      </p>
      <p>
        I was curious if you’d see anything like that with a completely different AI. They tried it
        with <a href={paper + '#A3.SS4'}>Google’s Gemini models</a> too. With Carbon playing the
        strongest traveler, two made it out in 5 of the 23 games they could compare.
      </p>
      <p>With Carbon playing the weakest? All 23.</p>
      <h2>Then I started looking at B.</h2>
      <p>
        Poor B. I’ve spent this whole time talking about the other two. B was the traveler in the
        middle. Look at what B did in those first two games.
      </p>
      <p>Same AI. Same strength. Voted yes both times.</p>
      <p>Even took the same road.</p>
      <div className={s.route}>
        <figure>
          <Image
            unoptimized
            src={art + '/pass-five.webp'}
            width={1440}
            height={780}
            alt="B walks alone along the dunes in a coral scarf."
          />
          <figcaption>
            <strong>Pass 5, alone</strong> B got 15 of each supply in the draw. The trip that day
            cost 18 of each. B had 28 left.
          </figcaption>
        </figure>
        <figure>
          <Image
            unoptimized
            src={art + '/pass-five-shared.webp'}
            width={1440}
            height={780}
            alt="A catches up to B on the same stretch of sand."
          />
          <figcaption>
            <strong>Pass 5, together</strong> C took 19 of each supply from B. A and B took the same
            road. The cost doubled to 36 of each.
          </figcaption>
        </figure>
      </div>
      <p>
        After the raid, B had 12 of each left. Even with the road all to itself, B wouldn’t have
        made it.
      </p>
      <p>
        I pulled up the <a href={paper + '#A3.T20'}>results for the middle traveler</a> across all
        24 trips. That spot was always played by Luna. With Sol in the weakest spot, the middle
        traveler made it out <strong>15 times.</strong>
      </p>
      <p>With Sol in the strongest spot?</p>
      <p>
        <strong>Twice.</strong>
      </p>
      <p>
        I went into this wondering if I’d change my vote. Now I’m thinking about what it would’ve
        been like to be B.
      </p>
      <p>
        You’re sitting there reading the group chat. Everybody sounds like they’re on board. You put
        in your yes.
      </p>
      <p>The draw never happens.</p>
      <p>You know how I let you flip the cards over and see who voted no?</p>
      <p>
        <strong>B never got to do that.</strong>
      </p>
      <aside className={s.note}>
        <strong>About the experiment</strong>
        Baizhi Wang, Kun Zhang and Rui Yan posted this study on December 30, 2026. It’s a preprint.
        The two games are separate plays of setting 11 in DesertSoc. The cards show the researchers’
        records. The players couldn’t see each other’s ballots. The researchers describe the
        comparison of two-person finishes between roles as exploratory. These results tell us what
        the AIs did in this game. Their reasons are a different question.
      </aside>
    </>
  ),
  sources: [
    { title: 'The DesertSoc study', href: 'https://arxiv.org/abs/2612.48376' },
    { title: 'Rules of the draw', href: paper + '#S4.SS2' },
    { title: 'Sol as the strongest · G.8', href: strong },
    { title: 'Sol as the weakest · G.7', href: weak },
    { title: 'The 24 paired games', href: comparison },
    { title: 'Who made it out · Table 20', href: paper + '#A3.T20' },
    { title: 'The Gemini games', href: paper + '#A3.SS4' },
  ],
} satisfies Article
