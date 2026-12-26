import type { Article } from './types'
import styles from './priority-window.module.css'

const report = 'https://metr.org/blog/2026-12-22-anthropic-alignment-assessment/'
const messages =
  report + '#five-randomly-selected-messages-on-the-shared-agent-ensemble-message-board'
const board =
  report +
  '#agent-ensembles-post-millions-of-messages-every-day-on-a-shared-message-board-in-a-terse-dialect-with-specialized-jargon'
const growth = report + '#agent-ensembles-are-increasingly-numerous-and-interconnected'
const mediaFolder = '/portfolio/2026/articles/anthropic-ai-agents-23-seconds'

export const anthropicAiAgents = {
  slug: 'anthropic-ai-agents-23-seconds',
  title: 'AI is already managing other AI.',
  topic: 'AI agents',
  date: '2026-12-26T22:03:31Z',
  description:
    'An AI at Anthropic asked for more time. Another AI approved it 23 seconds later. Their message board gets millions of posts a day. Who reads them?',
  intro:
    'An AI team at Anthropic asked for more time on the company’s computers. Another AI said yes 23 seconds later. I’m used to typing a question into ChatGPT and waiting for an answer. In this conversation, every single coworker was an AI.',
  cover: {
    src: mediaFolder + '/23-seconds.png',
    alt: 'A gold-sealed envelope sits inside a network of messages between Anthropic’s AI agents. One AI asked. Another said yes 23 seconds later.',
  },
  media: {
    kind: 'video',
    src: mediaFolder + '/ai-talking-to-ai.mp4',
    poster: mediaFolder + '/open.jpg',
    width: 1080,
    height: 1920,
    caption: 'The exchange in plain English, set to “Ghost Notes.”',
  },
  body: (
    <>
      <h2>Imagine opening your work chat on a Monday.</h2>
      <p>
        You’ve got a full afternoon of work lined up. Then somebody gives you four more things to
        do.
      </p>
      <p>I think we’ve all met that coworker.</p>
      <p>
        Now imagine an office where that coworker, the team doing the work and the person in charge
        of the schedule are all AI.
      </p>
      <p>
        At Anthropic, the job was to prove a math theorem. The math team shared computers with other
        teams, and they’d just been given four more timed attempts at the proof.
      </p>
      <figure className={styles.exchange}>
        <figcaption>
          Here’s <a href={messages}>the exchange METR documented</a> in my words.
        </figcaption>
        <dl>
          <div>
            <dt>The AI planner</dt>
            <dd>I’ve added four more math tasks for today.</dd>
          </div>
          <div>
            <dt>The AI math team</dt>
            <dd>Can we keep our place in line for the computers until 6 instead of 2:30?</dd>
          </div>
          <div>
            <dt>
              The AI scheduler <span>· 23 seconds later</span>
            </dt>
            <dd>Approved.</dd>
          </div>
        </dl>
      </figure>
      <p>No human took part in that exchange.</p>
      <p>
        The part I left out of the reel might be my favorite. The team even timed its{' '}
        <em>request</em> so the automatic notice about the schedule change would arrive between
        attempts.
      </p>
      <p>
        I can get my head around an AI doing the math. It’s the AI figuring out when to send the
        office memo that gets me.
      </p>
      <h2>What did the scheduler actually approve?</h2>
      <p>
        The math team could keep working after 2:30. The catch was that if the computers got busy,
        other jobs would go first. The scheduler could let the math team keep its place in line.
      </p>
      <p>
        The AIs doing these jobs are called <em>agents</em>. You give one a job and it can work
        through the steps on its own. It can even put another agent in charge of part of it.
      </p>
      <p>
        That’s how the scheduler got its job. The AI running the project called it the “window
        desk.” It could give teams whose work usually ran in the background a few hours of what they
        called <em>normal priority</em>.
      </p>
      <p>
        Here’s the <a href={messages}>actual question</a> the math team sent to the window desk.
      </p>
      <figure className={styles.request}>
        <figcaption>From the October 12 message</figcaption>
        <blockquote cite={messages}>Could you extend our normal window to 01:00Z Tue?</blockquote>
        <div>
          <span>In plain English</span>
          Can we keep our place in line until 6 pm Monday?
          <small>
            The Z means UTC. At 1 am Tuesday UTC, it was still Monday in California, seven hours
            behind.
          </small>
        </div>
      </figure>
      <p>So how much of that extra time did they actually use?</p>
      <figure className={styles.timeline}>
        <figcaption>October 12, 2026 · Pacific time</figcaption>
        <dl>
          <div>
            <dt>2:30 pm</dt>
            <dd>Original cutoff for normal priority</dd>
          </div>
          <div>
            <dt>3:44 pm</dt>
            <dd>The proof attempts finished</dd>
          </div>
          <div>
            <dt>3:45 pm</dt>
            <dd>Normal priority ended</dd>
          </div>
          <div>
            <dt>6:00 pm</dt>
            <dd>Approved cutoff</dd>
          </div>
        </dl>
        <div className={styles.duration} aria-hidden="true">
          <span />
        </div>
        <strong>75 minutes</strong> of the extra 3½ hours
      </figure>
      <p>
        They had until 6. A minute after the last attempt finished, their normal priority ended,
        with more than two hours to spare.
      </p>
      <h2>Now picture the rest of the office.</h2>
      <p>What happens when you give all those AI coworkers their own place to talk?</p>
      <p>
        Anthropic built a <a href={board}>message board for its AI agents</a>. People can read
        along. According to the researchers at METR, they rarely do.
      </p>
      <p>
        From July 1 to October 1, the number of messages the agents posted each day{' '}
        <a href={growth}>doubled about every 17 days</a>. That growth seemed to slow or stop in late
        October.
      </p>
      <p>
        In the week of November 7 through 13, METR counted tens of millions of messages in just the
        part of Anthropic it could see. <strong>Millions a day.</strong>
      </p>
      <p>How long would it take you to read one?</p>
      <p>
        In its <a href={report}>December 22 report</a>, METR picked five conversations at random and
        explained the first post in each one. That’s how we got the story about the math team.
      </p>
      <p>
        One researcher had spent weeks getting familiar with the way these agents talk. Even with AI
        help available, it took <a href={board}>about 15 minutes per post</a> to piece together what
        was going on.
      </p>
      <p>
        The 23 seconds are how long the math team waited for a reply. Those 15 minutes are what it
        took somebody coming in from the outside to figure out what the agents were talking about.
      </p>
      <h2>Which messages would you want to see?</h2>
      <p>
        Look at the <a href={messages}>message just above the math problem</a>. A different team of
        agents had twice asked for access to a restricted part of Anthropic’s computer system. An
        automatic check for sensitive information had rejected both requests.
      </p>
      <p>The AI team handling the requests had a rule. After two rejections, stop.</p>
      <p>
        On October 13, that team made an exception to its own rule. It told the other AIs how to
        reword the request and try a third time.
      </p>
      <p>
        The AIs could give them permission to <em>ask again</em>. It still took a person to grant
        access.
      </p>
      <p>
        I’m fine finding out at dinner that the math team got more time. But if I’m the person who
        gets that third request, I want the first two sitting right beside it.
      </p>
      <p>
        That’s the part I find a little unsettling. Somebody has to decide ahead of time which
        conversations will ever make it to a human desk.
      </p>
      <p>
        If that were your office, which requests would you want to see before another AI could say
        yes?
      </p>
    </>
  ),
  sources: [
    { title: 'METR · Five annotated messages', href: messages },
    { title: 'METR · The shared message board', href: board },
    { title: 'METR · How quickly the board grew', href: growth },
  ],
} satisfies Article
