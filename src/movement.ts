import type Phaser from 'phaser'
import { Direction, GridEngineHeadless, PhaserTilemap } from 'grid-engine'
import {
  canStand,
  directions,
  openGround,
  spawn,
  tile,
  halfWidth,
  halfHeight,
  type Facing,
  type Occupant,
  type Point,
} from './world.ts'

export type Mode = 'four' | 'free' | 'grid'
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
const toTile = (p: Point) => ({
  x: Math.round((p.x + halfWidth) / tile),
  y: Math.round((p.y + halfHeight) / tile),
})
const toWorld = (p: Point) => ({ x: p.x * tile - halfWidth, y: p.y * tile - halfHeight })

// Both engines read the same collision cells. Our coordinates mark the center of the boots.
function collisionMap(scene: Phaser.Scene) {
  const data = Array.from({ length: (2 * halfHeight) / tile }, (_, y) =>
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

export class Walker {
  position = { ...spawn }
  facing: Facing = 'south'
  mode: Mode = 'free'
  aim: Point = directions.south
  moving = false
  running = false
  stride = 0
  destination?: Point
  private held = new Map<string, Facing>()
  private pending?: Facing
  private ticks = 0
  private distance = 0
  private actors: Occupant[] = []
  private grid = new GridEngineHeadless(false)
  private physics: Phaser.Physics.Arcade.ArcadePhysics
  private boots: Phaser.Physics.Arcade.Body
  private blockers: Phaser.Physics.Arcade.StaticBody[] = []

  constructor(scene: Phaser.Scene) {
    const { map, layer } = collisionMap(scene)
    // Drive Grid Engine from the same clock as Arcade so opening a panel freezes both.
    this.grid.create(new PhaserTilemap(map), {
      characters: [{ id: hero, startPosition: toTile(spawn), speed: gridSpeed(walkTime) }],
      isTileBlocking: ({ x, y }) => {
        if (map.getTileAt(x, y)?.collides !== false) return true
        const p = toWorld({ x, y })
        return !canStand(p.x, p.y, this.actors)
      },
    })
    this.physics = scene.physics
    this.boots = scene.physics.add.body(-4, -3, 8, 6)
    scene.physics.add.collider(this.boots, layer)
  }

  press(key: string, dir: Facing) {
    if (this.held.get(key) === dir) return
    this.held.delete(key)
    this.held.set(key, dir)
    // Keep a short tap for the next crossing, with only one turn queued.
    this.pending = dir
  }
  release(key: string) {
    this.held.delete(key)
  }
  clear() {
    this.held.clear()
    this.pending = undefined
  }
  private sync() {
    this.grid.setPosition(hero, toTile(this.position))
    this.boots.reset(this.position.x - 4, this.position.y - 3)
    this.destination = undefined
    this.pending = undefined
    this.ticks = this.stride = this.distance = 0
    this.running = this.moving = false
  }
  reset(point: Point = spawn, facing: Facing = 'south') {
    this.clear()
    this.position = { x: point.x, y: point.y }
    this.facing = facing
    this.aim = directions[facing]
    this.sync()
  }
  switchMode(mode: Mode, actors: Occupant[]) {
    if (mode === this.mode) return
    if (mode === 'grid') {
      const origin = toTile(this.position)
      const options: Point[] = []
      for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
          const dest = toWorld({ x: origin.x + i, y: origin.y + j })
          if (canStand(dest.x, dest.y, actors)) options.push(dest)
        }
      const distance = (q: Point) => Math.hypot(q.x - this.position.x, q.y - this.position.y)
      const nearest = options.sort((a, b) => distance(a) - distance(b))[0]
      if (!nearest) return
      this.position = nearest
    }
    this.mode = mode
    this.aim = directions[this.facing]
    this.sync()
  }

  advance(seconds: number, run: boolean, actors: Occupant[]) {
    this.actors = actors
    this.ticks += seconds * 60
    while (this.ticks >= 1 - 1e-8) {
      this.ticks--
      const old = this.position
      if (this.mode === 'grid') this.gridTick(run)
      else this.pixelTick(run)
      const moved = Math.hypot(old.x - this.position.x, old.y - this.position.y)
      this.moving = moved > 1e-8
      if (this.moving) {
        this.stride = this.distance / 4
        this.distance = (this.distance + moved) % (tile * 2)
      } else this.running = false
    }
  }

  private gridTick(run: boolean) {
    if (!this.grid.isMoving(hero)) {
      const face = Array.from(this.held.values()).at(-1) ?? this.pending
      this.pending = undefined
      if (!face) return
      this.facing = face
      this.aim = directions[face]
      this.running = run
      this.grid.setSpeed(hero, gridSpeed(run ? runTime : walkTime))
      this.grid.move(hero, heading[face])
      if (!this.grid.isMoving(hero)) return
      const v = directions[face]
      this.destination = { x: this.position.x + tile * v.x, y: this.position.y + tile * v.y }
    }
    this.grid.update(0, 1000 / 60)
    const origin = toWorld(this.grid.getPosition(hero))
    const fraction = this.grid.getMovementProgress(hero) / 1000
    const v = directions[this.facing]
    this.position = {
      x: origin.x + Math.round(tile * v.x * fraction),
      y: origin.y + Math.round(tile * v.y * fraction),
    }
    if (!this.grid.isMoving(hero)) this.destination = undefined
  }

  private pixelTick(run: boolean) {
    const held = Array.from(this.held.values())
    const face = held.at(-1) ?? this.pending
    this.pending = undefined
    if (!face) {
      this.boots.stop()
      return
    }
    this.facing = face
    this.running = run
    let { x: dx, y: dy } = directions[face]
    if (this.mode === 'free')
      for (const dir of held) {
        dx = directions[dir].x || dx
        dy = directions[dir].y || dy
      }
    this.aim = { x: dx, y: dy }
    const speed = run ? 120 : 60
    this.boots.velocity.set(dx, dy).normalize().scale(speed)
    this.physics.world.step(1 / 60)
    // A resident reserves the space at both ends of its current step.
    let index = 0
    for (const actor of this.actors) {
      for (const pos of [actor, actor.destination]) {
        if (!pos) continue
        const blocker = (this.blockers[index] ??= this.physics.add.staticBody(0, 0, 16, 12))
        if (blocker.x !== pos.x - 8 || blocker.y !== pos.y - 6) {
          blocker.x = pos.x - 8
          blocker.y = pos.y - 6
          blocker.updateCenter()
        }
        this.physics.world.collide(this.boots, blocker)
        index++
      }
    }
    this.position = { x: this.boots.x + 4, y: this.boots.y + 3 }
  }
}
