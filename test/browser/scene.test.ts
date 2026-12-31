import { test, assert } from 'vitest'
import * as Phaser from 'phaser'
import { Adventure } from '../../src/combat/adventure.ts'
import { createScene } from '../../src/render/scene.ts'
import { travelerPose } from '../../src/world/residents.ts'
import { stations } from '../../src/world/map.ts'
import { game, walker } from '../support/walker.ts'

test('a rebuilt scene paints into the active traveler texture and refreshes cut grass', () => {
  const key = 'practice-traveler'
  const stale = game.textures.createCanvas(key, 96, 96)!
  const adventure = new Adventure()
  const scene = createScene(game.scene.getScenes(true)[0], game.canvas, adventure)
  scene.resize(1)
  walker.reset(stations[2])
  const render = () => scene.render(walker, travelerPose('east', 1, 0, false, false), 1)
  render()
  const texture = game.textures.get(key) as Phaser.Textures.CanvasTexture
  assert.notStrictEqual(texture, stale)
  const { width, height } = texture.canvas
  assert.isTrue(texture.context.getImageData(0, 0, width, height).data.some((v) => v > 0))
  const patch = adventure.patches[0]
  const row = game.textures.get('practice-grass-' + patch.y) as Phaser.Textures.CanvasTexture
  const initial = row.canvas.toDataURL()
  patch.timer = 1
  render()
  assert.notEqual(row.canvas.toDataURL(), initial)
  patch.timer = 0
  render()
  assert.equal(row.canvas.toDataURL(), initial)
})
