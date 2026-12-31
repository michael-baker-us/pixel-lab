import { test } from 'vitest'
import assert from 'node:assert/strict'
import { Adventure } from '../../src/combat/adventure.ts'
import { stations } from '../../src/world/map.ts'
import { play } from '../support/play.ts'

test('finishing hits slide along the ground, then drop amber at the final position at every refresh rate', () => {
  for (const hz of [20, 60, 144]) {
    for (const kind of ['slash', 'spin'] as const) {
      const a = new Adventure()
      const w = a.enemies[0]
      a.swing = { kind, heading: Math.PI, time: (kind === 'spin' ? 16 : 4) / 60, facing: 'west' }
      a.advance(1 / hz, stations[1], 'west')
      assert.equal(w.hp, 0)
      assert.ok(w.hurt > 0)
      assert.equal(w.hop, 0)
      assert.equal(a.drops.length, 0)
      for (let i = 0; i < hz / 4; i++) a.advance(1 / hz, stations[1], 'west')
      assert.equal(w.hurt, 0)
      assert.ok(Math.abs(w.home.x - w.x - (kind === 'spin' ? 15 : 10)) < 1e-6)
      assert.equal(a.drops.length, 1)
      assert.equal(a.drops[0].x, w.x)
    }
  }
})

test('a wisp hit pushes away once, while blocking, dodging and invincibility prevent recoil', () => {
  const p = { x: -63, y: 0 }
  const a = new Adventure()
  const incoming = () => a.advance(1 / 60, p, 'east')
  const push = incoming()
  assert.ok(push && push.x === 20 && Math.abs(push.y) < 1e-6)
  assert.equal(a.health, 2)
  Object.assign(a.enemies[1], { x: -70, y: 0 })
  assert.equal(incoming(), undefined)
  a.reset()
  assert.equal(a.advance(1 / 60, p, 'west'), undefined)
  a.reset()
  a.practice.dodging = true
  assert.equal(incoming(), undefined)
  a.practice.dodging = false
  a.practice.tuning.invincible = true
  assert.equal(incoming(), undefined)
  assert.equal(a.health, 3)
})

test('unblocked bolts push along their flight path and respect Lab strength', () => {
  for (const strength of [0, 0.5, 2]) {
    const a = new Adventure()
    a.practice.tuning.knockback = strength
    const pushes = []
    for (let i = 0; i < 120; i++) {
      const push = a.advance(1 / 60, stations[5], 'west')
      if (push) pushes.push(push)
    }
    assert.equal(a.health, 2)
    assert.equal(pushes.length, strength ? 1 : 0)
    if (strength) assert.ok(Math.abs(pushes[0].x + 20 * strength) < 1e-6)
  }
})

test('an armored wisp pauses on contact, slides at a fixed speed and stops against the arena edge', () => {
  const a = new Adventure()
  const w = a.enemies[0]
  w.hp = 2
  a.swing = { kind: 'slash', heading: Math.PI, time: 4 / 60, facing: 'west' }
  play(a, 2, 'west', stations[1])
  assert.equal(w.hp, 1)
  assert.equal(w.x, w.home.x)
  for (let i = 1; i <= 10; i++) {
    play(a, 1, 'west', stations[1])
    assert.ok(Math.abs(w.x - (w.home.x - i * 2)) < 1e-6)
    assert.equal(w.hop, 0)
  }
  assert.equal(w.hurt, 0)
  a.reset()
  a.enemies[0].x = -130
  a.swing = { kind: 'slash', heading: Math.PI, time: 4 / 60, facing: 'west' }
  play(a, 6, 'west', { x: -110, y: 0 })
  assert.equal(a.enemies[0].x, -133)
  assert.equal(a.enemies[0].hurt, 0)
})

test('diagonal hits push the player alone and leave 80 ticks of protection', () => {
  const a = new Adventure()
  const w = a.enemies[0]
  const p = { x: w.x + 6, y: w.y + 3 }
  w.phase = 1
  const push = a.advance(1 / 60, p, 'east')
  assert.deepEqual(push, { x: 20, y: 10 })
  assert.equal(w.hurt, 0)
  play(a, 79, 'east', p)
  assert.equal(a.health, 2)
  assert.ok(a.advance(1 / 60, p, 'east'))
  assert.equal(a.health, 1)
})
