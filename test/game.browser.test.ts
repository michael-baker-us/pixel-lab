import { afterAll, beforeAll, beforeEach, expect, test, vi } from 'vitest'
import type Phaser from 'phaser'
import html from '../index.html?raw'
import { feathers, halfHeight, landingPads, stations, shortcuts } from '../src/world.ts'

// Run the real Phaser scene with a manually stepped clock, including the DOM and camera.
let game: Phaser.Game
let now = 0
let touch: MediaQueryList
const get = (id: string) => document.getElementById(id)!
const text = (id: string) => get(id).textContent
const menu = () => get('menu') as HTMLDialogElement
function frames(count = 1) {
  for (let i = 0; i < count; i++) game.step((now += 1000 / 60), 1000 / 60)
}
function key(code: string, down: boolean, target: EventTarget = window) {
  target.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
}
function press(code: string, duration = 0) {
  key(code, true)
  frames(duration)
  key(code, false)
  frames()
}
function change(id: string, value: string, event = 'change') {
  const input = get(id) as HTMLInputElement
  input.value = value
  input.dispatchEvent(new Event(event))
}
function area(index: number) {
  const code = shortcuts[index]
  press((index < 10 ? 'Digit' : 'Key') + code)
  expect(text('tips')).toContain(stations[index].name)
}
const texture = (name: string) => game.textures.get('practice-' + name) as Phaser.Textures.CanvasTexture
function pixels(name: string) {
  return texture(name).canvas.toDataURL()
}

beforeAll(async () => {
  const page = new DOMParser().parseFromString(html, 'text/html')
  page.querySelector('script')!.remove()
  document.body.append(...page.body.children)
  const url = location.href
  const query = new URL(url)
  query.searchParams.set('mode', 'four')
  history.replaceState(history.state, '', query)
  const media = vi.spyOn(window, 'matchMedia')
  game = (await import('../src/main.ts')).game
  await vi.waitFor(() => expect(get('map').querySelector('canvas')).toBeTruthy())
  game.loop.sleep()
  history.replaceState(history.state, '', url)
  touch = media.mock.results[media.mock.calls.findIndex(([q]) => q === '(pointer: coarse)')].value
  media.mockRestore()
  expect((get('controls') as HTMLSelectElement).value).toBe('four')
})
afterAll(() => {
  game.destroy(true)
  frames()
})
beforeEach(() => {
  menu().close()
  get('defaults').click()
  change('controls', 'free')
  area(0)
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

test('a charged spin cuts grass, the guide responds and items cycle and fire', () => {
  area(2)
  press('Space', 40)
  expect(get('strike').classList.contains('down')).toBe(true)
  frames(25)
  expect(get('strike').classList.contains('down')).toBe(false)
  area(6)
  get('use').click()
  frames()
  expect(text('readout')).toContain('Mira')
  area(7)
  press('KeyE')
  expect(text('readout')).toContain('plate')
  area(10)
  for (const item of ['Bow', 'Bomb', 'Boomerang']) {
    expect(text('use')).toContain(item)
    press('KeyE')
    frames(80)
    expect(text('readout')).toContain('damage')
    if (item === 'Bow') get('cycle').click()
    else press('KeyQ')
    frames()
  }
  get('reset').click()
  frames()
  expect(text('readout')).toContain('0 hits')
})

test('the shield range resets after the last recoil and resetting cancels a roll', () => {
  area(5)
  press('ArrowLeft', 1)
  frames(128)
  expect(get('hearts').getAttribute('aria-label')).toBe('2 of 3 hearts')
  frames(270)
  expect(get('hearts').getAttribute('aria-label')).toBe('3 of 3 hearts')
  expect(text('modeName')).toBe('Area reset')
  area(9)
  press('KeyE')
  frames(26)
  press('KeyC')
  press('KeyR')
  expect(text('tips')).toContain('Traversal')
})

test('crossing the pond twice spends a ring once and finishes the rescue on shore', () => {
  area(12)
  key('ShiftLeft', true)
  press('ArrowRight', 138)
  expect(text('readout')).toContain('1 / 3')
  expect((get('strike') as HTMLButtonElement).disabled).toBe(true)
  press('ArrowLeft', 130)
  key('ShiftLeft', false)
  expect(text('readout')).toContain('Back to shore')
  frames(30)
  expect(text('readout')).toContain('Recovering')
  expect(get('hearts').getAttribute('aria-label')).toBe('2.5 of 3 hearts')
  frames(90)
  expect(text('readout')).toContain('Shore · 0 / 3')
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

test('the berry disappears, then a depleted climber falls, flinches and regains the grip', () => {
  area(11)
  press('ArrowUp', 25)
  expect(text('readout')).toContain('Ladder')
  area(11)
  press('ArrowRight', 80)
  press('ArrowUp', 48)
  expect(text('readout')).toContain('Left or down')
  press('ArrowLeft', 18)
  press('KeyM')
  press('KeyM')
  press('ArrowLeft', 30)
  expect(text('readout')).toContain('Up or right')
  for (let i = 0; i < 5 && !text('readout')?.includes('Out'); i++) {
    key('ArrowUp', true)
    for (let j = 0; j < 39 && !text('readout')?.includes('Out'); j++) frames()
    key('ArrowUp', false)
    if (text('readout')?.includes('Out')) break
    key('ArrowDown', true)
    for (let j = 0; j < 42 && !text('readout')?.includes('Out'); j++) frames()
    key('ArrowDown', false)
  }
  expect(text('readout')).toContain('Out of stamina')
  frames(18)
  expect(text('readout')).toContain('Wait to grip')
  expect(get('hearts').getAttribute('aria-label')).toBe('2.5 of 3 hearts')
  frames(80)
  expect(text('readout')).toContain('flags')
})

test('roll, jump, water and reeds use their own movement and action poses', () => {
  area(8)
  press('ArrowRight', 30)
  expect(text('readout')).toContain('Shallows')
  const shallows = pixels('traveler')
  press('ArrowRight', 150)
  expect(text('readout')).toContain('Reeds')
  expect(pixels('traveler')).not.toBe(shallows)
  area(0)
  press('ArrowLeft', 1)
  press('KeyC', 4)
  const rolling = pixels('traveler')
  press('KeyE')
  press('KeyC')
  press('Space')
  expect(get('strike').classList.contains('down')).toBe(false)
  frames(20)
  expect(pixels('traveler')).not.toBe(rolling)
  area(9)
  press('ArrowDown', 22)
  press('KeyE')
  expect(text('readout')).toContain('Face the ledge')
  area(9)
  press('KeyE')
  frames(24)
  press('KeyC', 3)
  frames(20)
  area(12)
  press('ArrowRight', 55)
  press('KeyM')
  press('KeyM')
  press('ArrowUp', 14)
  press('ArrowDown', 14)
  expect(text('readout')).toContain('Swimming')
})

test('lifting and throwing pots updates the prompt and the effects layer', () => {
  area(7)
  press('ArrowRight', 16)
  expect(text('use')).toContain('Lift')
  press('KeyE')
  expect(text('use')).toContain('Throw')
  const held = pixels('effects')
  press('KeyC')
  press('Space')
  press('KeyE')
  frames(8)
  expect(pixels('effects')).not.toBe(held)
  const flying = pixels('effects')
  frames(28)
  expect(pixels('effects')).not.toBe(flying)
  expect(text('use')).not.toContain('Throw')
})

test('static props reuse their pixels and invalidate on interaction and palette changes', () => {
  area(7)
  const ctx = texture('prop12').context
  const clear = vi.spyOn(ctx, 'clearRect')
  const distant = vi.spyOn(texture('enemy0').context, 'clearRect')
  try {
    frames(24)
    expect(clear).not.toHaveBeenCalled()
    expect(distant).not.toHaveBeenCalled()
    press('KeyE')
    expect(clear).toHaveBeenCalled()
    frames(25)
    clear.mockClear()
    change('palette', 'mono')
    frames()
    expect(clear).toHaveBeenCalledTimes(1)
    change('palette', 'color')
  } finally {
    clear.mockRestore()
    distant.mockRestore()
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

test('an opened gate changes depth and standing guard reflects a bolt', () => {
  area(6)
  press('ArrowRight', 16)
  press('ArrowUp', 1)
  press('KeyE')
  expect(text('readout')).toContain('gate opened')
  const gate = game.scene.getScenes(true)[0].children.list.find(
    (o) => 'texture' in o && o.texture === texture('prop11'),
  ) as Phaser.GameObjects.Image
  expect(gate.depth).toBe(gate.y - 2)
  area(5)
  frames(140)
  expect(text('readout')).toContain('1 returned')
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

function visible(prefix: string) {
  return game.scene.getScenes(true)[0].children.list
    .filter((o): o is Phaser.GameObjects.Image => o.type === 'Image')
    .filter((s) => s.visible && s.texture.key.startsWith('practice-' + prefix))
}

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

const duelOpen = () => (get('duel') as HTMLDialogElement).open
function enterDuel(keep = true) {
  area(14)
  expect(text('use')).toContain('Fight')
  get('use').click()
  frames(45)
  expect(get('hearts').getAttribute('aria-label')).toBe('3 of 3 hearts')
  expect(visible('warning')).toHaveLength(1)
  frames(55)
  expect(get('hearts').getAttribute('aria-label')).toBe('2 of 3 hearts')
  for (let i = 0; i < 400 && get('hearts').getAttribute('aria-label') !== '0 of 3 hearts'; i++) frames()
  expect(get('hearts').getAttribute('aria-label')).toBe('0 of 3 hearts')
  expect(duelOpen()).toBe(false)
  frames(20)
  expect(duelOpen()).toBe(true)
  expect(text('resolve')).toBe('1 / 3 HP')
  press('Space')
  expect(text('turn')).toBe('Free roll')
  frames(46)
  if (keep) press('Enter')
}

test('the opening roll can be kept or replaced exactly once before combat', () => {
  enterDuel(false)
  expect(text('intent')).toContain('Rolled')
  expect(get('choices').hidden).toBe(true)
  expect(get('forecast').hidden).toBe(true)
  press('Digit3')
  press('ArrowRight')
  expect(document.activeElement).toBe(get('reroll'))
  press('Enter')
  expect(text('turn')).toBe('Final roll')
  press('Digit1')
  frames(45)
  const result = text('intent')!
  const face = Number(result.split(' ')[1])
  const power = face <= 2 ? 1 : face === 6 ? 3 : 2
  expect(result).toContain('Strike deals ' + power)
  expect((get('reroll') as HTMLButtonElement).disabled).toBe(true)
  press('Digit2')
  frames(45)
  expect(text('intent')).toBe(result)
  press('Digit1')
  expect(get('powerRoll').hidden).toBe(true)
  expect(text('turn')).toBe('Turn 1 / 5')
  expect(text('resolve')).toBe('1 / 3 HP')
  expect(text('hp')).toBe('10 / 10 HP')
  expect(Number(text('strikeDamage'))).toBe(power)
  press('Digit1')
  expect(text('hp')).toBe((10 - power) + ' / 10 HP')
  press('KeyR')
})

test('sidestep a rush, fight through the flare and win in the field without a duel', () => {
  area(14)
  key('KeyE', true)
  key('KeyE', false)
  let frame = 0
  function until(n: number) {
    frames(n - frame)
    frame = n
  }
  key('ArrowUp', true)
  until(18)
  key('ArrowUp', false)
  key('ArrowDown', true)
  until(19)
  key('ArrowDown', false)
  for (const at of [80, 106, 132, 188, 214, 263, 289, 315, 341, 389]) {
    if (at === 188 || at === 263) {
      // Close the gap after the shove, then cross the marked circle before the blast.
      until(at === 188 ? 170 : 226)
      key('ArrowDown', true)
      until(at === 188 ? 188 : 258)
      key('ArrowDown', false)
      if (at === 263) {
        key('ArrowUp', true)
        until(259)
        key('ArrowUp', false)
      }
    }
    until(at)
    key('Space', true)
    key('Space', false)
  }
  until(500)
  expect(text('readout')).toContain('Victory')
  expect(visible('ember')).toHaveLength(0)
  expect(duelOpen()).toBe(false)
  expect(get('hearts').getAttribute('aria-label')).toBe('1 of 3 hearts')
  press('KeyM')
  press('KeyM')
})

function timedParry(perfect: boolean) {
  const rush = text('currentAttack') === 'Rush'
  get('parryMove').click()
  expect(get('timing').hidden).toBe(false)
  frames((rush ? 45 : 62) + (perfect ? 0 : 4))
  press('Space')
  frames(30)
}

test('parry waits through repeated bounces and scores the visible marker on a return pass', () => {
  enterDuel()
  const rush = text('currentAttack') === 'Rush'
  const position = () => parseFloat(get('needle').style.left)
  get('parryMove').click()
  // Each crossing takes 81 frames at 60 Hz.
  for (let trip = 0; trip < 3; trip++) {
    frames(81)
    expect(position()).toBeCloseTo(100)
    frames(81)
    expect(position()).toBeCloseTo(0)
  }
  expect(text('turn')).toBe('Turn 1 / 5')
  expect(text('hp')).toBe('10 / 10 HP')
  expect(text('resolve')).toBe('1 / 3 HP')
  frames(162 - (rush ? 45 : 62))
  expect(Math.abs(position() - parseFloat(get('zone').style.left))).toBeLessThan(1)
  get('timing').click()
  expect(text('response')).toContain('Perfect')
  expect(text('hp')).toBe('7 / 10 HP')
  expect(text('turn')).toBe('Turn 2 / 5')
  frames(30)
  press('KeyR')
})

function clearWaves() {
  const lanes = Array.from(get('lanes').querySelectorAll('button'))
  expect(get('choices').hidden).toBe(true)
  expect(get('islands').hidden).toBe(false)
  for (const [wave, duration] of [61, 84, 73].entries()) {
    expect(text('intent')).toContain('Wave ' + (wave + 1))
    const safe = lanes.find((lane) => lane.textContent.includes('SAFE'))!
    expect(safe.getAttribute('aria-pressed')).toBe('false')
    safe.click()
    expect(safe.getAttribute('aria-pressed')).toBe('true')
    frames(duration)
  }
  // Inputs during the landing animation must not spend the next turn.
  press('Digit1')
  frames(30)
  expect(get('islands').hidden).toBe(true)
  expect(get('lanes').hidden).toBe(true)
  expect(text('resolve')).toBe('1 / 3 HP')
}

test('Dodge waits for input, accepts directional steps and island taps and punishes a missed wave', () => {
  enterDuel()
  press('Digit2')
  press('Space')
  press('Digit1')
  frames(180)
  expect(text('report')).toContain('to start')
  expect(text('turn')).toBe('Turn 1 / 5')
  press('ArrowLeft')
  press('KeyA')
  press('ArrowRight')
  press('KeyD')
  press('ArrowRight')
  expect(document.activeElement?.textContent).toContain('Right')
  const island = get('islands')
  const lanes = Array.from(get('lanes').querySelectorAll('button'))
  const safe = lanes.findIndex((lane) => lane.hasAttribute('data-safe'))
  const bounds = vi.spyOn(island, 'getBoundingClientRect').mockReturnValue(new DOMRect(30, 50, 300, 150))
  island.dispatchEvent(new MouseEvent('click', { clientX: 80 + safe * 100 }))
  bounds.mockRestore()
  expect(document.activeElement).toBe(lanes[safe])
  frames(60)
  expect(text('intent')).toContain('Wave 2')
  frames(90)
  expect(text('report')).toContain('Caught')
  expect(text('resolve')).toBe('0 / 3 HP')
  press('KeyR')
  enterDuel()
  press('Digit2')
  press('KeyR')
  expect(duelOpen()).toBe(false)
})

test('the preview distinguishes one free hit from two winning Strikes before a counter', () => {
  // A high roll puts the Opening on turn four, after two parries and a Dodge.
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.95)
  try {
    enterDuel()
    press('Digit2')
    clearWaves()
    expect(text('strikeDamage')).toBe('3')
    expect(text('response')).toBe('Evade')
    press('KeyR')

    enterDuel()
    timedParry(false)
    timedParry(false)
    expect(text('nextAttack')).toBe('Free hit')
    expect(text('dodgeMove')).toContain('+2')
    press('Digit2')
    clearWaves()
    expect(text('intent')).toBe('2 Strikes to win')
    expect(text('report')).toContain('5 now, then take the last 1 HP before Flare')
    press('Digit1')
    frames(30)
    expect(text('intent')).toBe('Strike to win!')
    expect(text('strikeDamage')).toBe('3')
    press('Digit1')
    expect(get('forecast').hidden).toBe(true)
    expect(text('intent')).toContain('Survived')
    press('KeyR')

    random.mockReturnValue(0.45)
    enterDuel()
    press('Digit2')
    clearWaves()
    expect(text('intent')).toBe('1 safe Strike')
    expect(text('report')).toContain('Dodged! +2')
    expect(text('report')).toContain('defend against Rush')
    expect(text('strikeRisk')).toBe('Free hit')
    press('Digit1')
    frames(30)
    expect(text('strikeRisk')).toBe('Fatal counter')
    expect(text('dodgeMove')).toContain('Used')
    press('KeyR')
  } finally {
    random.mockRestore()
  }
})

test('a single bar, a frozen world, attack previews and a hard-won revival', () => {
  enterDuel()
  const still = pixels('traveler')
  press('KeyM')
  press('Tab')
  expect(menu().open).toBe(false)
  expect(text('turn')).toBe('Turn 1 / 5')
  expect(text('strikeRisk')).toBe('Fatal counter')
  expect(text('hp')).toBe('10 / 10 HP')
  const power = Number(text('strikeDamage'))
  for (let i = 0; i < 4; i++) {
    if (text('nextAttack') === 'Free hit') {
      press('ArrowRight')
      press('ArrowLeft')
      press('KeyD')
      press('Enter')
      press('Digit1')
      clearWaves()
      expect(Number(text('strikeDamage'))).toBe(power + 2)
      expect(text('currentAttack')).toBe('Free hit')
      press('Digit3')
    } else if (text('currentAttack') === 'Free hit') {
      press('Digit1')
      frames(30)
    } else timedParry(power === 1)
  }
  expect(parseInt(text('hp')!)).toBeLessThanOrEqual(power)
  expect(text('intent')).toBe('Strike to win!')
  expect(get('upcoming').hidden).toBe(true)
  press('Digit1')
  press('Enter')
  expect(duelOpen()).toBe(true)
  press('KeyM')
  frames(30)
  expect(pixels('traveler')).toBe(still)
  expect(text('intent')).toContain('Survived')
  press('KeyE')
  expect(duelOpen()).toBe(false)
  expect(get('hearts').getAttribute('aria-label')).toBe('1 of 3 hearts')
  expect(text('readout')).toContain('Survived')
  frames(110)
  expect(duelOpen()).toBe(false)
})

test('exact field damage carries over, a reckless strike loses, and retry starts the whole fight', () => {
  area(14)
  press('KeyE')
  press('KeyE')
  press('ArrowRight', 38)
  press('Space')
  frames(10)
  expect(text('readout')).toContain('9/10')
  frames(450)
  expect(duelOpen()).toBe(true)
  expect(text('hp')).toBe('9 / 10 HP')
  get('keepPower').click()
  get('strikeMove').click()
  frames(30)
  expect(text('report')).toContain('struck back')
  expect(text('resolve')).toBe('0 / 3 HP')
  get('finishDuel').click()
  frames(30)
  expect(get('hearts').getAttribute('aria-label')).toBe('3 of 3 hearts')
  expect(text('readout')).toContain('10/10')
  frames(450)
  get('keepPower').click()
  timedParry(true)
  expect(text('response')).toContain('Perfect')
  if (text('currentAttack') === 'Free hit') {
    press('Digit1')
    frames(30)
  }
  press('Digit3')
  press('Digit1')
  frames(162)
  expect(get('timing').hidden).toBe(false)
  press('Space')
  expect(text('report')).toContain('Missed')
  get('retreat').click()
  frames()
  expect(duelOpen()).toBe(false)
  expect(get('hearts').getAttribute('aria-label')).toBe('3 of 3 hearts')
})

test('cancel and reset leave Last Stand safely, and invincibility prevents entry', () => {
  enterDuel()
  get('duel').dispatchEvent(new Event('cancel', { cancelable: true }))
  frames()
  expect(duelOpen()).toBe(false)
  enterDuel()
  get('dodgeMove').click()
  clearWaves()
  expect(text('dodgeMove')).toContain('Used')
  press('KeyR')
  expect(duelOpen()).toBe(false)
  get('invincible').click()
  press('KeyE')
  frames(410)
  expect(get('hearts').getAttribute('aria-label')).toBe('3 of 3 hearts')
  expect(duelOpen()).toBe(false)
  get('defaults').click()
})
