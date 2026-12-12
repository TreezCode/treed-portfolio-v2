import { defineConfig } from '@playwright/test'
import playground from './playground-routes.config'

export default defineConfig({
  ...playground,
  testMatch: ['wickwing-night.spec.ts'],
  outputDir: '../output/playwright/wickwing-night-tests',
  timeout: 110000,
})
