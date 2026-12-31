import assert from 'node:assert/strict'
import { pathToFileURL } from 'node:url'
import type { Browser } from 'playwright'
import { halfWidth, mapTop, mapHeight, stations } from '../../src/world/map.ts'

export async function replayInputs(browser: Browser) {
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
  await replay.keyboard.up('ArrowLeft')
  await replay.keyboard.press('2')
  await replay.clock.runFor(100)
  assert.match(await replay.locator('#tips').innerText(), /Grass/)
  await replay.clock.runFor(6100)
  assert.ok(await replay.locator('#tips').isHidden())
  await replay.keyboard.press('h')
  assert.ok(await replay.locator('#tips').isVisible())
  await replay.keyboard.press('0')
  await replay.keyboard.down('ArrowLeft')
  await replay.clock.runFor(500)
  await replay.keyboard.up('ArrowLeft')
  assert.match(await replay.locator('#tips').innerText(), /Monsters/)
  // Three rear hits push the traveler over the range boundary. Finish the
  // last recoil before bringing them back to the drill where they were hit.
  await replay.keyboard.press('5')
  await replay.keyboard.press('ArrowLeft')
  await replay.clock.runFor(2100)
  assert.equal(await replay.locator('#hearts').getAttribute('aria-label'), '2 of 3 hearts')
  await replay.keyboard.press('m')
  const afterHit = await replay.locator('#pin').evaluate((el) => parseFloat(el.style.left))
  assert.equal(Math.round(((afterHit - 50) * halfWidth) / 50), stations[5].x - 1 - 20)
  await replay.keyboard.press('Escape')
  await replay.clock.runFor(3800)
  assert.equal(await replay.locator('#hearts').getAttribute('aria-label'), '0 of 3 hearts')
  assert.match(await replay.locator('#tips').innerText(), /Shield range/)
  await replay.clock.runFor(500)
  assert.equal(await replay.locator('#hearts').getAttribute('aria-label'), '3 of 3 hearts')
  assert.match(await replay.locator('#tips').innerText(), /Shield range/)
  // A rescue costs half a heart once the swimmer is back on shore.
  await replay.keyboard.press('g')
  await replay.keyboard.down('Shift')
  await replay.keyboard.down('ArrowRight')
  await replay.clock.runFor(2300)
  await replay.keyboard.up('ArrowRight')
  // Crossing the spent ring on the way back cannot save the swimmer again.
  await replay.keyboard.down('ArrowLeft')
  await replay.clock.runFor(2180)
  await replay.keyboard.up('ArrowLeft')
  await replay.keyboard.up('Shift')
  assert.match(await replay.locator('#readout').innerText(), /Back to shore/)
  assert.equal(await replay.locator('#hearts').getAttribute('aria-label'), '3 of 3 hearts')
  await replay.clock.runFor(500)
  assert.equal(await replay.locator('#hearts').getAttribute('aria-label'), '2.5 of 3 hearts')
  await replay.clock.runFor(1400)
  assert.match(await replay.locator('#readout').innerText(), /Recovering.*Wait to swim/)
  await replay.clock.runFor(1200)
  assert.match(await replay.locator('#readout').innerText(), /Shore.*0 \/ 3 rings/)
  assert.equal(await replay.locator('#hearts').getAttribute('aria-label'), '2.5 of 3 hearts')
  await replay.keyboard.down('ArrowRight')
  await replay.clock.runFor(400)
  assert.match(await replay.locator('#readout').innerText(), /Swimming.*0 \/ 3 rings/)
  await replay.clock.runFor(500)
  await replay.keyboard.up('ArrowRight')
  assert.match(await replay.locator('#readout').innerText(), /Swimming.*1 \/ 3 rings/)
  // Use the stepped clock to land parries without depending on host input latency.
  await replay.keyboard.press('n')
  await replay.clock.runFor(70)
  await replay.keyboard.press('e')
  await replay.clock.runFor(8500)
  await replay.keyboard.press('Enter')
  const power = Number(await replay.locator('#strikeDamage').innerText())
  for (let i = 0; i < 5; i++) {
    const attack = await replay.locator('#currentAttack').innerText()
    if (await replay.locator('#nextAttack').textContent() === 'Free hit') {
      await replay.keyboard.press('2')
      for (const duration of [1040, 1400, 1200]) {
        const safe = replay.locator('#lanes [data-safe]')
        await safe.click()
        await replay.clock.runFor(duration)
      }
      assert.ok(await replay.locator('#lanes').isHidden())
    } else if (attack === 'Free hit' || i === 4) await replay.keyboard.press('1')
    else {
      await replay.keyboard.press('3')
      const center = attack === 'Rush' ? 1958 : 1661
      await replay.clock.runFor(center - (power === 1 ? 0 : 60))
      await replay.keyboard.press('Space')
    }
    await replay.clock.runFor(600)
  }
  assert.equal(await replay.getAttribute('#duel', 'data-result'), 'won')
  await replay.keyboard.press('Enter')
  await replay.clock.runFor(200)
  assert.equal(await replay.getAttribute('#hearts', 'aria-label'), '1 of 3 hearts')
  await replay.close()
}
