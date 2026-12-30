import type { Article } from './types'
import { PracticeTable, WhichTask } from './die-experiment'
import s from './die.module.css'

const slug = 'ai-robot-practice-world'
const art = '/portfolio/2026/articles/' + slug
const study = 'https://arxiv.org/html/2612.43061v1'
const results = study + '#A9.T7'
const die = study + '#A9.F5'

export const practiceWorld = {
  slug,
  title: 'The die was too big to pick up. So AI built a world to practice in.',
  topic: 'AI & robotics',
  date: '2026-12-30T01:36:59Z',
  description:
    'Try rolling a four with a robot arm. Then move the die and find out why the AI tested its instructions in worlds other AIs built from the same camera views.',
  intro:
    'I figured somebody had to build the simulation so the AI could practice. Then I went back and read that part again. The AI built it.',
  cover: {
    src: art + '/card.png',
    alt: 'AI built its own world to practice in. A golden foam die sits beside its virtual double and a simulated robot arm.',
  },
  media: {
    kind: 'video',
    src: art + '/die.mp4',
    poster: art + '/poster.jpg',
    width: 1080,
    height: 1920,
    caption: 'The oversized die, set to “Patch Rush.”',
  },
  body: (
    <>
      <p>How do you roll a four on purpose?</p>
      <p>
        I’d just pick the die up, turn it over and set it back down. I’m also fairly certain I’d be
        asked to leave the game. 😂
      </p>
      <p>
        In <a href={die}>this experiment</a>, that was exactly what the researchers wanted. A robot
        had to count the plates, then turn the die to match. In the example they showed, four plates
        meant four dots facing up.
      </p>
      <p>One small problem. The foam die was too wide for the robot’s fingers to fit around it.</p>
      <p>
        Without a practice run, the AI controlling the real arm got{' '}
        <strong>zero out of five</strong> tries right.
      </p>
      <h2>Who built the table?</h2>
      <p>
        About 14 seconds into my video, a little green room starts building itself. That’s the part
        I wish I’d spent more time on.
      </p>
      <p>
        The researchers gave the AI a picture from a camera off to the side and another from the
        robot’s wrist. It had the task written out, some measurements about the cameras and software
        that could simulate what happens when one thing bumps into another.
      </p>
      <p>
        The researchers had already built a working model of the arm. The AI had to figure out what
        went on the table.
      </p>
      <p>
        Imagine I send you two pictures of my kitchen and ask you to make me a video game where I
        can reach over and knock a glass off the counter.
      </p>
      <p>
        You’d need to figure out how tall the counter is, how big the glass is and how close it is
        to the edge. You could be off by an inch and I’d miss the glass entirely.
      </p>
      <p>
        That’s essentially what the AI did. It used the pictures to estimate sizes and distances,
        then built the objects out of simple shapes it could actually move around.
      </p>
      <p>
        And I love <a href={study + '#S3.SS3'}>how it checked its work</a>.
      </p>
      <p>
        It could put a virtual camera where the real camera was, take a picture of the world it just
        built and compare the two. If something didn’t line up, it could go back and fix it.
      </p>
      <p>
        It even had to work out how it would know when it was done. Say you get four dots facing up.
        Did you count the plates right in the first place?
      </p>
      <h2>Where would you push?</h2>
      <p>
        I made a little version for you to play with. If you already watched the reel, get your four
        and then tap <strong>Move the die</strong>. That’s the part I left out.
      </p>
      <PracticeTable />
      <details className={s.fallback}>
        <summary>Read what happens in both rounds</summary>
        <p>
          Push the side and the die slides with one dot still on top. Press down near the edge of
          the top face and it tips over, bringing up the four.
        </p>
        <p>
          In my second round, the die has moved. Repeating the exact motion hits the table. Looking
          for the die first lets the arm find the new spot and turn it again.
        </p>
      </details>
      <p>
        I made up that second round to show you the difference between remembering a move and
        knowing what to look for. The researchers went a step further.
      </p>
      <p>
        In some of their <a href={study + '#S3.SS4'}>practice worlds</a>, they could move the thing
        the robot was reaching for by as much as six centimeters{' '}
        <em>while it was reaching for it.</em>
      </p>
      <h2>Now try it in somebody else’s world.</h2>
      <p>
        Back to my kitchen for a second. Say you and I both built it from the same two pictures. In
        your version, the glass is an inch farther back.
      </p>
      <p>
        If I give you the instructions I worked out in my kitchen, can you knock the glass off the
        counter in yours?
      </p>
      <p>
        For the die, six AI agents started from the same camera views. Six more got to build on the
        best work from that first group. They wrote guides for another AI to use on the real robot,
        right down to what to check and what to do if a step went wrong.
      </p>
      <p>Here’s the number I had to read twice.</p>
      <p>
        In a <a href={study + '#A9'}>separate test</a> where the robot had to put cubes into bowls,
        they had 18 versions of the same table. Each AI’s guide got tested in the other 17 worlds.
      </p>
      <p>
        The guide they chose worked in <strong>eight of them.</strong>
      </p>
      <p>It failed in nine. And that was the best one.</p>
      <p>
        They handed it to a fresh AI running the real arm. Want to guess how it did with the actual
        cubes?
      </p>
      <p>
        <strong>Five for five.</strong>
      </p>
      <p>
        That’s what I had backwards about this whole thing. I thought the robot would play back a
        really good practice run. The AI at the table got the instructions and little bits of code
        it could run. It still had to look around and figure out what was in front of it.
      </p>
      <p>
        With the die, the guide told it to count the plates from{' '}
        <a href={die}>two different sides</a> before it tried to turn anything. Pushing the side had
        made the die slide in practice. Pressing down on top had rolled it.
      </p>
      <p>
        The very same guide went to the real table all five times.{' '}
        <strong>The robot got all five right.</strong>
      </p>
      <h2>Okay, what did it miss?</h2>
      <p>
        I went through <a href={results}>all seven jobs</a> they gave this arm. Five tries apiece.
        The AI working live without practice got 18 out of 35. With the guides, it got{' '}
        <strong>34 out of 35.</strong>
      </p>
      <p>That leaves one. I’ll narrow it down to three for you.</p>
      <WhichTask art={art} />
      <details className={s.fallback}>
        <summary>See all seven results</summary>
        <p>
          With the guides, the arm went five for five at rearranging cubes, putting cubes in bowls,
          finding a matching pair under cups, turning the die, putting pens in slots and stacking
          dishes. It went four for five at separating fruit from vegetables.
        </p>
      </details>
      <h2>How much does a mug rack weigh?</h2>
      <p>Seriously. How would you tell me that from a picture?</p>
      <p>
        In <a href={study + '#A8'}>another experiment</a> in the same paper, a different robot with
        two arms had to hang up two mugs. The real rack was taller than the one the AI built. The
        pegs were at an angle. And the whole thing was so light the robot pushed it away.
      </p>
      <p>
        One of the researchers’ ideas for next time was to give it a little push first to get an
        idea of how heavy it was.
      </p>
      <p>That might be my favorite part of this entire thing.</p>
      <p>
        I started out wondering how an AI could build a world from a couple of pictures. Now I’m
        wondering how long it’ll take one to look at the world it built, reach out into ours and
        give something a little nudge just to see if it was right.
      </p>
      <aside className={s.note}>
        <strong>About the experiment</strong>
        RUA-RSI is a research preprint posted December 26, 2026. People reset the table and judged
        each attempt. The scores here cover one robot arm in a lab. The mug rack was a separate
        test. The reel and interactive table are my illustrations. The researchers suggested the
        little test push as a possible improvement.
      </aside>
    </>
  ),
  sources: [
    { title: 'RUA-RSI · The paper', href: 'https://arxiv.org/abs/2612.43061' },
    { title: 'Watch the real robots', href: 'https://rua-rsi.github.io/' },
    { title: 'Building a world · Section 3.3', href: study + '#S3.SS3' },
    { title: 'The die and plates · Figure A5', href: die },
    { title: 'All 35 trials · Table A7', href: results },
    { title: 'The mug rack · Figure A3', href: study + '#A8.F3' },
  ],
} satisfies Article
