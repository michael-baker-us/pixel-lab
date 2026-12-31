import type Phaser from 'phaser'
import { Direction, GridEngineHeadless, PhaserTilemap } from 'grid-engine'
import {
  openGround,
  canStand,
  directions,
  type Facing,
  gliderField,
  spawn,
  tile,
  halfWidth,
  halfHeight,
  type Occupant,
  type Point,
} from '../world/map.ts'

export const walkTime = 16 / 60,
  runTime = 8 / 60
// Grid Engine floors each update to thousandths of a tile. Round the per-tick
// rate up so a walk reaches the boundary on tick 16 instead of stalling at 992/1000.
const gridSpeed = (seconds: number) => (Math.ceil(1000 / (60 * seconds)) * 60) / 1000
const hero = 'traveler'
const heading = {
  north: Direction.UP,
  east: Direction.RIGHT,
  south: Direction.DOWN,
  west: Direction.LEFT,
}
export const toTile = (p: Point) => ({
  x: Math.round((p.x + halfWidth) / tile),
  y: Math.round((p.y + halfHeight) / tile),
})
export const toWorld = (p: Point) => ({ x: p.x * tile - halfWidth, y: p.y * tile - halfHeight })

export function nearestTile(position: Point, actors: Occupant[]): Point | undefined {
  const origin = toTile(position)
  const options: Point[] = []
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++) {
      const dest = toWorld({ x: origin.x + i, y: origin.y + j })
      if (canStand(dest.x, dest.y, actors)) options.push(dest)
    }
  const distance = (q: Point) => Math.hypot(q.x - position.x, q.y - position.y)
  return options.sort((a, b) => distance(a) - distance(b))[0]
}

// Both engines read the same collision cells. Our coordinates mark the center of the boots.
function collisionMap(scene: Phaser.Scene) {
  const data = Array.from({ length: (halfHeight + gliderField.bottom) / tile + 2 }, (_, y) =>
    Array.from({ length: (2 * halfWidth) / tile }, (_, x) => {
      const p = toWorld({ x, y })
      return openGround(p.x, p.y) ? 0 : 1
    }),
  )
  const map = scene.make.tilemap({ data, tileWidth: tile, tileHeight: tile })
  if (!scene.textures.exists('collision')) scene.textures.createCanvas('collision', 2 * tile, tile)
  const tiles = map.addTilesetImage('collision', 'collision', tile, tile, 0, 0, 0)!
  const layer = map.createLayer(0, tiles, -halfWidth - tile / 2, -halfHeight - tile / 2)!
  layer.setVisible(false).setCollision(1)
  return { map, layer }
}

export function createCollision(scene: Phaser.Scene, blocked: (p: Point) => boolean) {
  const grid = new GridEngineHeadless(false)
  const { map, layer } = collisionMap(scene)
  // Drive Grid Engine from the same clock as Arcade so opening a panel freezes both.
  grid.create(new PhaserTilemap(map), {
    characters: [{ id: hero, startPosition: toTile(spawn), speed: gridSpeed(walkTime) }],
    isTileBlocking: ({ x, y }) => {
      if (map.getTileAt(x, y)?.collides !== false) return true
      return blocked(toWorld({ x, y }))
    },
  })
  const physics = scene.physics
  const boots = physics.add.body(-4, -3, 8, 6)
  physics.add.collider(boots, layer)
  const blockers: Phaser.Physics.Arcade.StaticBody[] = []

  function step(dx: number, dy: number, speed: number, actors: Occupant[]) {
    boots.velocity.set(dx, dy).normalize().scale(speed)
    physics.world.step(1 / 60)
    // A resident reserves the space at both ends of its current step.
    let index = 0
    for (const actor of actors) {
      for (const pos of [actor, actor.destination]) {
        // Only overlapping 8x6 boots and 16x12 props need Arcade separation.
        if (!pos || Math.abs(pos.x - boots.x - 4) >= 12 || Math.abs(pos.y - boots.y - 3) >= 9)
          continue
        const blocker = (blockers[index] ??= physics.add.staticBody(0, 0, 16, 12))
        if (blocker.x !== pos.x - 8 || blocker.y !== pos.y - 6) {
          blocker.x = pos.x - 8
          blocker.y = pos.y - 6
          blocker.updateCenter()
        }
        physics.world.collide(boots, blocker)
        index++
      }
    }
    return { x: boots.x + 4, y: boots.y + 3 }
  }
  function reset(position: Point) {
    grid.setPosition(hero, toTile(position))
    boots.reset(position.x - 4, position.y - 3)
  }

  function setPace(run: boolean) {
    grid.setSpeed(hero, gridSpeed(run ? runTime : walkTime))
  }

  function startTile(position: Point, face: Facing, run: boolean) {
    setPace(run)
    grid.move(hero, heading[face])
    if (!grid.isMoving(hero)) return
    const v = directions[face]
    return { x: position.x + tile * v.x, y: position.y + tile * v.y }
  }

  function advanceTile(facing: Facing) {
    grid.update(0, 1000 / 60)
    const origin = toWorld(grid.getPosition(hero))
    const fraction = grid.getMovementProgress(hero) / 1000
    const v = directions[facing]
    return {
      x: origin.x + Math.round(tile * v.x * fraction),
      y: origin.y + Math.round(tile * v.y * fraction),
    }
  }

  return { reset, boots, step, setPace, startTile, advanceTile, moving: () => grid.isMoving(hero) }
}
