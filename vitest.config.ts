import { existsSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
import { chromium } from 'playwright'
const channel =
  process.env.CHROME_CHANNEL ?? (existsSync(chromium.executablePath()) ? undefined : 'chrome')

export default defineConfig({
  test: {
    coverage: {
      provider: 'istanbul',
      include: ['src/**/*.ts'],
      reporter: ['text', 'html', 'json', 'json-summary'],
      reportsDirectory: 'test-results/coverage',
      thresholds: { 100: true, perFile: true },
    },
    projects: [
      {
        test: {
          name: 'node',
          include: ['test/*.test.ts'],
          exclude: ['test/*.browser.test.ts', 'test/world.test.ts'],
        },
      },
      {
        test: {
          name: 'game',
          include: ['test/world.test.ts', 'test/*.browser.test.ts'],
          browser: {
            provider: playwright({ launchOptions: { channel } }),
            enabled: true,
            headless: true,
            instances: [{ browser: 'chromium', viewport: { width: 1280, height: 800 } }],
          },
        },
      },
    ],
  },
})
