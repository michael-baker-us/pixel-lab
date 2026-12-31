import { test, assert } from 'vitest'
import {
  cliffBase,
  feathers,
  overCliff,
  type Facing,
  gliderCliff,
  summit,
  stationAt,
  canStand,
  directions,
  tile,
} from '../../../src/world/map.ts'
import { Walker } from '../../../src/movement/walker.ts'
import { walkTime } from '../../../src/movement/collision.ts'
import { walker, gridWalker, pixelWalker } from '../../support/walker.ts'

function walkOff(w: Walker, run = false, face: Facing = 'east') {
  w.reset(summit, face)
  w.press('out', face)
  w.advance((run ? 17 : 33) / 60, run, [])
  w.release('out')
  assert.equal(w.flight?.height, gliderCliff.height)
  assert.isFalse(w.flight!.open)
  assert.equal(w.facing, face)
  assert.equal(w.position.x, summit.x + directions[face].x * 32)
  assert.equal(w.position.y - w.flight!.height, summit.y + directions[face].y * 32)
}

test('the traveler walks off the lip in every mode and falls without spending stamina', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    for (const run of [false, true]) {
      walker.reset()
      walker.switchMode(mode, [])
      walkOff(walker, run)
      walker.advance(0.3, false, [])
      assert.isBelow(walker.flight!.height, gliderCliff.height)
      assert.equal(walker.stamina, 1)
      assert.equal(walker.advance(1, false, []), 'crash')
      assert.isUndefined(walker.flight)
      assert.equal(walker.position.y, summit.y + gliderCliff.height)
      walker.glide()
      assert.equal(walker.position.x, summit.x)
    }
  }
})

test('the sail cannot open on solid ground and the staircase connects both levels', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(summit, 'east')
    walker.switchMode(mode, [])
    walker.glide()
    assert.isUndefined(walker.flight)
    assert.isFalse(walker.maneuver('roll', []))
    walker.press('right', 'east')
    walker.advance(32 / 60, false, [])
    walker.release('right')
    walker.advance(0.5, false, [])
    assert.isUndefined(walker.flight)
    walker.press('left', 'west')
    walker.advance((gliderCliff.east - gliderCliff.stairs) / 60, false, [])
    walker.release('left')
    assert.equal(walker.position.x, gliderCliff.stairs)
    walker.press('down', 'south')
    for (let i = 0; i < 150; i++) walker.advance(1 / 60, false, [])
    assert.isAbove(walker.position.y, cliffBase.south)
    walker.clear()
    walker.press('up', 'north')
    for (let i = 0; i < 160; i++) walker.advance(1 / 60, false, [])
    assert.isBelow(walker.position.y, gliderCliff.south)
    assert.isUndefined(walker.flight)
  }
})

test('deploying after a short drop hits the center bullseye at every refresh rate', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    for (const hz of [30, 60, 90, 120, 144]) {
      walker.reset()
      walker.switchMode(mode, [])
      walkOff(walker)
      walker.advance(24 / 60, false, [])
      walker.glide()
      assert.isFalse(walker.maneuver('roll', []))
      walker.switchMode(mode === 'free' ? 'grid' : 'free', [])
      assert.equal(walker.mode, mode)
      for (let i = 0; i < 4 * hz && walker.flight; i++) walker.advance(1 / hz, false, [])
      assert.isUndefined(walker.flight)
      assert.equal(walker.landing, 'Center · Bullseye!')
      // The center route uses 219 open ticks, one of which collects the feather.
      assert.closeTo(walker.stamina, 1 - 218 / 390 + 1 / 3, 1e-6)
      const before = walker.position.x
      walker.press('walk', 'east')
      walker.advance(walkTime, false, [])
      assert.closeTo(walker.position.x, before + tile, 1e-6)
      assert.equal(walker.landing, 'Center · Bullseye!')
      walker.release('walk')
      walker.advance(1.5, false, [])
      assert.equal(walker.landing, '')
    }
  }
})

test('folding low reaches the near ring and catching the thermal reaches the far ring', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    for (const face of ['north', 'south'] as const) {
      walkOff(walker)
      walker.advance(24 / 60, false, [])
      walker.glide()
      walker.press('right', 'east')
      walker.press('turn', face)
      walker.advance(52 / 60, false, [])
      walker.release('turn')
      if (face === 'north') {
        walker.advance(92 / 60, false, [])
        walker.glide()
        assert.equal(walker.advance(1, false, []), 'land')
        assert.equal(walker.landing, 'Near · On target!')
      } else {
        walker.advance(36 / 60, false, [])
        const low = walker.flight!.height
        assert.isTrue(walker.flight!.rising)
        walker.advance(20 / 60, false, [])
        assert.isAbove(walker.flight!.height, low)
        assert.equal(walker.advance(5, false, []), 'land')
        assert.equal(walker.landing, 'Far · Bullseye!')
      }
    }
  }
})

test('a late opening saves the fall and turning back cannot land inside the cliff', () => {
  const w = pixelWalker()
  for (const delay of [2, 58]) {
    walkOff(w)
    w.advance(delay / 60, false, [])
    const high = w.flight!.height
    w.glide()
    w.press('left', 'west')
    w.advance(2 / 60, false, [])
    assert.isBelow(w.flight!.height, high)
    assert.equal(w.advance(5, false, []), 'land')
    assert.isAtLeast(w.position.x, cliffBase.east)
    assert.equal(w.landing, 'Landed outside the rings')
  }
})

test('walking or running off any rim carries momentum into free fall and allows a safe glide', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    for (const face of ['north', 'east', 'south', 'west'] as const) {
      for (const run of [false, true]) {
        walkOff(walker, run, face)
        const start = walker.position
        walker.advance(0.2, false, [])
        const { x, y } = directions[face]
        assert.isAbove((walker.position.x - start.x) * x + (walker.position.y - start.y) * y, 14)
        assert.equal(walker.stamina, 1)
        walker.glide()
        walker.advance(0.5, false, [])
        assert.isTrue(walker.flight!.open)
        assert.isBelow(walker.stamina, 1)
        assert.equal(walker.facing, face)
        assert.equal(walker.advance(face === 'east' ? 5 : 2, false, []), 'land')
        if (face !== 'east') assert.isTrue(walker.landing.toLowerCase().startsWith(face))
        assert.equal(stationAt(walker.position), 13)
        assert.isFalse(overCliff(walker.position.x, walker.position.y))
        if (mode === 'grid') assert.ok(canStand(walker.position.x, walker.position.y))
      }
    }
  }
})

test('a reversal after stepping off any edge stops at the cliff face', () => {
  const w = pixelWalker()
  for (const [out, back] of [
    ['north', 'south'], ['east', 'west'], ['south', 'north'], ['west', 'east'],
  ] as const) {
    walkOff(w, false, out)
    w.advance(0.1, false, [])
    w.glide()
    w.press('reverse', back)
    assert.equal(w.advance(5, false, []), 'land')
    const axis = directions[out].x ? 'x' : 'y'
    assert.closeTo(w.position[axis], cliffBase[out], 2)
    assert.isFalse(overCliff(w.position.x, w.position.y))
  }
})

test('free walk preserves both steering axes when leaving a corner', () => {
  walker.reset()
  walker.switchMode('free', [])
  for (const horizontal of ['west', 'east'] as const) {
    for (const vertical of ['north', 'south'] as const) {
      walker.reset(summit)
      walker.press('x', horizontal)
      walker.press('y', vertical)
      walker.advance(1, false, [])
      assert.isDefined(walker.flight)
      assert.equal(Math.sign(walker.aim.x), directions[horizontal].x)
      assert.equal(Math.sign(walker.aim.y), directions[vertical].y)
      walker.glide()
      walker.advance(1, false, [])
      assert.isFalse(overCliff(walker.position.x, walker.position.y))
    }
  }
})

test('delaying deployment can hit the bullseye on each short run', () => {
  const w = gridWalker()
  for (const edge of ['north', 'west', 'south'] as const) {
    walkOff(w, false, edge)
    const delay = { north: 58, west: 55, south: 57 }[edge]
    w.advance(delay / 60, false, [])
    w.glide()
    assert.equal(w.advance(1, false, []), 'land')
    assert.include(w.landing, 'Bullseye')
  }
})

test('feathers on each straight route refill up to one third and reset on touchdown', () => {
  const w = pixelWalker()
  for (const [face, feather] of [
    ['east', feathers[0]], ['west', feathers[2]], ['north', feathers[3]], ['south', feathers[4]],
  ] as const) {
    walkOff(w, false, face)
    w.advance(24 / 60, false, [])
    w.glide()
    while (w.flight && !w.pickups.collected.has(feather)) {
      const before = w.stamina
      w.advance(1 / 60, false, [])
      if (w.pickups.collected.has(feather)) assert.closeTo(w.stamina, Math.min(1, before + 1 / 3), 1e-8)
    }
    assert.isTrue(w.pickups.collected.has(feather), face)
    assert.equal(w.pickups.collected.size, 1)
    assert.equal(w.advance(5, false, []), 'land')
    assert.equal(w.pickups.collected.size, 0)
  }
})

test('the far feather restores stamina on the route beyond the updraft', () => {
  const w = gridWalker()
  walkOff(w)
  w.advance(24 / 60, false, [])
  w.glide()
  w.press('east', 'east')
  w.press('down', 'south')
  w.advance(52 / 60, false, [])
  w.release('down')
  w.advance(220 / 60, false, [])
  assert.deepEqual([...w.pickups.collected.keys()], [feathers[1]])
  assert.closeTo(w.stamina, 1 - 271 / 390 + 1 / 3, 1e-8)
  assert.equal(w.advance(2, false, []), 'land')
  assert.equal(w.landing, 'Far · Bullseye!')
  assert.equal(w.pickups.collected.size, 0)
})

test('a feather saves the last tick, stays spent through a fold and returns after a hard landing', () => {
  const w = pixelWalker()
  for (let attempt = 0; attempt < 2; attempt++) {
    walkOff(w, false, 'west')
    w.advance(24 / 60, false, [])
    w.glide()
    // At this approach speed the west feather first touches the player on tick 52.
    w.advance(27 / 60, false, [])
    assert.equal(w.pickups.collected.size, 0)
    w.stamina = 1 / 390
    w.advance(1 / 60, false, [])
    assert.isFalse(w.winded)
    assert.closeTo(w.stamina, 1 / 390 + 1 / 3, 1e-8)
    w.glide()
    w.advance(2 / 60, false, [])
    w.glide()
    w.advance(1 / 60, false, [])
    assert.closeTo(w.stamina, 1 / 3, 1e-8)
    assert.isTrue(w.pickups.collected.has(feathers[2]))
    w.glide()
    assert.equal(w.advance(2, false, []), 'crash')
    assert.equal(w.pickups.collected.size, 0)
  }
})

test('walking below a feather or falling through it with the sail folded leaves it available', () => {
  const w = pixelWalker()
  w.reset(feathers[2])
  w.press('walk', 'east')
  w.advance(0.1, false, [])
  assert.equal(w.pickups.collected.size, 0)
  walkOff(w, false, 'north')
  w.advance(18 / 60, false, [])
  assert.isBelow(Math.abs(w.position.y - w.flight!.height - 12 - feathers[3].y), 14)
  assert.equal(w.pickups.collected.size, 0)
  w.glide()
  w.advance(1 / 60, false, [])
  assert.isTrue(w.pickups.collected.has(feathers[3]))
  w.reset()
  assert.equal(w.pickups.collected.size, 0)
})
