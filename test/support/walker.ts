import { beforeAll, afterAll } from 'vitest'
import * as Phaser from 'phaser'
import { Walker } from '../../src/movement/walker.ts'

export let game: Phaser.Game
export let walker: Walker
beforeAll(async () => {
  await new Promise<void>((resolve) => {
    game = new Phaser.Game({
      type: Phaser.CANVAS,
      width: 240,
      height: 160,
      banner: false,
      audio: { noAudio: true },
      physics: { default: 'arcade', arcade: { customUpdate: true } },
      scene: {
        create(this: Phaser.Scene) {
          walker = new Walker(this)
          resolve()
        },
      },
    })
  })
})
afterAll(() => game.destroy(true))
export function gridWalker() {
  walker.reset()
  walker.switchMode('grid', [])
  return walker
}
export function pixelWalker() {
  const w = gridWalker()
  w.switchMode('four', [])
  return w
}
