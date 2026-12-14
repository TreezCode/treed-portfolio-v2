import { bundleMidnight } from '../../../../experiences/midnight/bundle.mjs'
import { midnightRelease } from '@/lib/midnight-release'

export const dynamic = 'force-static'

export async function GET() {
  const { rooms, published, turnstileKey } = midnightRelease(process.env)
  return new Response(await bundleMidnight({ rooms, release: published, turnstileKey }), {
    headers: { 'Content-Type': 'text/html; charset=utf-8' },
  })
}
