import Link from 'next/link'
import type { Article } from './types'
import { NextWord } from './next-word'

const report = 'https://www.vals.ai/research/hand-built-language-model'
const timeline = report + '#how-it-went'
const tests = report + '#probing-it'
const charts = 'https://www.vals.ai/blogs/2026-12-13-hand-built-language-model/'
const scores = charts + 'scores.09145847.svg'
const village = charts + 'surprise.c06f2aca.svg'
const mangoes = charts + 'tape.6a4b8cd4.svg'
const problems = 'https://github.com/openai/grade-school-math#dataset-details'
const mediaFolder = '/portfolio/2026/articles/vals-ai-200-agents-73-hours'

export const valsAgents = {
  slug: 'vals-ai-200-agents-73-hours',
  title: '200 AI agents built a language model in 73 hours. Then came five words.',
  topic: 'AI agents',
  date: '2026-12-27T16:53:06Z',
  description:
    'What could the AI built by 200 agents in 73 hours actually do? I’ll give you the same five words Vals AI gave Loch Ericht. It got 400 tries.',
  intro:
    'I made a whole video about 200 AI agents building another AI in 73 hours. And the part I keep coming back to didn’t even make the video.',
  cover: {
    src: mediaFolder + '/200-agents.png',
    alt: '200 AI agents. 73 hours. Gold and sea-glass lights orbit the four layers of a chip representing the language model.',
  },
  media: {
    kind: 'video',
    src: mediaFolder + '/ai-builds-ai.mp4',
    poster: mediaFolder + '/poster.jpg',
    width: 1080,
    height: 1920,
    caption: 'AI builds AI, set to “Soft Lead.”',
  },
  body: (
    <>
      <NextWord source={tests} />
      <p>Okay, now add two numbers in your head.</p>
      <p>They’re each 120 digits long.</p>
      <p>
        I’m going to need a pencil. And I’m going to need you to quit talking to me for a little
        bit.
      </p>
      <p>
        The same AI that finished that sentence could{' '}
        <a href={tests}>add numbers up to 120 digits long</a>. So how in the world did it get so
        good at the part I’d have trouble with and struggle with the part I didn’t even have to
        think about?
      </p>

      <h2>What were they doing for 73 hours?</h2>
      <p>
        Say you start them at 9 on Monday morning. By 10 Thursday morning, you’ve got a language
        model. The agents called theirs <a href={report + '#result'}>Loch Ericht</a>.
      </p>
      <p>
        Want to guess what time they had a version that got every question on the arithmetic test
        right?
      </p>
      <p>
        <strong>9:37 Monday morning.</strong>
      </p>
      <p>
        <a href={scores}>Thirty-seven minutes in</a>. That test went up to 30 digits. The 120-digit
        addition came later, when Geby Jaff, the researcher at Vals AI who set this whole thing up,
        decided to see how far he could push it.
      </p>
      <p>At 9:37, half the agents hadn’t even started.</p>
      <p>
        Jaff started with 100 Codex agents. Think of each one as an AI you can give a job to. About{' '}
        <a href={timeline}>20 hours in</a>, he brought in another 100. Later he asked the two groups
        to combine their work. He stopped the whole experiment at 73 hours.
      </p>
      <p>
        Remember the{' '}
        <Link href="/articles/anthropic-ai-agents-23-seconds">
          two AIs that worked out a schedule in 23 seconds
        </Link>{' '}
        at Anthropic? Different experiment, but these agents had their own message board too.
      </p>
      <p>
        They wrote <a href={timeline}>153,117 posts</a>. That’s about 35 a minute. I’d still be
        typing my introduction.
      </p>

      <h2>How do you build an AI without training it?</h2>
      <p>
        That line in my video needs a little explaining. The 200 agents were running{' '}
        <a href={report + '#elicitation'}>GPT-Ada</a>, which had already been trained. It’s the AI
        they built that had to skip training.
      </p>
      <p>
        Inside a language model are a whole lot of numbers that help determine what comes out next.
        Normally, you show it example after example and a computer adjusts those numbers based on
        how far off the guesses are.
      </p>
      <p>
        <a href={report + '#the-rules'}>Jaff’s rules</a> made the agents work out what the numbers
        should be themselves. They could write code to do it. Jaff gave them pointers and they got
        scores back as they went. They couldn’t see the questions on the hidden tests.
      </p>
      <p>
        For the math, they managed to build{' '}
        <a href={report + '#what-they-built'}>a little calculator right into the model</a>. Once
        you’ve figured out how to carry the one, you can keep doing it for a very long time.
      </p>
      <p>What’s the rule for which word comes after “of”?</p>
      <p>
        That’s where a good chunk of those three days went. The agents typed up a dictionary of
        about 15,000 words. They added spelling rules. Then they went{' '}
        <a href={timeline}>14 hours without budging their score</a> on a test that had them predict
        what came next in articles from Wikipedia.
      </p>

      <h2>Have you ever been to Zorvantis?</h2>
      <p>Me neither. Jaff made it up.</p>
      <p>
        He wrote a paragraph about a village with that name and measured how hard it was for Loch
        Ericht to guess each letter as it read along.
      </p>
      <p>If I asked you to spell it right now, would it be cheating to look at the heading?</p>
      <p>I hope not. That’s pretty much the trick the agents gave their AI.</p>
      <p>
        Look at <a href={village}>what happened the second time the name showed up</a>. Guessing the{' '}
        <strong>Z</strong> gave it more trouble than the other eight letters put together.
      </p>
      <p>
        Once it saw that Z again, it could look back at what came after it the last time. The agents
        didn’t have to teach it how to spell Zorvantis. They taught it where to look.
      </p>
      <p>Go back to those five words about Paris. How much help is it going to get from those?</p>

      <h2>So how many pencils do I have?</h2>
      <p>
        I made up the pencil problem in the video to show you the kind of math we’re talking about.
        I’ve got three boxes with four pencils in each one. Now say I give you one box.
      </p>
      <p>
        How many pencils do <em>I</em> have? How many do <em>you</em> have?
      </p>
      <p>
        I’ve got eight. You’ve got four. I changed one word in the question. The agents actually{' '}
        <a href={report + '#what-this-is-not'}>
          wrote rules to help it keep track of who owns what
        </a>
        .
      </p>
      <p>
        After the 73 hours were up, Jaff wrote <a href={tests}>40 new grade-school word problems</a>
        . Loch Ericht got <strong>32 right</strong>. That’s the score at the end of my video.
      </p>
      <p>
        Jaff thought his test was easier than a separate one called <a href={problems}>GSM8K</a>.
        His included five problems you could solve in one step. It got all five. The ones on GSM8K
        take two to eight steps. On that test, it got <a href={scores}>28.4% right</a>.
      </p>
      <p>
        In <a href={mangoes}>one example with 48 mangoes one day and 35 the next</a>, the model used
        73 internal symbols, called tokens, to work out the answer before it showed us 83. That 73
        is a coincidence, but apparently I can’t get away from it.
      </p>

      <h2>Back to Paris.</h2>
      <p>I’d have put France in that blank. Loch Ericht never did in 400 tries.</p>
      <p>
        But here’s what I’d love to know. The 123 times it wrote “the,” what came <em>after</em> it?
        If it had written “the French Republic,” that would’ve counted as “the” too.
      </p>
      <p>
        Jaff <a href={tests}>counted just the next word</a>. Asking the model which country Paris is
        the capital of would be a different test.
      </p>
      <p>
        I might be giving it a little too much credit. When Jaff had it go with its best guess every
        time, it had a habit of getting stuck in a loop.
      </p>
      <p>
        <em>“the city of the city of the city of”</em>
      </p>
      <p>If that came up in a chat window, I’d laugh and close the tab.</p>
      <p>I’d leave the one with the 200 AI agents open.</p>
      <p>It’s only ten on Thursday morning.</p>
    </>
  ),
  sources: [
    { title: 'Geby Jaff · A Language Model Built by Hand', href: report },
    { title: 'Vals AI · What Loch Ericht could do', href: tests },
    { title: 'Vals AI · Scores at 37 minutes and at the end', href: scores },
    { title: 'OpenAI · Grade-school math problems', href: problems },
  ],
} satisfies Article
