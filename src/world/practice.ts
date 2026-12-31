import {
  outdoorActivity,
  ladderX,
  vineRoute,
  rings,
  directions,
  openGround,
  stationAt,
  terrain,
  tile,
  type Facing,
  type Point,
} from './map.ts'
import type { Cue } from '../audio/sounds.ts'
import { StaminaPickups } from '../movement/stamina.ts'
import { reach } from '../combat/sword.ts'
import { fixtures, tools, plates, prompts, type Prop, type Shot } from './props.ts'

export const defaults = {
  speed: 1,
  sword: 1,
  knockback: 1,
  reach,
  slow: false,
  invincible: false,
  hitboxes: false,
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export class Practice {
  tuning = { ...defaults }
  props = fixtures()
  shots: Shot[] = []
  readonly pickups: StaminaPickups
  held = false
  item = 0
  hits = 0
  damage = 0
  shards: (Point & { life: number })[] = []
  deflections = 0
  message = ''
  remaining = 0
  cooldown = 0
  dodging = false
  sweep?: { origin: Point; angle: number; half: number; life: number }
  cue: (cue: Cue) => void
  constructor(cue: (cue: Cue) => void) {
    this.cue = cue
    this.pickups = new StaminaPickups(() => cue('pickup'))
  }
  reset(zone = 0) {
    for (const item of this.pickups.collected.keys())
      if (!zone || stationAt(item) === zone) this.pickups.collected.delete(item)
    this.props = fixtures().map((p, i) => (!zone || stationAt(p) === zone ? p : this.props[i]))
    this.damage = 0
    this.shards = []
    this.shots = []
    this.held = this.dodging = false
    this.hits = this.deflections = this.cooldown = this.remaining = 0
    this.message = ''
    this.sweep = undefined
  }
  get solid() {
    return this.props.filter((p) => !p.active || !['gate', 'pot'].includes(p.kind))
  }
  say(text: string, duration = 2) {
    this.message = text
    this.remaining = duration
  }
  useTarget(player: Point, facing: Facing) {
    if (this.held) return
    const objects = stationAt(player) === 7
    const aim = directions[facing]
    const x = player.x + aim.x * tile
    const y = player.y + aim.y * tile
    let closest: Prop | undefined
    let best = Infinity
    for (const p of this.props) {
      if (!prompts[p.kind] || (p.kind === 'pot' && p.active)) continue
      if (objects !== (p.kind === 'block' || p.kind === 'pot')) continue
      if ((p.x - player.x) ** 2 + (p.y - player.y) ** 2 >= 25 ** 2) continue
      const score = (p.x - x) ** 2 + (p.y - y) ** 2
      if (score < best) {
        closest = p
        best = score
      }
    }
    return closest
  }
  label(player: Point, facing: Facing) {
    const zone = stationAt(player)
    if (this.held) return 'Throw'
    if (zone === 10) return tools[this.item]
    if (zone === 9) return 'Jump'
    const p = this.useTarget(player, facing)
    if (!p) return 'Use'
    return prompts[p.kind]!
  }
  private launch(player: Point, aim: Point, kind: Shot['kind']) {
    const angle = Math.atan2(aim.y, aim.x)
    const speed = kind === 'Bow' ? 186 : kind === 'Boomerang' ? 138 : 110
    this.shots.push({
      kind,
      x: player.x,
      y: player.y,
      dx: Math.cos(angle) * speed,
      dy: Math.sin(angle) * speed,
      age: 0,
      hit: new Set(),
    })
    this.cooldown = 0.27
    this.cue('swing')
  }
  use(player: Point, facing: Facing, aim: Point) {
    if (this.cooldown > 0) return
    if (this.held) {
      this.held = false
      this.remaining = 0
      this.launch(player, aim, 'Pot')
      return
    }
    if (stationAt(player) === 10) {
      this.launch(player, aim, tools[this.item])
      return
    }
    const p = this.useTarget(player, facing)
    if (!p) {
      this.say(stationAt(player) === 7 ? 'Step closer to a crate or pot' : 'Step closer to an object', 1)
      return
    }
    this.cue('pickup')
    switch (p.kind) {
      case 'guide':
        p.active = !p.active
        this.say(
          p.active
            ? 'Mira · Flip the brass switch to open the north gate.'
            : 'Mira · The red chest is yours. Try the pots down south!',
          3.5,
        )
        break
      case 'sign':
        this.say('Chest and gate to the northeast · Pots to the south', 3)
        break
      case 'chest':
        if (p.active) {
          this.say('The chest is empty.')
          break
        }
        this.say('Found three pieces of amber!')
        p.active = true
        return 3
      case 'switch': {
        const gate = this.props.find((o) => o.kind === 'gate')!
        if (distance(player, gate) < 16) return
        gate.active = p.active = !p.active
        this.say(p.active ? 'North gate opened' : 'North gate closed')
        break
      }
      case 'gate':
        this.say(p.active ? 'The way is clear.' : 'Locked · Look for the brass switch')
        break
      case 'pot':
        p.active = true
        this.held = true
        this.say('Aim, then throw the pot')
        break
      case 'block': {
        const dx = p.x - player.x,
          dy = p.y - player.y
        const x = p.x + (Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) * 16 : 0)
        const y = p.y + (Math.abs(dx) > Math.abs(dy) ? 0 : Math.sign(dy) * 16)
        if (
          stationAt({ x, y }) !== 7 ||
          y < -208 ||
          !openGround(x, y) ||
          this.solid.some((o) => o.x === x && o.y === y)
        ) {
          this.say('Blocked · Reset to try again', 1)
          break
        }
        p.push = { x: p.x - x, y: p.y - y }
        p.x = x
        p.y = y
        p.flash = 0.14
        const count = plates.filter((q) =>
          this.props.some((o) => o.kind === 'block' && distance(q, o) === 0),
        ).length
        this.say(count === 2 ? 'Both plates pressed!' : count + ' / 2 plates pressed', 1.25)
      }
    }
  }
  private shatter(p: Point) {
    this.shards.push({ x: p.x, y: p.y, life: 0.32 })
    this.cue('chop')
  }
  hit(p: Prop, origin: Point, damage = 1) {
    if (p.kind === 'pot') {
      if (p.active) return
      p.active = true
      this.shatter(p)
    } else if (p.kind === 'dummy' || p.kind === 'target' || p.kind === 'shooter') {
      const a = Math.atan2(p.y - origin.y, p.x - origin.x)
      p.push = { x: Math.cos(a) * 6 * this.tuning.knockback, y: Math.sin(a) * 6 * this.tuning.knockback }
      p.hits++
      p.lastDamage = damage
      this.hits++
      this.damage += damage
      this.cue('hit')
      if (p.kind === 'shooter') p.timer = 2.2
    } else return
    p.flash = 0.32
  }
  advance(
    dt: number,
    player: Point,
    aim: Point,
    shield: boolean,
    damage: (incoming: Point) => void,
    guard: () => void,
  ) {
    this.shards = this.shards.filter((p) => (p.life -= dt) > 0)
    this.cooldown = Math.max(0, this.cooldown - dt)
    this.remaining = Math.max(0, this.remaining - dt)
    if (this.sweep && (this.sweep.life -= dt) <= 0) this.sweep = undefined
    const zone = stationAt(player)
    this.pickups.advance(dt)
    for (const p of this.props) {
      p.flash = Math.max(0, p.flash - dt)
      if (p.kind !== 'shooter') continue
      if (zone !== 5 || (p.y !== 0 && player.x < 218)) {
        p.timer = 0.75
        continue
      }
      if ((p.timer -= dt) > 0) continue
      const angle = Math.atan2(player.y - p.y, player.x - p.x)
      this.shots.push({
        x: p.x,
        y: p.y,
        kind: 'Bolt',
        dx: Math.cos(angle) * 78,
        dy: Math.sin(angle) * 78,
        age: 0,
        hit: new Set(),
      })
      p.timer = 1.75
    }
    this.shots = this.shots.filter((s) => {
      s.age += dt
      if (s.kind === 'Boomerang' && s.age > 0.55) {
        if (distance(s, player) < 8 || s.age > 3) return false
        const angle = Math.atan2(player.y - s.y, player.x - s.x)
        s.dx = Math.cos(angle) * 205
        s.dy = Math.sin(angle) * 205
      }
      if (s.kind !== 'Bomb' || s.age < 0.52) {
        s.x += s.dx * dt
        s.y += s.dy * dt
      }
      const wall = !openGround(Math.round(s.x / tile) * tile, Math.round(s.y / tile) * tile)
      if (s.kind === 'Bolt') {
        if (zone !== 5 || stationAt(s) !== 5 || wall) return false
        if (distance(player, s) < 10 && !this.dodging) {
          const front = Math.cos(Math.atan2(-s.dy, -s.dx) - Math.atan2(aim.y, aim.x))
          if (shield && front >= 0.64) {
            guard()
            this.deflections++
            s.kind = 'Return'
            s.dx *= -1.6
            s.dy *= -1.6
            return true
          }
          damage({ x: s.dx, y: s.dy })
          return false
        }
        return s.age < 2.5
      }
      if (s.kind === 'Bomb') {
        if (wall) {
          s.x -= s.dx * dt
          s.y -= s.dy * dt
          s.dx = s.dy = 0
        }
        if (s.age < 0.85) return true
        if (!s.exploded) {
          s.exploded = true
          this.cue('hurt')
          for (const p of this.props) if (distance(s, p) < 34) this.hit(p, s, 2)
        }
        return s.age < 1.08
      }
      for (const p of this.props) {
        if (
          s.hit.has(p) ||
          distance(p, s) > 10 ||
          !['target', 'dummy', 'pot', 'shooter'].includes(p.kind) ||
          (p.kind === 'pot' && p.active)
        )
          continue
        this.hit(p, player)
        if (s.kind === 'Pot') this.shatter(s)
        s.hit.add(p)
        if (s.kind !== 'Boomerang') return false
      }
      if (s.kind === 'Pot' && (wall || s.age > 0.53)) {
        this.shatter(s)
        return false
      }
      if (s.kind === 'Boomerang' && wall && s.age < 0.55) s.age = 0.56
      return s.kind === 'Boomerang' || (!wall && s.age < 2.7)
    })
  }
  status(player: Point) {
    if (this.remaining) return this.message
    const zone = stationAt(player)
    if (zone === 11) {
      if (outdoorActivity(player) === 'climb') {
        if (player.x === ladderX) return 'Ladder · Up or down'
        const [, right, left] = vineRoute
        if (Math.abs(player.y - right.y) <= 6) {
          if (player.x >= right.x - 5) return 'Vines · Left or down'
          if (player.x <= left.x + 5) return 'Vines · Up or right'
          return 'Vines · Left or right'
        }
        return 'Vines · Up or down'
      }
      if (player.y < 264) return 'Summit reached'
      return 'Climb to the flags'
    }
    if (zone === 12) {
      const count = rings.filter((ring) => this.pickups.collected.has(ring)).length
      if (count === rings.length) return 'All rings collected!'
      return (
        (outdoorActivity(player) === 'swim' ? 'Swimming' : 'Shore') +
        ' · ' +
        count +
        ' / ' +
        rings.length +
        ' rings'
      )
    }
    if (zone === 8)
      return {
        grass: 'Grass · Normal speed',
        water: 'Shallows · 65% speed',
        mud: 'Mud · 45% speed',
        ice: 'Ice · slide after releasing',
        reeds: 'Reeds · 75% speed',
        stairs: 'Stairs',
      }[terrain(player)]
    if (zone === 4 || zone === 10)
      return this.hits + (this.hits === 1 ? ' hit' : ' hits') + ' · ' + this.damage + ' damage'
    if (zone === 5) return this.deflections + ' returned'
    return ''
  }
}
