import { createPageMetadata } from '@/lib/metadata'
import Room from './Room'
import { clubhouse, midnightPreview, raceNight } from '@/lib/midnight'

export const metadata = createPageMetadata({
  title: 'Treehouse Arcade | Free browser games',
  path: '/arcade',
  description: clubhouse
    ? (raceNight ? 'Race friends by invitation' : 'Chase five champions') +
      ' in Midnight Motor Club, jump across rooftops in Rooftail, guide fireflies in Wickwing or solve light puzzles in The Portal Keeper.'
    : 'Jump across the rooftops in Rooftail, guide fireflies in Wickwing or solve six light puzzles in The Portal Keeper. Play all three in your browser.',
  noIndex: midnightPreview,
  image: {
    url: '/portfolio/arcade/cover.png',
    alt: 'Treehouse Arcade. A fox’s mailbag, a jar of fireflies and a brass mirror on a moonlit workbench.',
  },
})

export default function Arcade() {
  return <Room />
}
