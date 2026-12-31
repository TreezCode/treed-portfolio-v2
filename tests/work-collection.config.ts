import { defineConfig } from '@playwright/test'

export default defineConfig({
  testMatch: ['work-collection.spec.ts', 'article-archive.spec.ts'],
  outputDir: '../output/playwright/work-collection-tests',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL: process.env.PORTFOLIO_URL ?? 'http://localhost:3217',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { browserName: 'chromium', viewport: { width: 1440, height: 900 } } },
    {
      name: 'phone',
      use: {
        browserName: 'webkit',
        viewport: { width: 390, height: 844 },
        hasTouch: true,
        contextOptions: { reducedMotion: 'reduce' },
      },
    },
  ],
})
