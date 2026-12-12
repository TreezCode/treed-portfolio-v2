import { bundleRooftail } from '../../../../experiences/rooftail/bundle.mjs'

export const dynamic = 'force-static'

export async function GET() {
  const html = await bundleRooftail()
  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
