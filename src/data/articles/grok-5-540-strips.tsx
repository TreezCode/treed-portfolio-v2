import type { Article } from './types'
import { Puzzle, SeamMap } from './strip-puzzle'
import s from './strips.module.css'

const slug = 'grok-5-540-strips'
const art = '/portfolio/2027/articles/' + slug
const test = 'https://spacexsi.com/news/grok-5#engineering'
const columbia = 'https://www.ee.columbia.edu/ln/dvmm/shredder/'

export const stripStory = {
  slug,
  title: 'Grok 5 put 540 strips back together in 12 seconds. Where did the 984 seams come from?',
  topic: 'AI research',
  date: '2027-01-01T07:13:03Z',
  description:
    'Try a 12-second puzzle, then light up the 984 seams in a model of the shredded magazine spread that code written by Grok 5 pieced back together.',
  intro:
    'I got 539. Line up 540 strips of paper side by side and you’ve got 539 places where two edges meet. So where in the world did the other 445 come from?',
  cover: {
    src: art + '/cover.png',
    alt: '540 strips. 12 seconds. A water lily illustration comes apart in thin strips beside the question “Can you match two?”',
  },
  media: {
    kind: 'video',
    src: art + '/reel.mp4',
    poster: art + '/poster.webp',
    width: 720,
    height: 1280,
    caption: 'My version of the magazine puzzle, set to “Cut Here.”',
  },
  body: (
    <>
      <noscript>
        <style>{`.${s.panel}{display:none}`}</style>
      </noscript>
      <p>You’d think the 12 seconds would’ve been the part I got hung up on. 😂</p>
      <p>
        For <a href={test}>one of their demos</a>, the team behind Grok 5 took a 1923 magazine
        spread about Claude Monet’s water lilies, cut it into 540 strips and mixed them up.
      </p>
      <p>
        Grok wrote a program to put it back together. Then came the blind test. Could the
        program do it with a freshly cut batch of strips?
      </p>
      <p>Every single strip in the right place. All 984 seams lined up.</p>
      <p>
        Those 12 seconds were for the program to solve that fresh puzzle. Grok had already
        written the code.
      </p>

      <h2>Let me give you the same 12 seconds.</h2>
      <p>
        I cut up the illustration I made for the reel. I’ll give you the piece on the left and
        three choices for the one that goes beside it. I even made the pieces bigger for you.
      </p>
      <p>Think you can get three in a row?</p>
      <Puzzle />
      <noscript>
        <p>
          The timed puzzle needs JavaScript. You can still try the next one with a sheet of paper.
        </p>
      </noscript>

      <h2>Here’s where I lost 445 seams.</h2>
      <p>
        I only asked you to find the piece on the right. And that’s exactly how I wound up
        with 539. In my head I had one ridiculously long row of paper.
      </p>
      <p>
        Try this with six pieces. Put three across the top and three right underneath them.
        Every time two pieces share an edge, count one seam.
      </p>
      <p>How many do you see?</p>
      <SeamMap />
      <p>
        I count two across the top row and two across the bottom. That line running straight
        through the middle is the part that got me.
      </p>
      <p>
        It looks like one seam. But the piece on the top left has to match the piece below it.
        So does the one in the middle. So does the one on the right.
      </p>
      <p>That’s three more. Six pieces, seven seams.</p>
      <p>
        The Grok team gave us the totals. They didn’t say how many rows there were, so I
        worked backwards. Here’s what fits both numbers exactly. <strong>Six rows of 90.</strong>
      </p>
      <p>
        Go back to my one long row. Break it after every 90th strip until you have six rows. I just broke five of my 539 connections. I’ve got <strong>534</strong> left.
      </p>
      <p>
        Now slide the second row up against the first. You just gave all 90 pieces in that first
        row a downstairs neighbor. Do that all the way down and you’ve got five rows of 90 new
        matches. That’s <strong>450</strong> more.
      </p>
      <p><strong>534 + 450 = 984 seams.</strong></p>
      <p>I lost five and picked up 450. There’s my 445.</p>

      <h2>What were you looking at when you picked a piece?</h2>
      <p>
        A petal? The little gold line around a lily pad? You can cover up almost the whole
        picture and still see where that line wants to go.
      </p>
      <p>
        I went looking for how you’d teach a computer to do that and ended up back in 2011,
        reading about <a href={columbia}>a team at Columbia University</a> working on DARPA’s
        Shredder Challenge.
      </p>
      <p>
        The shapes of their scraps weren’t much help. So they looked at the ink. How thick
        was the stroke? Where did it run off the paper? At what angle?
      </p>
      <p>
        I love the fact that somebody could look at a tiny curve on a scrap and tag it as a
        possible “o” or “c.”
      </p>
      <p>
        In one of their tools, you could actually <em>draw</em> what you thought the next little
        bit of ink would look like and let the computer go hunting for it.
      </p>
      <p>
        I’d love to know what Grok’s program was looking for. That part’s missing from the demo.
      </p>
      <p>
        But now I’m thinking about the little window on the front of a paper shredder.
      </p>
      <p>
        I could look through that thing, see half a letter on a strip of paper and feel pretty
        good about it.
      </p>
      <p>Somewhere in there is the other half.</p>
    </>
  ),
  sources: [
    { title: 'Grok 5 · The magazine test, SpaceX Super Intelligence', href: test },
    { title: 'How the Columbia team matched scraps · DARPA Shredder Challenge, 2011', href: columbia },
  ],
} satisfies Article
