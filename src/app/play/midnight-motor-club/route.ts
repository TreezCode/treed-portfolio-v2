import { bundleMidnight } from '../../../../experiences/midnight/bundle.mjs'
import { keeperRelease, midnightRelease } from '@/lib/midnight-release'

export const dynamic = 'force-static'

export async function GET() {
  const { rooms, published, turnstileKey } = midnightRelease(process.env)
  const keeper = keeperRelease(process.env)
  return new Response(await bundleMidnight({ rooms, release: published, turnstileKey, keeper }), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
