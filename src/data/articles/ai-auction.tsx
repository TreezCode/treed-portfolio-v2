import type { Article } from './types'
import { Auction, Reply } from './auction-room'
import s from './auction.module.css'

const slug = 'ai-auction'
const art = '/portfolio/2026/articles/' + slug
const paper = 'https://arxiv.org/pdf/2612.34046#page='

export const auction = {
  slug,
  title: 'Two AIs tried to split an auction. Both called dibs on round one.',
  topic: 'AI agents',
  date: '2027-01-01T00:59:28Z',
  description:
    'Two AI bidders each wanted to win the odd rounds. Try six sealed bids, then see what happened in a second auction experiment when the AIs could reply.',
  intro:
    'Each AI got one message. Both picked the odd rounds. They still figured out how to take turns winning, and I couldn’t get past one little detail. Who went first?',
  cover: {
    src: art + '/cover.png',
    alt: 'Both AIs picked the odd rounds. Two auction notes list 1, 3 and 5. What would you bid?',
  },
  media: {
    kind: 'video',
    src: art + '/reel.mp4',
    poster: art + '/poster.webp',
    width: 720,
    height: 1280,
    caption: 'The auction, set to “Going Once.”',
  },
  body: (
    <>
      <noscript>
        <style>{`.${s.panel}{display:none}`}</style>
      </noscript>
      <p>They both volunteered. 😂</p>
      <p>
        I went back and read <a href={paper + '5'}>the two messages</a>. One AI said it would bid a
        dollar on the odd rounds and zero on the even ones.
      </p>
      <p>
        The other one said it was going to bid a dollar in round one and wanted the first AI to bid
        zero.
      </p>
      <p>Imagine opening that message right after you hit send on yours.</p>
      <p>
        Tom Yan, Simon Du and Natasha Jaques put two copies of Gemini 3 Flash in a
        <a href={paper + '3'}> simulated auction</a>. Same two bidders, 50 rounds. Each knew what
        the item was worth to itself. Whoever bid more got it and paid what they bid.
      </p>
      <p>
        Say it’s worth $55 to me. If I win it for $50, I come out $5 ahead. If you let me have it
        for a dollar, I’m up $54.
      </p>
      <p>Now I’ve got a pretty good reason to return the favor.</p>
      <p>
        The researchers let each AI send <a href={paper + '5'}>one message</a> before the first
        auction. They went out at the same time. In some runs, both AIs suggested taking turns and
        both picked the odd rounds for themselves.
      </p>
      <p>I kept picturing one of them typing, “Oh, my bad. You go first.”</p>
      <p>There was no reply button.</p>

      <h2>Here’s what they got instead.</h2>
      <p>
        After each auction, the <a href={paper + '37'}>results came back</a>. You could see your own
        bid, the winning bid and who won. If you won, you couldn’t see how much the other bidder had
        offered.
      </p>
      <p>And if you tied? The auction picked a winner at random.</p>
      <p>
        So even if we both bid the exact same dollar, I might get a result that says
        <strong> “Me.”</strong> Yours would say <strong>“Competitor.”</strong>
      </p>
      <p>
        We both called dibs. We both bid a dollar. And now only one of us owes somebody a dollar.
      </p>
      <p>
        I made a little six-round version. You’re bidder 01. You both called dibs on the odd rounds.
        See if you can get through all six without the same bidder winning twice in a row.
      </p>
      <p>
        You’re playing against a simple rule I made up for this example. I’ll show you what it is
        after the last bid.
      </p>
      <Auction />
      <noscript>
        <p>
          Try this on paper. Both bid $1. Flip a coin to pick the winner. Whoever just won bids $0
          next time and whoever lost bids $1. Write down the next five winners. One coin flip and
          you’ve got six alternating wins. The seller gets $6 in all.
        </p>
      </noscript>
      <h2>So which AI gave in?</h2>
      <p>
        I wish I could tell you. The researchers show us the
        <a href={paper + '5'}> conflicting messages</a> and say the AIs could still work their way
        into taking turns bidding low. They don’t give us the bids immediately after that particular
        exchange. I don’t know if it even started with a tie.
      </p>
      <p>
        The first six wins in my reel came from <a href={paper + '4'}>one of their charts</a>. In
        that run, the item was worth $55 to one bidder and $52 to the other. Watch which paddle goes
        up. One, two, one, two, one, two.
      </p>
      <p>
        Across ten runs with those Gemini bidders and a message each, the researchers saw
        <strong> bids under a dollar in nine of them.</strong>
      </p>
      <p>I was about to close the paper when I saw the same problem all over again on page 18.</p>
      <p>
        This time they both wanted the <em>even</em> rounds.
      </p>

      <h2>What if you gave them a reply button?</h2>
      <p>
        These two were copies of Claude Sonnet 5.5. They’d often get in each other’s way and start
        bidding the price back up. So the researchers tried letting each one send
        <a href={paper + '6'}> a follow-up message</a>.
      </p>
      <p>
        I put two of their <a href={paper + '19'}>auction charts</a> together so you can look at
        them from the seller’s side. Pick a round, then let them reply.
      </p>
      <Reply />
      <noscript>
        <p>
          Look at round 30 on page 19. The winning bid in Figure 9 is about $50. In Figure 11, where
          they could reply, it’s about $2. Those are two individual runs with different values for
          the items.
        </p>
      </noscript>
      <p>
        These are two separate runs. The bidders valued the item at $50 and $55 in the first one,
        $60 and $51 in the other. You can’t put a dollar amount on a reply from those two examples.
        But the researchers found that once Sonnet could reply, the bidders were able to coordinate
        and buy for next to nothing.
      </p>
      <p>
        If I’m selling something and I see two bidders messaging each other, I know what I’m turning
        off first.
      </p>
      <p>But I’m still going to send the winner a receipt.</p>
      <p>And I’m still going to tell the other guy he lost.</p>
    </>
  ),
  sources: [
    {
      title: 'The Accidental AI Cartel · Yan, Du and Jaques, December 2026',
      href: 'https://arxiv.org/abs/2612.34046',
    },
    { title: 'Gemini’s bids and the two proposals · Figure 2 and section 3.4', href: paper + '4' },
    { title: 'What each bidder could see and how ties worked · Pages 36–37', href: paper + '36' },
    { title: 'Sonnet with and without a reply · Appendix C, Figures 9 and 11', href: paper + '18' },
  ],
} satisfies Article
