import { Flight, landingResult } from './glider.ts'
import { Gallop, followTrack } from './riding.ts'
import { direction } from './residents.ts'
import { refillStamina, StaminaPickups } from './stamina.ts'
import type Phaser from 'phaser'
import { Direction, GridEngineHeadless, PhaserTilemap } from 'grid-engine'
import {
  canStand,
  climbAt,
  climbRoutes,
  vineRoute,
  directions,
  openGround,
  outdoorActivity,
  terrain,
  ledge,
  gliderCliff,
  gliderField,
  summit,
  onSummit,
  saddle,
  ridingGate,
  horseshoes,
  spawn,
  stations,
  tile,
  halfWidth,
  halfHeight,
  type Facing,
  type Occupant,
  type Point,
} from './world.ts'

export type Mode = 'four' | 'free' | 'grid'
export function startingMode(search: string): Mode {
  const mode = new URLSearchParams(search).get('mode')
  return mode === 'four' || mode === 'grid' ? mode : 'free'
}

export const actionFrames = { roll: 15, jump: 23, recoil: 16, fall: 22, rescue: 30 }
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

// A held direction takes over at a bend. Turning up to half a tile early
// guides the climber to the corner before switching axes.
function climbStep(p: Point, inputs: Facing[]) {
  for (const face of inputs) {
    const { x, y } = directions[face]
    for (const route of climbRoutes) {
      for (let i = 1; i < route.length; i++) {
        const a = route[i - 1]
        const b = route[i]
        if (x && a.y === b.y && p.x >= b.x && p.x <= a.x) {
          const distance = Math.abs((x > 0 ? a.x : b.x) - p.x)
          if (!distance) continue
          if (p.y === a.y) return { face, distance }
          if (Math.abs(p.y - a.y) <= tile / 2)
            return { face: p.y > a.y ? 'north' : 'south', distance: Math.abs(p.y - a.y) } as const
        }
        if (y && a.x === b.x && p.y >= b.y && p.y <= a.y) {
          const distance = Math.abs((y > 0 ? a.y : b.y) - p.y)
          if (!distance) continue
          if (p.x === a.x) return { face, distance }
          if (Math.abs(p.x - a.x) <= tile / 2)
            return { face: p.x > a.x ? 'west' : 'east', distance: Math.abs(p.x - a.x) } as const
        }
      }
    }
  }
}

function approach(n: number, goal: number, by: number) {
  return n + Math.sign(goal - n) * Math.min(by, Math.abs(goal - n))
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
  stamina = 1
  winded = false
  horse = { ...saddle, facing: 'east' as Facing }
  mounted = false
  gallop = new Gallop()
  readonly shoes = new Set<Point>()
  flight?: Flight
  landing = ''
  readonly pickups: StaminaPickups
  private landingTime = 0
  private shore: Point = stations[12]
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

  constructor(scene: Phaser.Scene, pickups = new StaminaPickups()) {
    this.pickups = pickups
    const { map, layer } = collisionMap(scene)
    // Drive Grid Engine from the same clock as Arcade so opening a panel freezes both.
    this.grid.create(new PhaserTilemap(map), {
      characters: [{ id: hero, startPosition: toTile(spawn), speed: gridSpeed(walkTime) }],
      isTileBlocking: ({ x, y }) => {
        if (map.getTileAt(x, y)?.collides !== false) return true
        const p = toWorld({ x, y })
        if (this.winded && (climbAt(p) === 'vine' || outdoorActivity(p) === 'swim')) return true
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
    this.gallop.brake()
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
    this.stamina = 1
    this.winded = false
    this.mounted = false
    this.gallop = new Gallop()
    this.horse = { ...saddle, facing: 'east' }
    this.shoes.clear()
    this.flight = undefined
    this.landing = ''
    this.shore = stations[12]
    this.pickups.collected.clear()
    this.action = undefined
    this.position = { x: point.x, y: point.y }
    this.facing = facing
    this.aim = directions[facing]
    this.sync()
  }
  get nearHorse() {
    return Math.hypot(this.position.x - this.horse.x, this.position.y - this.horse.y) <= 36
  }

  ride() {
    if (this.mounted) {
      // Park on a whole tile so changing movement modes never strands the rider.
      const cell = toWorld(toTile(this.position))
      this.horse = { ...cell, facing: this.facing }
      const left = canStand(cell.x - tile, cell.y) && canStand(cell.x - 2 * tile, cell.y)
      this.position = { x: cell.x + (left ? -2 : 2) * tile, y: cell.y }
    } else {
      if (!this.nearHorse) return
      this.position = { x: this.horse.x, y: this.horse.y }
      this.facing = this.horse.facing
    }
    this.gallop.brake()
    this.mounted = !this.mounted
    this.aim = directions[this.facing]
    this.queuedAction = undefined
    this.sync()
  }

  private obstacles(actors: Occupant[]) {
    if (this.mounted) return ridingGate
    return this.position.y < -224 ? [...actors, this.horse] : actors
  }

  switchMode(mode: Mode, actors: Occupant[]) {
    if (mode === this.mode || this.action || this.flight) return
    if (mode === 'grid') {
      actors = this.obstacles(actors)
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
    if (this.mounted || this.flight || onSummit(this.position) || this.action || this.cooldown > 0 || outdoorActivity(this.position)) return false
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
    const to = this.trace({ x: from.x + dx * 32, y: from.y + dy * 32 }, this.obstacles(actors), kind)
    if (jump && Math.hypot(to.x - from.x, to.y - from.y) < 32) return false
    this.action = { kind, frame: 0, from, to }
    this.slide = 0
    this.pending = undefined
    return true
  }

  get gliderLabel() {
    if (!this.flight) return onSummit(this.position) ? 'Open' : 'Return'
    return this.flight.open ? 'Fold' : 'Open'
  }

  glide() {
    if (this.flight) {
      if (!this.winded) this.flight.open = !this.flight.open
    } else if (!onSummit(this.position)) {
      this.reset(summit, 'east')
    }
  }

  // The projected foot position moves down to the valley floor. The traveler
  // stays at the same screen height until gravity starts pulling them down.
  private stepOffCliff() {
    if (!onSummit(this.position)) return false
    const { x, y } = this.position
    const { north, east, south, west, stairs, height } = gliderCliff
    let edge: Facing
    if (this.aim.x > 0 && x >= east) edge = 'east'
    else if (this.aim.x < 0 && x <= west) edge = 'west'
    else if (this.aim.y < 0 && y <= north) edge = 'north'
    else if (this.aim.y > 0 && y >= south && Math.abs(x - stairs) > 4) edge = 'south'
    else return false

    this.queuedAction = undefined
    this.position = { x, y: y + height }
    const remaining = this.ticks
    this.sync()
    this.ticks = remaining
    this.flight = new Flight(edge, this.aim)
    this.landing = ''
    return true
  }

  private flightTick() {
    const flight = this.flight!
    const p = { ...this.position }
    flight.step(p, this.held.values())
    if (flight.open) {
      // A feather can save the last tick, just like a ring or berry.
      if (this.pickups.collect(p, flight.height)) this.stamina = refillStamina(this.stamina)
      else this.stamina -= 1 / 390
      if (this.stamina < 1e-8) {
        this.stamina = 0
        this.winded = true
        flight.open = false
      }
    }
    this.aim = { x: p.x - this.position.x, y: p.y - this.position.y }
    if (this.aim.x || this.aim.y) this.facing = direction(this.aim.x, this.aim.y)
    this.position = p
    if (flight.height > 1e-8) return
    this.pickups.collected.clear()
    const crash = flight.hardLanding || this.winded
    this.landingTime = 1.5
    this.landing = crash ? 'Hard landing!' : landingResult(p)
    if (this.mode === 'grid') this.position = toWorld(toTile(p))
    this.flight = undefined
    this.aim = directions[this.facing]
    this.sync()
    return crash ? 'crash' : 'land'
  }

  private spendStamina(from: Point, distance: number) {
    const swimming = outdoorActivity(this.position) === 'swim'
    if (!swimming && climbAt(this.position) !== 'vine') {
      if (this.pickups.collected.size) this.pickups.collected.clear()
      return
    }
    // Remember a dry, grid-aligned landing even if the movement mode changes mid-swim.
    if (swimming && outdoorActivity(from) !== 'swim') this.shore = toWorld(toTile(from))
    // A pickup on the last step or stroke takes priority over exhaustion.
    if (this.pickups.collect(this.position)) {
      this.stamina = refillStamina(this.stamina)
      return
    }

    const climbing = this.position.y < from.y ? 0.007 : this.position.y > from.y ? 0.002 : 0.005
    const cost = swimming ? 1 / (25 * tile) : climbing
    this.stamina = Math.max(0, this.stamina - distance * cost * (this.running ? 1.2 : 1))
    if (this.stamina > 1e-8) return
    this.stamina = 0
    this.winded = true
    this.queuedAction = undefined
    this.sync()
    if (swimming) {
      this.action = { kind: 'rescue', frame: 0, from: this.position, to: this.shore }
      return
    }
    const { x, y } = this.position
    const to = { x: this.mode === 'grid' ? Math.round(x / tile) * tile : x, y: vineRoute[0].y }
    const travelFrames = Math.ceil(2 * Math.sqrt(to.y - y))
    this.action = { kind: 'fall', frame: 0, from: this.position, to, travelFrames }
    this.facing = 'south'
    this.aim = directions.south
  }

  private motionTick() {
    const a = this.action!
    const u = Math.min(1, ++a.frame / (a.travelFrames ?? actionFrames[a.kind]))
    if (a.kind === 'rescue') {
      // Play the splash in place. Crossing the pond would collect rings along the way.
      if (u >= 1) this.position = a.to
    } else {
      const k = a.kind === 'fall' ? u * u : a.kind === 'roll' ? 1 - (1 - u) ** 2 : u
      this.position = { x: a.from.x + (a.to.x - a.from.x) * k, y: a.from.y + (a.to.y - a.from.y) * k }
    }
    if (a.kind === 'fall' ? u === 1 : a.frame >= actionFrames[a.kind]) {
      if (a.kind === 'fall' || a.kind === 'rescue') this.pickups.collected.clear()
      this.action = undefined
      this.cooldown = a.kind === 'recoil' ? 0 : 9
      this.sync()
      return a.kind
    }
  }
  private recoverStamina(seconds: number) {
    this.stamina += seconds / 1.25
    if (this.stamina >= 1 - 1e-8) {
      this.stamina = 1
      this.winded = false
    }
  }

  advance(seconds: number, run: boolean, actors: Occupant[]) {
    this.actors = this.obstacles(actors)
    if (!this.mounted) this.gallop.recover(seconds)
    // Keep the result legible if the last steering key is still held on touchdown.
    if (this.landing && (this.landingTime -= seconds) <= 0) this.landing = ''
    const surface = outdoorActivity(this.position) ?? terrain(this.position)
    if (
      !this.mounted &&
      !this.flight &&
      this.stamina < 1 &&
      surface !== 'swim' &&
      climbAt(this.position) !== 'vine' &&
      this.action?.kind !== 'fall'
    ) this.recoverStamina(seconds)
    const factor = {
      climb: 0.8,
      swim: 0.72,
      grass: 1,
      mud: 0.45,
      water: 0.65,
      reeds: 0.75,
      ice: 1.2,
      stairs: 0.7,
    }[surface]
    const tickRate = 60 * (this.action || this.flight ? 1 : factor * this.speed * (this.mounted ? 1.65 : 1))
    this.ticks += seconds * tickRate
    // Browser frame timestamps round to fractions of a millisecond. Borrow at
    // most 0.25 ms to avoid alternating zero and double steps at 60 Hz.
    // Keep the negative remainder so the simulation never gains time.
    while (this.ticks >= 1 - 0.00025 * 60) {
      this.ticks--
      if (this.flight) {
        const finished = this.flightTick()
        if (finished) return finished
        continue
      }
      if (this.queuedAction && !this.destination) {
        const request = this.queuedAction
        this.queuedAction = undefined
        this.maneuver(request, actors)
      }
      if (this.action) {
        const finished = this.motionTick()
        if (finished) return finished
        continue
      }
      if (this.cooldown > 0) this.cooldown--
      const old = this.position
      const fast = this.mounted ? this.gallop.active : run
      if (this.mode === 'grid') this.gridTick(fast)
      else this.pixelTick(fast)
      if (this.flight) continue
      const moved = Math.hypot(old.x - this.position.x, old.y - this.position.y)
      this.moving = moved > 1e-8
      if (this.mounted) this.gallop.tick(this.moving, 1 / tickRate)
      if (this.moving) {
        if (this.mounted) {
          for (const shoe of horseshoes)
            if (Math.hypot(this.position.x - shoe.x, this.position.y - shoe.y) <= 14) this.shoes.add(shoe)
        } else this.spendStamina(old, moved)
        if (this.action) break
        const cycle = this.mounted ? 3 * tile : 2 * tile
        this.stride = this.distance * 8 / cycle
        this.distance = (this.distance + moved) % cycle
      } else this.running = false
    }
  }

  private gridTick(run: boolean) {
    if (this.mounted && this.destination && run !== this.running) {
      this.running = run
      this.grid.setSpeed(hero, gridSpeed(run ? runTime : walkTime))
    }
    if (!this.grid.isMoving(hero)) {
      const held = Array.from(this.held.values())
      let face = held.at(-1) ?? this.pending
      if (face && outdoorActivity(this.position) === 'climb')
        face = climbStep(this.position, held.length ? held.reverse() : [face])?.face
      if (terrain(this.position) !== 'ice') this.slide = 0
      else if (face) this.slide = 1
      else if (this.slide) {
        this.slide = 0
        face = this.facing
      }
      this.pending = undefined
      if (!face && this.mounted && run) face = this.facing
      if (!face) return
      this.facing = face
      this.aim = directions[face]
      if (this.stepOffCliff()) return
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

  private climbTick(inputs: Facing[], speed: number) {
    let { x, y } = this.position
    if (outdoorActivity(this.position) === 'climb') {
      const step = climbStep(this.position, inputs)
      if (!step) return true
      this.facing = step.face
      this.aim = directions[step.face]
      speed = Math.min(speed, step.distance)
      x += this.aim.x * speed
      y += this.aim.y * speed
    } else {
      const bottom = y >= 331 && inputs.includes('north')
      const top = y <= 261 && inputs.includes('south')
      if (!bottom && !top) return false
      const entry = climbRoutes
        .map((path) => bottom ? path[0] : path.at(-1)!)
        .find((p) => Math.abs(p.x - x) <= 11)
      if (!entry) return false
      if (this.winded && vineRoute.includes(entry)) return true
      x = approach(x, entry.x, speed * 1.5)
      y = approach(y, x === entry.x ? (bottom ? 320 : 272) : (bottom ? 331 : 261), speed)
    }
    if (!this.actors.some((p) => Math.abs(p.x - x) < 12 && Math.abs(p.y - y) < 9)) {
      this.position = { x, y }
      this.boots.reset(x - 4, y - 3)
    }
    return true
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
    const coasting = !face && this.mounted && run
    if (coasting) face = this.facing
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
    if (coasting && this.mode === 'free') {
      const tangent = followTrack(this.position, this.aim)
      dx = tangent.x
      dy = tangent.y
      this.facing = direction(dx, dy)
    }
    this.aim = { x: dx, y: dy }
    if (this.stepOffCliff()) return
    if (this.position.x < -40 && this.position.y >= 255 && this.position.y <= 337) {
      if (this.climbTick(held.length ? held.reverse() : [face], run ? 2 : 1)) return
    }
    const speed = this.mounted ? 60 * this.gallop.speed : run ? 120 : 60
    this.boots.velocity.set(dx, dy).normalize().scale(speed)
    this.physics.world.step(1 / 60)
    // A resident reserves the space at both ends of its current step.
    let index = 0
    for (const actor of this.actors) {
      for (const pos of [actor, actor.destination]) {
        // Only overlapping 8x6 boots and 16x12 props need Arcade separation.
        if (!pos || Math.abs(pos.x - this.boots.x - 4) >= 12 || Math.abs(pos.y - this.boots.y - 3) >= 9)
          continue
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
    const next = { x: this.boots.x + 4, y: this.boots.y + 3 }
    if (this.winded && outdoorActivity(next) === 'swim') {
      this.boots.reset(this.position.x - 4, this.position.y - 3)
    } else this.position = next
  }
}
