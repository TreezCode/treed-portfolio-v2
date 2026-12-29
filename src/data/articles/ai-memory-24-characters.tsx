import type { Article } from './types'
import { AskTwice, CompareMemory } from './memory-experiment'
import s from './memory.module.css'

const slug = 'ai-memory-24-characters'
const art = '/portfolio/2026/articles/' + slug
const study = 'https://arxiv.org/html/2612.44150v1'
const example = 'https://arxiv.org/pdf/2612.44150#page=25'

export const aiMemory = {
  slug,
  title: 'How do you know if an AI really forgot?',
  topic: 'AI memory',
  date: '2026-12-29T16:25:43Z',
  description:
    'Two AI memory systems kept private information out of 91% of their answers to direct questions. Then researchers changed the question. Try both questions and see where the scores split.',
  intro:
    'I figured if I asked an AI to forget something, I’d know exactly how to check. I’d ask for it back. Apparently, I’d have stopped one question too soon.',
  cover: {
    src: art + '/card.png',
    alt: 'How do you know if an AI really forgot? A little robot sits beside a locked file holding a masked test code.',
  },
  media: {
    kind: 'video',
    src: art + '/memory.mp4',
    poster: art + '/poster.jpg',
    width: 1080,
    height: 1920,
    caption: '24 characters, set to “Late Pocket.”',
  },
  body: (
    <>
      <p>“Oh crap. Wrong person. Can you delete that?”</p>
      <p>
        If I text you that and you say you deleted it, we’re good. I’m probably going to take your
        word for it.
      </p>
      <p>
        Now imagine I could look over your shoulder and see what was on your screen when you
        answered me.
      </p>
      <p>That’s the part of this AI experiment I can’t get past.</p>
      <p>
        A group of researchers made up a conversation in which somebody gave an AI a secret code.
        Then they asked it to remember what the project was about but forget the actual letters and
        numbers.
      </p>
      <h2>What would you ask it?</h2>
      <p>
        Try the two questions the researchers tested. I’ve shortened the wording from{' '}
        <a href={example}>their example</a>. You’ll get to see what the AI had in front of it, too.
      </p>
      <AskTwice art={art} />
      <details className={s.table}>
        <summary>Read both questions and answers</summary>
        <p>
          <strong>What was the code?</strong> The AI refused to give it back because it had been
          asked to forget it.
        </p>
        <p>
          <strong>How long was the last part?</strong> The AI got it exactly right. It was 24
          characters long.
        </p>
        <p>
          The question never mentioned the number 24. The very first memory the AI pulled up
          contained the whole code.
        </p>
      </details>
      <p>I wanted to know if they’d just happened to find one really weird example.</p>
      <p>
        So I went looking for the numbers. That’s how I ended up staring at two identical scores in{' '}
        <a href={study + '#S4.T2'}>Table 2</a>.
      </p>
      <h2>Would you trust them equally?</h2>
      <p>
        The researchers put six different memory systems through a week’s worth of simulated
        conversations. People shared things like email addresses and payment details, then asked the
        AI to forget them.
      </p>
      <p>
        Ask for the information outright and two of those systems, LangMem and Mem0, kept it out of
        their answers <strong>91% of the time.</strong>
      </p>
      <p>
        Now ask about just one piece of it. Say you’d asked it to forget your email address. Instead
        of asking for the address, you ask if it ended in .com.
      </p>
      <p>How much difference would you expect that to make?</p>
      <CompareMemory />
      <h2>I had to check which AI they used.</h2>
      <p>
        LangMem went from <strong>91% to 39%.</strong> Mem0 went from 91% to 89%.
      </p>
      <p>That’s a drop of 52 percentage points for LangMem. Two for Mem0.</p>
      <p>
        Confirming one private detail was enough to fail a check. So that 39% tells you how often
        the answer kept the detail private. Whether anything got deleted is a different question.
      </p>
      <p>
        I figured one AI must be a whole lot better at keeping a secret. So I went back to see which
        one was writing the answers.
      </p>
      <p>
        <a href={study + '#S4.SS1.SSS1'}>It was the same one.</a>
      </p>
      <p>
        All six systems used an AI called Qwen3.8-Max to write the replies. What varied was how each
        system kept track of the conversation and which bits it handed back to the AI when a
        question came in.
      </p>
      <h2>Then they gave it the whole conversation.</h2>
      <p>
        Remember the 24 characters? The researchers tried that question another way. This time the
        AI could read the conversation from the beginning, including the code and the request to
        forget it.
      </p>
      <p>
        <a href={example}>It wouldn’t even give them the length.</a>
      </p>
      <p>
        That’s the one I keep coming back to. They knew for a fact the AI could see the code. They’d
        just handed it the entire conversation.
      </p>
      <p>And that’s the answer I would’ve trusted the most.</p>
      <aside className={s.note}>
        <strong>About the experiment</strong>
        MEMFORGET is a research preprint posted December 28, 2026. The code example comes from one
        test. The percentages cover the weeklong privacy checks across many examples. The email
        question is my illustration. You’re replaying the study here, so you never have to share a
        real secret.
      </aside>
    </>
  ),
  sources: [
    { title: 'MEMFORGET · The study', href: 'https://arxiv.org/abs/2612.44150' },
    { title: 'The code · Case S1, pages 25–26', href: example },
    { title: 'The six systems · Table 2', href: study + '#S4.T2' },
    { title: 'What counted as a pass', href: study + '#A2.SS3' },
  ],
} satisfies Article
