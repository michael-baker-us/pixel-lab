import { test, assert } from 'vitest'
import {
  gliderField,
  paddock,
  saddle,
  track,
  horseshoes,
  type Facing,
  stations,
  stationAt,
  canStand,
  tile,
} from '../../../src/world/map.ts'
import { walkTime } from '../../../src/movement/collision.ts'
import { walker, gridWalker, pixelWalker } from '../../support/walker.ts'

test('the paddock matches the glider field and leaves a clear three-spur straight', () => {
  assert.equal(paddock.east - paddock.west, 2 * gliderField.halfWidth)
  assert.equal(paddock.south - paddock.north, gliderField.bottom - gliderField.top)
  for (let x = -240; x <= 240; x += tile) assert.isTrue(canStand(x, track.y))
  for (const x of [paddock.west, paddock.east]) {
    assert.equal(stationAt({ x, y: paddock.north }), 15)
    assert.equal(stationAt({ x, y: paddock.south }), 15)
    assert.isFalse(canStand(x, paddock.south + tile))
  }
  assert.isFalse(canStand(192, paddock.south + tile))
  assert.equal(stationAt(stations[14]), 14)
})

test('mount, steer, save horseshoes at full charge and dismount in every movement mode', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[15], 'east')
    walker.switchMode(mode, [])
    walker.ride()
    assert.isTrue(walker.mounted)
    assert.isFalse(walker.maneuver('roll', []))
    assert.deepEqual(walker.position, saddle)
    const ride = (direction: Facing, tiles: number) => {
      walker.press('steer', direction)
      walker.advance(tiles * walkTime / 1.65, false, [])
      walker.release('steer')
    }
    ride('east', 25)
    assert.deepEqual(walker.position, { x: track.right + track.radius, y: saddle.y })
    assert.equal(walker.pickups.collected.size, 0)
    ride('north', 14)
    ride('west', 34)
    ride('south', 14)
    ride('east', 5)
    assert.equal(walker.pickups.collected.size, 0)
    walker.ride()
    assert.isFalse(walker.mounted)
    assert.isTrue(walker.nearHorse)
    walker.ride()
    assert.deepEqual(walker.position, horseshoes[4])
    walker.reset(stations[15])
    assert.equal(walker.pickups.collected.size, 0)
    assert.isFalse(walker.mounted)
  }
})

test('the stable gate stops mounts, lets walkers through and leaves a safe place to dismount', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[15])
    walker.switchMode(mode, [])
    walker.ride()
    walker.press('steer', 'west')
    walker.advance(8 * walkTime / 1.65, false, [])
    walker.press('steer', 'south')
    walker.advance(1, true, [])
    walker.clear()
    assert.equal(stationAt(walker.position), 15)
    walker.ride()
    assert.isTrue(canStand(walker.position.x, walker.position.y, [walker.horse]))
    walker.press('steer', 'east')
    walker.advance(0.5, true, [])
    assert.isBelow(walker.position.x, walker.horse.x)
    walker.press('steer', 'south')
    walker.advance(0.5, true, [])
    walker.clear()
    assert.equal(stationAt(walker.position), 6)
    walker.ride()
    assert.isFalse(walker.mounted)
  }
})

test('parking by a rail or hay bale leaves the traveler clear, even midway through a grid step', () => {
  const w = gridWalker()
  w.reset(stations[15])
  w.ride()
  w.press('steer', 'west')
  w.advance(3, true, [])
  w.ride()
  assert.isAbove(w.position.x, w.horse.x)
  w.ride()
  w.press('steer', 'east')
  w.advance(0.04, true, [])
  w.ride()
  w.clear()
  const parked = { ...w.position }
  w.advance(0.5, false, [])
  assert.deepEqual(w.position, parked)
  assert.isTrue(canStand(parked.x, parked.y, [w.horse]))
})

test('a spur carries a full burst, then returns to a trot even with run held', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[15])
    walker.switchMode(mode, [])
    walker.ride()
    const gallop = walker.gallop
    walker.press('steer', 'north')
    gallop.spur()
    walker.advance(32 / 99, true, [])
    assert.equal(gallop.spurs, 2)
    assert.isTrue(walker.running)
    assert.isBelow(walker.position.y, saddle.y - 56)
    gallop.spur() // Too soon. A double tap doesn't waste the next spur.
    walker.press('steer', 'west')
    walker.advance(48 / 99, true, [])
    assert.isFalse(gallop.active)
    assert.equal(gallop.spurs, 2)
    const x = walker.position.x
    walker.advance(16 / 99, true, [])
    assert.isFalse(walker.running)
    assert.closeTo(x - walker.position.x, tile, 0.1)
    assert.equal(gallop.spurs, 2)
    walker.clear()
    walker.advance(0.7, false, [])
    assert.closeTo(gallop.spurs, 2.46, 0.02)
    walker.advance(0.55, false, [])
    assert.equal(gallop.spurs, 3)
  }
})

test('three chained spurs keep their full distance and recharge individually', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[15])
    walker.switchMode(mode, [])
    walker.ride()
    // Ride up from the saddle and line up at the west end of the grass straight.
    walker.press('steer', 'north')
    walker.advance(7 * walkTime / 1.65, false, [])
    walker.press('steer', 'west')
    walker.advance(7 * walkTime / 1.65, false, [])
    assert.deepEqual(walker.position, { x: -240, y: track.y })
    walker.press('steer', 'east')
    for (let i = 0; i < 3; i++) {
      walker.gallop.spur()
      walker.advance((i ? 80 : 64) / 99, false, [])
      assert.equal(walker.gallop.spurs, 2 - i)
      assert.isTrue(walker.running)
      assert.closeTo(walker.gallop.progress, 0.2, 1e-8)
    }
    walker.gallop.spur()
    walker.advance(16 / 99, false, [])
    assert.isFalse(walker.gallop.active)
    assert.equal(walker.position.y, track.y)
    assert.closeTo(walker.position.x, 240, tile)
    walker.release('steer')
    walker.advance(1.2, false, [])
    assert.equal(walker.gallop.spurs, 0)
    walker.advance(1.02, false, [])
    assert.equal(Math.floor(walker.gallop.spurs), 1)
    walker.gallop.spur()
    walker.advance(4 / 99, false, [])
    assert.isTrue(walker.running)
    assert.equal(Math.floor(walker.gallop.spurs), 0)
    assert.equal(walker.stamina, 1)
    assert.isFalse(walker.winded)
    walker.ride()
    walker.ride()
    assert.isFalse(walker.gallop.active)
    assert.isBelow(walker.gallop.spurs, 1)
    walker.reset(stations[15])
    assert.equal(walker.gallop.spurs, 3)
  }
})

test('free gallops follow both bends when the rider releases steering, and can leave the track', () => {
  walker.reset(stations[15])
  walker.switchMode('free', [])
  walker.ride()
  for (let i = 0; i < 9; i++) {
    if (i && i % 3 === 0) walker.advance(4.3, false, [])
    walker.gallop.spur()
    walker.advance(80 / 99, false, [])
    assert.equal(stationAt(walker.position), 15)
  }
  assert.equal(walker.pickups.collected.size, 5)
  walker.reset(stations[15])
  walker.ride()
  walker.press('steer', 'west')
  walker.advance(0.1, false, [])
  walker.release('steer')
  walker.gallop.spur()
  walker.advance(24 / 99, false, [])
  assert.equal(walker.facing, 'west')
  walker.press('steer', 'north')
  walker.advance(10 / 99, false, [])
  walker.release('steer')
  walker.advance(12 / 99, false, [])
  assert.equal(walker.facing, 'north')
  walker.gallop.brake()
  const stopped = walker.position
  walker.advance(0.5, false, [])
  assert.deepEqual(walker.position, stopped)
})

test('a horseshoe immediately restores one spur once per ride without interrupting the burst', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[15])
    walker.switchMode(mode, [])
    walker.ride()
    const gallop = walker.gallop
    gallop.spurs = 1
    gallop.spur()
    walker.advance(16 / 99, false, [])
    assert.equal(gallop.spurs, 0)
    walker.advance(16 / 99, false, [])
    assert.equal(gallop.spurs, 1)
    assert.closeTo(gallop.progress, 0.6, 1e-8)
    assert.isTrue(walker.pickups.collected.has(horseshoes[0]))
    walker.pickups.advance(1)
    walker.advance(30 / 99, false, [])
    assert.isTrue(gallop.ready)
    walker.press('back', 'west')
    gallop.spur()
    walker.advance(32 / 99, false, [])
    assert.equal(gallop.spurs, 0)
    assert.equal(walker.pickups.collected.get(horseshoes[0]), 0)
    walker.ride()
    assert.equal(walker.pickups.collected.size, 0)
    walker.ride()
    walker.advance(3 / 99, false, [])
    assert.equal(gallop.spurs, 1)
    assert.isTrue(walker.pickups.collected.has(horseshoes[0]))
  }
})

test('a trotting pickup keeps partial recharge and caps the meter at three spurs', () => {
  const w = pixelWalker()
  for (const initial of [1, 2]) {
    w.reset(stations[15])
    w.ride()
    w.gallop.spurs = initial
    w.press('move', 'east')
    w.advance(64 / 99, false, [])
    assert.closeTo(w.gallop.spurs, Math.min(3, initial + 1 + 64 / 99), 1e-8)
    assert.equal(w.pickups.collected.size, 1)
  }
})

test('a rail stops the gallop and blocks further spur spending', () => {
  const w = pixelWalker()
  w.reset(stations[15])
  w.ride()
  w.press('move', 'east')
  w.advance(5, false, [])
  w.gallop.spur()
  w.advance(0.1, true, [])
  assert.isFalse(w.moving)
  assert.isFalse(w.gallop.active)
  assert.equal(w.gallop.spurs, 3)
})

test('a grid rider can spur and brake mid-step and still finish on a tile', () => {
  const w = gridWalker()
  w.reset(stations[15])
  w.ride()
  w.press('move', 'east')
  w.advance(2 / 99, false, [])
  w.release('move')
  w.gallop.spur()
  w.advance(3 / 99, false, [])
  assert.isTrue(w.running)
  w.gallop.brake()
  w.advance(12 / 99, false, [])
  assert.deepEqual(w.position, { x: saddle.x + tile, y: saddle.y })
  assert.isFalse(w.running)
  assert.isUndefined(w.destination)
})
