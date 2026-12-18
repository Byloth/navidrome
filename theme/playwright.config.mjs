// Test E2E del tema Byloth. Avvio: tools/pw.sh npx playwright test [--project desktop]
import { defineConfig } from '@playwright/test'
import { VIEWPORTS } from './tools/lib.mjs'

export default defineConfig({
  testDir: './tests',
  outputDir: './test-results',
  timeout: 60_000,
  expect: { timeout: 10_000, toHaveScreenshot: { maxDiffPixelRatio: 0.01, animations: 'disabled' } },
  fullyParallel: false,
  workers: 2,
  reporter: [['list'], ['html', { outputFolder: 'test-report', open: 'never' }]],
  globalSetup: './tests/global-setup.mjs',
  use: { locale: 'it-IT', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'desktop', use: { ...VIEWPORTS.desktop, viewport: VIEWPORTS.desktop } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
    },
  ],
})
