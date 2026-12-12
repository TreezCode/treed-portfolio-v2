import { createSocialImage } from '@/lib/social-images'

// Metadata lives in createPageMetadata so OG and X use the same versioned address.
export const dynamic = 'force-static'

export function GET() {
  return createSocialImage('home')
}
