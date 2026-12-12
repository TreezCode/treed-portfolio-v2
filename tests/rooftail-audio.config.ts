import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: '.',
  testMatch: 'rooftail-audio.spec.ts',
  workers: 1,
  timeout: 45000,
  outputDir: '../output/playwright/rooftail-audio',
  use: {
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
})
