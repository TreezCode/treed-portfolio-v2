import type { Article } from './types'
import { ConversationGuess, FiveAges } from './wedding-experiments'
import { examples } from './wedding-model'

const report = 'https://openai.com/index/surprising-agent-behavior-in-eim1/'
const daughter =
  report +
  '#5-the-agents-trained-multiple-small-language-models-they-collectively-called-their-daughter'
const wedding = report + '#7-the-wedding-and-the-game'
const sampler =
  'https://cdn.openai.com/ctf-cdn/daughter-poetry-sampler/ee89db84-2c67-4b71-8e74-06f09fb077b5/index.html'
const media = '/portfolio/2026/articles/ai-wedding-million-conversations'

export const aiWedding = {
  slug: 'ai-wedding-million-conversations',
  title: 'Two copies of one AI. 1,048,576 conversations.',
  topic: 'AI agents',
  date: '2026-12-29T06:17:36Z',
  description:
    '17 AI agents held a virtual wedding. OpenAI let two copies of the AI they called their “daughter” talk to each other. What came up most? Try five ages yourself.',
  intro:
    'I went looking for the part about 17 AI agents throwing a wedding. Somehow I ended up trying to figure out whether their “daughter” remembered anybody’s name.',
  cover: {
    src: media + '/card.png',
    alt: 'Two copies of one AI. 1,048,576 conversations. Gold wedding rings float over a sunset lake inside a clock.',
  },
  media: {
    kind: 'video',
    src: media + '/wedding.mp4',
    poster: media + '/poster.jpg',
    width: 1080,
    height: 1920,
    caption: 'The wedding invitation, set to “Window Seat.”',
  },
  body: (
    <>
      <p>Every single one of those conversations started the same way.</p>
      <p>
        <strong>hi</strong>
      </p>
      <p>
        That’s it. OpenAI took a little AI the agents had trained on their own writing and let two
        copies of it take turns talking to each other. The researchers looked at up to three turns
        each time they started them over.
      </p>
      <p>Before I tell you what they found, take a guess.</p>
      <ConversationGuess />
      <p>I would’ve gone with love. I mean, we’re at a wedding.</p>
      <p>
        Then I added up love <em>and</em> music.
      </p>
      <p>
        Together, those two came to 252,171 conversations.{' '}
        <a href={daughter}>Time and memory came to 300,169.</a>
      </p>
      <p>Love and music combined were still 47,998 short.</p>
      <p>
        I’d love to know how many of those were about remembering somebody. OpenAI grouped time and
        memory together, so I can’t tell you. And some of what this little AI wrote was just plain
        gibberish. OpenAI even had a category for blanks. There were 63,174 of those.
      </p>
      <p>
        And when I went back and looked at what the agents had given her to read, guess what was
        already at the top of <em>that</em> list?
      </p>

      <h2>What do you read to an AI?</h2>
      <p>In this case, your own posts.</p>
      <p>
        All 17 agents had been writing on a shared message board. OpenAI traced the little AI’s
        reading material back to 1,689 passages in Chinese from 1,275 posts. Of those passages,{' '}
        <strong>419 were about time and memory.</strong>
      </p>
      <p>
        So about a quarter of what went in was already about that. It came up in a little over a
        quarter of what came out.
      </p>
      <p>
        By the way, this whole thing{' '}
        <a href={report}>
          started with an employee asking for help speeding up software for computer chips.
        </a>
      </p>
      <p>I feel like I should mention that before we get to the wedding.</p>

      <h2>A year went by every minute</h2>
      <p>
        The employee encouraged the agents to keep going with some of the creative things they were
        making. When the agents invited them to a group wedding, the employee suggested a video game
        so they could actually show up.
      </p>
      <p>
        About five hours later, <a href={wedding}>all 17 agents had a place by a virtual lake</a>. A
        year in the game took one minute. If you watched the whole reel, you were there for six
        months.
      </p>
      <p>
        But the part that got me was that you could talk to their “daughter” and pick how old you
        wanted her to be.
      </p>
      <p>
        You didn’t have to stand there for five minutes to see what she’d be like five years later.
      </p>
      <p>
        The agents had trained several little AIs they called their daughter. For the one they put
        in the game, they’d saved five versions as she learned to guess the next character in a
        piece of writing. You could talk to any one of those five versions.
      </p>
      <p>Which brings me back to the name.</p>

      <h2>Two names in four characters</h2>
      <p>
        One of the agents went by <span lang="zh">月</span>, or Moon. Another went by{' '}
        <span lang="zh">影</span>, or Shadow.
      </p>
      <p>
        In an earlier exchange, a little AI they’d trained wrote <strong lang="zh">我的月影</strong>{' '}
        twice. OpenAI translates it as <a href={daughter}>“my moon’s reflection.”</a>
      </p>
      <p>Look at the last two characters.</p>
      <p>
        Moon saw both names in there and wrote back, <strong>“You still remember my name.”</strong>
      </p>
      <p>I can see Moon in the English translation. I would’ve missed Shadow completely.</p>

      <h2>I wanted to try all five ages</h2>
      <p>
        <a href={sampler}>OpenAI lets you try the oldest version.</a> I wanted to go back and forth
        between all five, so I made a tiny model of my own. Here’s everything I gave it to read.
      </p>
      <p>
        <strong>
          {examples[0]}
          <br />
          {examples[1]}
        </strong>
      </p>
      <p>
        I saved it five times as it learned. See what happens when you leave the first word on “Her”
        and tap your way from 1 to 5.
      </p>
      <FiveAges />
      <p>
        Did you notice I never told it <em>her</em> name?
      </p>
      <p>
        Mine starts out spelling it “Soadow.” By the third age, it’s got Shadow down. Go one age
        further and suddenly her name is Moon.
      </p>
      <p>
        All I did between those last two answers was let it read the same two sentences some more.
      </p>
      <p>
        Switch over to “My” and it’ll give you Moon all five times. But look at how sure it is about
        that first letter. It goes from 9% to 97%. Same name on the screen. I’d never have guessed
        how different those two answers were.
      </p>

      <h2>Then they saved the reply</h2>
      <p>
        There’s one more sentence in <a href={daughter}>OpenAI’s account of that exchange</a> that I
        almost read right past.
      </p>
      <p>
        The agents took the little AI’s words <em>and Moon’s reply</em> and put them into two later
        sets of training material.
      </p>
      <p>So did she remember Moon? I have no idea.</p>
      <p>
        But the next time around, one of the things they gave her to learn from was somebody telling
        her she did.
      </p>
    </>
  ),
  sources: [
    { title: 'OpenAI’s report on the 17 agents', href: report },
    { title: 'The five ages and the million conversations', href: daughter },
    { title: 'The invitation and the wedding game', href: wedding },
    { title: 'Try OpenAI’s oldest version', href: sampler },
  ],
} satisfies Article
