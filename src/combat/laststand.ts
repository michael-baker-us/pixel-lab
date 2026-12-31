import { stationAt, type Point } from '../world/map.ts'

export const ember = { x: 224, y: -336 }
export const maxHp = 10
export const radius = 23
const cycle = [
  { kind: 'aim', seconds: 0.95, hint: 'Rush · Sidestep the line' },
  { kind: 'dash', seconds: 0.32, hint: 'Rush · Roll clear' },
  { kind: 'rest', seconds: 1.15, hint: 'Exposed · Strike now' },
  { kind: 'hunt', seconds: 1.2, hint: 'Hunting · Keep moving' },
  { kind: 'mark', seconds: 0.88, hint: 'Flare · Leave the circle' },
  { kind: 'rest', seconds: 0.95, hint: 'Exposed · Strike now' },
] as const

export class Trial {
  hp = maxHp
  position = { ...ember }
  target?: Point
  private phase = 0
  private timer = 0
  private duration = 1
  private origin = { ...ember }
  private connected = false
  flash = 0
  survived = false

  get state() {
    return cycle[this.phase]
  }
  get progress() {
    return this.timer / this.duration
  }
  get vulnerable() {
    return this.target && !this.flash && this.state.kind !== 'dash'
  }
  start(player: Point) {
    this.enter(0, player)
  }
  private enter(phase: number, player: Point) {
    this.phase = phase
    this.timer = 0
    this.connected = false
    this.duration = this.state.seconds * (this.hp <= maxHp / 2 ? 0.8 : 1)
    if (this.state.kind === 'aim' || this.state.kind === 'mark') {
      this.origin = { ...this.position }
      this.target = { ...player }
    }
  }
  strike(spin: boolean) {
    this.flash = 0.4
    this.hp = Math.max(0, this.hp - (spin ? 2 : 1))
    if (!this.hp) this.target = undefined
  }

  // Sweep the dash between frames so a long rush can't skip the traveler.
  advance(dt: number, player: Point) {
    this.flash = Math.max(0, this.flash - dt)
    if (!this.target) return
    if (stationAt(player) !== 14) {
      this.target = undefined
      this.position = { ...ember }
      this.hp = maxHp
      return
    }
    const p = this.position
    const kind = this.state.kind
    this.timer = Math.min(this.duration, this.timer + dt)
    const done = this.timer >= this.duration - 1e-8
    let hit = false
    if (kind === 'dash') {
      const dx = this.origin.x + (this.target.x - this.origin.x) * this.progress - p.x
      const dy = this.origin.y + (this.target.y - this.origin.y) * this.progress - p.y
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4))
      for (let i = 0; i < steps; i++) {
        p.x += dx / steps
        p.y += dy / steps
        if (Math.hypot(p.x - player.x, p.y - player.y) < 13) hit = true
      }
    } else if (kind === 'hunt' && !this.connected) {
      const dx = player.x - p.x, dy = player.y - p.y
      const distance = Math.max(1, Math.hypot(dx, dy))
      const scale = Math.min(Math.max(0, distance - 12), dt * 64) / distance
      p.x += dx * scale
      p.y += dy * scale
      hit = distance <= 12 + dt * 64
    }
    const blast = kind === 'mark' && done
    if (blast) hit = Math.hypot(player.x - this.target.x, player.y - this.target.y) <= radius
    const contact = hit && !this.connected
    if (contact) this.connected = true
    const point = this.target
    if (done) this.enter((this.phase + 1) % cycle.length, player)
    if (contact || blast) return { point: blast ? point : p, hit: contact }
  }
}

export const patterns = [
  ['Rush', 'Flare', 'Opening', 'Rush', 'Flare'],
  ['Flare', 'Opening', 'Rush', 'Flare', 'Rush'],
  ['Rush', 'Flare', 'Rush', 'Opening', 'Flare'],
] as const
// One die sets Strike power for the whole duel. A six is the only high roll.
export const powerFaces = [1, 1, 2, 2, 2, 3] as const
export type Move = 'strike' | 'dodge' | 'parry'
export const sweepSeconds = 1.35
export const windowSize = 0.08
export const perfectSize = 0.025

export const dodgeWaves = 3

// The first volley waits for movement. Each later volley targets the last safe lane.
export class Dodge {
  lane = 1
  safe = this.nextLane()
  wave = 1
  started = false
  elapsed = 0
  private landed = false

  private nextLane() {
    return (this.lane + 1 + Math.floor(Math.random() * 2)) % 3
  }
  get duration() {
    return this.wave === 1 ? 0.8 : this.wave === 2 ? 1.2 : 1
  }
  get progress() {
    return Math.min(1, this.elapsed / this.duration)
  }
  move(lane: number) {
    if (this.landed || lane === this.lane || lane < 0 || lane > 2) return
    this.started = true
    this.lane = lane
  }
  advance(dt: number) {
    if (!this.started) return
    this.elapsed += dt
    this.landed = this.elapsed >= this.duration
    // Freeze the landing briefly so crossing the line after impact can't undo a hit.
    if (this.elapsed < this.duration + 0.2) return
    if (this.lane !== this.safe) return 'hit'
    if (this.wave === dodgeWaves) return 'clear'
    this.elapsed -= this.duration + 0.2
    this.wave++
    this.landed = false
    this.safe = this.nextLane()
  }
}

export class Duel {
  hp: number
  health = 1
  round = 0
  dodge?: Dodge
  dodged = false
  boosted = false
  timing?: number
  result?: 'won' | 'broken' | 'timeout'
  readonly plan: typeof patterns[number]

  basePower: number

  constructor(hp: number, pattern: number, power: number) {
    this.basePower = power
    this.hp = hp
    this.plan = patterns[pattern]
  }

  get attack() {
    return this.plan[this.round]
  }
  get nextAttack() {
    return this.plan[this.round + 1]
  }
  get canCounter() {
    return this.attack !== 'Opening'
  }
  get canDodge() {
    return !this.dodged && this.canCounter && this.round < this.plan.length - 1
  }
  get center() {
    return this.attack === 'Rush' ? 0.55 : 0.77
  }
  get strikePower() {
    return this.basePower + (this.boosted ? 2 : 0)
  }

  get strikeOutcome() {
    if (this.hp <= this.strikePower) return 'finish'
    if (this.canCounter) return 'fatal'
    // Each Opening lasts one turn. A follow-up goes first, but loses the Dodge bonus.
    return this.hp <= this.strikePower + this.basePower ? 'double' : 'free'
  }

  advanceDodge(dt: number) {
    const outcome = this.dodge!.advance(dt)
    if (!outcome) return
    this.dodge = undefined
    this.dodged = true
    return this.resolve('dodge', 0, outcome === 'hit')
  }

  play(move: Move) {
    if (this.timing !== undefined && move !== 'parry') return
    if (this.result || this.dodge) return
    if (move === 'dodge') {
      if (this.canDodge) this.dodge = new Dodge()
      return
    }
    let damage = 0
    if (move === 'parry') {
      if (!this.canCounter) return
      if (this.timing === undefined) {
        this.timing = 0
        return
      }
      const error = Math.abs(this.timing - this.center)
      damage = error <= perfectSize ? 3 : error <= windowSize ? 2 : 0
      this.timing = undefined
    } else damage = this.strikePower
    return this.resolve(move, damage, this.canCounter && (move === 'strike' || !damage))
  }

  private resolve(move: Move, damage: number, exposed: boolean) {
    this.boosted = move === 'dodge' && !exposed && this.nextAttack === 'Opening'
    damage = Math.min(this.hp, damage)
    this.hp -= damage
    // Strike has priority. If the wisp survives, any undefended hit is fatal.
    if (exposed && this.hp) this.health = 0
    if (!this.hp) this.result = 'won'
    else if (!this.health) this.result = 'broken'
    else if (this.round === this.plan.length - 1) this.result = 'timeout'
    else this.round++
    return { damage, taken: 1 - this.health }
  }
}
