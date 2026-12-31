import { test } from 'vitest'
import assert from 'node:assert/strict'
import type { Cue } from '../../src/audio/sounds.ts'
import { Adventure } from '../../src/combat/adventure.ts'
import { rings, stations } from '../../src/world/map.ts'
import { play } from '../support/play.ts'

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
test('the ring check expires without allowing another pickup until reset', () => {
  const cues: Cue[] = []
  const a = new Adventure((cue) => cues.push(cue))
  const pickups = a.practice.pickups
  assert.equal(pickups.collect(rings[0]), true)
  play(a, 10, 'east', rings[0])
  assert.ok(pickups.collected.get(rings[0]))
  assert.equal(pickups.collect(rings[0]), false)
  play(a, 30, 'east', rings[0])
  assert.equal(pickups.collected.get(rings[0]), 0)
  assert.equal(pickups.collect(rings[0]), false)
  for (const ring of rings) pickups.collect(ring)
  assert.deepEqual(cues, ['pickup', 'pickup', 'pickup'])
  assert.equal(a.practice.status(rings[2]), 'All rings collected!')
  a.reset(11)
  assert.equal(pickups.collected.size, 3)
  a.reset(12)
  assert.equal(pickups.collected.size, 0)
  assert.equal(pickups.collect(rings[0]), true)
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
