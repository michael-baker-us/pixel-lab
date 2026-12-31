import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { halfWidth, mapTop, mapHeight } from '../src/world.ts'

const channel =
  process.env.CHROME_CHANNEL ?? (existsSync(chromium.executablePath()) ? undefined : 'chrome')
await mkdir('test-results', { recursive: true })
for (const mobile of [false, true]) {
  const label = mobile ? 'mobile' : 'desktop'
  const browser = mobile ? await webkit.launch() : await chromium.launch({ channel })
  try {
    const errors: string[] = []
    const page = await browser.newPage({
      viewport: mobile ? { width: 393, height: 852 } : { width: 1440, height: 900 },
      isMobile: mobile,
      hasTouch: mobile,
    })
    page.setDefaultTimeout(7000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.context().setOffline(true)
    await page.goto(pathToFileURL('dist/index.html').href)
    await page.waitForSelector('#map canvas')
    await page.evaluate(() => document.fonts.ready.then(() => {}))
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'test-results/' + label + '.png' })
    const press = (selector: string) => (mobile ? page.tap(selector) : page.click(selector))
    const pin = () => page.locator('#pin').evaluate((el) => parseFloat(el.style.left))
    const width = () => page.locator('#game').evaluate((el) => (el as HTMLCanvasElement).width)
    const normal = await width()
    assert.equal(await page.locator('#controls').inputValue(), 'free')
    assert.equal(await page.locator('#hearts').getAttribute('aria-label'), '3 of 3 hearts')
    for (const zone of [2, 1, 3]) {
      const selector = '[data-zone="' + zone + '"]'
      if (mobile) await press(selector)
      else await page.keyboard.press(String(zone))
      await page.waitForSelector(selector + '[aria-current="location"]')
      if (zone === 3) {
        await page.screenshot({ path: 'test-results/' + label + '-course.png' })
        break
      }
      if (mobile) await press('#strike')
      else await page.keyboard.press('Space')
      await page.waitForTimeout(250)
      const key = zone === 1 ? 'ArrowLeft' : 'ArrowRight'
      await page.keyboard.down(key)
      await page.waitForTimeout(350)
      await page.keyboard.up(key)
      await page.waitForFunction(() => Number(document.getElementById('count')!.textContent) > 0)
      if (mobile) await press('#reset')
      else await page.keyboard.press('r')
      await page.waitForFunction(() => document.getElementById('count')!.textContent === '00')
      assert.equal(await page.getAttribute(selector, 'aria-current'), 'location')
    }
    if (mobile) {
      await press('#map')
      await press('#hub')
    } else await page.keyboard.press('0')
    await page.waitForFunction(
      () => document.querySelector('#hub')?.getAttribute('aria-current') === 'location',
    )
    if (mobile) {
      const pad = await page.locator('#pad').boundingBox()
      assert.ok(pad)
      await page.mouse.move(pad.x + pad.width * 0.86, pad.y + pad.height * 0.5)
      await page.mouse.down()
      await page.waitForSelector('#pad[data-facing=east]')
      await page.waitForTimeout(600)
      await page.mouse.up()
      await page.waitForSelector('#pad[data-facing]', { state: 'detached' })
      await press('#map')
    } else {
      await page.keyboard.down('Shift')
      await page.keyboard.down('ArrowRight')
      await page.waitForTimeout(2150)
      await page.keyboard.up('ArrowRight')
      await page.keyboard.up('Shift')
      await page.keyboard.press('m')
    }
    await page.waitForSelector('#pin')
    assert.ok((await pin()) > (mobile ? 50 : 70), 'expected eastward travel')
    await page.screenshot({ path: 'test-results/' + label + '-map.png' })
    if (mobile) await press('.close')
    else await page.keyboard.press('Escape')
    await page.waitForSelector('#menu', { state: 'hidden' })
    await press('#settings')
    await page.screenshot({ path: 'test-results/' + label + '-settings.png' })
    await page.selectOption('#zoom', { label: 'Close' })
    assert.ok((await width()) < normal)
    await page.selectOption('#zoom', '1')
    await page.selectOption('#palette', 'mono')
    await page.selectOption('#controls', mobile ? 'free' : 'four')
    await press('#home')
    await press('#map')
    assert.equal(await pin(), 50)
    await press('.close')
    await page.waitForTimeout(250)
    await page.screenshot({ path: 'test-results/' + label + '-mono.png' })
    if (!mobile) await page.keyboard.press('v')
    assert.equal(await page.locator('#controls').inputValue(), 'free')
    if (mobile) {
      const pad = await page.locator('#pad').boundingBox()
      assert.ok(pad)
      await page.mouse.move(pad.x + pad.width * 0.72, pad.y + pad.height * 0.72)
      await page.mouse.down()
      await page.waitForTimeout(350)
      await page.mouse.up()
    } else {
      await page.keyboard.down('ArrowRight')
      await page.keyboard.down('ArrowDown')
      await page.waitForTimeout(350)
      await page.keyboard.up('ArrowDown')
      await page.keyboard.up('ArrowRight')
    }
    await press('#map')
    const top = await page.locator('#pin').evaluate((el) => parseFloat(el.style.top))
    assert.ok((await pin()) > 50 && top > (-100 * mapTop) / mapHeight, 'expected diagonal travel')
    await press('.close')
    await press('#settings')
    await page.selectOption('#controls', 'grid')
    await page.selectOption('#palette', 'color')
    await press('.close')
    assert.deepEqual(errors, [])
    // Replay overlapping key presses on a controlled clock so a missed frame
    // cannot be hidden by a long real-time wait before checking the map.
    const replay = await browser.newPage()
    const start = new Date('2026-01-01T00:00:00Z')
    await replay.clock.install({ time: start })
    await replay.clock.pauseAt(new Date(start.getTime() + 1000))
    await replay.goto(pathToFileURL('dist/index.html').href + '?mode=four')
    await replay.clock.runFor(100)
    await replay.keyboard.down('ArrowLeft')
    await replay.clock.runFor(50)
    await replay.keyboard.down('ArrowUp')
    await replay.clock.runFor(17)
    await replay.keyboard.up('ArrowUp')
    await replay.clock.runFor(17)
    await replay.keyboard.press('m')
    const [leftPercent, topPercent] = await replay
      .locator('#pin')
      .evaluate((el) => [parseFloat(el.style.left), parseFloat(el.style.top)])
    assert.equal(Math.round(((leftPercent - 50) * halfWidth) / 50), -4, 'left resumes on release')
    assert.equal(Math.round((topPercent * mapHeight) / 100 + mapTop), -1, 'up takes over in one tick')
    await replay.close()
    console.log(label, 'passed')
  } finally {
    await browser.close()
  }
}
