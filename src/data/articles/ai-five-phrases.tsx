import type { Article } from './types'
import { Practice, Answers } from './five-phrases'
import { phrases, predictions } from './five-phrases-data'
import s from './five-phrases.module.css'

const slug = 'ai-five-phrases'
const art = '/portfolio/2026/articles/' + slug
const paper = 'https://www.mdpi.com/2076-3417/17/1/233'
const results = paper + '#applsci-17-00233-t005'
const tables = paper + '#app1-applsci-17-00233'
const prompts = 'https://brain.korea.ac.kr/bci2020/competition.php'
const timing = 'https://eurasip.org/Proceedings/Eusipco/Eusipco2024/pdfs/0001531.pdf#page=2'

export const fivePhrases = {
  slug,
  title: 'How many times did they think “Help me” before the AI got a turn?',
  topic: 'AI research',
  date: '2026-12-31T22:16:47Z',
  description:
    'An AI identified 559 of 750 imagined phrases from brain recordings. Try the two-second exercise and see what the AI got wrong for each of the five phrases.',
  intro:
    'The AI got 559 out of 750 right. I wanted to know how much practice it got with each person first. Then I found a table with the wrong answers.',
  cover: {
    src: art + '/cover.png',
    alt: 'A person in a glowing sensor cap at sunset. Say “Help me.” In your head. Could AI tell which of five phrases someone imagined saying?',
  },
  media: {
    kind: 'video',
    src: art + '/reel.mp4',
    poster: art + '/poster.webp',
    width: 720,
    height: 1280,
    caption: 'Five Phrases, set to “Spare Key.”',
  },
  body: (
    <>
      <noscript>
        <style>{`.${s.panel}{display:none}`}</style>
      </noscript>
      <p>Whose voice did you hear?</p>
      <p>
        When I asked you to say “Help me” in your head, did it sound like you? And if you do it
        again, can you make it sound like somebody else?
      </p>
      <p>And now I’ve got you sitting there talking to yourself. 😂</p>
      <p>
        Anyway, in the <a href={timing}>actual experiment</a>, 15 people wore caps with 64 little
        sensors that recorded their brain activity. They’d hear a phrase, see a cross on a screen,
        and when it disappeared, they had two seconds to imagine saying what they’d just heard.
      </p>
      <p>No sound. No moving their lips.</p>
      <p>
        I put the <a href={prompts}>same five choices</a> here. Pick one to try it. When the cross
        disappears, say it in your head.
      </p>
      <Practice />
      <noscript>
        <p>
          The choices were “Hello,” “Help me,” “Stop,” “Thank you” and “Yes.” Give yourself two
          seconds.
        </p>
      </noscript>

      <h2>Now do that 69 more times.</h2>
      <p>
        The AI got 70 examples of <em>one person</em> imagining that <em>one phrase</em>. If you
        picked “Help me,” that’s two minutes and 20 seconds of just “Help me.”
      </p>
      <p>
        It also got 70 of that person doing each of the other four. And with every one of those
        recordings, the researchers gave it the answer.
      </p>
      <p>
        That’s <strong>350 examples for one person.</strong> Just the two-second stretches of
        imagining the words add up to 11 minutes and 40 seconds. That’s before you count listening
        to the prompts, waiting for the cross or taking a break.
      </p>
      <p>Then they did it all over again for the next person.</p>
      <p>
        Here’s the part I didn’t appreciate when I first saw that 559. Hang Li and the other
        researchers <a href={results}>trained a separate model for each of the 15 people</a>. If you
        and I had been in the study, the one guessing what I was saying would’ve practiced on me.
        Yours would’ve practiced on you.
      </p>
      <p>
        They set aside 50 other recordings per person. Ten of each phrase, this time without showing
        the AI the answers. That’s where the 750 in my reel came from.
      </p>
      <p>
        Guess at random and you’d expect to get about 150 right. The researchers reported 74.53%.
        That works out to <strong>559 right and 191 wrong.</strong>
      </p>

      <h2>So what did it think they said?</h2>
      <p>
        I went looking for those 191 mistakes. I couldn’t find a list of them. What I did find,
        tucked away in a <a href={tables}>download at the bottom of the paper</a>, was a breakdown
        of a whole separate test.
      </p>
      <p>
        Remember those 350 practice recordings? This time the researchers put 70 aside, trained on
        the other 280 and let the AI guess the 70 it hadn’t seen. They did this five times in all,
        changing which 70 they held out so every recording got a turn.
      </p>
      <p>
        Across all 15 people, that gave them 5,250 guesses. And for each phrase, they showed exactly
        how often the AI picked each of the other four.
      </p>
      <p>Try “Help me” first. Then flip it around and try “Yes.”</p>
      <Answers />
      <noscript>
        <div className={s.plain}>
          {phrases.map((phrase, i) => (
            <details key={phrase}>
              <summary>Imagined “{phrase}”</summary>
              <ul>
                {phrases.map((answer, j) => (
                  <li key={answer}>
                    AI chose “{answer}” {predictions[i][j]} times
                  </li>
                ))}
              </ul>
            </details>
          ))}
        </div>
      </noscript>
      <p>
        <strong>96 times</strong> somebody imagined saying “Help me” and the AI picked “Yes.”
      </p>
      <p>Go the other direction and it happened 81 times.</p>
      <p>
        Nobody was actually asking for help. They were following prompts. But of all the words you
        could get mixed up, those are two I’d really like you to get right.
      </p>

      <h2>Same five choices. Different person.</h2>
      <p>
        There’s another table right above that one. In that same practice check, the AI got
        <strong> 281 out of 350</strong> right for one person. For another, it got
        <strong> 136.</strong>
      </p>
      <p>I’m dying to know which one I’d be.</p>
      <p>
        We don’t know how well any of those 15 models would do if I walked in and put on the cap.
        And if I sat there thinking “Can somebody please take this thing off my head,” it still only
        had those five buttons to pick from.
      </p>
      <p>
        But imagine you couldn’t speak and somebody gave you five buttons you could press just by
        imagining the words.
      </p>
      <p>I know I’d keep “Help me.”</p>
      <p>Which five would you want?</p>
    </>
  ),
  sources: [
    { title: 'Hang Li and colleagues · The 750 test recordings, Table 5', href: results },
    {
      title: 'Individual scores and every phrase pairing · Tables S1 and S2 in the supplement',
      href: tables,
    },
    { title: 'The original five phrases and trial counts · BCI 2020, Track 3', href: prompts },
    { title: 'What people did during those two seconds · Section II.B, PDF', href: timing },
  ],
} satisfies Article
