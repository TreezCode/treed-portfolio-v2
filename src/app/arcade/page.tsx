import { createPageMetadata } from '@/lib/metadata'
import Room from './Room'

export const metadata = createPageMetadata({
  title: 'Treehouse Arcade | Free browser games',
  path: '/arcade',
  description:
    'Jump across the rooftops in Rooftail, guide fireflies in Wickwing or solve six light puzzles in The Portal Keeper. Play all three in your browser.',
  image: {
    url: '/portfolio/arcade/cover.png',
    alt: 'Treehouse Arcade. A fox’s mailbag, a jar of fireflies and a brass mirror on a moonlit workbench.',
  },
})

export default function Arcade() {
  return <Room />
}
