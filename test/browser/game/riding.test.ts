import { expect, test, vi } from 'vitest'
import {
  get,
  text,
  menu,
  frames,
  key,
  press,
  area,
  texture,
  pixels,
  visible,
} from '../../support/game.ts'

test('Riding has an interactive horse, a complete circuit, touch controls and a local reset', () => {
  area(15)
  expect(text('tips')).toContain('Tap to gallop')
  expect(text('use')).toContain('Mount')
  const walking = pixels('traveler')
  press('ArrowLeft', 10)
  expect((get('use') as HTMLButtonElement).disabled).toBe(true)
  press('KeyE')
  expect(text('readout')).toContain('Walk up')
  press('KeyR')
  get('use').click()
  frames()
  expect(text('use')).toContain('Dismount')
  expect(pixels('traveler')).not.toBe(walking)
  expect((get('strike') as HTMLButtonElement).disabled).toBe(true)
  press('Space')
  press('KeyC')
  expect(get('strike').classList.contains('down')).toBe(false)
  press('KeyM')
  expect(menu().open).toBe(true)
  press('KeyM')
  // Brake after the first horseshoe on the home straight.
  expect(visible('shoe')).toHaveLength(5)
  press('ShiftLeft', 33)
  expect(text('readout')).toContain('+1 spur')
  expect(visible('shoe')).toHaveLength(4)
  expect(visible('pickup-check')).toHaveLength(1)
  expect(text('readout')).toContain('1 / 5')
  press('KeyM')
  press('KeyM')
  press('KeyC')
  expect(text('readout')).toContain('Mounted')
  frames(40)
  expect(visible('pickup-check')).toHaveLength(0)
  expect(visible('shoe')).toHaveLength(4)
  press('KeyE')
  expect(visible('shoe')).toHaveLength(5)
  expect(text('use')).toContain('Mount')
  press('KeyR')
  press('KeyE')
  for (let i = 0; i < 3; i++) press('ShiftLeft', 48)
  expect(text('readout')).toContain('Mounted')
  // Two pickups extend the initial three bursts to five before the horse needs a rest.
  for (let i = 0; i < 2; i++) press('KeyB', 48)
  frames(2)
  expect(text('readout')).toContain('Resting')
  frames(260)
  for (let i = 0; i < 4; i++) press('KeyB', 48)
  expect(text('readout')).toContain('5 / 5')
  frames(38)
  expect(text('readout')).toContain('All horseshoes')
  press('KeyE')
  expect(text('use')).toContain('Mount')
  expect((get('strike') as HTMLButtonElement).disabled).toBe(false)
  press('KeyE')
  expect(text('readout')).toContain('0 / 5')
  press('KeyR')
  expect(text('readout')).toContain('Ready')
  press('KeyE')
  expect(text('readout')).toContain('0 / 5')
  press('ArrowLeft', 78)
  press('ArrowDown', 35)
  expect(text('readout')).toContain('Dismount to leave')
  press('KeyE')
  press('KeyM')
  press('KeyK')
  expect(text('use')).toContain('Mount')
})

test('tap to spur on keyboard or touch, hold to spend only once and brake to stop', () => {
  area(15)
  press('KeyE')
  const expectMeter = (visible: boolean) => {
    const ctx = texture('traveler').context
    const icons = ctx.getImageData(34, 86, 29, 9).data
    const bar = ctx.getImageData(35, 96, 27, 4).data
    expect(icons.some(value => value > 0)).toBe(visible)
    expect(bar.some(value => value > 0)).toBe(visible)
  }
  expectMeter(false)
  press('ArrowRight', 5)
  expectMeter(false)
  expect(text('roll')).toBe('Brake')
  expect(text('tips')).toContain('Repeat on green')
  key('KeyB', true)
  frames(15)
  expect(text('readout')).toContain('Gallop')
  expectMeter(true)
  expect(text('readout')).toContain('+1 spur')
  frames(40)
  expect(text('readout')).toContain('Mounted')
  expectMeter(false)
  key('KeyB', false)
  press('KeyB', 55)
  expectMeter(true)
  frames(86)
  expectMeter(false)
  press('KeyH')
  const capture = vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {})
  try {
    get('runKey').dispatchEvent(new PointerEvent('pointerdown'))
    get('runKey').dispatchEvent(new PointerEvent('lostpointercapture'))
    key('ArrowUp', true)
    frames(4)
    expect(text('readout')).toContain('Gallop')
    expectMeter(true)
    get('roll').dispatchEvent(new PointerEvent('pointerdown'))
    frames()
    expect(text('readout')).toContain('Trot')
    expectMeter(true)
    key('ArrowUp', false)
    frames()
    expect(text('readout')).toContain('Mounted')
    expect(get('hearts').getAttribute('aria-label')).toBe('3 of 3 hearts')
    press('KeyE')
    expect(text('roll')).toBe('Roll')
    expectMeter(false)
  } finally {
    capture.mockRestore()
  }
})
