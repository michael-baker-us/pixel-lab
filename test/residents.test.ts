import test from 'node:test'
import assert from 'node:assert/strict'
import { openGround, homes, spawn, canStand, tile } from '../src/world.ts'
import { createResidents, updateResidents, travelerPose } from '../src/residents.ts'

test('residents complete their routines on walkable ground and leave the main path clear', () => {
  const actors = createResidents()
  const distance = actors.map(() => 0)
  for (let frame = 0; frame < 1500; frame++) {
    updateResidents(actors, spawn, 0.04, frame * 0.04)
    actors.forEach((a, i) => {
      const target = a.destination ?? a
      assert.ok(openGround(target.x, target.y), 'blocked route for ' + i)
      assert.ok(!a.near)
      assert.ok(canStand(target.x, 0, actors))
      distance[i] = Math.max(distance[i], Math.hypot(a.x - homes[i].x, a.y - homes[i].y))
    })
  }
  assert.ok(distance.every((n) => n > 10))
})

test('a villager turns, waves once, waits for the player to leave and resumes walking', () => {
  const actors = createResidents()
  const florist = actors[1]
  const player = { x: 2 * tile, y: -tile }
  for (let i = 0; i < 12; i++) updateResidents(actors, player, 0.05, i * 0.05)
  assert.equal(florist.pose.facing, 'west')
  assert.equal(florist.pose.activity, 'wave')
  assert.equal(florist.pose.eyes, 'happy')
  assert.equal(travelerPose('south', 0.6, 0, false, false, actors).facing, 'south')
  const reply = travelerPose('east', 0.6, 0, false, false, actors)
  assert.equal(reply.activity, 'wave')
  assert.equal(reply.facing, 'east')
  assert.equal(travelerPose('south', 0.6, 0, true, true, actors).activity, 'run')
  for (let i = 0; i < 100; i++) updateResidents(actors, player, 0.05, i * 0.05 + 0.6)
  assert.equal(florist.x, homes[1].x)
  assert.equal(florist.pose.activity, 'idle')
  for (let i = 0; i < 80; i++) updateResidents(actors, spawn, 0.05, 5.6 + i * 0.05)
  assert.ok(florist.x < homes[1].x)
  assert.equal(florist.near, false)
})

test('a moving pet leaves its old spot and greets a nearby player without entering their footprint', () => {
  const actors = createResidents()
  const bun = actors.find((a) => a.style === 6)!
  const home = { x: bun.x, y: bun.y }
  for (let i = 0; i < 38; i++) updateResidents(actors, spawn, 0.05, i * 0.05)
  assert.ok(!canStand(home.x, home.y, actors))
  assert.ok(!canStand(home.x + tile, home.y, actors))
  for (let i = 38; i < 50; i++) updateResidents(actors, spawn, 0.05, i * 0.05)
  assert.ok(canStand(home.x, home.y, actors))
  assert.ok(!canStand(bun.x, bun.y, actors))
  const player = { x: bun.x, y: bun.y + tile }
  for (let i = 0; i < 10; i++) {
    updateResidents(actors, player, 0.05, 2.5 + i * 0.05)
    assert.ok(canStand(player.x, player.y, actors))
  }
  assert.ok(bun.near)
  assert.equal(bun.pose.activity, 'hop')
  assert.equal(bun.pose.eyes, 'happy')
})
