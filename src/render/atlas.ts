import { goldShoe, horse } from '../art/areas/riding.ts'
import { spirit } from '../art/areas/laststand.ts'
import { goldBerry, swimRing } from '../art/areas/outdoors.ts'
import { prop } from '../art/areas/practice.ts'
import type { Adventure } from '../combat/adventure.ts'
import type { Walker } from '../movement/walker.ts'
import { goldFeather } from '../art/areas/glider.ts'
import { grass, wisp } from '../art/effects.ts'
import type Phaser from 'phaser'
import { Art } from '../art/pixel.ts'
import {
  feathers,
  rings,
  horseshoes,
  vineBerry,
  halfHeight,
  halfWidth,
  mapHeight,
  mapTop,
} from '../world/map.ts'

export function createAtlas(scene: Phaser.Scene, land: string, adventure: Adventure) {
  const atlas = document.createElement('canvas')
  atlas.width = halfWidth * 2
  atlas.height = mapHeight
  const ctx = atlas.getContext('2d')!
  function paint(player: Walker) {
    ctx.drawImage(
      scene.textures.get(land).getSourceImage() as HTMLCanvasElement,
      0,
      -mapTop - halfHeight,
    )
    if (!player.mounted) {
      const pony = new Art(48, 40, 24, 36)
      horse(pony, player.horse.facing, 0)
      ctx.drawImage(pony.canvas, halfWidth + player.horse.x - 24, player.horse.y - mapTop - 36)
    }
    const shoe = goldShoe(0).canvas
    for (const item of horseshoes) {
      if (!adventure.practice.pickups.collected.has(item)) ctx.drawImage(shoe, halfWidth + item.x - 10, item.y - mapTop - 19)
    }
    for (const ring of rings) {
      if (adventure.practice.pickups.collected.has(ring)) continue
      ctx.drawImage(swimRing(false, 0).canvas, halfWidth + ring.x - 12, ring.y - mapTop - 12)
    }
    if (!adventure.practice.pickups.collected.has(vineBerry))
      ctx.drawImage(goldBerry(0).canvas, halfWidth + vineBerry.x - 10, vineBerry.y - mapTop - 18)
    const foe = new Art(32, 32, 16, 30)
    spirit(foe, 0)
    const boss = adventure.trial
    if (boss.hp) ctx.drawImage(foe.canvas, halfWidth + boss.position.x - 16, boss.position.y - mapTop - 30)
    const feather = goldFeather(0).canvas
    for (const f of feathers) {
      if (!adventure.practice.pickups.collected.has(f))
        ctx.drawImage(feather, halfWidth + f.x - 12, f.y - mapTop - 12)
    }
    const tuft = grass(false).canvas
    for (const patch of adventure.patches)
      ctx.drawImage(tuft, halfWidth + patch.x - 5, patch.y - mapTop - 10)
    for (const o of adventure.practice.props) {
      const icon = new Art(40, 40, 20, 32)
      prop(icon, o, 0)
      ctx.drawImage(icon.canvas, halfWidth + o.x - 20, o.y - mapTop - 32)
    }
    for (const enemy of adventure.enemies) {
      const icon = new Art(24, 24, 12, 21)
      wisp(icon, { ...enemy, ...enemy.home, hop: 0, hurt: 0 })
      ctx.drawImage(icon.canvas, halfWidth + enemy.home.x - 12, enemy.home.y - mapTop - 21)
    }
  }
  return { atlas, paint }
}
