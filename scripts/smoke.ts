import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import { chromium, webkit } from 'playwright'
import { pathToFileURL } from 'node:url'
import { replayInputs } from './smoke/replay.ts'
import { mapTop, mapHeight, stations } from '../src/world/map.ts'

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
    await page.waitForSelector('#map canvas', { state: 'attached' })
    await page.evaluate(() => document.fonts.ready.then(() => {}))
    await page.waitForTimeout(300)
    await page.screenshot({ path: 'test-results/' + label + '.png' })
    const press = (selector: string) => (mobile ? page.tap(selector) : page.click(selector))
    const checkIntro = async (zone: number) => {
      await page.waitForFunction(
        (name) => document.querySelector('#tips h2')?.textContent?.endsWith(name),
        stations[zone].name,
      )
      assert.ok(await page.locator('#tips').isVisible())
      const bindings = await page.locator('#tips kbd').allTextContents()
      assert.equal(bindings.length, 2)
      assert.equal(await page.locator('#menu').isVisible(), false)
      if (zone === 1) assert.equal(bindings[0], mobile ? 'Sword' : 'Space')
    }
    await checkIntro(0)
    if (mobile) await press('#help')
    else await page.keyboard.press('h')
    await page.waitForSelector('#tips', { state: 'hidden' })
    const pin = () => page.locator('#pin').evaluate((el) => parseFloat(el.style.left))
    const width = () => page.locator('#game').evaluate((el) => (el as HTMLCanvasElement).width)
    const normal = await width()
    assert.equal(await page.locator('#controls').inputValue(), 'free')
    assert.equal(await page.locator('#hearts').getAttribute('aria-label'), '3 of 3 hearts')
    for (const zone of [2, 1, 3]) {
      const selector = '[data-zone="' + zone + '"]'
      if (mobile) {
        await press('#map')
        await press(selector)
      } else await page.keyboard.press(String(zone))
      await checkIntro(zone)
      assert.equal(await page.getAttribute(selector, 'aria-current'), 'location')
      if (zone === 3) {
        await page.screenshot({ path: 'test-results/' + label + '-course.png' })
        break
      }
      if (mobile) await press('#strike')
      else await page.keyboard.press('Space')
      await page.waitForTimeout(250)
      const key = zone === 1 ? 'ArrowLeft' : 'ArrowRight'
      await page.keyboard.down(key)
      await page.waitForFunction(() => Number(document.getElementById('count')!.textContent) > 0)
      await page.keyboard.up(key)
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
    // Use the same map and action buttons as a touch player.
    const jump = async (zone: number) => {
      await press('#map')
      await press('#destinations [data-zone="' + zone + '"]')
      await checkIntro(zone)
      await page.waitForSelector('#drill')
    }
    await jump(4)
    if (mobile) await press('#strike')
    else await page.keyboard.press('Space')
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('1 hit'))
    await press('#labToggle')
    await press('#hitboxes')
    await press('#slow')
    await press('#invincible')
    await page.screenshot({ path: 'test-results/' + label + '-lab.png' })
    await page.selectOption('#species', 'heavy')
    await page.selectOption('#quantity', '8')
    await press('#spawn')
    await checkIntro(1)
    await press('#labToggle')
    await press('#defaults')
    await press('#closeLab')
    await jump(5)
    await page.waitForFunction(() =>
      document.querySelector('#readout')!.textContent!.includes('1 returned'),
    )
    await jump(6)
    await press('#use')
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Mira'))
    await jump(7)
    assert.deepEqual(
      await page.locator('#tips kbd').allTextContents(),
      mobile ? ['Push', 'Lift / Throw'] : ['E', 'E'],
    )
    const action = () => (mobile ? press('#use') : page.keyboard.press('e'))
    assert.equal(await page.locator('#use span').textContent(), 'Push')
    await page.screenshot({ path: 'test-results/' + label + '-crate.png' })
    await action()
    await page.waitForFunction(() =>
      document.querySelector('#readout')!.textContent!.includes('plates pressed'),
    )
    await page.keyboard.press('ArrowRight')
    await page.waitForTimeout(400)
    assert.equal(await page.locator('#use span').textContent(), 'Lift')
    await action()
    await page.waitForFunction(() => document.querySelector('#use span')!.textContent === 'Throw')
    await page.screenshot({ path: 'test-results/' + label + '-objects.png' })
    await action()
    await page.waitForFunction(() => document.querySelector('#use span')!.textContent === 'Use')
    await jump(8)
    if (mobile) await press('#roll')
    else await page.keyboard.press('c')
    await jump(9)
    await press('#use')
    await page.waitForTimeout(600)
    await press('#map')
    const jumpY = await page.locator('#pin').evaluate((el) => parseFloat(el.style.top))
    assert.equal(Math.round((jumpY * mapHeight) / 100 + mapTop), 128)
    await press('.close')
    await jump(10)
    await press('#cycle')
    await page.waitForFunction(() => document.querySelector('#use')!.textContent!.includes('Bomb'))
    await page.screenshot({ path: 'test-results/' + label + '-items.png' })
    await press('#use')
    await page.waitForFunction(() =>
      document.querySelector('#readout')!.textContent!.includes('2 damage'),
    )
    if (mobile) await jump(11)
    else {
      await page.keyboard.press('f')
      await checkIntro(11)
    }
    await page.keyboard.down('ArrowUp')
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Ladder'))
    await page.waitForTimeout(480)
    await page.screenshot({ path: 'test-results/' + label + '-climbing.png' })
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Summit'))
    await page.keyboard.up('ArrowUp')
    if (mobile) await jump(12)
    else {
      await page.keyboard.press('g')
      await checkIntro(12)
    }
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('1 / 3'))
    await page.keyboard.up('ArrowRight')
    await page.waitForTimeout(260)
    await page.screenshot({ path: 'test-results/' + label + '-swimming.png' })
    await press('#reset')
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('0 / 3'))
    if (mobile) await jump(13)
    else {
      await page.keyboard.press('p')
      await checkIntro(13)
    }
    await page.waitForSelector('#use:disabled')
    await page.screenshot({ path: 'test-results/' + label + '-summit.png' })
    await page.keyboard.down('ArrowRight')
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Falling'))
    await page.keyboard.up('ArrowRight')
    await action()
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Gliding'))
    assert.ok(await page.locator('#strike').isDisabled())
    await page.waitForTimeout(950)
    await page.screenshot({ path: 'test-results/' + label + '-gliding.png' })
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('+1/3 stamina'))
    await page.screenshot({ path: 'test-results/' + label + '-feather.png' })
    await page.waitForFunction(() => document.querySelector('#use span')!.textContent === 'Return')
    assert.ok(await page.locator('#strike').isEnabled())
    assert.equal(await page.getAttribute('#hearts', 'aria-label'), '3 of 3 hearts')
    await action()
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Walk off'))
    // Release steering and let the horse follow the bend in Free walk.
    await press('#settings')
    await page.selectOption('#controls', 'free')
    await press('.close')
    await jump(15)
    assert.equal(await page.textContent('#use span'), 'Mount')
    await action()
    await page.waitForFunction(() => document.querySelector('#use span')!.textContent === 'Dismount')
    assert.ok(await page.isDisabled('#strike'))
    await page.screenshot({ path: 'test-results/' + label + '-riding.png' })
    if (mobile) await press('#runKey')
    else await page.keyboard.press('Shift')
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('1 / 5'))
    await page.screenshot({ path: 'test-results/' + label + '-gallop.png' })
    // Coast through the first bend and wait for a new spur if the horse runs out.
    for (let i = 0; i < 3; i++) {
      await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Mounted'))
      if (mobile) await press('#runKey')
      else await page.keyboard.press('Shift')
      await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Gallop'))
    }
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('2 / 5'))
    await action()
    await page.waitForFunction(() => document.querySelector('#use span')!.textContent === 'Mount')
    assert.ok(await page.isEnabled('#strike'))
    await jump(14)
    await action()
    await page.waitForFunction(() => document.querySelector('#readout')!.textContent!.includes('Rush'))
    await page.screenshot({ path: 'test-results/' + label + '-boss.png' })
    await page.waitForSelector('#duel[open]:not([data-busy])', { timeout: 12000 })
    assert.equal(await page.getAttribute('#hearts', 'aria-label'), '0 of 3 hearts')
    assert.equal(await page.textContent('#resolve'), '1 / 3 HP')
    assert.equal(await page.textContent('#hp'), '10 / 10 HP')
    await page.screenshot({ path: 'test-results/' + label + '-power.png' })
    if (mobile) await press('#reroll')
    else await page.keyboard.press('2')
    await page.waitForSelector('#keepPower:enabled')
    assert.ok(await page.isDisabled('#reroll'))
    await press('#keepPower')
    assert.ok(await page.locator('#forecast').isVisible())
    assert.equal(await page.textContent('#strikeRisk'), 'Fatal counter')
    await page.screenshot({ path: 'test-results/' + label + '-laststand.png' })
    if (mobile) await press('#parryMove')
    else await page.keyboard.press('3')
    await page.waitForSelector('#timing')
    await page.waitForTimeout(350)
    await page.screenshot({ path: 'test-results/' + label + '-parry.png' })
    await page.waitForFunction(() => parseFloat(document.getElementById('needle')!.style.left) > 90)
    await page.waitForFunction(() => parseFloat(document.getElementById('needle')!.style.left) < 12)
    if (mobile) await press('#timing')
    else await page.keyboard.press('Space')
    await page.waitForSelector('#duel[data-result=broken]:not([data-busy])')
    await press('#finishDuel')
    await page.waitForSelector('#hearts[aria-label="3 of 3 hearts"]')
    assert.deepEqual(errors, [])
    await replayInputs(browser)
    console.log(label, 'passed')
  } finally {
    await browser.close()
  }
}
