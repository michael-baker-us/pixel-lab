import { directions, openGround, tile, type Facing, type Point, type Occupant } from './world.ts'

export const swingDuration = 0.3
export const reach = 25
export const swingStart = -0.98
export const swingEnd = 1.12
export function sweep(seconds: number) {
  return swingStart + (swingEnd - swingStart) * Math.min(1, seconds / 0.19)
}
export type Swing = { time: number; heading: number; facing: Facing }
export type Cue = 'swing' | 'chop' | 'hit' | 'hurt' | 'pickup'
type Particle = Point & { vx: number; vy: number; age: number; kind: 'leaf' | 'spark' | 'star' }
type Patch = Point & { timer: number }
const nests = [
  [0, 23],
  [-97, 0],
  [0, -59],
  [131, 31],
  [192, -112],
  [-141, -81],
  [-170, 128],
  [0, 125],
  [123, 128],
]
const tufts = [
  [-121, 16, 3, 2],
  [17, 16, 4, 2],
  [-209, -34, 4, 2],
  [19, -93, 2, 3],
  [118, 30, 3, 2],
  [-60, 90, 3, 2],
  [-24, -53, 2, 3],
  [-205, 82, 2, 2],
  [153, -91, 3, 2],
  [145, 121, 4, 2],
  [-26, 61, 2, 3],
  [17, 102, 3, 2],
]
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
function clear(p: Point) {
  return openGround(Math.round(p.x / tile) * tile, Math.round(p.y / tile) * tile)
}
function inArc(origin: Point, target: Point, heading: number, lo: number, hi: number) {
  const r = distance(origin, target)
  if (r > reach + 3) return false
  const a = Math.atan2(target.y - origin.y, target.x - origin.x) - heading
  const angle = Math.atan2(Math.sin(a), Math.cos(a))
  if (r > 6 && (angle < lo - 0.26 || angle > hi + 0.26)) return false
  for (let i = 4; i < r; i += 4) {
    if (
      !clear({
        x: origin.x + ((target.x - origin.x) * i) / r,
        y: origin.y + ((target.y - origin.y) * i) / r,
      })
    )
      return false
  }
  return true
}
function creatures() {
  return nests.map(([x, y], i) => ({
    x,
    y,
    home: { x, y },
    hp: i % 3 === 1 ? 2 : 1,
    timer: 0,
    hurt: 0,
    phase: i * 1.4,
    hop: 0,
    dx: 0,
    dy: 0,
  }))
}
export class Adventure {
  swing?: Swing
  health = 3
  gems = 0
  invulnerable = 0
  enemies = creatures()
  patches: Patch[] = []
  drops: (Point & { age: number })[] = []
  particles: Particle[] = []
  private held = new Set<string>()
  private queued = 0
  private struck = new Set<Point>()
  private cue: (sound: Cue) => void
  constructor(cue: (sound: Cue) => void = () => {}) {
    this.cue = cue
    for (const [x, y, w, h] of tufts)
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++) {
          const point = { x: x + 4 + i * 8, y: y + j * 7 }
          if (clear(point)) this.patches.push({ ...point, timer: 0 })
        }
  }
  press(key: string) {
    this.held.add(key)
    this.queued = 0.13
  }
  release(key: string) {
    this.held.delete(key)
  }
  clear() {
    this.held.clear()
    this.queued = 0
  }
  reset() {
    this.clear()
    this.swing = undefined
    this.health = 3
    this.invulnerable = 0
    this.enemies = creatures()
    this.particles = []
    this.drops = []
    for (const p of this.patches) p.timer = 0
    this.gems = 0
  }
  private burst(p: Point, kind: Particle['kind']) {
    const count = kind === 'leaf' ? 4 : 9
    for (let i = 0; i < count; i++) {
      const a = (2 * Math.PI * i) / count + 0.3,
        speed = 24 + (i % 3) * 12
      this.particles.push({
        x: p.x,
        y: p.y - 6,
        vx: Math.cos(a) * speed,
        vy: Math.sin(a) * speed - 32,
        age: 0,
        kind,
      })
    }
  }
  private strike(s: Swing, dt: number, player: Point) {
    const hits = (p: Point) => inArc(player, p, s.heading, sweep(s.time), sweep(s.time + dt))
    let chopped = false
    for (const [i, p] of this.patches.entries()) {
      if (p.timer || !hits(p)) continue
      this.burst(p, 'leaf')
      p.timer = 10
      if (i % 6 === 0) this.drops.push({ x: p.x, y: p.y, age: 0 })
      chopped = true
    }
    if (chopped) this.cue('chop')
    for (const e of this.enemies) {
      if (!e.hp || this.struck.has(e) || !hits(e)) continue
      this.struck.add(e)
      e.hurt = 0.24
      e.hp--
      this.burst(e, 'spark')
      this.cue('hit')
      if (!e.hp) {
        e.timer = 12
        this.drops.push({ x: e.x, y: e.y, age: 0 })
      } else {
        const a = Math.atan2(e.y - player.y, e.x - player.x)
        e.dx = Math.cos(a) * 70
        e.dy = Math.sin(a) * 70
      }
    }
  }

  advance(
    dt: number,
    player: Point,
    facing: Facing,
    aim: Point = directions[facing],
    residents: Occupant[] = [],
  ) {
    this.invulnerable = Math.max(0, this.invulnerable - dt)
    if (!this.swing && (this.queued > 0 || this.held.size)) {
      this.swing = { time: 0, heading: Math.atan2(aim.y, aim.x), facing }
      this.queued = 0
      this.struck.clear()
      this.cue('swing')
    }
    this.queued = Math.max(0, this.queued - dt)
    if (this.swing) {
      if (this.swing.time < 0.2) this.strike(this.swing, dt, player)
      this.swing.time += dt
      if (this.swing.time >= swingDuration - 1e-8) this.swing = undefined
    }
    for (const p of this.patches) p.timer = Math.max(0, p.timer - dt)
    this.particles = this.particles.filter((p) => {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += 220 * dt
      p.age += dt
      return p.age < 0.34
    })
    this.drops = this.drops.filter((p) => {
      p.age += dt
      if (p.age > 0.14 && distance(player, p) < 14) {
        this.gems++
        if (this.gems % 3 === 0) this.health = Math.min(3, this.health + 1)
        this.burst(p, 'star')
        this.cue('pickup')
        return false
      }
      return p.age < 10
    })
    for (const [i, e] of this.enemies.entries()) {
      if (!e.hp) {
        e.timer -= dt
        if (e.timer <= 0 && distance(player, e.home) > 52) {
          e.hp = i % 3 === 1 ? 2 : 1
          e.x = e.home.x
          e.y = e.home.y
          e.hurt = 0
          e.hop = 0
        }
        continue
      }
      e.phase += dt
      e.hurt = Math.max(0, e.hurt - dt)
      const r = distance(e, player)
      // Wake up only at close range. The starting crossroads remain safe while idle.
      if (!e.hurt) {
        e.hop = Math.max(0, Math.sin(e.phase * 4))
        const target = r < 19 && distance(e.home, player) < 32 ? player : e.home
        const a = Math.atan2(target.y - e.y, target.x - e.x)
        const speed = distance(target, e) > 1 ? e.hop * 22 : 0
        e.dx = Math.cos(a) * speed
        e.dy = Math.sin(a) * speed
      }
      const dest = { x: e.x + e.dx * dt, y: e.y + e.dy * dt }
      if (clear(dest) && !residents.some((other) => distance(other, dest) < 12)) {
        e.x = dest.x
        e.y = dest.y
      }
      if (!e.hurt && !this.invulnerable && distance(e, player) < 10) {
        this.health--
        this.invulnerable = 1.35
        e.hurt = 0.19
        const a = Math.atan2(e.y - player.y, e.x - player.x)
        e.dx = 88 * Math.cos(a)
        e.dy = 88 * Math.sin(a)
        this.burst(player, 'spark')
        this.cue('hurt')
      }
    }
  }
}
