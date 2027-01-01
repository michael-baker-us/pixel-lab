import { expect, test, vi } from 'vitest'
import { C } from '../../../src/art/palette.ts'
import { battlefield } from '../../../src/art/areas/laststand.ts'
import { shortcuts, stations } from '../../../src/world/map.ts'
import {
  game,
  touch,
  get,
  text,
  menu,
  frames,
  key,
  press,
  change,
  area,
  texture,
  pixels,
} from '../../support/game.ts'

test('themed destinations cover every drill once and keep their station shortcuts', () => {
  const groups = get('destinations').querySelectorAll('[role="group"]')
  const names = Array.from(groups, (group) => {
    const label = get(group.getAttribute('aria-labelledby')!).textContent
    const buttons = group.querySelectorAll<HTMLButtonElement>('button')
    return [label, Array.from(buttons, (button) => {
      const zone = Number(button.dataset.zone)
      expect(button.querySelector('kbd')?.textContent).toBe(shortcuts[zone])
      return stations[zone].name
    })]
  })
  expect(names).toEqual([
    ['Stamina', ['Climbing', 'Swimming', 'Gliding', 'Riding']],
    ['On foot', ['Movement', 'Terrain', 'Traversal']],
    ['Exploration', ['Interactions', 'Objects', 'Fishing', 'Sailing']],
    ['Swordplay', ['Grass', 'Dummies']],
    ['Combat', ['Monsters', 'Shield range', 'Items', 'Last Stand']],
  ])
  expect(get('destinations').querySelectorAll('button')).toHaveLength(stations.length - 1)
})

test('all stations have working controls, a pause map and clickable destinations', () => {
  for (const [i] of stations.entries()) {
    area(i)
    expect(get('tips').querySelectorAll('kbd')).toHaveLength(2)
    expect(document.querySelector('[aria-current=location]')?.getAttribute('data-zone')).toBe(String(i))
  }
  get('map').click()
  expect(menu().open).toBe(true)
  const frozen = pixels('traveler')
  press('ArrowRight', 12)
  expect(pixels('traveler')).toBe(frozen)
  document.querySelector<HTMLButtonElement>('.chart button')!.click()
  frames()
  expect(text('tips')).toContain('Monsters')
  press('KeyM')
  get('hub').click()
  frames()
  expect(text('tips')).toContain('Center')
  press('KeyM')
  press('KeyM')
  expect(menu().open).toBe(false)
  get('settings').click()
  press('KeyB')
  expect(menu().open).toBe(false)
  press('Escape')
  menu().dispatchEvent(new MouseEvent('click', { clientX: -1, clientY: -1 }))
  expect(menu().open).toBe(false)
  press('KeyM')
  menu().querySelector('button')!.click()
  expect(menu().open).toBe(false)
})

test('settings change the palette, zoom, input mode and persistent help', () => {
  const initial = pixels('traveler')
  const width = game.canvas.width
  get('help').click()
  expect(get('tips').hidden).toBe(true)
  press('KeyH')
  get('settings').click()
  change('controls', 'grid')
  change('palette', 'mono')
  change('zoom', '1.35')
  get('show').click()
  frames()
  expect(game.canvas.width).toBeLessThan(width)
  expect(texture('effects').canvas.width).toBe(game.canvas.width)
  expect(pixels('traveler')).not.toBe(initial)
  expect(document.body.classList.contains('mono')).toBe(true)
  change('zoom', '1')
  change('palette', 'color')
  get('home').click()
  frames(365)
  expect(get('tips').hidden).toBe(false)
  get('show').click()
  expect(get('tips').hidden).toBe(true)
  press('KeyV')
  expect((get('controls') as HTMLSelectElement).value).not.toBe('grid')
  expect(text('modeName')).toBeTruthy()
})

test('night mode changes the art without interrupting a drill and works with either palette', () => {
  const night = get('night') as HTMLInputElement
  const daylight = pixels('water-0-0')
  const sunset = battlefield().toDataURL()
  expect(night.checked).toBe(false)
  area(12)
  key('ShiftLeft', true)
  press('ArrowRight', 138)
  key('ShiftLeft', false)
  expect(text('readout')).toContain('1 / 3')
  const camera = game.scene.getScenes(true)[0].cameras.main
  const x = camera.scrollX
  press('KeyZ')
  expect(night.checked).toBe(true)
  expect(camera.scrollX).toBe(x)
  expect(text('readout')).toContain('1 / 3')
  expect(pixels('water-0-0')).not.toBe(daylight)
  expect(battlefield().toDataURL()).not.toBe(sunset)
  press('KeyR')
  area(0)
  const lights = pixels('effects')
  frames(50)
  expect(pixels('effects')).not.toBe(lights)
  get('settings').click()
  press('KeyZ')
  expect(night.checked).toBe(true)
  change('palette', 'mono')
  frames()
  expect(new Set(Object.values(C)).size).toBe(4)
  const moonlight = pixels('water-0-0')
  night.click()
  frames()
  expect(document.body.classList.contains('night')).toBe(false)
  expect(pixels('water-0-0')).not.toBe(moonlight)
  expect((get('palette') as HTMLSelectElement).value).toBe('mono')
  change('palette', 'color')
  expect(pixels('water-0-0')).toBe(daylight)
  press('KeyB')
})

test('lab applies and resets tuning, spawns enemies and draws hitboxes', () => {
  get('labToggle').click()
  expect(get('lab').hidden).toBe(false)
  change('speed', '1.5', 'input')
  change('reach', '36', 'input')
  get('speed').dispatchEvent(new Event('change'))
  expect(text('sliders')).toContain('36 px')
  change('species', 'swift')
  change('quantity', '8')
  get('spawn').click()
  frames()
  expect(text('tips')).toContain('Monsters')
  press('KeyL')
  const before = pixels('effects')
  get('hitboxes').click()
  get('slow').click()
  press('Space', 16)
  expect(pixels('effects')).not.toBe(before)
  get('defaults').click()
  expect((get('reach') as HTMLInputElement).value).toBe('25')
  expect((get('hitboxes') as HTMLInputElement).checked).toBe(false)
  get('closeLab').click()
  press('KeyL')
  key('Escape', true, get('speed'))
  expect(get('lab').hidden).toBe(true)
  press('Escape')
  expect(get('lab').hidden).toBe(true)
})

test('switching to touch controls updates item help and releases diagonal drags', () => {
  function coarse(matches: boolean) {
    Object.defineProperty(touch, 'matches', { value: matches, configurable: true })
    touch.dispatchEvent(new Event('change'))
  }
  const capture = vi.spyOn(Element.prototype, 'setPointerCapture').mockImplementation(() => {})
  function pointer(id: string, type: string, x = 0, y = 0, pointerId = 1) {
    get(id).dispatchEvent(new PointerEvent(type, { pointerId, clientX: x, clientY: y }))
  }
  try {
    coarse(true)
    area(10)
    for (const name of ['Bomb', 'Boomerang', 'Bow']) {
      press('KeyQ')
      expect(get('use').querySelector('span')!.textContent).toBe(name)
      expect(text('tips')).toContain(name)
    }
    area(0)
    pointer('game', 'pointerdown', 100, 100)
    pointer('game', 'pointerdown', 0, 0, 2)
    pointer('game', 'pointermove', 80, 90, 2)
    pointer('game', 'lostpointercapture', 0, 0, 2)
    expect(get('pad').dataset.facing).toBeUndefined()
    for (const [dx, dy] of [[75, 50], [75, -50], [50, 75], [-50, 75], [40, 0]]) {
      pointer('game', 'pointermove', 100 + dx, 100 + dy)
      frames(2)
      expect(get('pad').dataset.facing).toBe(dx > dy ? 'east' : 'south')
    }
    pointer('game', 'pointermove', 100, 100)
    expect(get('pad').dataset.facing).toBeUndefined()
    pointer('game', 'lostpointercapture')
    pointer('pad', 'pointerdown', 50, 0)
    pointer('runKey', 'pointerdown')
    expect(get('runKey').classList.contains('down')).toBe(true)
    pointer('runKey', 'lostpointercapture')
    pointer('pad', 'lostpointercapture')
    expect(get('runKey').classList.contains('down')).toBe(false)
    pointer('strike', 'pointerdown')
    frames()
    expect(get('strike').classList.contains('down')).toBe(true)
    pointer('strike', 'lostpointercapture')
    expect(capture).toHaveBeenCalledTimes(4)
    get('help').click()
  } finally {
    coarse(false)
    capture.mockRestore()
  }
})

test('browser shortcuts are ignored and settings can switch directly to the map', () => {
  for (const modifier of ['ctrlKey', 'metaKey', 'altKey', 'repeat']) {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyM', [modifier]: true }))
    expect(menu().open).toBe(false)
  }
  press('KeyL')
  get('speed').focus()
  key('KeyR', true, get('speed'))
  expect(get('lab').hidden).toBe(false)
  press('Escape')
  expect(get('lab').hidden).toBe(true)
  press('Enter')
  expect(menu().open).toBe(true)
  const rect = menu().getBoundingClientRect()
  menu().dispatchEvent(new MouseEvent('click', { clientX: rect.x + 5, clientY: rect.y + 5 }))
  expect(menu().open).toBe(true)
  key('KeyM', true, get('zoom'))
  expect(menu().getAttribute('aria-labelledby')).toBe('areasTitle')
  key('KeyB', true, get('zoom'))
  expect(menu().open).toBe(false)
})

test('portrait resize keeps the effects surface in sync and an eastward roll completes', () => {
  const old = game.canvas.width
  try {
    vi.stubGlobal('innerWidth', 390)
    vi.stubGlobal('innerHeight', 844)
    vi.stubGlobal('devicePixelRatio', 0)
    window.dispatchEvent(new Event('resize'))
    frames()
    expect(game.canvas.height).toBeGreaterThan(game.canvas.width)
    expect(texture('effects').canvas.height).toBe(game.canvas.height)
    press('ArrowRight', 1)
    press('KeyC', 18)
    press('KeyM')
    expect(parseFloat(get('pin').style.left)).toBeGreaterThan(54)
    press('KeyM')
  } finally {
    vi.unstubAllGlobals()
    window.dispatchEvent(new Event('resize'))
  }
  expect(game.canvas.width).toBe(old)
})
