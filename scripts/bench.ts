import { existsSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const channel = process.env.CHROME_CHANNEL ?? (existsSync(chromium.executablePath()) ? undefined : 'chrome')
const browser = await chromium.launch({ channel })
try {
  for (const file of process.argv.length > 2 ? process.argv.slice(2) : ['dist/index.html']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.context().setOffline(true)
    // Time the game's actual animation callbacks, excluding the browser's compositor.
    await page.addInitScript(() => {
      const request = window.requestAnimationFrame.bind(window)
      const samples: number[] = []
      const intervals: number[] = []
      let last = 0
      window.requestAnimationFrame = (callback) =>
        request((time) => {
          const start = performance.now()
          callback(time)
          const cost = performance.now() - start
          if (time === last) samples[samples.length - 1] += cost
          else {
            samples.push(cost)
            intervals.push(time - last)
            last = time
          }
        })
      Object.assign(window, {
        measure: async () => {
          const frame = () => new Promise(request)
          for (let i = 0; i < 30; i++) await frame()
          const start = samples.length
          for (let i = 0; i < 120; i++) await frame()
          const ms = samples.slice(start).sort((a, b) => a - b)
          const gaps = intervals.slice(start)
          if (!ms.length) throw Error('No frame samples')
          return {
            frames: ms.length,
            meanMs: +(ms.reduce((a, b) => a + b, 0) / ms.length).toFixed(3),
            p95Ms: +ms[Math.ceil(ms.length * 0.95) - 1].toFixed(2),
            over25ms: gaps.filter((gap) => gap > 25).length,
          }
        },
      })
    })
    await page.goto(pathToFileURL(file).href)
    await page.waitForSelector('#map canvas', { state: 'attached' })
    const rows = []
    for (const [area, key, input] of [
      ['center', '0', ''],
      ['objects', '7', ''],
      ['swim', 'g', 'ArrowRight'],
      ['monsters', '1', 'Space'],
      ['hitboxes', '5', ''],
    ]) {
      await page.keyboard.press(key)
      if (area === 'hitboxes') await page.locator('#hitboxes').evaluate((el) => (el as HTMLInputElement).click())
      if (input) await page.keyboard.down(input)
      const result = await page.evaluate<Record<string, number>>('window.measure()')
      if (input) await page.keyboard.up(input)
      rows.push({ area, ...result })
    }
    if (errors.length) throw Error(errors.join('\n'))
    console.log(file)
    console.table(rows)
    await page.close()
  }
} finally {
  await browser.close()
}
