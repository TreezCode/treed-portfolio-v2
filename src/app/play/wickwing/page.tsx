import Wickwing from '@/components/wickwing/Wickwing'
import { PortfolioShell } from '@/components/portfolio/PortfolioShell'
import { createPageMetadata } from '@/lib/metadata'

export const metadata = createPageMetadata({
  title: 'Wickwing | A firefly arcade game',
  description:
    'Fly a lantern moth through three moonlit worlds. Gather fireflies, dodge shadows and chase a high score in Endless Night. Play free in your browser.',
  path: '/play/wickwing',
  image: {
    url: '/portfolio/wickwing/cover.png',
    alt: 'Wickwing, a golden moth with turquoise wings, flies over a village built into the trees.',
  },
})

export default function WickwingPage() {
  return (
    <PortfolioShell active="playground">
      <Wickwing />
    </PortfolioShell>
  )
}
