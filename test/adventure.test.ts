import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Adventure, type Cue } from '../src/adventure.ts'
import { spawn, openGround, tile, type Facing } from '../src/world.ts'

function play(a: Adventure, frames: number, face: Facing = 'south', p = spawn) {
  for (let i = 0; i < frames; i++) a.advance(1 / 60, p, face)
}
test('a single tap hits the first wisp, cuts nearby grass and drops amber that can be collected', () => {
  const cues: Cue[] = []
  const a = new Adventure((c) => cues.push(c))
  a.press('Space')
  a.release('Space')
  play(a, 30)
  assert.equal(a.swing, undefined)
  assert.equal(a.enemies[0].hp, 0)
  assert.ok(a.patches.some((g) => g.timer > 0))
  assert.deepEqual(cues, ['swing', 'chop', 'hit'])
  assert.equal(a.gems, 0)
  play(a, 1, 'south', { x: 0, y: 20 })
  assert.equal(a.gems, 1)
  play(a, 720, 'south', { x: 160, y: 60 })
  assert.equal(a.enemies[0].hp, 1)
  assert.ok(a.patches.every((g) => g.timer === 0))
})

test('the sword cannot hit behind the player, through signs or outside reach', () => {
  for (const [x, y, face] of [
    [0, 23, 'north'],
    [0, 36, 'south'],
    [19, -19, 'east'],
  ] as const) {
    const a = new Adventure()
    const w = a.enemies[0]
    Object.assign(w, { x, y, home: { x, y } })
    a.press('J')
    play(a, 15, face)
    assert.equal(w.hp, 1)
  }
})

test('each swing hits once and keeps the direction captured at the beginning', () => {
  const a = new Adventure()
  const w = a.enemies[0]
  w.hp = 2
  a.press('space')
  play(a, 1)
  play(a, 16, 'north')
  assert.equal(w.hp, 1)
  assert.equal(a.swing?.facing, 'south')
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
  play(a, 25, 'south', { x: 0, y: 22 })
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
