import { Fishing } from '../world/fishing.ts'
import { Sailing } from './sailing.ts'
import { Flight, landingResult, takeoffEdge } from './glider.ts'
import { Gallop, followTrack, maxSpurs } from './riding.ts'
import { direction } from '../world/residents.ts'
import { Recovery, refillStamina, StaminaPickups } from './stamina.ts'
import type Phaser from 'phaser'
import {
  canStand,
  climbAt,
  vineRoute,
  directions,
  outdoorActivity,
  terrain,
  gliderCliff,
  summit,
  onSummit,
  saddle,
  fishingPier,
  marina,
  ridingGate,
  spawn,
  stations,
  tile,
  type Facing,
  type Occupant,
  type Point,
} from '../world/map.ts'
import { actionFrames, maneuver, recoil, type Action } from './actions.ts'
import { climb } from './climbing.ts'
import { createCollision, nearestTile, toTile, toWorld } from './collision.ts'
import { Steering, aimFor, type Mode } from './steering.ts'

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
  private readonly recovery = new Recovery({ pause: 0.3, exhaustedPause: 0.75, secondsPerUnit: 1.8 })
  fishing = new Fishing()
  boat?: Sailing
  flight?: Flight
  landing = ''
  readonly pickups: StaminaPickups
  private landingTime = 0
  private shore: Point = stations[12]
  action?: Action
  private queuedAction?: 'jump' | 'roll'
  private cooldown = 0
  private readonly steering = new Steering()
  private ticks = 0
  private distance = 0
  private actors: Occupant[] = []
  private collision: ReturnType<typeof createCollision>

  constructor(scene: Phaser.Scene, pickups = new StaminaPickups()) {
    this.pickups = pickups
    this.collision = createCollision(scene, (p) => {
      if (this.winded && (climbAt(p) === 'vine' || outdoorActivity(p) === 'swim')) return true
      return !canStand(p.x, p.y, this.actors)
    })
  }

  press(key: string, dir: Facing) {
    this.steering.press(key, dir)
  }
  release(key: string) {
    this.steering.release(key)
  }
  clear() {
    this.gallop.brake()
    this.queuedAction = undefined
    this.steering.clear()
  }
  private sync() {
    this.collision.reset(this.position)
    this.destination = undefined
    this.steering.cancelTurn()
    this.ticks = this.stride = this.distance = 0
    this.running = this.moving = false
  }
  reset(point: Point = spawn, facing: Facing = 'south') {
    this.clear()
    this.cooldown = 0
    this.steering.stopSlide()
    this.stamina = 1
    this.winded = false
    this.mounted = false
    this.gallop = new Gallop()
    this.horse = { ...saddle, facing: 'east' }
    this.flight = undefined
    this.boat = undefined
    this.fishing = new Fishing()
    this.landing = ''
    this.shore = stations[12]
    this.pickups.collected.clear()
    this.action = undefined
    this.position = { x: point.x, y: point.y }
    this.facing = facing
    this.aim = directions[facing]
    this.sync()
  }
  get onWater() {
    return !!this.boat || this.fishing.active
  }

  nearDock(dock: Point) {
    return Math.hypot(this.position.x - dock.x, this.position.y - dock.y) <= 28
  }

  useDock(fish: boolean) {
    const dock = fish ? fishingPier : marina
    if (!this.boat && !this.nearDock(dock)) return
    this.position = { ...dock }
    this.facing = 'south'
    this.aim = directions.south
    this.queuedAction = undefined
    this.sync()
    if (fish) return this.fishing.use()
    if (this.boat) this.boat = undefined
    else {
      this.boat = new Sailing()
      this.position = this.boat.position
    }
    return 'sail'
  }

  get nearHorse() {
    return Math.hypot(this.position.x - this.horse.x, this.position.y - this.horse.y) <= 36
  }

  ride() {
    if (this.mounted) {
      this.pickups.collected.clear()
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
    if (mode === this.mode || this.action || this.flight || this.onWater) return
    if (mode === 'grid') {
      const nearest = nearestTile(this.position, this.obstacles(actors))
      if (!nearest) return
      this.position = nearest
    }
    this.mode = mode
    this.aim = directions[this.facing]
    this.sync()
  }

  knockback(push: Point, actors: Occupant[]) {
    const from = this.position
    this.queuedAction = undefined
    this.steering.stopSlide()
    this.sync()
    this.action = recoil(from, this.mode, push, actors)
  }

  maneuver(kind: 'jump' | 'roll', actors: Occupant[]) {
    if (this.onWater || this.mounted || this.flight || onSummit(this.position) || this.action || this.cooldown > 0 || outdoorActivity(this.position)) return false
    if (this.destination) {
      this.queuedAction = kind
      return true
    }
    const action = maneuver({ ...this.position }, this.mode, kind, this.facing, this.aim, this.obstacles(actors))
    if (!action) return false
    this.action = action
    this.steering.stopSlide()
    this.steering.cancelTurn()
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
    const edge = takeoffEdge(this.position, this.aim)
    if (!edge) return false
    const { x, y } = this.position
    this.queuedAction = undefined
    this.position = { x, y: y + gliderCliff.height }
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
    flight.step(p, this.steering.directions())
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
    this.recovery.pauseAfter(this.winded)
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
    this.recovery.pauseAfter(false)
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
    this.recovery.pauseAfter(true)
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
    this.stamina += this.recovery.advance(seconds)
    if (this.stamina >= 1 - 1e-8) {
      this.stamina = 1
      this.winded = false
    }
  }

  advance(seconds: number, run: boolean, actors: Occupant[]) {
    if (this.fishing.active) return this.fishing.advance(seconds)
    if (this.boat) {
      this.ticks += seconds * 60
      let cue
      while (this.ticks >= 1 - 1e-8) {
        this.ticks--
        const { face, held } = this.steering.next(this.position, this.facing, false)
        if (face) this.facing = face
        const aim = face ? aimFor(face, held, 'free') : { x: 0, y: 0 }
        cue = this.boat.step(aim) ?? cue
      }
      return cue
    }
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
          if (this.gallop.spurs < maxSpurs && this.pickups.collectShoe(this.position)) this.gallop.refill()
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
      this.collision.setPace(run)
    }
    if (!this.collision.moving()) {
      let { face } = this.steering.next(this.position, this.facing, true)
      if (!face && this.mounted && run) face = this.facing
      if (!face) return
      this.facing = face
      this.aim = directions[face]
      if (this.stepOffCliff()) return
      this.running = run
      this.destination = this.collision.startTile(this.position, face, run)
      if (!this.destination) return
    }
    this.position = this.collision.advanceTile(this.facing)
    if (!this.collision.moving()) this.destination = undefined
  }

  private pixelTick(run: boolean) {
    const { face: input, held } = this.steering.next(this.position, this.facing, false)
    const coasting = !input && this.mounted && run
    const face = coasting ? this.facing : input
    if (!face) {
      this.collision.boots.stop()
      return
    }
    this.facing = face
    this.running = run
    if (coasting && this.mode === 'free') {
      this.aim = followTrack(this.position, this.aim)
      this.facing = direction(this.aim.x, this.aim.y)
    } else this.aim = aimFor(face, held, this.mode)
    if (this.stepOffCliff()) return
    if (this.position.x < -40 && this.position.y >= 255 && this.position.y <= 337) {
      const step = climb(this.position, held.length ? held.reverse() : [face], run ? 2 : 1, this.winded, this.actors)
      if (step) {
        if (step.facing) {
          this.facing = step.facing
          this.aim = directions[step.facing]
        }
        this.position = step.position
        this.collision.boots.reset(this.position.x - 4, this.position.y - 3)
        return
      }
    }
    const speed = this.mounted ? 60 * this.gallop.speed : run ? 120 : 60
    const next = this.collision.step(this.aim.x, this.aim.y, speed, this.actors)
    if (this.winded && outdoorActivity(next) === 'swim') {
      this.collision.boots.reset(this.position.x - 4, this.position.y - 3)
    } else this.position = next
  }
}
