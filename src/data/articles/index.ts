import { steamAiDisclosures } from './steam-ai-disclosures'
import type { Article } from './types'

const entries: Article[] = [steamAiDisclosures]

export const articles = entries.sort((a, b) => b.date.localeCompare(a.date))
export const articlePath = (slug: string) => `/articles/${slug}`

export function articleDate(date: string) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'long',
    timeZone: 'UTC',
  }).format(new Date(date))
}
