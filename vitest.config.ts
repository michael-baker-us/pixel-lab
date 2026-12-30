import { existsSync } from 'node:fs'
import { defineConfig } from 'vitest/config'
import { playwright } from '@vitest/browser-playwright'
import { chromium } from 'playwright'
const channel =
  process.env.CHROME_CHANNEL ?? (existsSync(chromium.executablePath()) ? undefined : 'chrome')
export default defineConfig({
  test: {
    include: ['test/world.test.ts'],
    browser: {
      provider: playwright({ launchOptions: { channel } }),
      enabled: true,
      headless: true,
      instances: [{ browser: 'chromium' }],
    },
  },
})
