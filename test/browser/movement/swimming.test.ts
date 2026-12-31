import { test, assert } from 'vitest'
import { at, stations, outdoorActivity, rings } from '../../../src/world/map.ts'
import { actionFrames } from '../../../src/movement/actions.ts'
import { walker, gridWalker } from '../../support/walker.ts'

test('all modes enter the pool, swim faster on run, and walk out again', () => {
  for (const mode of ['free', 'grid', 'four'] as const) {
    const w = gridWalker()
    w.switchMode(mode, [])
    let normal = 0
    for (const fast of [false, true]) {
      w.reset(stations[12])
      w.press('east', 'east')
      for (let i = 0; i < 50; i++) w.advance(1 / 60, fast, [])
      assert.equal(outdoorActivity(w.position), 'swim')
      assert.isFalse(w.maneuver('roll', []))
      if (!fast) normal = w.position.x
      else assert.isAbove(w.position.x, normal)
      for (let i = 0; i < 320; i++) w.advance(1 / 60, fast, [])
      assert.isAbove(w.position.x, 312)
      assert.isUndefined(outdoorActivity(w.position))
    }
  }
})

test('swimming costs stamina by distance, holding still and pushing into an island are free', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    const remaining = []
    for (const fast of [false, true]) {
      walker.reset(at(6, 18))
      walker.press('right', 'east')
      walker.advance((fast ? 8 : 16) / (60 * 0.72), fast, [])
      walker.release('right')
      assert.deepEqual(walker.position, at(7, 18))
      const paused = walker.stamina
      assert.isBelow(paused, 1)
      walker.advance(2, false, [])
      assert.equal(walker.stamina, paused)
      remaining.push(paused)
      walker.press('right', 'east')
      walker.advance(1, fast, [])
      const blocked = walker.stamina
      walker.advance(1, fast, [])
      assert.equal(walker.stamina, blocked)
    }
    assert.isBelow(remaining[1], remaining[0])
  }
})

test('exhausted swimmers return to their entry shore and can swim again once rested', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset()
    walker.switchMode(mode, [])
    for (const [x, y, dir] of [[3, 19, 'east'], [20, 19, 'west'], [8, 15, 'south'], [8, 23, 'north']] as const) {
      const shore = at(x, y)
      walker.reset(shore)
      walker.press('swim', dir)
      const advance = (frames: number) => {
        for (let i = 0; i < frames; i++) walker.advance(1 / 60, false, [])
      }
      advance(26)
      assert.equal(outdoorActivity(walker.position), 'swim')
      walker.stamina = 0.01
      advance(8)
      assert.equal(walker.action?.kind, 'rescue')
      assert.equal(walker.stamina, 0)
      walker.release('swim')
      advance(30)
      assert.deepEqual(walker.position, shore)
      assert.isTrue(walker.winded)
      walker.press('swim', dir)
      advance(40)
      assert.isUndefined(outdoorActivity(walker.position))
      walker.release('swim')
      advance(116)
      assert.equal(walker.stamina, 1)
      assert.isFalse(walker.winded)
      walker.press('swim', dir)
      advance(26)
      assert.equal(outdoorActivity(walker.position), 'swim')
    }
  }
})

test('a ring saves the last stroke only once and returns on the first step ashore', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(at(5, 19))
    walker.switchMode(mode, [])
    const swim = (pixels: number) => walker.advance(pixels / (60 * 0.72), false, [])
    walker.press('right', 'east')
    swim(4)
    walker.stamina = 0.001
    swim(1)
    assert.closeTo(walker.stamina, 0.001 + 1 / 3, 1e-8)
    assert.isFalse(walker.winded)
    assert.isUndefined(walker.action)
    swim(11)
    walker.release('right')
    const afterPickup = walker.stamina
    assert.isBelow(afterPickup, 1)
    walker.advance(1, false, [])
    assert.equal(walker.stamina, afterPickup)
    walker.press('right', 'east')
    swim(16)
    walker.release('right')
    const beforeReturn = walker.stamina
    walker.press('left', 'west')
    swim(16)
    assert.isBelow(walker.stamina, beforeReturn)
    swim(40)
    assert.equal(outdoorActivity(walker.position), 'swim')
    assert.equal(walker.pickups.collected.size, 1)
    swim(1)
    assert.isUndefined(outdoorActivity(walker.position))
    assert.equal(walker.pickups.collected.size, 0)
    walker.advance(7 / 60, false, [])
    walker.release('left')
    walker.press('right', 'east')
    walker.advance(16 / 60, false, [])
    assert.equal(outdoorActivity(walker.position), 'swim')
    assert.equal(walker.pickups.collected.size, 0)
    swim(20)
    walker.stamina = 1 / 3
    swim(1)
    assert.closeTo(walker.stamina, 2 / 3, 1e-8)
    assert.equal(walker.pickups.collected.size, 1)
  }
})

test('recovery pauses on reaching shore, then restores a quarter wheel in 0.45 seconds', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(at(4, 19))
    walker.switchMode(mode, [])
    walker.stamina = 0.5
    walker.press('swim', 'west')
    walker.advance(9 / (60 * 0.72), false, [])
    walker.release('swim')
    assert.isUndefined(outdoorActivity(walker.position))
    const onShore = walker.stamina
    walker.advance(0.3, false, [])
    assert.equal(walker.stamina, onShore)
    walker.advance(0.45, false, [])
    assert.closeTo(walker.stamina, onShore + 0.25, 1e-8)
    walker.advance(1.35, false, [])
    assert.equal(walker.stamina, 1)
  }
})

test('a rescue restores spent rings on landing, after the splash', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[12])
    walker.switchMode(mode, [])
    walker.press('right', 'east')
    walker.advance(16 / 60, false, [])
    walker.advance(32 / (60 * 0.72), false, [])
    assert.equal(walker.pickups.collected.size, 1)
    walker.stamina = 0.001
    walker.advance(1 / (60 * 0.72), false, [])
    walker.advance((actionFrames.rescue - 1) / 60, false, [])
    assert.equal(walker.action?.kind, 'rescue')
    assert.equal(walker.pickups.collected.size, 1)
    assert.equal(walker.advance(1 / 60, false, []), 'rescue')
    assert.isUndefined(outdoorActivity(walker.position))
    assert.equal(walker.pickups.collected.size, 0)
  }
})

test('each ring adds up to one-third of the wheel on the route to the north shore at full speed', () => {
  for (const mode of ['free', 'four', 'grid'] as const) {
    walker.reset(stations[12])
    walker.switchMode(mode, [])
    const [first, second, last] = rings
    const targets = [
      first,
      { x: first.x, y: second.y },
      second,
      { x: second.x, y: last.y },
      last,
      { x: last.x, y: 240 },
    ]
    for (const target of targets) {
      const dx = target.x - walker.position.x
      const dy = target.y - walker.position.y
      walker.press('swim', dx ? (dx > 0 ? 'east' : 'west') : dy > 0 ? 'south' : 'north')
      for (let i = 0; i < 90; i++) {
        const before = walker.stamina
        const collected = walker.pickups.collected.size
        walker.advance(1 / 60, true, [])
        if (walker.pickups.collected.size > collected)
          assert.closeTo(walker.stamina, Math.min(1, before + 1 / 3), 1e-8)
        if (walker.position.x === target.x && walker.position.y === target.y) break
      }
      walker.release('swim')
      assert.deepEqual(walker.position, target)
      if (rings.includes(target)) assert.isTrue(walker.pickups.collected.has(target))
      assert.isAbove(walker.stamina, 0)
    }
    assert.isUndefined(outdoorActivity(walker.position))
    assert.equal(walker.pickups.collected.size, 0)
    walker.advance(2.1, false, [])
    assert.equal(walker.stamina, 1)
  }
})
