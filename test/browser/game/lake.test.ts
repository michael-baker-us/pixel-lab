import { expect, test } from 'vitest'
import { area, change, frames, get, key, press, text, visible } from '../../support/game.ts'

test('cast, wait through a map pause, reel three bites and reset the catch count', () => {
  area(16)
  const use = get('use') as HTMLButtonElement
  expect(text('tips')).toContain('Catch three')
  expect(text('use')).toContain('Cast')
  for (const name of ['Perch', 'Trout', 'Carp']) {
    use.click()
    frames(20)
    expect(text('readout')).toContain('Wait')
    expect(text('use')).toContain('Reel')
    press('KeyC')
    press('Space')
    expect((get('strike') as HTMLButtonElement).disabled).toBe(true)
    press('KeyM')
    frames(200)
    press('KeyM')
    expect(text('readout')).toContain('Wait')
    for (let i = 0; i < 210 && !text('readout').includes('Bite'); i++) frames()
    expect(text('readout')).toContain('Reel now')
    press('KeyE')
    expect(use.disabled).toBe(true)
    press('KeyE')
    frames(55)
    expect(text('readout')).toContain(name + ' caught')
    expect(use.disabled).toBe(false)
  }
  expect(text('readout')).toContain('3 fish')
  press('KeyR')
  expect(text('readout')).toContain('0 / 3')
})

test('misses allow a fresh cast and leaving either pier disables its action', () => {
  area(16)
  press('KeyE', 30)
  press('KeyE')
  expect(text('readout')).toContain('Too early')
  press('KeyE', 215)
  expect(text('readout')).toContain('got away')
  for (const zone of [16, 17]) {
    area(zone)
    press('ArrowUp', 44)
    press('KeyE')
    expect(text('readout')).toContain('Walk to')
    expect((get('use') as HTMLButtonElement).disabled).toBe(true)
  }
})

test('sail a timed circuit in order, dock and restart from the area list', () => {
  area(17)
  expect(text('tips')).toContain('gold buoy')
  get('use').click()
  frames(45)
  expect(text('readout')).toContain('0 / 4 · 0.0s')
  expect(text('use')).toContain('Dock')
  expect(visible('traveler')).toHaveLength(0)
  change('controls', 'grid')
  expect((get('controls') as HTMLSelectElement).value).toBe('free')
  for (const [dir, duration, passed] of [
    ['Down', 96, 1], ['Right', 96, 2], ['Up', 80, 3], ['Left', 96, 4],
  ] as const) {
    key('Arrow' + dir, true)
    frames(duration)
    key('Arrow' + dir, false)
    if (passed < 4) expect(text('readout')).toContain(passed + ' / 4')
  }
  frames(12)
  const result = text('readout')
  expect(result).toContain('Finished!')
  frames(30)
  expect(text('readout')).toBe(result)
  press('KeyE')
  expect(text('use')).toContain('Board')
  expect(visible('traveler')).toHaveLength(1)
  press('KeyE')
  press('ArrowDown', 36)
  press('KeyM')
  document.querySelector<HTMLButtonElement>('[data-zone="17"]')!.click()
  frames()
  expect(text('use')).toContain('Board')
  press('KeyE')
  expect(text('readout')).toContain('0 / 4')
  press('KeyR')
  expect(text('readout')).toContain('Board')
})
