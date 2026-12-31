import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Adventure, type Cue } from '../src/adventure.ts'
import { rings, stations, spawn, openGround, tile, type Facing } from '../src/world.ts'

function play(a: Adventure, frames: number, face: Facing = 'south', p = spawn) {
  for (let i = 0; i < frames; i++) a.advance(1 / 60, p, face)
}
test('Monsters starts one sword swing from a wisp and leaves every grass patch intact', () => {
  const cues: Cue[] = []
  const a = new Adventure((c) => cues.push(c))
  const p = stations[1]
  a.press('Space')
  a.release('Space')
  play(a, 30, p.facing, p)
  assert.equal(a.swing, undefined)
  assert.equal(a.enemies[0].hp, 0)
  assert.ok(a.patches.every((g) => !g.timer))
  assert.deepEqual(cues, ['swing', 'hit'])
  assert.equal(a.gems, 0)
  play(a, 1, 'west', a.enemies[0].home)
  assert.equal(a.gems, 1)
  play(a, 500, p.facing, p)
  assert.equal(a.enemies[0].hp, 0)
  play(a, 1)
  assert.equal(a.enemies[0].hp, 1)
})

test('Grass starts facing a patch that drops amber and regrows in five seconds', () => {
  const cues: Cue[] = []
  const a = new Adventure((c) => cues.push(c))
  const p = stations[2]
  a.press('Space')
  a.release('Space')
  play(a, 30, p.facing, p)
  assert.ok(a.patches.some((g) => g.timer > 0))
  assert.ok(a.enemies.every((w) => w.hp > 0 && w.x < -40))
  assert.deepEqual(cues, ['swing', 'chop'])
  play(a, 1, 'east', { x: 64, y: 0 })
  assert.ok(a.gems > 0)
  play(a, 300)
  assert.ok(a.patches.every((g) => !g.timer))
})

test('reset clears a charged attack, damage, defeated monsters, cut grass and drops', () => {
  const a = new Adventure()
  for (const p of [stations[1], stations[2]]) {
    a.press('Space')
    play(a, 40, p.facing, p)
    a.release('Space')
    if (p === stations[1]) play(a, 30, p.facing, p)
  }
  assert.ok(a.drops.length && a.enemies[0].hp === 0 && a.patches.some((g) => g.timer > 0))
  a.health = 1
  a.reset()
  assert.deepEqual(a.enemies, new Adventure().enemies)
  assert.ok(a.patches.every((g) => !g.timer))
  assert.equal(a.health, 3)
  assert.equal(a.drops.length, 0)
  assert.equal(a.swing, undefined)
})

test('the sword cannot hit behind the player, through posts or outside reach', () => {
  for (const [x, y, face] of [
    [0, 23, 'north'],
    [0, 36, 'south'],
    [35, 35, 'east'],
  ] as const) {
    const a = new Adventure()
    const w = a.enemies[0]
    Object.assign(w, { x, y, home: { x, y } })
    a.press('J')
    play(a, 15, face, x === 35 ? { x: 16, y: 16 } : spawn)
    assert.equal(w.hp, 1)
  }
})

test('each swing hits once and keeps the direction captured at the beginning', () => {
  const a = new Adventure()
  const w = a.enemies[0]
  w.hp = 2
  a.press('space')
  play(a, 1, 'west', stations[1])
  play(a, 16, 'north', stations[1])
  assert.equal(w.hp, 1)
  assert.equal(a.swing?.facing, 'west')
  a.release('space')
  play(a, 2)
  assert.equal(a.swing, undefined)
  a.press('space')
  play(a, 39)
  assert.ok(a.swing)
  a.clear()
  play(a, 20)
  assert.equal(a.swing, undefined)
})

test('spawn is safe while idle, damage has a cooldown, and amber heals', () => {
  const a = new Adventure()
  for (const { x, y } of a.enemies)
    assert.ok(openGround(Math.round(x / tile) * tile, Math.round(y / tile) * tile))
  play(a, 600)
  assert.equal(a.health, 3)
  play(a, 25, 'east', { x: -63, y: 0 })
  assert.equal(a.health, 2)
  a.drops = [1, 2, 3].map(() => ({ ...spawn, age: 1 }))
  play(a, 1)
  assert.equal(a.health, 3)
  a.reset()
  assert.equal(a.gems, 0)
  assert.equal(a.drops.length, 0)
})

test('diagonal swings use the movement vector', () => {
  const a = new Adventure()
  const w = a.enemies[0]
  Object.assign(w, { x: -16, y: -16, home: { x: -16, y: -16 } })
  a.press('space')
  for (let i = 0; i < 13; i++) a.advance(1 / 60, spawn, 'north', { x: -1, y: -1 })
  assert.equal(w.hp, 0)
})

test('automatic shield blocks a frontal hit and repels the wisp', () => {
  const cues: Cue[] = []
  const a = new Adventure((c) => cues.push(c))
  const p = { x: -63, y: 0 }
  play(a, 1, 'west', p)
  assert.equal(a.health, 3)
  assert.ok(a.guarding > 0)
  assert.deepEqual(cues, ['guard'])
  play(a, 8, 'west', p)
  assert.ok(a.enemies[0].x < -71)
})

test('the shield is lowered during a cut, and returns on recovery', () => {
  const a = new Adventure()
  a.press('J')
  a.release('J')
  play(a, 1, 'west', { x: -63, y: 0 })
  assert.equal(a.health, 2)
  assert.equal(a.guarding, 0)
  play(a, 15)
  assert.equal(a.swing, undefined)
})

test('a short tap is one cut, and a second buffered tap makes exactly two cuts', () => {
  let cuts = 0
  const a = new Adventure((c) => {
    if (c === 'swing') cuts++
  })
  a.press('J')
  a.release('J')
  play(a, 4)
  assert.equal(cuts, 1)
  a.press('J')
  a.release('J')
  play(a, 36)
  assert.equal(cuts, 2)
  assert.equal(a.swing, undefined)
})

test('holding charges once, releasing spins through a rear target once at multiple refresh rates', () => {
  for (const hz of [20, 30, 60, 120, 144]) {
    const cues: Cue[] = []
    const a = new Adventure((c) => cues.push(c))
    const e = a.enemies[1]
    Object.assign(e, { x: 0, y: -20, home: { x: 0, y: -20 } })
    a.press('J')
    for (let i = 0; i < hz; i++) a.advance(1 / hz, spawn, 'south')
    assert.equal(a.swing?.kind, 'charge')
    assert.equal(e.hp, 2)
    a.release('J')
    for (let i = 0; i < hz; i++) a.advance(1 / hz, spawn, 'south')
    assert.equal(e.hp, 1)
    assert.equal(a.swing, undefined)
    assert.deepEqual(
      cues.filter((c) => ['swing', 'charge', 'spin'].includes(c)),
      ['swing', 'charge', 'spin'],
    )
  }
})

test('releasing early or losing focus never fires a charged spin', () => {
  const a = new Adventure()
  a.press('Space')
  play(a, 14)
  a.release('Space')
  play(a, 1)
  assert.equal(a.swing, undefined)
  a.press('Space')
  play(a, 60)
  a.clear()
  play(a, 1)
  assert.equal(a.swing, undefined)
})

test('a slash hits a training dummy once, a spin hits again, and reach is tunable', () => {
  const p = stations[4],
    a = new Adventure()
  const dummy = a.practice.props.find((o) => o.kind === 'dummy')!
  a.press('J')
  play(a, 40, p.facing, p)
  assert.equal(dummy.hits, 1)
  a.release('J')
  play(a, 30, p.facing, p)
  assert.equal(dummy.hits, 2)
  assert.equal(a.practice.damage, 3)
  const away = { x: p.x + 12, y: p.y }
  for (const reach of [16, 36]) {
    a.practice.tuning.reach = reach
    a.press('J')
    a.release('J')
    play(a, 20, p.facing, away)
    assert.equal(dummy.hits, reach === 16 ? 2 : 3)
  }
})

test('shield returns a bolt to the shooter, rear shots damage and dodge avoids them', () => {
  const p = stations[5]
  const a = new Adventure()
  play(a, 150, 'east', p)
  assert.equal(a.practice.deflections, 1)
  assert.equal(a.practice.hits, 1)
  assert.equal(a.health, 3)
  a.reset(5)
  play(a, 115, 'west', p)
  assert.equal(a.health, 2)
  a.reset(5)
  a.practice.dodging = true
  play(a, 115, 'west', p)
  assert.equal(a.health, 3)
  a.reset(5)
  a.practice.tuning.invincible = true
  play(a, 115, 'west', p)
  assert.equal(a.health, 3)
  play(a, 5)
  assert.equal(a.practice.shots.length, 0)
})

test('guide, switch, chest and arena resets keep each yard independent', () => {
  const a = new Adventure()
  const west = { x: -1, y: 0 }
  a.use(stations[6], 'west', west)
  assert.match(a.practice.message, /Mira/)
  const chest = { x: -208, y: -176 }
  a.use(chest, 'west', west)
  a.use(chest, 'west', west)
  assert.equal(a.gems, 3)
  const closed = () => a.practice.solid.some((o) => o.kind === 'gate')
  assert.ok(closed())
  a.use({ x: -128, y: -160 }, 'west', west)
  assert.ok(!closed())
  a.reset(7)
  assert.ok(!closed())
  a.reset(6)
  assert.ok(closed())
})
test('the shared action follows the prompt when both a crate and pot are within reach', () => {
  const a = new Adventure()
  const player = { x: 16, y: -144 }
  assert.equal(a.practice.label(player, 'north'), 'Push')
  a.use(player, 'north', { x: 0, y: -1 })
  assert.equal(a.practice.props.find((p) => p.kind === 'block')!.y, -176)
  assert.equal(a.practice.held, false)
  a.reset(7)
  assert.equal(a.practice.label(player, 'east'), 'Lift')
  a.use(player, 'east', { x: 1, y: 0 })
  assert.ok(a.practice.held)
  assert.equal(a.practice.props.find((p) => p.kind === 'block')!.y, -160)
  assert.equal(a.practice.label(player, 'north'), 'Throw')
  assert.equal(a.practice.useTarget(player, 'north'), undefined)
})
test('push a crate onto a plate, throw a pot and restore the objects', () => {
  const a = new Adventure()
  const north = { x: 0, y: -1 }
  a.use(stations[7], 'north', north)
  a.use({ x: 0, y: -160 }, 'north', north)
  assert.match(a.practice.message, /1 \/ 2/)
  const p = { x: 16, y: -144 }
  const east = { x: 1, y: 0 }
  a.use(p, 'east', east)
  assert.ok(a.practice.held)
  a.use(p, 'east', east)
  assert.equal(a.practice.shots[0].kind, 'Pot')
  play(a, 34, 'east', p)
  assert.ok(a.practice.shards.length)
  assert.ok(!a.practice.held)
  a.reset(7)
  assert.ok(a.practice.solid.some((o) => o.x === 32 && o.y === -144))
})
test('bow, bomb and returning boomerang each hit the first target exactly once', () => {
  const p = stations[10]
  for (const item of [0, 1, 2]) {
    const a = new Adventure()
    a.practice.item = item
    a.use(p, p.facing, { x: 1, y: 0 })
    play(a, 85, p.facing, p)
    assert.equal(a.practice.hits, 1)
    assert.equal(a.practice.damage, item === 1 ? 2 : 1)
    assert.equal(a.practice.shots.length, 0)
  }
})
test('the arena supports multiple enemy types and quantities', () => {
  const a = new Adventure()
  a.spawnType = 'heavy'
  a.spawnCount = 8
  a.reset(1)
  assert.equal(a.enemies.length, 8)
  assert.ok(a.enemies.every((e) => e.hp === 2))
  a.spawnType = 'swift'
  a.spawnCount = 2
  a.reset(1)
  assert.equal(a.enemies.length, 2)
  assert.ok(a.enemies.every((e) => e.swift))
})

test('swim rings count once each and resetting the pool restores them', () => {
  const a = new Adventure()
  play(a, 10, 'east', rings[0])
  assert.equal(a.practice.collected.size, 1)
  for (const ring of rings) play(a, 1, 'east', ring)
  assert.equal(a.practice.status(rings[2]), 'All rings collected!')
  a.reset(11)
  assert.equal(a.practice.collected.size, 3)
  a.reset(12)
  assert.equal(a.practice.collected.size, 0)
})

test('the sword is stowed on a climb and in deep water, then works on land', () => {
  const a = new Adventure()
  for (const p of [{ x: -176, y: 300 }, rings[0]]) {
    a.press('J')
    play(a, 1, 'north', p)
    assert.equal(a.swing, undefined)
  }
  a.press('J')
  play(a, 1)
  assert.ok(a.swing)
})
