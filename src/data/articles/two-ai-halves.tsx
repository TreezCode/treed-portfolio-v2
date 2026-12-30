import type { Article } from './types'
import { BorrowDigit, LinkSwap, SplicePuzzle } from './splice-experiment'
import s from './splice.module.css'

const slug = 'two-ai-halves'
const art = '/portfolio/2026/articles/' + slug
const study = 'https://arxiv.org/html/2612.44953v1'
const puzzle = study + '#S5.F1'
const scores = study + '#S5.T5'
const digit = study + '#A3.SS4.p3'

export const twoHalves = {
  slug,
  title: 'They cut two AIs in half. Then they changed the connection.',
  topic: 'AI research',
  date: '2026-12-30T16:53:32Z',
  description:
    'Half of one AI and half of another solved 99.2% of a set of coded math puzzles. Try one in two colors, then swap the connection between the halves.',
  intro:
    'I ended my video with the two halves getting 99.2% of the puzzles right. If you pull up the paper, look at the row right above that one.',
  cover: {
    src: art + '/card.png',
    alt: 'They cut two AIs in half. A glowing link joins a turquoise half-face to a gold one for 5,520 math puzzles.',
  },
  media: {
    kind: 'video',
    src: art + '/splice.mp4',
    poster: art + '/poster.jpg',
    width: 1080,
    height: 1920,
    caption: 'Two halves, set to “Splice.”',
  },
  body: (
    <>
      <noscript>
        <style>{`.${s.instrument}{display:none}`}</style>
      </noscript>
      <p>What’s 13 plus 78?</p>
      <p>Now, before you answer, what color is the question?</p>
      <p>
        I’m pretty sure if somebody had asked me that in math class, I’d have been looking around to
        see if anybody else heard it. 😂
      </p>
      <p>
        In <a href={puzzle}>this experiment</a>, the color tells you what the numbers actually mean.
        And the little cluster of symbols in the middle tells you what to do with them. Researchers
        taught one AI how to read the numbers and a different AI how to do the math.
      </p>
      <h2>Try the one from the video.</h2>
      <p>
        You get to do both jobs. Flip the tiles, pick your answer and then change just one word. Red
        to Blue.
      </p>
      <SplicePuzzle />
      <details className={s.fallback}>
        <summary>Read the puzzle and both solutions</summary>
        <p>Both questions say 13 ### 78. In this example, ### means add.</p>
        <p>Under Red, 13 means 83 and 78 means 52. So 83 + 52 = 135.</p>
        <p>Under Blue, 13 means 45 and 78 means 93. So 45 + 93 = 138.</p>
      </details>
      <p>
        If you came up with 91 when I first asked, you can probably appreciate the position the
        second AI was in. Perfectly good math. Wrong numbers.
      </p>
      <p>
        On a test of <strong>5,520 puzzles</strong> that needed both skills, the AI that could read
        the code scored <strong>0%</strong>. The one that knew the math scored <strong>1.4%</strong>
        . Even that 1.4% came from cases where doing the math on the wrong numbers happened to give
        the right answer.
      </p>
      <h2>So what did they actually cut?</h2>
      <p>
        I’d have had the first AI type out the numbers and sent them to the second one. I could do
        that myself with two chat windows and a little copy and paste.
      </p>
      <p>
        Maxwell Fung and Emaan Heidari went <a href={study + '#S1.p9'}>halfway inside each AI</a>.
      </p>
      <p>
        Think of a question going through a stack of layers on its way to becoming an answer. They
        kept the first 12 of 24 layers from the AI that knew the code and the last 14 of 28 from the
        one that knew the math.
      </p>
      <p>
        Right where they made the cuts, they put a translator. Its job was to take what was
        happening inside the first AI and put it in a form the second half could work with.
      </p>
      <p>
        Remember the 83 and the 52 from the red puzzle? In the combined AI, the space where the
        first AI would have typed those numbers <strong>stayed blank.</strong>
      </p>
      <p>The answer that came out the other end was 135.</p>
      <h2>Now leave both halves alone.</h2>
      <p>
        Together they got <strong>99.2%</strong> right. Here’s the part I left out of the video. The
        researchers tried the same two trained halves on the same questions with a mismatched
        translator in the middle.
      </p>
      <p>How much of that 99.2% do you think they kept?</p>
      <LinkSwap />
      <details className={s.fallback}>
        <summary>Compare the two scores in writing</summary>
        <p>
          With the fitted connection, the halves scored 99.2%. With the mismatched connection, they
          scored 0.0%.
        </p>
      </details>
      <p>
        The two words I kept looking at in <a href={scores}>that table</a> were “both trained.”
        They’re right there in both rows.
      </p>
      <p>
        Change the connection and the score goes all the way back to <strong>0.0%.</strong>
      </p>
      <p>
        At this point I’m thinking, well, how do I know the translator isn’t doing all the work?
      </p>
      <p>
        They’d <a href={study + '#S5.p4'}>finished building it</a> before they’d even decided what
        the colors and symbols were going to mean.
      </p>
      <p>
        They’d shown both AIs the same 1,024 strings of text, with random four-digit numbers where
        the answers would go. That let them compare what was happening halfway through each AI as it
        read the same thing. They used those comparisons to build the translator. Then they left it
        alone while each AI learned its job separately.
      </p>
      <h2>They both said 8352.</h2>
      <p>
        There’s a little detail in <a href={puzzle}>the first example</a> that makes me wonder how
        I’d ever know which AI to pick.
      </p>
      <p>
        The researchers had trained two copies of the AI that read the code. Give either one the red
        puzzle on its own and it printed 8352. That’s 83 and 52 stuck together.
      </p>
      <p>I’d have called that a tie.</p>
      <p>Only one of them worked when they cut it in half and hooked it up to the other AI.</p>
      <p>
        One copy had only practiced getting the right answer onto the screen. The other had an extra
        job. When it read 13 and 78 in red, the pattern of activity halfway through had to look as
        much as possible like the pattern it would make reading 83 and 52.
      </p>
      <p>And halfway through is exactly where they made the cut.</p>
      <h2>Can you change just the 8?</h2>
      <p>
        In a <a href={digit}>separate test</a>, they ran the reader twice, once in each color. Then
        they took the signal for just the first digit from one run and put it into the other.
      </p>
      <p>
        Here’s what I mean using our puzzle. Red gives you 83 and 52. Blue gives you 45 and 93.
        Borrow just the first digit from Blue. Leave the other three alone.
      </p>
      <BorrowDigit />
      <details className={s.fallback}>
        <summary>Read the one-digit example</summary>
        <p>
          The 8 in 83 becomes a 4. Now 43 + 52 = 95. That’s the result you’d predict for this
          illustration.
        </p>
      </details>
      <p>
        The researchers worked out in advance which answer they should get if the change worked.
        Across 3,060 questions where that would change the answer, the AI gave them the exact number
        they predicted <strong>1,677 times.</strong>
      </p>
      <p>How often did it give them that particular answer when they left the signal alone?</p>
      <p>
        <strong>Eight.</strong>
      </p>
      <p>
        I started out wondering how you could possibly cut two AIs in half and get one that worked.
        Now I’m thinking about the two that both told me 8352.
      </p>
      <p>
        If I had those two chat windows open and both gave me the exact same answer, I’d close one
        of the tabs.
      </p>
      <p>I have absolutely no idea if I’d have closed the right one.</p>
      <aside className={s.note}>
        <strong>About the experiment</strong>
        Fung and Heidari posted this research preprint on December 28, 2026. The scores in the
        connection comparison are for SmolLM2 paired with Qwen2.5-7B. The researchers used 1,380
        number pairs that both reader versions could already decode and tested each four ways. The
        puzzle uses the paper’s color rules. The connection switch shows measured scores. My
        one-digit example illustrates the prediction in a separate test.
      </aside>
    </>
  ),
  sources: [
    { title: 'Fung & Heidari · The paper', href: 'https://arxiv.org/abs/2612.44953' },
    { title: 'The two halves · Figure 1', href: puzzle },
    { title: 'Red and Blue · Appendix A', href: study + '#A1.p10' },
    { title: 'The connection swap · Table 5', href: scores },
    { title: 'Changing one digit · Appendix C.4', href: digit },
  ],
} satisfies Article
