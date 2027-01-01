import { stripStory } from './grok-5-540-strips'
import { auction } from './ai-auction'
import { fivePhrases } from './ai-five-phrases'
import { hiddenMessage } from './ai-hidden-message'
import { secretVote } from './ai-secret-vote'
import { fireflyEffect } from './ai-firefly-effect'
import { twoHalves } from './two-ai-halves'
import { practiceWorld } from './ai-robot-practice-world'
import { aiMemory } from './ai-memory-24-characters'
import { island } from './ai-being-watched-one-berry'
import { aiWedding } from './ai-wedding-million-conversations'
import { grokReview } from './grok-four-minute-code-review'
import { valsAgents } from './vals-ai-200-agents-73-hours'
import { figureRobots } from './figure-400-robots-one-second'
import { anthropicAiAgents } from './anthropic-ai-agents-23-seconds'
import { steamAiDisclosures } from './steam-ai-disclosures'
import { radialSymmetry } from './radial-symmetry'
import { portfolioRedesign } from './portfolio-redesign-with-astra'
import type { Article } from './types'

const entries: Article[] = [
  stripStory,
  auction,
  fivePhrases,
  hiddenMessage,
  secretVote,
  fireflyEffect,
  twoHalves,
  practiceWorld,
  aiMemory,
  island,
  aiWedding,
  grokReview,
  valsAgents,
  figureRobots,
  anthropicAiAgents,
  portfolioRedesign,
  radialSymmetry,
  steamAiDisclosures,
]

export const articles = entries.sort((a, b) => b.date.localeCompare(a.date))
export const articlePath = (slug: string) => `/articles/${slug}`

// Connections across topics that a date sort would miss. New stories also
// surface automatically alongside other work on the same subject.
const pairs: [Article, Article][] = [
  [stripStory, hiddenMessage],
  [stripStory, grokReview],
  [fivePhrases, aiMemory],
  [fivePhrases, hiddenMessage],
  [hiddenMessage, fireflyEffect],
  [hiddenMessage, anthropicAiAgents],
  [portfolioRedesign, radialSymmetry],
  [portfolioRedesign, fireflyEffect],
  [practiceWorld, figureRobots],
  [island, aiMemory],
  [twoHalves, aiWedding],
  [valsAgents, grokReview],
  [steamAiDisclosures, grokReview],
  [figureRobots, anthropicAiAgents],
  [aiMemory, twoHalves],
  [practiceWorld, radialSymmetry],
  [auction, fireflyEffect],
  [auction, secretVote],
]

export function readingSuggestions(current: Article) {
  const connected = pairs.flatMap(([a, b]) => (a === current ? [b] : b === current ? [a] : []))
  const similar = articles.filter((item) => item.topic === current.topic)
  return [...new Set([...connected, ...similar, ...articles])]
    .filter((item) => item !== current)
    .slice(0, 2)
}

export function articleDate(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(date))
}
