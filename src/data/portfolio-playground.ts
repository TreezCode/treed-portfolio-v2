import type { PortfolioProject } from './portfolio-types'

// Reuses the approved content and imagery from the dedicated case study.
export const portalKeeperProject: PortfolioProject = {
  id: 'portal-keeper',
  title: 'The Portal Keeper',
  category: 'Creative work',
  kind: 'Original browser puzzle',
  year: '2026',
  description:
    'Wake a miniature observatory in Three.js and follow the light through five more rooms of optical puzzles.',
  role: 'Creative direction, game design and development',
  image: {
    src: '/portfolio/portal-keeper/observatory-starlight.webp',
    alt: 'The Sleeping Observatory, an original green and brass miniature with two mirror instruments, a patterned lens and a dark portal',
  },
  tags: ['Three.js', 'React Three Fiber', 'TypeScript', 'Game design'],
  story: [
    'Guide one beam through six rooms, from the Sleeping Observatory to the Quiet Sky Garden.',
    'Calculated light reflections, procedural worldbuilding and one puzzle model shared by 3D and flat views.',
  ],
  links: [{ label: 'Play The Portal Keeper', href: '/play/portal-keeper' }],
}
