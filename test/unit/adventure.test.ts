import { test } from 'vitest'
import assert from 'node:assert/strict'
import type { Cue } from '../../src/audio/sounds.ts'
import { Adventure } from '../../src/combat/adventure.ts'
import { stations, spawn, openGround, tile } from '../../src/world/map.ts'
import { play } from '../support/play.ts'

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

test('half-heart hits trigger hurt effects once, respect invincibility and can deplete health', () => {
  const cues: Cue[] = []
  const a = new Adventure((cue) => cues.push(cue))
  const shore = stations[12]
  a.practice.tuning.invincible = true
  assert.equal(a.hurt(shore, 0.5), false)
  assert.equal(a.health, 3)
  a.practice.tuning.invincible = false
  for (let hit = 1; hit <= 6; hit++) {
    assert.equal(a.hurt(shore, 0.5), true)
    assert.equal(a.hurt(shore, 0.5), false)
    assert.equal(a.health, 3 - hit / 2)
    play(a, 80, 'east', shore)
  }
  assert.deepEqual(cues, Array(6).fill('hurt'))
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
