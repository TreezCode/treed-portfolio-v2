import type { NextConfig } from 'next'
import { keeperRelease, midnightRelease } from './src/lib/midnight-release'

const isDevelopment = process.env.NODE_ENV === 'development'
const { published, preview, rooms, turnstileKey } = midnightRelease(process.env)
const keeper = keeperRelease(process.env)

function contentSecurityPolicy(game = false) {
  const tagManager = game ? '' : ' https://www.googletagmanager.com'
  const analytics = game ? '' : tagManager + ' https://*.google-analytics.com'
  const raceService = rooms ? ' ' + rooms + ' ' + rooms.replace(/^http/, 'ws') : ''
  const saves = keeper ? ' ' + keeper.origin : ''
  const widget =
    game && (keeper || (turnstileKey && turnstileKey !== 'local'))
      ? ' https://challenges.cloudflare.com'
      : ''
  return `
  default-src 'self';
  script-src 'self' 'unsafe-inline'${tagManager}${widget}${isDevelopment ? " 'unsafe-eval'" : ''};
  ${widget ? 'frame-src' + widget + ';' : ''}
  style-src 'self' 'unsafe-inline';
  img-src 'self' blob: data:${analytics};
  font-src 'self' data:;
  connect-src 'self'${game ? raceService + saves : analytics};
  object-src 'none';
  base-uri 'self';
  form-action 'self';
  frame-ancestors 'none';
  ${isDevelopment ? '' : 'upgrade-insecure-requests;'}
`
    .replace(/\s{2,}/g, ' ')
    .trim()
}

const nextConfig: NextConfig = {
  // Local playtests use separate output. The Netlify adapter reads the standard .next build.
  ...(preview && process.env.CONTEXT !== 'deploy-preview'
    ? { distDir: isDevelopment ? '.next/clubhouse' : 'build/clubhouse-next' }
    : {}),
  env: {
    NEXT_PUBLIC_MIDNIGHT_MODE: published ? 'public' : preview ? 'preview' : 'hidden',
    NEXT_PUBLIC_MIDNIGHT_LIVE: rooms ? '1' : '0',
    NEXT_PUBLIC_MIDNIGHT_HOSTING: turnstileKey ? '1' : '0',
    NEXT_PUBLIC_KEEPER: keeper ? '1' : '0',
    // Netlify supplies CONTEXT for real production/preview builds. Local builds remain off.
    NEXT_PUBLIC_ANALYTICS_CONTEXT:
      process.env.CONTEXT ?? process.env.NEXT_PUBLIC_ANALYTICS_CONTEXT ?? 'local',
  },
  reactStrictMode: true,
  poweredByHeader: false,
  // Article reels are served directly from public. Dynamic image and game paths
  // otherwise pull every reel into the Netlify server function as well.
  outputFileTracingExcludes: {
    '/*': ['public/portfolio/*/articles/*/*.mp4'],
  },
  experimental: {
    optimizePackageImports: ['@react-three/drei', '@react-three/fiber', 'three'],
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
  },
  allowedDevOrigins: ['192.168.12.213'],
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          ...(preview || (process.env.CONTEXT && process.env.CONTEXT !== 'production')
            ? [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]
            : []),
          {
            key: 'Content-Security-Policy',
            value: contentSecurityPolicy(),
          },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=(), payment=()',
          },
        ],
      },
      {
        source: '/play/midnight-motor-club',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: contentSecurityPolicy(true),
          },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          ...(published ? [] : [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }]),
        ],
      },
    ]
  },
}

export default nextConfig
