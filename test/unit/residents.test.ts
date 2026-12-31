import { test } from 'vitest'
import assert from 'node:assert/strict'
import { spawn, canStand, tile } from '../../src/world/map.ts'
import { homes, createResidents, updateResidents, travelerPose } from '../../src/world/residents.ts'

test('resident routines keep their stops aligned to the grid', () => {
  const actors = createResidents()
  const distance = actors.map(() => 0)
  for (let frame = 0; frame < 1500; frame++) {
    updateResidents(actors, spawn, 0.04, frame * 0.04)
    actors.forEach((a, i) => {
      const target = a.destination ?? a
      assert.ok(Number.isInteger(target.x / tile) && Number.isInteger(target.y / tile))
      assert.ok(!a.near)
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

test('a reserved tile delays a resident until the player clears it', () => {
  const residents = createResidents()
  const first = residents[0]
  const reserved = { x: first.x, y: first.y + tile }
  updateResidents(residents, spawn, 3.1, 3.1, reserved)
  assert.equal(first.destination, undefined)
  updateResidents(residents, spawn, 0.1, 3.2)
  assert.deepEqual(first.destination, reserved)
})

test('a nearby pet settles down after greeting the player', () => {
  const residents = createResidents()
  const pet = residents.find((a) => a.style === 6)!
  const pos = { x: pet.x, y: pet.y + tile }
  for (let i = 0; i < 36; i++) updateResidents(residents, pos, 0.05, i / 20)
  assert.equal(pet.pose.activity, 'sniff')
  assert.notEqual(pet.pose.eyes, 'happy')
})
