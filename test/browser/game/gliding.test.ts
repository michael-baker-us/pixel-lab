import { expect, test, vi } from 'vitest'
import { feathers, halfHeight, landingPads } from '../../../src/world/map.ts'
import {
  game,
  get,
  text,
  frames,
  key,
  press,
  area,
  texture,
  pixels,
  visible,
} from '../../support/game.ts'

function cliffDrop() {
  area(13)
  key('ArrowRight', true)
  frames(33)
  key('ArrowRight', false)
  frames(24)
  expect(text('readout')).toContain('Falling')
}

test('the glider opens only in midair, pauses in the map and resets to the cliff', () => {
  const use = get('use') as HTMLButtonElement
  area(13)
  expect(use.disabled).toBe(true)
  press('KeyE')
  expect(text('readout')).toContain('Walk off')
  cliffDrop()
  expect(use.disabled).toBe(false)
  use.click()
  frames(36)
  expect(text('readout')).toContain('Gliding')
  expect(text('use')).toContain('Fold')
  expect((get('strike') as HTMLButtonElement).disabled).toBe(true)
  expect((get('roll') as HTMLButtonElement).disabled).toBe(true)
  press('Space')
  press('KeyC')
  press('KeyM')
  const still = pixels('traveler')
  frames(60)
  expect(pixels('traveler')).toBe(still)
  press('KeyM')
  use.click()
  frames(6)
  expect(text('readout')).toContain('Falling')
  expect(text('use')).toContain('Open')
  use.click()
  frames(5)
  expect(text('readout')).toContain('Gliding')
  press('KeyR')
  expect(text('readout')).toContain('Walk off')
  cliffDrop()
  press('KeyE')
  frames(220)
  expect(text('readout')).toContain('Bullseye')
  expect(text('use')).toContain('Return')
  press('ArrowUp', 4)
  expect(text('readout')).toContain('Bullseye')
  frames(90)
  expect(text('readout')).toContain('Return to the cliff')
  press('KeyE')
  expect(text('readout')).toContain('Walk off')
})

test('missing deployment or folding high costs half a heart on impact and returning preserves damage', () => {
  for (const fold of [false, true]) {
    cliffDrop()
    if (fold) {
      press('KeyE')
      frames(25)
      press('KeyE')
    }
    expect(get('hearts').getAttribute('aria-label')).toBe('3 of 3 hearts')
    frames(90)
    expect(text('readout')).toContain('Hard landing')
    press('KeyE')
    expect(get('hearts').getAttribute('aria-label')).toBe('2.5 of 3 hearts')
    expect(text('readout')).toContain('Walk off')
  }
})

function rideWind() {
  cliffDrop()
  key('ArrowRight', true)
  key('ArrowDown', true)
  press('KeyE')
  frames(51)
  key('ArrowDown', false)
  frames(36)
  expect(text('readout')).toContain('Lift')
}

test('a second pass through the updraft exhausts the wheel and prevents reopening', () => {
  rideWind()
  frames(39)
  key('ArrowRight', false)
  key('ArrowLeft', true)
  frames(263)
  key('ArrowLeft', false)
  expect(text('readout')).toContain('Exhausted')
  press('KeyE')
  expect(text('readout')).toContain('Exhausted')
  frames(45)
  expect(get('hearts').getAttribute('aria-label')).toBe('2.5 of 3 hearts')
})

test('portrait camera leaves room below the far ring for touch controls', () => {
  try {
    vi.stubGlobal('innerWidth', 393)
    vi.stubGlobal('innerHeight', 852)
    vi.stubGlobal('devicePixelRatio', 1)
    window.dispatchEvent(new Event('resize'))
    rideWind()
    frames(242)
    key('ArrowRight', false)
    expect(text('readout')).toContain('Far · Bullseye!')
    const camera = game.scene.getScenes(true)[0].cameras.main
    const bottom = landingPads[2].y + 24 - camera.scrollY
    expect(bottom).toBeLessThan(camera.height * 0.7)
    expect(camera.scrollY + camera.height).toBeLessThanOrEqual(texture('land').canvas.height - halfHeight)
  } finally {
    vi.unstubAllGlobals()
    window.dispatchEvent(new Event('resize'))
  }
})

test('the action button works over the north face and stairs still allow walking down', () => {
  area(13)
  press('ArrowUp', 40)
  expect(text('readout')).toContain('Falling')
  const use = get('use') as HTMLButtonElement
  expect(use.disabled).toBe(false)
  use.click()
  frames(8)
  expect(text('readout')).toContain('Gliding')
  expect(text('use')).toContain('Fold')
  press('KeyR')
  press('ArrowLeft', 16)
  press('ArrowDown', 80)
  expect(text('readout')).toContain('Return to the cliff')
  expect(text('use')).toContain('Return')
})

test('a walker passes over the fixed shadow and beneath the bobbing west feather', () => {
  area(13)
  press('ArrowLeft', 33)
  frames(160)
  expect(text('readout')).toContain('Return to the cliff')
  const [walker] = visible('traveler')
  const west = feathers[2]
  const shadow = visible('plume-shadow').find((s) => s.x === west.x)!
  const feather = visible('feather').find((s) => Math.abs(s.x - west.x) <= 2)!
  expect(Math.abs(walker.x - shadow.x)).toBeLessThan(5)
  expect(walker.y + 52).toBe(shadow.y)
  expect(shadow.depth).toBeLessThan(walker.depth)
  const heights = new Set<number>()
  for (let i = 0; i < 8; i++) {
    frames(15)
    heights.add(feather.y)
    expect(shadow.y).toBe(west.shadowY)
  }
  expect(heights.size).toBeGreaterThan(2)
  press('ArrowUp', 42)
  expect(Math.abs(walker.y + 52 - 12 - feather.y)).toBeLessThan(8)
  expect(feather.depth).toBeGreaterThan(walker.depth)
  expect(visible('feather')).toHaveLength(feathers.length)
  expect(visible('pickup-check')).toHaveLength(0)
})

test('the feather and check mark swap on pickup, stay paused on the map and reset when landed', () => {
  cliffDrop()
  expect(visible('feather')).toHaveLength(5)
  expect(visible('plume-shadow')).toHaveLength(5)
  press('KeyE')
  frames(164)
  expect(visible('feather')).toHaveLength(4)
  expect(visible('plume-shadow')).toHaveLength(4)
  expect(visible('pickup-check')).toHaveLength(1)
  expect(text('readout')).toContain('+1/3 stamina')
  press('KeyM')
  frames(50)
  expect(visible('pickup-check')).toHaveLength(1)
  press('KeyM')
  frames(40)
  expect(visible('pickup-check')).toHaveLength(0)
  expect(visible('feather')).toHaveLength(4)
  frames(20)
  expect(visible('feather')).toHaveLength(5)
  expect(visible('plume-shadow')).toHaveLength(5)
  expect(text('readout')).toContain('Bullseye')
})
