import type { Article } from './types'
import { PracticeClocks } from './practice-clocks'

const loop =
  'https://www.figure.ai/news/introducing-the-loop-real-world-reinforcement-learning-at-fleet-scale'
const paper = 'https://arxiv.org/html/2610.25736v3'
const mediaFolder = '/portfolio/2026/articles/figure-400-robots-one-second'

export const figureRobots = {
  slug: 'figure-400-robots-one-second',
  title: 'If one robot drops a plate, can the other 399 learn from it?',
  topic: 'Robotics',
  date: '2026-12-27T08:01:34Z',
  description:
    'In one second, Figure’s 400 robots can get 6 minutes and 40 seconds of dishwashing practice between them. How does a mistake at one sink help at another?',
  intro:
    'Count to one. If all 400 of Figure’s robots were doing dishes while you counted, they just got 6 minutes and 40 seconds of practice between them.',
  cover: {
    src: mediaFolder + '/one-second.png',
    alt: 'A gold robot washes a plate under a clock with one second lit up. How much practice fits in one second? Figure’s 400 robots.',
  },
  media: {
    kind: 'video',
    src: mediaFolder + '/five-minutes-at-figure.mp4',
    poster: mediaFolder + '/poster.jpg',
    width: 1080,
    height: 1920,
    caption: 'Five minutes at Figure. An illustrated look inside The Loop, set to “Heavy Hands.”',
  },
  body: (
    <>
      <p>
        I can wrap my head around 400 people doing dishes at the same time. I do have a few
        questions about who’s dirtying all these dishes.
      </p>
      <p>
        But say the robot at the first sink picks up a wet plate by the rim and drops it. Can that
        mistake help the robot at the other end of the building hang on to its plate?
      </p>
      <p>
        <strong>Yes, it can.</strong> <a href={loop}>Figure can use that failed attempt</a> to train
        the software that tells all 400 robots how to move. Whether the next robot actually gets a
        better grip is a different question.
      </p>
      <p>
        The best explanation I found for how that could work came from a group of robots packing
        cell phones into boxes. I’ll get to them in a second.
      </p>
      <h2>Actually, give me nine seconds.</h2>
      <p>
        Figure calls this place <a href={loop}>The Loop</a>. It’s one building with 400 humanoid
        robots washing dishes and loading dishwashers.
      </p>
      <p>
        Each robot puts in one second of practice. Multiply that by 400 and you get 400 seconds, or{' '}
        <strong>6 minutes and 40 seconds</strong>. Keep all 400 going for nine seconds and you’re up
        to 3,600 seconds. An hour.
      </p>
      <PracticeClocks />
      <p>
        In five minutes, that works out to 2,000 minutes of practice. That’s
        <strong> 33 hours and 20 minutes</strong>. You’d get the same number with 400 people.
      </p>
      <p>
        So far, all I’ve done is add up the time. How much better did anybody get at doing the
        dishes?
      </p>
      <h2>What does the robot at the last sink get?</h2>
      <p>
        Every five minutes, <a href={loop}>Figure says the robots upload their attempts</a> to the
        same place. The plates that made it into the dishwasher and the ones that didn’t.
      </p>
      <p>
        Figure uses those records to keep training its AI, then sends the updated instructions back
        out to the robots. So the next time a robot reaches for a wet plate, it might slide a hand
        underneath before it lifts.
      </p>
      <p>
        That grip is my example. The five minutes tell us when the robots send in their work. Figure
        hasn’t said how long it takes to send an update back or how many fewer plates slip
        afterward.
      </p>
      <p>
        That got me wondering. If I want a robot to learn how to hold on to a plate, why would I
        show it how to drop one?
      </p>
      <h2>Back to the cell phones.</h2>
      <p>
        In a <a href={paper}>separate research paper</a>, Chao Yu and colleagues had 16 robots
        practice packing phones. The phone, case, charger, cable and manual all had to go in the
        right places. Then the lid had to close.
      </p>
      <p>
        When a robot messed up, the researchers used{' '}
        <a href={paper + '#S3.SS1.SSS3'}>up to three seconds near the end of that attempt</a> to
        look through the whole group’s successful attempts.
      </p>
      <p>
        Think of a cable sticking out of the box. You’d want to find the robot that had the cable
        sticking out the same way and managed to tuck it in.
      </p>
      <p>
        That’s the part I love. The mistake told them <em>which success to practice more often</em>.
      </p>
      <p>
        They tried two versions of the software on <strong>two other robots</strong> that hadn’t
        contributed any of the training examples. Each robot got 60 tries with each version.
      </p>
      <p>
        With <a href={paper + '#S4.SS4'}>successful examples picked at random</a>, the robots packed
        <strong> 77 of 120 boxes</strong> correctly. When mistakes helped pick the examples, they
        got{' '}
        <a href={paper + '#A8.T12'}>
          <strong>104 of 120</strong>
        </a>{' '}
        right.
      </p>
      <p>
        That’s 27 more boxes packed correctly by two robots that hadn’t supplied a single training
        example.
      </p>
      <p>
        Figure hasn’t said whether it does it that way. But now I know what I’d like to see them try
        with the dishes.
      </p>
      <h2>How many plates made it into the rack?</h2>
      <p>
        Figure says it can <a href={loop}>split the robots into groups</a> and try different ways of
        training them, right down to what earns a reward. Here’s the experiment I’d run.
      </p>
      <p>
        Give both groups credit for getting a wet plate safely into the rack. Let one group practice
        from a random selection of successful loads.
      </p>
      <p>
        For the other group, start with the drops. If a plate slipped when a robot turned it
        sideways, go looking for another robot that made that same turn and held on. Give those
        saves a little more practice.
      </p>
      <p>
        Same plates. Same amount of practice. How often does each group get the plate all the way
        into the dishwasher without dropping it?
      </p>
      <h2>Then I’d like to meet robot No. 401.</h2>
      <p>
        Figure wants to go from{' '}
        <a href={loop}>400 robots in one building to 400 robots in 400 homes</a>. That’s a lot of
        different dishwashers. And I’m pretty sure everybody has that one bowl that doesn’t fit
        anywhere.
      </p>
      <p>
        Put No. 401 in a kitchen it’s never seen. Let it try both versions on the same load of
        dishes. Do it again in other kitchens, switching up which version goes first.
      </p>
      <p>
        If the version that practiced the saves drops fewer plates on the very first load in each
        new kitchen, that’s when I’ll be impressed.
      </p>
      <p>
        Because that means a robot can get better at doing my dishes before it’s ever been in my
        house.
      </p>
    </>
  ),
  sources: [
    { title: 'Figure · Inside The Loop', href: loop },
    { title: 'Chao Yu and colleagues · Learning from Fleet Experience', href: paper },
    { title: 'Phone packing · Results for both test robots', href: paper + '#A8.T12' },
  ],
} satisfies Article
