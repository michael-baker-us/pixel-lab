import { afterAll, beforeAll, beforeEach, expect, vi } from 'vitest'
import type Phaser from 'phaser'
import html from '../../index.html?raw'
import { stations, shortcuts } from '../../src/world/map.ts'

// Run the real Phaser scene with a manually stepped clock, including the DOM and camera.
export let game: Phaser.Game
let now = 0
export let touch: MediaQueryList
export const get = (id: string) => document.getElementById(id)!
export const text = (id: string) => get(id).textContent
export const menu = () => get('menu') as HTMLDialogElement
export function frames(count = 1) {
  for (let i = 0; i < count; i++) game.step((now += 1000 / 60), 1000 / 60)
}
export function key(code: string, down: boolean, target: EventTarget = window) {
  target.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }))
}
export function press(code: string, duration = 0) {
  key(code, true)
  frames(duration)
  key(code, false)
  frames()
}
export function change(id: string, value: string, event = 'change') {
  const input = get(id) as HTMLInputElement
  input.value = value
  input.dispatchEvent(new Event(event))
}
export function area(index: number) {
  const code = shortcuts[index]
  press((index < 10 ? 'Digit' : 'Key') + code)
  expect(text('tips')).toContain(stations[index].name)
}
export const texture = (name: string) => game.textures.get('practice-' + name) as Phaser.Textures.CanvasTexture
export function pixels(name: string) {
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
  game = (await import('../../src/main.ts')).game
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

export function visible(prefix: string) {
  return game.scene.getScenes(true)[0].children.list
    .filter((o): o is Phaser.GameObjects.Image => o.type === 'Image')
    .filter((s) => s.visible && s.texture.key.startsWith('practice-' + prefix))
}
