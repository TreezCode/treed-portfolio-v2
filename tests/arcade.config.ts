import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: '.',
  testMatch: 'arcade.spec.ts',
  workers: 1,
  timeout: 60000,
  outputDir: '../output/playwright/arcade-tests',
  use: {
    baseURL: process.env.PORTFOLIO_URL ?? 'http://127.0.0.1:4345',
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
})
