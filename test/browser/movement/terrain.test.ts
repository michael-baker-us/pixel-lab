import { test, assert } from 'vitest'
import { at, stations, outdoorActivity, vineRoute, spawn, tile } from '../../../src/world/map.ts'
import { walker, gridWalker, pixelWalker } from '../../support/walker.ts'

test('all controllers can vault the ledge, while rolling respects ledges and props', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    w.reset(stations[9], 'north')
    assert.ok(w.maneuver('jump', []))
    for (let i = 0; i < 24; i++) w.advance(1 / 60, false, [])
    assert.deepEqual(w.position, at(-14, 8))
    w.reset(stations[9], 'north')
    assert.ok(w.maneuver('roll', []))
    w.advance(0.4, false, [])
    assert.ok(w.position.y >= 155)
    w.reset(spawn, 'east')
    assert.ok(w.maneuver('roll', [at(1, 0)]))
    w.advance(0.4, false, [at(1, 0)])
    assert.ok(w.position.x <= 4)
  }
})
test('mud slows travel, ice slides after release, and speed tuning affects all modes', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    w.reset(at(10, -10), 'east')
    w.press('right', 'east')
    w.advance(10 / 60, false, [])
    assert.equal(w.position.x, 164)
    w.reset(at(12, -10), 'east')
    w.press('right', 'east')
    w.advance(5 / 60, false, [])
    const x = w.position.x
    w.release('right')
    w.advance(5 / 60, false, [])
    assert.ok(w.position.x > x)
    w.reset()
    w.speed = 2
    w.press('right', 'east')
    w.advance(8 / 60, false, [])
    assert.deepEqual(w.position, at(1, 0))
    w.speed = 1
  }
})

test('recoil interrupts a step, holds a fixed speed for 16 ticks and resumes held movement in every mode', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    walker.press('left', 'west')
    walker.advance(5 / 60, false, [])
    walker.knockback({ x: 20, y: 0 }, [])
    assert.isUndefined(walker.destination)
    const end = mode === 'grid' ? tile : 15
    for (let tick = 1; tick <= 16; tick++) {
      assert.equal(walker.action?.kind, 'recoil')
      walker.advance(1 / 60, true, [])
      assert.closeTo(walker.position.x, -5 + (tick * (end + 5)) / 16, 1e-6)
      assert.equal(walker.facing, 'west')
    }
    assert.isUndefined(walker.action)
    assert.deepEqual(walker.position, { x: end, y: 0 })
    walker.advance(1 / 60, false, [])
    assert.equal(walker.position.x, end - 1)
  }
})

test('recoil stops at posts and solid props and resets cleanly in every mode', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    for (const y of [0, 2]) {
      walker.reset(at(0, y))
      walker.switchMode(mode, [])
      const props = y ? [] : [at(2, 0)]
      walker.knockback(at(2, 0), props)
      walker.advance(4 / 60, false, props)
      assert.equal(walker.position.x, 8)
      walker.advance(12 / 60, false, props)
      assert.deepEqual(walker.position, { x: mode === 'grid' ? tile : 20, y: y * tile })
      walker.knockback(at(-1, 0), props)
      walker.reset()
      walker.advance(0.25, false, [])
      assert.deepEqual(walker.position, spawn)
    }
  }
})

test('grid maneuvers wait for the next tile and ice carries one extra step', () => {
  const w = gridWalker()
  w.press('east', 'east')
  w.advance(1 / 60, false, [])
  w.release('east')
  assert.isTrue(w.maneuver('roll', []))
  w.advance(16 / 60, false, [])
  assert.equal(w.action?.kind, 'roll')
  assert.deepEqual(w.action?.from, at(1, 0))
  w.reset(at(12, -9))
  w.press('north', 'north')
  w.release('north')
  w.advance(1, false, [])
  assert.deepEqual(w.position, at(12, -11))
})

test('early vertical turns finish a horizontal grip and occupants block the next hold', () => {
  for (const [x, face, end] of [[-124, 'north', -128], [-100, 'south', -96]] as const) {
    const w = pixelWalker()
    w.reset({ x, y: 304 })
    w.press(face, face)
    w.advance(5 / 60, false, [])
    assert.deepEqual(w.position, { x: end, y: 304 })
    w.advance(10 / 60, false, [{ x: end, y: face === 'north' ? 295 : 313 }])
    assert.equal(w.position.y, 304)
  }
})

test('rolls stop before deep water and a short approach cannot jump through a wall', () => {
  const w = pixelWalker()
  w.reset(stations[12], 'east')
  assert.isFalse(w.maneuver('jump', []))
  assert.isTrue(w.maneuver('roll', []))
  w.advance(0.5, false, [])
  assert.equal(w.position.x, 55)
  assert.isUndefined(outdoorActivity(w.position))
})

test('switching to grid mode requires an open tile, and a shove cannot end inside a prop', () => {
  const w = pixelWalker()
  const blocked = [-1, 0, 1].flatMap((x) => [-1, 0, 1].map((y) => at(x, y)))
  w.switchMode('grid', blocked)
  assert.equal(w.mode, 'four')
  w.switchMode('grid', [])
  w.knockback({ x: 10, y: 0 }, [{ x: 23, y: 0 }])
  w.advance(0.5, false, [])
  assert.deepEqual(w.position, spawn)
})

test('tapped vine turns work without a held key and ice eventually comes to rest', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(vineRoute[1])
    walker.switchMode(mode, [])
    walker.press('west', 'west')
    walker.release('west')
    walker.advance(0.1, false, [])
    assert.isBelow(walker.position.x, vineRoute[1].x)
    walker.reset(at(12, -9))
    walker.press('east', 'east')
    walker.release('east')
    walker.advance(1, false, [])
    const stopped = walker.position.x
    walker.advance(1, false, [])
    assert.equal(walker.position.x, stopped)
  }
})
