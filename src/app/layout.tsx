import type { Metadata } from 'next'
import { createPageMetadata, SITE_URL } from '@/lib/metadata'
import { Archivo, Fraunces, Geist_Mono } from 'next/font/google'
import Script from 'next/script'
import { PortfolioAnalytics } from '@/components/analytics/PortfolioAnalytics'
import { articlePath, articles } from '@/data/articles'
import { indexablePortfolioProjects } from '@/data/portfolio'
import './globals.css'
import { ThemeProvider } from '@/contexts/ThemeContext'
import dynamic from 'next/dynamic'

// Performance tools - only loaded when explicitly enabled
// When env var is unset/false, these imports are completely excluded from bundle
const isPerfEnabled = process.env.NEXT_PUBLIC_ENABLE_PERF_TOOLS === 'true'

// Dynamic imports - webpack will exclude these from production bundle when condition is false
const PerfProvider = isPerfEnabled
  ? dynamic(
      () => import('@/components/perf/PerfProvider').then((mod) => ({ default: mod.PerfProvider })),
      { ssr: true }
    )
  : ({ children }: { children: React.ReactNode }) => <>{children}</>

const PerfOverlayRoot = isPerfEnabled
  ? dynamic(() =>
      import('@/components/perf/PerfOverlayRoot').then((mod) => ({ default: mod.PerfOverlayRoot }))
    )
  : () => null

// The display face is Fraunces. Only load the weight axis of the supporting sans.
const archivo = Archivo({
  variable: '--font-archivo',
  subsets: ['latin'],
  display: 'optional',
})

const geistMono = Geist_Mono({
  variable: '--font-geist-mono',
  subsets: ['latin'],
  display: 'optional',
  preload: false,
})

const fraunces = Fraunces({
  variable: '--font-fraunces',
  subsets: ['latin'],
  weight: '400',
  style: ['normal', 'italic'],
  display: 'swap',
})

const themeInitializationScript = `
  try {
    const storedTheme = localStorage.getItem('treez-theme');
    const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = storedTheme === 'light' || storedTheme === 'dark'
      ? storedTheme
      : (prefersDark ? 'dark' : 'light');
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  } catch {
    document.documentElement.classList.add('dark');
    document.documentElement.style.colorScheme = 'dark';
  }
`

const motionInitializationScript = `
  try {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const root = document.documentElement;

    if (!reduceMotion) {
      root.dataset.motionReady = 'true';
      window.setTimeout(() => {
        root.removeAttribute('data-motion-ready');
      }, 1400);
    }
  } catch {}
`

export const metadata: Metadata = {
  ...createPageMetadata({
    title: 'Joey Kubalak | Software Engineer & Creative Maker',
    description:
      'Explore Joey Kubalak’s software engineering portfolio. Try a Three.js puzzle, see how PresentSphere keeps gifts private, or read about the code behind the artwork.',
    path: '/',
  }),
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Joey Kubalak | Software Engineer & Creative Maker',
    template: '%s | Joey Kubalak',
  },
  keywords: [
    'Software Engineer',
    'Product Engineer',
    'Frontend Developer',
    'Full Stack TypeScript Engineer',
    'CompTIA Security+',
    'React Developer',
    'Next.js',
    'Three.js',
    'Secure Web Development',
    'TypeScript',
    'Information Security',
    'PostgreSQL',
  ],
  authors: [{ name: 'Joey Kubalak' }],
  creator: 'Joey Kubalak',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${fraunces.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitializationScript }} />
        <Script
          id="treez-motion-bootstrap"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{ __html: motionInitializationScript }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-background-primary text-text-primary">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              '@context': 'https://schema.org',
              '@type': 'Person',
              '@id': `${SITE_URL}/#joey`,
              name: 'Joey Kubalak',
              alternateName: 'Treez',
              url: 'https://buildwithtreez.com',
              jobTitle: 'Software Engineer',
              knowsAbout: [
                'React',
                'Next.js',
                'Three.js',
                'TypeScript',
                'PostgreSQL',
                'WebGL',
                '3D Web Development',
                'Secure Web Development',
                'CompTIA Security+',
                'Information Security',
              ],
              sameAs: ['https://github.com/TreezCode', 'https://www.linkedin.com/in/joey-kubalak/'],
            }),
          }}
        />
        <a
          id="skip-to-content"
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-100 focus:px-4 focus:py-2 focus:bg-accent-fill focus:text-white focus:rounded-lg focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
        <ThemeProvider>
          <PerfProvider>
            <div className="flex-1">{children}</div>
            {isPerfEnabled && <PerfOverlayRoot />}
          </PerfProvider>
        </ThemeProvider>
        <PortfolioAnalytics
          projectIds={indexablePortfolioProjects.map((project) => project.id)}
          articlePaths={articles.map(({ slug }) => articlePath(slug))}
        />
      </body>
    </html>
  )
}
