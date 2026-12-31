import {
  directions,
  outdoorActivity,
  stationAt,
  openGround,
  nests,
  beds,
  tile,
  type Facing,
  type Point,
  type Occupant,
} from './world.ts'

import { Trial } from './laststand.ts'
import { Practice } from './practice.ts'
import { slashDuration, spinDuration, swordPose, type Swing } from './sword.ts'

export type Cue = 'swing' | 'chop' | 'hit' | 'hurt' | 'pickup' | 'guard' | 'charge' | 'spin' | 'sail' | 'hoof'
export const protectionFrames = 80

// Keep the full shove on the dominant axis, including glancing and diagonal hits.
function impulse(direction: Point, pixels: number) {
  const scale = pixels / (Math.max(Math.abs(direction.x), Math.abs(direction.y)) || 1)
  return { x: direction.x * scale, y: direction.y * scale }
}

type Particle = Point & { vx: number; vy: number; age: number; kind: 'leaf' | 'spark' | 'star' }
type Patch = Point & { timer: number }
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)
function clear(p: Point) {
  return openGround(Math.round(p.x / tile) * tile, Math.round(p.y / tile) * tile)
}
function inArc(origin: Point, target: Point, heading: number, halfAngle: number, reach: number) {
  const r = distance(origin, target)
  if (r > reach + 3) return false
  const a = Math.atan2(target.y - origin.y, target.x - origin.x) - heading
  const angle = Math.atan2(Math.sin(a), Math.cos(a))
  if (r > 6 && Math.abs(angle) > halfAngle + 0.28) return false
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
export type SpawnType = 'mixed' | 'heavy' | 'swift' | 'wisp'
export const spawnPoints = [...nests, [-88, 26], [-89, -27], [-125, 0]]
function creatures(type: SpawnType = 'mixed', count = nests.length) {
  return spawnPoints.slice(0, count).map(([x, y], i) => {
    const hp = type === 'heavy' || (type === 'mixed' && i % 3 === 1) ? 2 : 1
    return {
      x,
      y,
      home: { x, y },
      hp,
      maxHp: hp,
      swift: type === 'swift',
      timer: 0,
      hurt: 0,
      phase: i * 1.4,
      hop: 0,
      recoil: { x: 0, y: 0, slide: 0, blocked: false },
    }
  })
}
type Enemy = ReturnType<typeof creatures>[number]

function moveEnemy(e: Enemy, dx: number, dy: number, residents: Occupant[]) {
  // Check the whole path even at low frame rates and maximum knockback.
  const steps = Math.ceil(Math.hypot(dx, dy))
  for (let i = 0; i < steps; i++) {
    const dest = { x: e.x + dx / steps, y: e.y + dy / steps }
    if (
      dest.x > -41 ||
      dest.x < -133 ||
      Math.abs(dest.y) >= 38 ||
      !clear(dest) ||
      residents.some((other) => distance(other, dest) < 12)
    )
      return false
    e.x = dest.x
    e.y = dest.y
  }
  return true
}

export class Adventure {
  swing?: Swing
  trial = new Trial()
  health = 3
  gems = 0
  invulnerable = 0
  guarding = 0
  practice: Practice
  spawnType: SpawnType = 'mixed'
  spawnCount = nests.length
  enemies = creatures()
  use(p: Point, face: Facing, aim: Point) {
    const gems = this.practice.use(p, face, aim)
    if (gems) {
      this.health = Math.min(3, this.health + 1)
      this.gems += gems
      this.burst(p, 'star')
    }
  }
  private repel(e: Enemy, away: Point, kind: 'slash' | 'spin' | 'block') {
    const blocked = kind === 'block'
    const slide = (blocked ? 8 : e.hp ? 10 : 5) / 60
    const speed = blocked ? 1.25 : kind === 'spin' ? 3 : 2
    const velocity = impulse(away, speed * 60 * this.practice.tuning.knockback)
    // Hold the struck sprite at contact for two ticks, then slide along the ground.
    e.hurt = slide + (blocked ? 0 : 2 / 60)
    e.hop = 0
    e.recoil = { ...velocity, slide, blocked }
  }
  hurt(player: Point, hearts: 0.5 | 1) {
    if (this.invulnerable || this.practice.tuning.invincible || this.practice.dodging) return false
    this.health = Math.max(0, this.health - hearts)
    this.invulnerable = protectionFrames / 60
    this.guarding = 0
    this.burst(player, 'spark')
    this.cue('hurt')
    this.clear()
    this.swing = undefined
    this.practice.sweep = undefined
    return true
  }
  private damage(player: Point, incoming: Point) {
    if (!this.hurt(player, 1)) return
    // Sixteen ticks at 1.25 pixels per tick with default tuning.
    const length = 20 * this.practice.tuning.knockback
    if (length) return impulse(incoming, length)
  }
  private block(p: Point) {
    this.guarding = 0.14
    this.burst(p, 'star')
    this.cue('guard')
  }
  patches: Patch[] = []
  drops: (Point & { age: number })[] = []
  particles: Particle[] = []
  private held = new Set<string>()
  private queued = false
  private chopped = false
  private struck = new Set<Point>()
  private cue: (sound: Cue) => void
  constructor(cue: (sound: Cue) => void = () => {}) {
    this.cue = cue
    this.practice = new Practice(cue)
    for (const { x, y, cols: w, rows: h } of beds)
      for (let i = 0; i < w; i++)
        for (let j = 0; j < h; j++) {
          const point = { x: x + i * 8, y: y + j * 7 }
          if (clear(point)) this.patches.push({ ...point, timer: 0 })
        }
  }
  press(key: string) {
    if (!this.held.size && this.swing?.kind !== 'charge') this.queued = true
    this.held.add(key)
  }
  release(key: string) {
    this.held.delete(key)
  }
  clear() {
    this.held.clear()
    if (this.swing?.kind === 'charge') this.swing = undefined
    this.queued = false
  }
  reset(zone = 0) {
    this.clear()
    this.swing = undefined
    this.health = 3
    this.trial = new Trial()
    this.invulnerable = 0
    this.guarding = 0
    if (!zone || zone === 1) this.enemies = creatures(this.spawnType, this.spawnCount)
    this.practice.reset(zone)
    this.particles = []
    this.drops = zone ? this.drops.filter((p) => stationAt(p) !== zone) : []
    if (!zone || zone === 2) for (const p of this.patches) p.timer = 0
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
    const start = swordPose(s).angle
    const end = swordPose({ ...s, time: s.time + dt }).angle
    const angle = (start + end) / 2,
      half = Math.abs(end - start) / 2
    this.practice.sweep = { origin: { ...player }, angle, half: half + 0.28, life: 0.09 }
    const hits = (p: Point) => inArc(player, p, angle, half, this.practice.tuning.reach)
    const ember = this.trial.position
    if (this.trial.vulnerable && !this.struck.has(ember) && hits(ember)) {
      this.struck.add(ember)
      this.trial.strike(s.kind === 'spin')
      this.burst(ember, this.trial.hp ? 'spark' : 'star')
      this.cue(this.trial.hp ? 'hit' : 'pickup')
    }
    for (const p of this.practice.props) {
      if (!this.struck.has(p) && hits(p)) {
        this.struck.add(p)
        this.practice.hit(p, player, s.kind === 'spin' ? 2 : 1)
      }
    }
    for (const [i, p] of this.patches.entries()) {
      if (p.timer || !hits(p)) continue
      this.burst(p, 'leaf')
      p.timer = 5
      if ((i + 5) % 6 === 0) this.drops.push({ x: p.x, y: p.y, age: 0 })
      if (!this.chopped) this.cue('chop')
      this.chopped = true
    }
    for (const e of this.enemies) {
      if (!e.hp || this.struck.has(e) || !hits(e)) continue
      this.struck.add(e)
      e.hp--
      const away = distance(e, player)
        ? { x: e.x - player.x, y: e.y - player.y }
        : { x: Math.cos(s.heading), y: Math.sin(s.heading) }
      this.repel(e, away, s.kind === 'spin' ? 'spin' : 'slash')
      this.burst(e, 'spark')
      this.cue('hit')
      if (!e.hp) e.timer = 8
    }
  }

  private advanceSword(dt: number, player: Point, facing: Facing, aim: Point) {
    if (!this.swing && this.queued) {
      this.swing = { kind: 'slash', time: 0, heading: Math.atan2(aim.y, aim.x), facing }
      this.queued = false
      this.struck.clear()
      this.chopped = false
      this.cue('swing')
    }
    const s = this.swing
    if (!s) return
    if (s.kind === 'charge') {
      if (this.held.size) {
        const ready = swordPose(s).charged
        s.time += dt
        if (!ready && swordPose(s).charged) this.cue('charge')
        return
      }
      if (!swordPose(s).charged) {
        this.swing = undefined
        return
      }
      this.struck.clear()
      this.chopped = false
      s.kind = 'spin'
      s.time = 0
      this.cue('spin')
    }
    const spin = s.kind === 'spin'
    // Substeps keep the swept area identical even on a slow display.
    const activeUntil = (spin ? 17 : 10) / 60
    for (let remaining = dt; remaining > 1e-8;) {
      const step = Math.min(1 / 60, remaining)
      if (s.time >= 1 / 60 - 1e-8 && s.time < activeUntil - 1e-8) this.strike(s, step, player)
      s.time += step
      remaining -= step
    }
    if (!spin && this.held.size && !this.queued && s.time >= 10 / 60 - 1e-8) {
      s.kind = 'charge'
      s.time = 0
    } else if (s.time >= (spin ? spinDuration : slashDuration) - 1e-8) {
      this.swing = undefined
    }
  }

  advance(
    dt: number,
    player: Point,
    facing: Facing,
    aim: Point = directions[facing],
    residents: Occupant[] = [],
  ) {
    this.invulnerable = this.invulnerable <= dt + 1e-8 ? 0 : this.invulnerable - dt
    this.guarding = Math.max(0, this.guarding - dt)
    if (outdoorActivity(player)) {
      this.clear()
      this.swing = undefined
    } else this.advanceSword(dt * this.practice.tuning.sword, player, facing, aim)
    let knockback: Point | undefined
    const damage = (incoming: Point) => {
      knockback ??= this.damage(player, incoming)
    }
    const blast = this.trial.advance(dt, player)
    if (blast) {
      this.burst(blast.point, 'spark')
      if (blast.hit) {
        const dx = player.x - this.trial.position.x, dy = player.y - this.trial.position.y
        damage(Math.hypot(dx, dy) > 1 ? { x: dx, y: dy } : { x: -aim.x, y: -aim.y })
      }
    }
    this.practice.advance(
      dt,
      player,
      aim,
      !this.swing && !this.practice.held,
      damage,
      () => this.block(player),
    )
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
    for (const e of this.enemies) {
      if (!e.hp) e.timer -= dt
      if (e.hurt > 0) {
        const { x, y, slide } = e.recoil
        const before = Math.min(e.hurt, slide)
        e.hurt = e.hurt <= dt + 1e-8 ? 0 : e.hurt - dt
        const moving = before - Math.min(e.hurt, slide)
        if (moving && !moveEnemy(e, x * moving, y * moving, residents)) e.hurt = 0
        if (!e.hp && !e.hurt) {
          this.burst(e, 'star')
          this.drops.push({ x: e.x, y: e.y, age: 0 })
        }
        continue
      }
      if (!e.hp) {
        if (e.timer <= 0 && distance(player, e.home) > 30) {
          e.hp = e.maxHp
          e.x = e.home.x
          e.y = e.home.y
        }
        continue
      }
      e.phase += dt
      e.hop = Math.max(0, Math.sin(e.phase * 4))
      const target =
        distance(e, player) < (e.swift ? 54 : 19) && distance(e.home, player) < (e.swift ? 60 : 32)
          ? player
          : e.home
      const heading = Math.atan2(target.y - e.y, target.x - e.x)
      const step = distance(target, e) > 1 ? e.hop * (e.swift ? 50 : 22) * dt : 0
      moveEnemy(e, Math.cos(heading) * step, Math.sin(heading) * step, residents)
      if (!this.invulnerable && !this.practice.dodging && distance(e, player) < 10) {
        const away = distance(e, player)
          ? { x: e.x - player.x, y: e.y - player.y }
          : { x: -aim.x, y: -aim.y }
        const front = Math.cos(Math.atan2(away.y, away.x) - Math.atan2(aim.y, aim.x))
        if (!this.swing && !this.practice.held && front >= 0.64) {
          this.block(e)
          this.repel(e, away, 'block')
        } else damage({ x: -away.x, y: -away.y })
      }
    }
    return knockback
  }
}
