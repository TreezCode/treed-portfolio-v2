import type { Article } from './types'
import RadialPattern from './RadialPattern'

export const radialSymmetry = {
  slug: 'radial-symmetry',
  title: 'How to make a geometric pattern with radial symmetry',
  topic: 'Creative coding',
  date: '2026-12-11',
  description:
    'Turn one circle into a flower with radial symmetry. Change the number of repeats, twist the layers and save your pattern as an SVG print.',
  intro:
    'I can draw this flower without drawing a single petal. The petals show up on their own wherever two circles overlap.',
  cover: {
    src: '/portfolio/2026/articles/radial-symmetry/cover.png',
    alt: 'A green sixfold bloom between orange and violet patterns with four and ten repeats.',
  },
  body: (
    <>
      <h2>Start a little off center</h2>
      <p>
        Draw a circle on tracing paper. Put a pin through its center and spin the paper. The outline
        stays put. Now move the pin just inside the rim. The whole circle swings around the pin.
      </p>
      <p>
        That’s how I built the Bloom print in Geometry Bench. Try moving <strong>Symmetry</strong>{' '}
        from six to eight. Watch the gaps between the dots on the outside.
      </p>
      <RadialPattern />
      <h2>How far do you turn the paper?</h2>
      <p>
        Divide 360° by the number of circles you want in one ring. For six circles, make a copy
        every 60°. For eight, make one every 45°. Count the original circle, too. One more turn
        after the last copy takes you right back to the start.
      </p>
      <p>
        Here’s the test for radial symmetry. Give the finished sixfold design a 60° turn. Every line
        lands on another line, so the pattern looks exactly the same.
      </p>
      <h2>Give the petals a curl</h2>
      <p>
        Set <strong>Symmetry</strong> to six and <strong>Twist</strong> to 0°. I’ve drawn the same
        ring at five sizes. Follow a petal from the middle out and you’ll see all five tips line up.
      </p>
      <p>
        Now try 30°, half the distance between petals. The outer tips land halfway between the
        directions of the inner ones. There are four steps from the smallest ring to the largest, so
        I turn each new ring by 7.5°. Slide to −30° and the flower curls the other way.
      </p>
      <h2>Keep the pattern</h2>
      <p>
        <a href="#bloom">Go back to your pattern</a> to save the flat SVG or open it in Geometry
        Bench. There you can turn the flower in 3D. <strong>Save PNG view</strong> captures the
        angle you’re looking at. <strong>Copy recipe link</strong> lets a friend start with your
        settings and make their own variation.
      </p>
    </>
  ),
} satisfies Article
