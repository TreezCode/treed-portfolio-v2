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

export function articleDate(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(date))
}
