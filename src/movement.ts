import type Phaser from 'phaser'
import { Direction, GridEngineHeadless, PhaserTilemap } from 'grid-engine'
import {
  canStand,
  cliffRoute,
  directions,
  openGround,
  outdoorActivity,
  terrain,
  ledge,
  spawn,
  tile,
  halfWidth,
  halfHeight,
  type Facing,
  type Occupant,
  type Point,
} from './world.ts'

export type Mode = 'four' | 'free' | 'grid'
export const actionFrames = { roll: 15, jump: 23, recoil: 16 }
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
  speed = 1
  action?: { kind: keyof typeof actionFrames; frame: number; from: Point; to: Point; travelFrames?: number }
  private queuedAction?: 'jump' | 'roll'
  private cooldown = 0
  private slide = 0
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
    this.queuedAction = undefined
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
    this.cooldown = this.slide = 0
    this.action = undefined
    this.position = { x: point.x, y: point.y }
    this.facing = facing
    this.aim = directions[facing]
    this.sync()
  }
  switchMode(mode: Mode, actors: Occupant[]) {
    if (mode === this.mode || this.action) return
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

  // Sweep the boots one pixel at a time so fast actions cannot cross walls or props.
  private trace(target: Point, actors: Occupant[], kind: keyof typeof actionFrames) {
    const from = this.position
    const dx = target.x - from.x,
      dy = target.y - from.y
    const steps = Math.ceil(Math.hypot(dx, dy))
    let to = from
    for (let i = 1; i <= steps; i++) {
      const p = { x: from.x + (dx * i) / steps, y: from.y + (dy * i) / steps }
      if (outdoorActivity(p)) break
      let valid = true
      for (const x of [p.x - 3.99, p.x + 3.99])
        for (const y of [p.y - 2.99, p.y + 2.99]) {
          const col = Math.round(x / tile) * tile,
            row = Math.round(y / tile) * tile
          if (!openGround(col, row) && !(kind === 'jump' && dy && ledge(col, row) && i < steps)) valid = false
        }
      if (!valid || actors.some((a) => Math.abs(a.x - p.x) < 12 && Math.abs(a.y - p.y) < 9)) break
      if (this.mode !== 'grid' || kind === 'recoil' || i % tile === 0) to = p
    }
    return to
  }

  knockback(push: Point, actors: Occupant[]) {
    const from = this.position
    let to = this.trace({ x: from.x + push.x, y: from.y + push.y }, actors, 'recoil')
    if (this.mode === 'grid') {
      // Interrupt a partial step, but only land on a reachable tile center.
      const cell = toWorld(toTile(to))
      const end = this.trace(cell, actors, 'recoil')
      to = end.x === cell.x && end.y === cell.y ? cell : toWorld(toTile(from))
    }
    this.queuedAction = undefined
    this.slide = 0
    this.sync()
    // A wall cuts the slide short without reducing the speed before contact.
    const fraction = Math.hypot(to.x - from.x, to.y - from.y) / (Math.hypot(push.x, push.y) || 1)
    const travelFrames = Math.max(1, Math.min(1, fraction) * actionFrames.recoil)
    this.action = { kind: 'recoil', frame: 0, from, to, travelFrames }
  }

  maneuver(kind: 'jump' | 'roll', actors: Occupant[]) {
    if (this.action || this.cooldown > 0 || outdoorActivity(this.position)) return false
    if (this.destination) {
      this.queuedAction = kind
      return true
    }
    const from = { ...this.position }
    const jump = kind === 'jump'
    const vector = jump ? directions[this.facing] : this.aim
    const length = Math.hypot(vector.x, vector.y)
    const dx = vector.x / length,
      dy = vector.y / length
    const to = this.trace({ x: from.x + dx * 32, y: from.y + dy * 32 }, actors, kind)
    if (jump && Math.hypot(to.x - from.x, to.y - from.y) < 32) return false
    this.action = { kind, frame: 0, from, to }
    this.slide = 0
    this.pending = undefined
    return true
  }
  private motionTick() {
    const a = this.action!
    const u = Math.min(1, ++a.frame / (a.travelFrames ?? actionFrames[a.kind]))
    const k = a.kind === 'roll' ? 1 - (1 - u) ** 2 : u
    this.position = { x: a.from.x + (a.to.x - a.from.x) * k, y: a.from.y + (a.to.y - a.from.y) * k }
    if (a.frame >= actionFrames[a.kind]) {
      this.action = undefined
      this.cooldown = a.kind === 'recoil' ? 0 : 9
      this.sync()
    }
  }
  advance(seconds: number, run: boolean, actors: Occupant[]) {
    this.actors = actors
    const surface = outdoorActivity(this.position) ?? terrain(this.position)
    const factor = {
      climb: 0.65,
      swim: 0.72,
      grass: 1,
      mud: 0.45,
      water: 0.65,
      reeds: 0.75,
      ice: 1.2,
      stairs: 0.7,
    }[surface]
    this.ticks += seconds * 60 * (this.action ? 1 : factor * this.speed)
    while (this.ticks >= 1 - 1e-8) {
      this.ticks--
      if (this.queuedAction && !this.destination) {
        const request = this.queuedAction
        this.queuedAction = undefined
        this.maneuver(request, actors)
      }
      if (this.action) {
        this.motionTick()
        continue
      }
      if (this.cooldown > 0) this.cooldown--
      const old = this.position
      const fast = run && surface !== 'climb'
      if (this.mode === 'grid') this.gridTick(fast)
      else this.pixelTick(fast)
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
      let face = Array.from(this.held.values()).at(-1) ?? this.pending
      if (terrain(this.position) !== 'ice') this.slide = 0
      else if (face) this.slide = 1
      else if (this.slide) {
        this.slide = 0
        face = this.facing
      }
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
    let face = held.at(-1) ?? this.pending
    if (terrain(this.position) !== 'ice') this.slide = 0
    else if (face) this.slide = 14
    else if (this.slide > 0) {
      this.slide--
      face = this.facing
    }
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
    // Guide the boots onto a narrow handhold from within half a tile.
    // Only assist a straight approach to an open rung or a turn in the vines.
    const { x, y } = this.position
    if (x < -40 && y >= 256 && y <= 336 && !(dx && dy)) {
      const col = Math.round(x / tile) * tile,
        row = Math.round(y / tile) * tile
      if (dy && cliffRoute(col, row + dy * tile) && Math.abs(col - x) > 1) dx = Math.sign(col - x)
      else if (dx && cliffRoute(col + dx * tile, row) && Math.abs(row - y) > 1) dy = Math.sign(row - y)
    }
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
